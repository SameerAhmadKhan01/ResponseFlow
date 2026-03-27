import React, { createContext, useContext, useReducer } from 'react';

// ─── State Shape ─────────────────────────────────────────────────────────────
const initialState = {
  mode: 'weather',          // 'weather' | 'silent'
  alertStatus: 'idle',      // 'idle' | 'capturing' | 'sent'
  coords: null,             // { lat, lon }
  toast: { visible: false, message: '' },
};

// ─── Action Types ─────────────────────────────────────────────────────────────
export const ACTIONS = {
  ENTER_SILENT_MODE: 'ENTER_SILENT_MODE',
  EXIT_SILENT_MODE:  'EXIT_SILENT_MODE',
  ALERT_TRIGGERED: 'ALERT_TRIGGERED',
  ALERT_SENT: 'ALERT_SENT',
  STOP_RECORDING: 'STOP_RECORDING',
  SET_COORDS: 'SET_COORDS',
  SHOW_TOAST:        'SHOW_TOAST',
  DISMISS_TOAST:     'DISMISS_TOAST',
};

// ─── Reducer ──────────────────────────────────────────────────────────────────
function appReducer(state, action) {
  switch (action.type) {
    case ACTIONS.ENTER_SILENT_MODE:
      console.info('[SILENT MODE ENTERED]');
      return { ...state, mode: 'silent' };

    case ACTIONS.EXIT_SILENT_MODE:
      return { ...state, mode: 'weather', alertStatus: 'idle' };

    case ACTIONS.ALERT_TRIGGERED:
      if (state.alertStatus !== 'idle') return state; // debounce
      console.info('[ALERT TRIGGERED] source:', action.payload?.source);
      return { ...state, alertStatus: 'capturing' };

    case ACTIONS.SET_COORDS:
      return { ...state, coords: action.payload };

    case ACTIONS.ALERT_SENT:
      return { ...state, alertStatus: 'idle', isStopping: false };

    case ACTIONS.STOP_RECORDING:
      return { ...state, isStopping: true };

    case ACTIONS.SHOW_TOAST:
      return { ...state, toast: { visible: true, message: action.payload } };

    case ACTIONS.DISMISS_TOAST:
      return { ...state, toast: { visible: false, message: '' } };

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
