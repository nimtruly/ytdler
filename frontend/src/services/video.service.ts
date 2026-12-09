import {
  VideoInfo,
  DownloadRequest,
  ErrorResponse,
} from "../types/video.types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const ALLOWED_YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

export class VideoService {
  static getDownloadUrl(request: DownloadRequest): string {
    const params = new URLSearchParams({ url: request.url });
    if (request.formatId) params.set("formatId", request.formatId);
    if (request.format) params.set("format", request.format);
    if (request.quality) params.set("quality", request.quality);
    if (request.suffix) params.set("suffix", request.suffix);
    return `${API_BASE_URL}/api/video/download?${params.toString()}`;
  }

  static async getVideoInfo(
    url: string,
    signal?: AbortSignal,
  ): Promise<VideoInfo> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/video/info?url=${encodeURIComponent(url)}`,
        { signal },
      );

      if (!response.ok) {
        let message = "Failed to fetch video info";
        try {
          const error: ErrorResponse = await response.json();
          message = error.error || error.details || message;
        } catch {
          // Response body was not JSON
        }
        throw new Error(message);
      }

      return await response.json();
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error("Failed to fetch video info");
    }
  }

  static async downloadVideo(
    request: DownloadRequest,
  ): Promise<{ message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/video/download`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      });

      const contentType = response.headers.get("Content-Type") || "";

      if (!response.ok) {
        if (contentType.includes("application/json")) {
          const error: ErrorResponse = await response.json();
          throw new Error(
            error.error || error.details || "Failed to download video",
          );
        }
        throw new Error(`Download failed with status: ${response.status}`);
      }

      if (contentType.includes("application/json")) {
        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }
        return { message: data.message || "Download completed" };
      }

      const contentDisposition = response.headers.get("Content-Disposition");
      let filename = "video.mp4";

      if (contentDisposition) {
        const utf8Match = contentDisposition.match(
          /filename\*=UTF-8''([^;\n]+)/i,
        );
        const asciiMatch = contentDisposition.match(
          /filename=["']?([^"';\n]+)["']?/i,
        );
        if (utf8Match?.[1]) {
          filename = decodeURIComponent(utf8Match[1]);
        } else if (asciiMatch?.[1]) {
          filename = decodeURIComponent(asciiMatch[1]);
        }
      }

      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error("Downloaded file is empty");
      }

      const objectUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        window.URL.revokeObjectURL(objectUrl);
        a.remove();
      }, 100);

      return { message: "Download completed successfully" };
    } catch (error) {
      console.error("Download error:", error);
      throw error instanceof Error
        ? error
        : new Error("Failed to download video");
    }
  }

  static validateUrl(url: string): boolean {
    try {
      const trimmed = url.trim();
      const withScheme = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      const parsed = new URL(withScheme);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return false;
      }
      if (!ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) {
        return false;
      }
      return parsed.pathname.length > 1;
    } catch {
      return false;
    }
  }
}
