import React, { useEffect } from 'react';
import { useApp, ACTIONS } from '../context/AppContext';

/**
 * Toast
 * Floating notification, bottom-right.
 * Auto-dismisses after 3 s.
 * Styled like a routine app notification – no crisis language.
 */
export default function Toast() {
  const { state, dispatch } = useApp();
  const { visible, message } = state.toast;

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      dispatch({ type: ACTIONS.DISMISS_TOAST });
    }, 3500);
    return () => clearTimeout(timer);
  }, [visible, dispatch]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="
        fixed bottom-6 right-6 z-50
        glass-card
        flex items-center gap-3
        px-5 py-3
        text-sm text-white
        shadow-xl shadow-black/40
        animate-slide-up
      "
      style={{ maxWidth: 320 }}
    >
      {/* Subtle green dot */}
      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
      <span>{message}</span>
    </div>
  );
}
