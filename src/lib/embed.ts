/** Whether a page's response headers allow it to be framed by `parent`. */
export function allowsFraming(headers: Headers, target: URL, parent: URL): boolean {
  const ancestors = (headers.get("content-security-policy") ?? "")
    .split(/[;,]/)
    .map((d) => d.trim().toLowerCase())
    .find((d) => d.startsWith("frame-ancestors"));

  // When frame-ancestors is present, browsers ignore X-Frame-Options.
  if (ancestors) {
    const sources = ancestors.split(/\s+/).slice(1);
    return sources.some((s) => matchesSource(s, target, parent));
  }

  const xfo = headers.get("x-frame-options")?.trim().toLowerCase();
  if (!xfo) return true;
  if (xfo === "sameorigin") return target.origin === parent.origin;
  return xfo !== "deny";
}

function matchesSource(source: string, target: URL, parent: URL): boolean {
  if (source === "*") return true;
  if (source === "'none'") return false;
  if (source === "'self'") return target.origin === parent.origin;
  if (/^[a-z][a-z0-9+.-]*:$/.test(source)) return parent.protocol === source;

  const m = source.match(/^(?:([a-z][a-z0-9+.-]*):\/\/)?([^:/]+)(?::(\d+|\*))?/);
  if (!m) return false;
  const [, scheme, host, port] = m;
  if (scheme && `${scheme}:` !== parent.protocol) return false;
  if (port && port !== "*" && port !== parent.port) return false;
  return host.startsWith("*.") ? parent.hostname.endsWith(host.slice(1)) : parent.hostname === host;
}
