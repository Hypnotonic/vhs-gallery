import { DeviceError } from "@/utils/device";
import { isPrivate, loginPath } from "@/utils/routes";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Orval picks this name up as the error type of the generated hooks. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type ErrorType<Body> = ApiError;

/** Used by every generated request; `/api` is forwarded to the server. */
export async function fetcher<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${url}`, init);
  const text = await response.text();
  if (response.status === 401 && isPrivate(globalThis.location?.pathname)) {
    // The session is over. A full reload also clears what is in memory.
    location.replace(loginPath(location.pathname + location.search));
  }
  if (!response.ok) {
    throw new ApiError(response.status, errorMessage(text, response.status));
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

/** In an API error `message` is a string or a list. */
function errorMessage(text: string, status: number): string {
  try {
    const { message } = JSON.parse(text) as { message?: string | string[] };
    if (message?.length) return [message].flat().join("\n");
  } catch {
    // Not from the API, for example a proxy error page.
  }
  return `Server error (${status})`;
}

/** Not worth an error page: the way to the login page has already begun. */
export const isLoggedOut = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

/** What to tell the person about a failed request. */
export function explain(error: unknown): string {
  if (error instanceof DeviceError) return error.message;
  if (!(error instanceof ApiError)) {
    return "Can’t reach the server. Check your connection and try again.";
  }
  return error.status < 500
    ? error.message
    : "Something went wrong on our side. Try again in a minute.";
}
