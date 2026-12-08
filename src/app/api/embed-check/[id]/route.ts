import { catalogue, isLive } from "@/data/catalogue";
import { allowsFraming } from "@/lib/embed";

/**
 * A browser cannot tell a page that another origin refused to be framed, so the
 * viewer asks here. Destinations are looked up by catalogue id, never by URL.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const experience = catalogue.find((e) => e.id === id);
  if (!experience || !isLive(experience)) return Response.json({ ok: false }, { status: 404 });

  const own = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? own.host;
  const proto = request.headers.get("x-forwarded-proto") ?? own.protocol.replace(":", "");

  try {
    const res = await fetch(experience.url, {
      method: "HEAD",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    // Some hosts refuse HEAD; that says nothing about the page itself.
    const reachable = res.ok || res.status === 405 || res.status === 403;
    const framing = allowsFraming(res.headers, new URL(res.url), new URL(`${proto}://${host}`));
    return Response.json(
      { ok: reachable && framing },
      { headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch {
    // This server could not reach it. The visitor's browser still might.
    return Response.json({ ok: null }, { headers: { "Cache-Control": "no-store" } });
  }
}
