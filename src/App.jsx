import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import WeatherDashboard from './components/WeatherDashboard';
import SensorController from './components/SensorController';
import EmergencyController from './components/EmergencyController';
import Toast from './components/Toast';

/**
 * Inner app – has access to AppContext.
 * SensorController only mounts in 'silent' mode.
 * EmergencyController is always mounted (watches alertStatus).
 */
function AppInner() {
  const { state } = useApp();

  return (
    <>
      {/* ── Disguise layer – always visible ───────────────────────── */}
      <WeatherDashboard />

      {/* ── Hidden sensors – only active in silent mode ────────────── */}
      {state.mode === 'silent' && <SensorController />}

      {/* ── Emergency protocol – always listening for alertStatus ───── */}
      <EmergencyController />

      {/* ── Toast notification ──────────────────────────────────────── */}
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
