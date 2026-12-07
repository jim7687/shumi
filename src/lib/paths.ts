/** Set at build time for GitHub Pages (`/shumi`). Empty in local/dev. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function withBase(path: string): string {
  if (!path.startsWith("/")) return `${BASE_PATH}/${path}`;
  return `${BASE_PATH}${path}`;
}

/** Strip the Pages basePath from a window.location pathname. */
export function stripBase(pathname: string): string {
  if (BASE_PATH && pathname.startsWith(BASE_PATH)) {
    const rest = pathname.slice(BASE_PATH.length);
    return rest.startsWith("/") ? rest : `/${rest}` || "/";
  }
  return pathname || "/";
}

export function activityIdFromPath(pathname: string): string | null {
  const path = stripBase(pathname);
  const match = path.match(/^\/activity\/([^/]+)\/?$/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}
