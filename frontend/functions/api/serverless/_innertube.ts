// Shared InnerTube helper for Cloudflare Pages Functions serverless fallback
// Strictly allows only public YouTube video IDs (11 chars) to prevent SSRF.

export interface ServerlessStream {
  itag: number;
  ext: string;
  resolution: string;
  kind: "muxed" | "video-only" | "audio-only";
  codec: string;
  bitrateKbps?: number;
  filesize?: number;
  fps?: number;
}

export interface ServerlessVideoData {
  id: string;
  title: string;
  duration: number;
  thumbnail: string;
  author: string;
  streams: ServerlessStream[];
  streamUrls: Map<number, { url: string; mimeType: string; ext: string }>;
}

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

export function extractSafeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  if (trimmed.length > 500) return null;
  try {
    const withScheme = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_HOSTS.has(host)) return null;
    if (host === "youtu.be" || host === "www.youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = parsed.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const m = parsed.pathname.match(/^\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

function parseMime(mimeType: string): { ext: string; codec: string } {
  const [typePart, codecPart] = mimeType.split(";");
  const sub = (typePart.split("/")[1] || "mp4").toLowerCase();
  const ext = sub === "mp4" ? "mp4" : sub === "webm" ? "webm" : sub;
  const codecMatch = codecPart?.match(/codecs="([^"]+)"/i);
  const rawCodec = codecMatch ? codecMatch[1].split(",")[0].trim() : "";
  const lower = rawCodec.toLowerCase();
  let codec = rawCodec.split(".")[0].toUpperCase();
  if (lower.startsWith("av01")) codec = "AV1";
  else if (lower.startsWith("vp9") || lower.startsWith("vp09")) codec = "VP9";
  else if (lower.startsWith("avc1")) codec = "H.264";
  else if (lower.startsWith("mp4a")) codec = "AAC";
  else if (lower.startsWith("opus")) codec = "Opus";
  return { ext, codec };
}

const INNERTUBE_CLIENTS = [
  {
    clientName: "ANDROID_VR",
    clientVersion: "1.60.19",
    userAgent:
      "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip",
  },
  {
    clientName: "IOS",
    clientVersion: "19.45.4",
    userAgent:
      "com.google.ios.youtube/19.45.4 (iPhone16,2; U; CPU iOS 18_1_0 like Mac OS X;)",
  },
  {
    clientName: "TVHTML5_SIMPLY_EMBEDDED_PLAYER",
    clientVersion: "2.0",
    userAgent:
      "Mozilla/5.0 (SMART-TV; Linux; Tizen 5.0) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/2.2 Chrome/63.0.3239.84 TV Safari/537.36",
  },
];

export async function fetchInnerTubePlayer(
  videoId: string,
): Promise<ServerlessVideoData> {
  let playerData: any = null;

  for (const client of INNERTUBE_CLIENTS) {
    try {
      const res = await fetch(
        "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": client.userAgent,
          },
          body: JSON.stringify({
            videoId,
            context: {
              client: {
                clientName: client.clientName,
                clientVersion: client.clientVersion,
                hl: "en",
                gl: "US",
              },
            },
          }),
        },
      );
      if (!res.ok) continue;
      const json: any = await res.json();
      if (json?.streamingData?.formats || json?.streamingData?.adaptiveFormats) {
        playerData = json;
        break;
      }
    } catch {
      // Try next client
    }
  }

  const streamUrls = new Map<
    number,
    { url: string; mimeType: string; ext: string }
  >();
  const streams: ServerlessStream[] = [];

  if (playerData?.streamingData) {
    const progressive: any[] = playerData.streamingData.formats || [];
    for (const f of progressive) {
      if (!f.url || !f.itag) continue;
      const { ext, codec } = parseMime(String(f.mimeType || "video/mp4"));
      const height = Number(f.height) || 360;
      streams.push({
        itag: Number(f.itag),
        ext,
        resolution: `${height}p`,
        kind: "muxed",
        codec: codec || "H.264",
        bitrateKbps: f.bitrate ? Math.round(Number(f.bitrate) / 1000) : undefined,
        filesize: f.contentLength ? Number(f.contentLength) : undefined,
        fps: f.fps ? Number(f.fps) : undefined,
      });
      streamUrls.set(Number(f.itag), {
        url: String(f.url),
        mimeType: String(f.mimeType || "video/mp4").split(";")[0],
        ext,
      });
    }

    const adaptive: any[] = playerData.streamingData.adaptiveFormats || [];
    const seenVideo = new Set<string>();
    const seenAudio = new Set<string>();

    for (const f of adaptive) {
      if (!f.url || !f.itag) continue;
      const mime = String(f.mimeType || "");
      const { ext, codec } = parseMime(mime);
      const isVideo = mime.startsWith("video/");
      const isAudio = mime.startsWith("audio/");

      if (isVideo) {
        const height = Number(f.height) || 0;
        if (height <= 0) continue;
        const key = `${height}-${ext}-${codec}`;
        if (seenVideo.has(key)) continue;
        seenVideo.add(key);
        streams.push({
          itag: Number(f.itag),
          ext,
          resolution: `${height}p`,
          kind: "video-only",
          codec,
          bitrateKbps: f.bitrate ? Math.round(Number(f.bitrate) / 1000) : undefined,
          filesize: f.contentLength ? Number(f.contentLength) : undefined,
          fps: f.fps ? Number(f.fps) : undefined,
        });
        streamUrls.set(Number(f.itag), {
          url: String(f.url),
          mimeType: mime.split(";")[0],
          ext,
        });
      } else if (isAudio) {
        const kbps = f.bitrate ? Math.round(Number(f.bitrate) / 1000) : 0;
        const key = `${ext}-${codec}-${Math.round(kbps / 16)}`;
        if (seenAudio.has(key)) continue;
        seenAudio.add(key);
        const audioExt = ext === "mp4" ? "m4a" : ext;
        streams.push({
          itag: Number(f.itag),
          ext: audioExt,
          resolution: "audio",
          kind: "audio-only",
          codec,
          bitrateKbps: kbps || undefined,
          filesize: f.contentLength ? Number(f.contentLength) : undefined,
        });
        streamUrls.set(Number(f.itag), {
          url: String(f.url),
          mimeType: mime.split(";")[0],
          ext: audioExt,
        });
      }
    }
  }

  // Fallback to oEmbed for title/author if InnerTube metadata is missing
  let title = playerData?.videoDetails?.title || "";
  let author = playerData?.videoDetails?.author || "Unknown Channel";
  const duration = Number(playerData?.videoDetails?.lengthSeconds || 0);
  const thumbnail = `https://i.ytimg.com/vi_webp/${videoId}/sddefault.webp`;

  if (!title) {
    try {
      const oe = await fetch(
        `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      );
      if (oe.ok) {
        const oeJson: any = await oe.json();
        title = oeJson.title || `Video ${videoId}`;
        author = oeJson.author_name || author;
      }
    } catch {
      title = `Video ${videoId}`;
    }
  }

  // Sort: muxed first (highest res), then video-only (highest res/bitrate), then audio-only (highest bitrate)
  streams.sort((a, b) => {
    const rank = { muxed: 0, "video-only": 1, "audio-only": 2 };
    if (rank[a.kind] !== rank[b.kind]) return rank[a.kind] - rank[b.kind];
    const hA = parseInt(a.resolution, 10) || 0;
    const hB = parseInt(b.resolution, 10) || 0;
    if (hA !== hB) return hB - hA;
    return (b.bitrateKbps || 0) - (a.bitrateKbps || 0);
  });

  return {
    id: videoId,
    title: title || `Video ${videoId}`,
    duration,
    thumbnail,
    author,
    streams,
    streamUrls,
  };
}
