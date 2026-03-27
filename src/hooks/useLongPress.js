import { useRef, useCallback } from 'react';

/**
 * useLongPress
 * Returns pointer event handlers for a target element.
 * @param {Function} callback  – fires after `delay` ms of continuous press
 * @param {number}   delay     – hold duration in ms (default 3000)
 */
export function useLongPress(callback, delay = 3000) {
  const timerRef   = useRef(null);
  const activeRef  = useRef(false);

  const start = useCallback((e) => {
    // Only primary pointer (left-click / first touch)
    if (e.button !== undefined && e.button !== 0) return;
    activeRef.current = true;
    timerRef.current = setTimeout(() => {
      if (activeRef.current) {
        callback();
      }
    }, delay);
  }, [callback, delay]);

  const cancel = useCallback(() => {
    activeRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    onPointerDown: start,
    onPointerUp:   cancel,
    onPointerLeave: cancel,
    onContextMenu: (e) => e.preventDefault(), // suppress right-click menu on mobile hold
  };
}
