export function seo(
  _routeArgs: { matches?: unknown; location?: unknown },
  options: { title: string; description?: string; image?: string; jsonLd?: unknown[] }
) {
  return [
    { title: options.title },
    ...(options.description ? [{ name: "description", content: options.description }] : []),
  ];
}

export function siteOriginFrom(_matches?: unknown): string {
  return "";
}

export function absoluteUrl(path: string, origin = ""): string {
  if (!path) return origin;
  if (path.startsWith("http")) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
