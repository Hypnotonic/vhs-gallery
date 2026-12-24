import { useEffectEvent, useLayoutEffect } from "react";

/**
 * Next.js keeps the last pages alive and only hides them. Calls back when the
 * page is hidden or removed, to close what should not wait for a return.
 */
export function useOnHide(callback: () => void) {
  const onHide = useEffectEvent(callback);
  useLayoutEffect(() => () => onHide(), []);
}
