import { extractSafeVideoId, fetchInnerTubePlayer } from "./_innertube";

interface PagesContext {
  request: Request;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const reqUrl = new URL(context.request.url);
  const targetUrl = reqUrl.searchParams.get("url") || "";
  const videoId = extractSafeVideoId(targetUrl);

  if (!videoId) {
    return new Response(JSON.stringify({ error: "Invalid video URL" }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  try {
    const data = await fetchInnerTubePlayer(videoId);
    const body = JSON.stringify({
      id: data.id,
      title: data.title,
      duration: data.duration,
      thumbnail: data.thumbnail,
      author: data.author,
      formats: data.streams.map((s) => ({
        formatId: String(s.itag),
        ext: s.ext,
        resolution: s.resolution,
        fps: s.fps,
        filesize: s.filesize,
        vcodec: s.kind === "audio-only" ? undefined : s.codec,
        acodec: s.kind === "video-only" ? undefined : s.codec,
        vbr: s.kind === "audio-only" ? undefined : s.bitrateKbps,
        abr: s.kind === "audio-only" ? s.bitrateKbps : undefined,
      })),
      serverlessStreams: data.streams,
      backendOffline: true,
    });

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=180",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({
        error: "Unable to resolve streams in serverless fallback mode",
      }),
      {
        status: 502,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  }
}
