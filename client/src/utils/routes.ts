/** Pages that only make sense after logging in; `proxy.ts` has the same list. */
const PRIVATE = /^\/(shelf|timeline|account|admin)(?=[/?]|$)/;

export const isPrivate = (path: string) => PRIVATE.test(path);

/** The login page that leads back to where the person was going. */
export const loginPath = (from: string) =>
  isPrivate(from) && from !== "/shelf"
    ? `/login?next=${encodeURIComponent(from)}`
    : "/login";

/** Where to go after logging in. Only our own pages, never another site. */
export function pathAfterLogin(search: string) {
  const next = new URLSearchParams(search).get("next") ?? "";
  return isPrivate(next) ? next : "/shelf";
}

/** An address with the parameters that have a value. */
export function withParams(
  path: string,
  params: Record<string, string | undefined>,
) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, value);
  }
  return query.size ? `${path}?${query}` : path;
}
