import crypto from "crypto";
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
  state: JobProgressEvent;
  filePath?: string;
  subscribers: Set<Response>;
  createdAt: number;
  expiresAt: number;
}

const JOB_TTL_MS = 10 * 60 * 1000; // 10 minutes to save prepared file

export class DownloadJobManager {
  private jobs = new Map<string, DownloadJobRecord>();

  constructor() {
    const timer = setInterval(() => void this.cleanupExpired(), 60_000);
    timer.unref();
  }

  createJob(): DownloadJobRecord {
    const jobId = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const now = Date.now();
    const record: DownloadJobRecord = {
      jobId,
      state: {
        jobId,
        status: "queued",
        percent: 0,
        stage: "Queued download job...",
      },
      subscribers: new Set(),
      createdAt: now,
      expiresAt: now + JOB_TTL_MS,
    };
    this.jobs.set(jobId, record);
    return record;
  }

  getJob(jobId: string): DownloadJobRecord | undefined {
    return this.jobs.get(jobId);
  }

  updateJob(
    jobId: string,
    patch: Partial<JobProgressEvent>,
    filePath?: string,
  ): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.state = {
      ...job.state,
      ...patch,
      jobId,
    };
    if (filePath !== undefined) {
      job.filePath = filePath;
    }
    job.expiresAt = Date.now() + JOB_TTL_MS;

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

  private async cleanupExpired(): Promise<void> {
    const now = Date.now();
    for (const [jobId, job] of this.jobs.entries()) {
      if (now > job.expiresAt && job.subscribers.size === 0) {
        if (job.filePath) {
          await fsp.unlink(job.filePath).catch(() => {});
        }
        this.jobs.delete(jobId);
      }
    }
  }
}

export const downloadJobManager = new DownloadJobManager();
