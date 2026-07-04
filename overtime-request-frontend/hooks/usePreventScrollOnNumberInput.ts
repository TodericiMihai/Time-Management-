import { useCallback } from "react";

/**
 * Prevents mouse wheel from changing the value of number inputs.
 * Usage: <input type="number" onWheel={preventScroll} ... />
 */
export function usePreventScrollOnNumberInput() {
  const preventScroll = useCallback((e: React.WheelEvent<HTMLInputElement>) => {
    (e.target as HTMLInputElement).blur();
  }, []);

  return preventScroll;
}
