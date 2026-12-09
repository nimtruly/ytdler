import { extractSafeVideoId, fetchInnerTubePlayer } from "./_innertube";

interface PagesContext {
  request: Request;
}

function safeFilename(raw: string, ext: string): string {
  const cleaned = raw
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/[<>:"/\\|?*]/g, "_")
    .trim()
    .slice(0, 100);
  return `${cleaned || "video"}.${ext}`;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const reqUrl = new URL(context.request.url);
  const videoId = extractSafeVideoId(reqUrl.searchParams.get("v") || "");
  const itagRaw = reqUrl.searchParams.get("itag") || "";
  const itag = Number(itagRaw);

  if (!videoId || !Number.isInteger(itag) || itag <= 0) {
    return new Response(
      JSON.stringify({ error: "Valid video ID and itag are required" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  }

  try {
    const data = await fetchInnerTubePlayer(videoId);
    const target = data.streamUrls.get(itag);
    if (!target) {
      return new Response(
        JSON.stringify({ error: "Requested stream is not available" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        },
      );
    }

    const upstreamHeaders = new Headers();
    const range = context.request.headers.get("range");
    if (range) upstreamHeaders.set("Range", range);

    const upstream = await fetch(target.url, { headers: upstreamHeaders });
    if (!upstream.ok && upstream.status !== 206) {
      return new Response(
        JSON.stringify({ error: "Upstream stream unavailable" }),
        {
          status: 502,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        },
      );
    }

    const customName = reqUrl.searchParams.get("name") || data.title;
    const filename = safeFilename(customName, target.ext);
    const outHeaders = new Headers();
    outHeaders.set("Content-Type", target.mimeType);
    outHeaders.set("Content-Disposition", `attachment; filename="${filename}"`);
    outHeaders.set("Accept-Ranges", "bytes");
    outHeaders.set("X-Content-Type-Options", "nosniff");

    const len = upstream.headers.get("content-length");
    if (len) outHeaders.set("Content-Length", len);
    const cr = upstream.headers.get("content-range");
    if (cr) outHeaders.set("Content-Range", cr);

    return new Response(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch {
    return new Response(
      JSON.stringify({ error: "Failed to proxy serverless stream" }),
      {
        status: 502,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  }
}
