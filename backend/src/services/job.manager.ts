import crypto from "crypto";
import fs from "fs";
import fsp from "fs/promises";
import { Response } from "express";

export type JobStatus =
  | "queued"
  | "downloading"
  | "converting"
  | "ready"
  | "error";

export interface JobProgressEvent {
  jobId: string;
  status: JobStatus;
  percent: number;
  stage: string;
  speed?: string;
  eta?: string;
  filename?: string;
  sizeBytes?: number;
  downloadUrl?: string;
  error?: string;
}

export interface DownloadJobRecord {
  jobId: string;
  requestKey?: string;
  state: JobProgressEvent;
  filePath?: string;
  subscribers: Set<Response>;
  createdAt: number;
  lastAccessedAt: number;
  expiresAt: number;
}

const JOB_TTL_MS = 15 * 60 * 1000; // 15 minutes to save or reuse prepared file
const MAX_CACHED_JOBS = 50;
const DEFAULT_CACHE_MAX_MB = 2048;
const MAX_CACHED_BYTES =
  Math.max(128, Number(process.env.DOWNLOAD_CACHE_MAX_MB) || DEFAULT_CACHE_MAX_MB) *
  1024 *
  1024;

export class DownloadJobManager {
  private jobs = new Map<string, DownloadJobRecord>();
  private requestKeyIndex = new Map<string, string>();

  constructor() {
    const timer = setInterval(() => void this.cleanupExpired(), 60_000);
    timer.unref();
  }

  findReusableJob(requestKey: string): DownloadJobRecord | undefined {
    const existingId = this.requestKeyIndex.get(requestKey);
    if (!existingId) return undefined;

    const job = this.jobs.get(existingId);
    if (!job) {
      this.requestKeyIndex.delete(requestKey);
      return undefined;
    }

    const now = Date.now();
    if (job.state.status === "error" || now > job.expiresAt) {
      this.requestKeyIndex.delete(requestKey);
      return undefined;
    }

    if (job.state.status === "ready") {
      if (!job.filePath || !fs.existsSync(job.filePath)) {
        this.requestKeyIndex.delete(requestKey);
        this.jobs.delete(job.jobId);
        return undefined;
      }
      job.lastAccessedAt = now;
      job.expiresAt = now + JOB_TTL_MS;
      return job;
    }

    // Active job (queued / downloading / converting) - attach duplicate callers
    job.lastAccessedAt = now;
    return job;
  }

  createJob(requestKey?: string): DownloadJobRecord {
    const jobId = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const now = Date.now();
    const record: DownloadJobRecord = {
      jobId,
      requestKey,
      state: {
        jobId,
        status: "queued",
        percent: 0,
        stage: "Queued download job...",
      },
      subscribers: new Set(),
      createdAt: now,
      lastAccessedAt: now,
      expiresAt: now + JOB_TTL_MS,
    };
    this.jobs.set(jobId, record);
    if (requestKey) {
      this.requestKeyIndex.set(requestKey, jobId);
    }
    return record;
  }

  getJob(jobId: string): DownloadJobRecord | undefined {
    const job = this.jobs.get(jobId);
    if (job) {
      job.lastAccessedAt = Date.now();
    }
    return job;
  }

  updateJob(
    jobId: string,
    patch: Partial<JobProgressEvent>,
    filePath?: string,
  ): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    const now = Date.now();
    job.state = {
      ...job.state,
      ...patch,
      jobId,
    };
    if (filePath !== undefined) {
      job.filePath = filePath;
    }
    job.lastAccessedAt = now;
    job.expiresAt = now + JOB_TTL_MS;

    if (job.state.status === "error" && job.requestKey) {
      if (this.requestKeyIndex.get(job.requestKey) === jobId) {
        this.requestKeyIndex.delete(job.requestKey);
      }
    }

    if (job.state.status === "ready") {
      void this.enforceCacheBudget(jobId);
    }

    const payload = `data: ${JSON.stringify(job.state)}\n\n`;
    const isTerminal =
      job.state.status === "ready" || job.state.status === "error";
    for (const res of job.subscribers) {
      try {
        res.write(payload);
        if (isTerminal) {
          res.end();
        }
      } catch {
        job.subscribers.delete(res);
      }
    }
    if (isTerminal) {
      job.subscribers.clear();
    }
  }

  subscribe(jobId: string, res: Response): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    job.lastAccessedAt = Date.now();
    res.write(`data: ${JSON.stringify(job.state)}\n\n`);
    if (job.state.status === "ready" || job.state.status === "error") {
      res.end();
      return true;
    }

    job.subscribers.add(res);

    res.on("close", () => {
      job.subscribers.delete(res);
    });

    return true;
  }

  private async removeJob(job: DownloadJobRecord): Promise<void> {
    if (job.requestKey && this.requestKeyIndex.get(job.requestKey) === job.jobId) {
      this.requestKeyIndex.delete(job.requestKey);
    }
    this.jobs.delete(job.jobId);
    if (job.filePath) {
      await fsp.unlink(job.filePath).catch(() => {});
    }
  }

  private async enforceCacheBudget(protectedJobId: string): Promise<void> {
    const readyJobs = Array.from(this.jobs.values())
      .filter(
        (j) =>
          j.state.status === "ready" &&
          j.subscribers.size === 0 &&
          j.jobId !== protectedJobId,
      )
      .sort((a, b) => a.lastAccessedAt - b.lastAccessedAt);

    let totalBytes = 0;
    for (const j of this.jobs.values()) {
      if (j.state.status === "ready" && typeof j.state.sizeBytes === "number") {
        totalBytes += j.state.sizeBytes;
      }
    }

    while (
      readyJobs.length > 0 &&
      (totalBytes > MAX_CACHED_BYTES || this.jobs.size > MAX_CACHED_JOBS)
    ) {
      const oldest = readyJobs.shift();
      if (!oldest) break;
      totalBytes -= oldest.state.sizeBytes || 0;
      await this.removeJob(oldest);
    }
  }

  private async cleanupExpired(): Promise<void> {
    const now = Date.now();
    for (const job of Array.from(this.jobs.values())) {
      if (now > job.expiresAt && job.subscribers.size === 0) {
        await this.removeJob(job);
      }
    }
  }
}

export const downloadJobManager = new DownloadJobManager();
