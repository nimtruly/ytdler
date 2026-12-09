import { extractSafeVideoId } from "./_innertube";

interface PagesContext {
  request: Request;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const reqUrl = new URL(context.request.url);
  const raw = reqUrl.searchParams.get("v") || reqUrl.searchParams.get("url") || "";
  const videoId = extractSafeVideoId(raw);

  if (!videoId) {
    return new Response(JSON.stringify({ error: "Invalid video ID" }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const candidates = [
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  ];

  for (const candidate of candidates) {
    const res = await fetch(candidate);
    if (res.ok && (res.headers.get("content-type") || "").startsWith("image/")) {
      return new Response(res.body, {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Disposition": `attachment; filename="video-${videoId}-thumbnail.jpg"`,
          "Cache-Control": "public, max-age=86400",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    await res.body?.cancel().catch(() => {});
  }

  return new Response(JSON.stringify({ error: "Thumbnail not found" }), {
    status: 404,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
