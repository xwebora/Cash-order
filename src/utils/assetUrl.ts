/**
 * Resolve app-local public assets correctly on both AI Studio and GitHub Pages.
 * External URLs, data URLs, and blob URLs are left unchanged.
 */
export function assetUrl(path?: string | null): string {
  if (!path) return '';
  if (/^(?:https?:)?\/\//i.test(path) || /^(?:data:|blob:|mailto:|tel:|#)/i.test(path)) {
    return path;
  }

  const base = import.meta.env.BASE_URL || '/';
  if (path.startsWith(base)) return path;
  if (path.startsWith('/')) return `${base}${path.replace(/^\/+/, '')}`;
  return path;
}
