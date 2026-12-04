import { NextFunction, Request, Response } from "express";

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  bucket: string;
}

interface BucketEntry {
  timestamps: number[];
}

export function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

export function createIpRateLimiter(options: RateLimitOptions) {
  const { windowMs, maxRequests, bucket } = options;
  const store = new Map<string, BucketEntry>();

  const sweepTimer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, entry] of store.entries()) {
      const recent = entry.timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) {
        store.delete(key);
      } else {
        entry.timestamps = recent;
      }
    }
  }, Math.max(30_000, windowMs));
  sweepTimer.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const cutoff = now - windowMs;
    const ip = getClientIp(req);
    const key = `${bucket}:${ip}`;

    const entry = store.get(key) || { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

    const remaining = Math.max(0, maxRequests - entry.timestamps.length);
    const resetUnix = Math.ceil((now + windowMs) / 1000);

    res.setHeader("RateLimit-Limit", String(maxRequests));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, remaining - 1)));
    res.setHeader("RateLimit-Reset", String(resetUnix));

    if (entry.timestamps.length >= maxRequests) {
      const oldest = entry.timestamps[0] || now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + windowMs - now) / 1000),
      );
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.setHeader("RateLimit-Remaining", "0");
      res.status(429).json({
        error: "Too many requests from this IP address. Please try again shortly.",
        retryAfterSeconds,
      });
      return;
    }

    entry.timestamps.push(now);
    store.set(key, entry);
    next();
  };
}

interface ConcurrencyGuardOptions {
  maxPerIp?: number;
  maxGlobal?: number;
}

export function createDownloadConcurrencyGuard(
  options: ConcurrencyGuardOptions = {},
) {
  const maxPerIp = options.maxPerIp ?? 2;
  const maxGlobal = options.maxGlobal ?? 6;
  const activePerIp = new Map<string, number>();
  let activeGlobal = 0;

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = getClientIp(req);
    const ipCount = activePerIp.get(ip) ?? 0;

    if (ipCount >= maxPerIp || activeGlobal >= maxGlobal) {
      res.setHeader("Retry-After", "10");
      res.status(429).json({
        error:
          "Too many active downloads from this IP or server capacity reached. Please wait a moment and try again.",
        retryAfterSeconds: 10,
      });
      return;
    }

    activePerIp.set(ip, ipCount + 1);
    activeGlobal += 1;

    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const current = activePerIp.get(ip) ?? 0;
      if (current <= 1) {
        activePerIp.delete(ip);
      } else {
        activePerIp.set(ip, current - 1);
      }
      activeGlobal = Math.max(0, activeGlobal - 1);
    };

    res.on("finish", release);
    res.on("close", release);

    next();
  };
}
