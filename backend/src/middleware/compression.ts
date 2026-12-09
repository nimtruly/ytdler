import { NextFunction, Request, Response } from "express";
import zlib from "zlib";

const MIN_COMPRESS_BYTES = 512;

export function jsonCompressionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  const useBr = acceptEncoding.includes("br");
  const useGzip = !useBr && acceptEncoding.includes("gzip");

  if (!useBr && !useGzip) {
    next();
    return;
  }

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (res.headersSent || res.getHeader("Content-Encoding")) {
      return originalJson(body);
    }

    const raw = Buffer.from(JSON.stringify(body));
    if (raw.byteLength < MIN_COMPRESS_BYTES) {
      return originalJson(body);
    }

    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    if (useBr) {
      const compressed = zlib.brotliCompressSync(raw, {
        params: {
          [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
          [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
        },
      });
      res.setHeader("Content-Encoding", "br");
      res.setHeader("Content-Length", compressed.byteLength);
      return res.end(compressed);
    }

    const compressed = zlib.gzipSync(raw, { level: 6 });
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Content-Length", compressed.byteLength);
    return res.end(compressed);
  }) as Response["json"];

  next();
}
