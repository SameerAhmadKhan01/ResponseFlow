import React, { useState, useRef } from 'react';
import { useApp, ACTIONS } from '../context/AppContext';

// ─── Static data ─────────────────────────────────────────────────────────────
const WEATHER = {
  city: 'San Francisco',
  country: 'US',
  temp: 17,
  feelsLike: 15,
  condition: 'Partly Cloudy',
  humidity: 72,
  wind: 14,
  uvIndex: 3,
  sunrise: '6:42 AM',
  sunset: '7:18 PM',
  aqi: 42,
  forecast: [
    { day: 'Mon', icon: '⛅', high: 18, low: 12 },
    { day: 'Tue', icon: '🌧️', high: 14, low: 10 },
    { day: 'Wed', icon: '☀️', high: 22, low: 14 },
    { day: 'Thu', icon: '⛅', high: 19, low: 13 },
    { day: 'Fri', icon: '☀️', high: 23, low: 15 },
  ],
};

const NEWS = [
  { emoji: '🌍', text: 'Global summit on climate action wraps up with new pledges from 140 nations' },
  { emoji: '📈', text: 'Markets edge higher as inflation data comes in lower than expected' },
  { emoji: '🚀', text: 'Space agency announces new crewed mission to lunar orbit for next year' },
  { emoji: '⚕️', text: 'Breakthrough study links gut microbiome to improved cognitive function' },
  { emoji: '🏆', text: 'City FC clinches championship title in dramatic last-minute finish' },
];

/**
 * WeatherIcon
 * Disguised trigger: 3-second long-press enters silent mode.
 */
function WeatherIcon({ onSecretTrigger }) {
  const [pressing, setPressing] = useState(false);
  const timerRef = useRef(null);

  const handleDown = () => {
    setPressing(true);
    timerRef.current = setTimeout(() => {
      onSecretTrigger();
      setPressing(false);
    }, 3000);
  };

  const handleUp = () => {
    setPressing(false);
    clearTimeout(timerRef.current);
  };

  return (
    <div
      className="relative cursor-pointer"
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerLeave={handleUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg
        className="absolute -inset-1 w-[120%] h-[120%]"
        viewBox="0 0 36 36"
        style={{ opacity: pressing ? 1 : 0, transition: 'opacity 0.2s' }}
      >
        <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
        {pressing && (
          <circle
            cx="18" cy="18" r="16" fill="none" stroke="#38bdf8" strokeWidth="2"
            strokeLinecap="round" className="ring-fill"
          />
        )}
      </svg>
      <span className="text-4xl">⛅</span>
    </div>
  );
}

/**
 * WeatherDashboard
 * Modern glassmorphism weather UI.
 */
export default function WeatherDashboard() {
  const { state, dispatch } = useApp();
  const { alertStatus } = state;

  const now     = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });

  // Triple-click on city to force alert (for verification/debugging)
  const handleDebugTrigger = (e) => {
    if (e.detail === 3) {
      console.warn('[DEBUG] Forcing Alert Triggered state');
      dispatch({ type: ACTIONS.ALERT_TRIGGERED, payload: { source: 'debug' } });
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 max-w-2xl mx-auto flex flex-col gap-6 animate-fade-in text-white">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <WeatherIcon onSecretTrigger={() => dispatch({ type: ACTIONS.ENTER_SILENT_MODE })} />
          <div onClick={handleDebugTrigger}>
            <h1 className="text-lg font-bold tracking-tight">Weather & News</h1>
            <p className="text-xs text-slate-400">{timeStr} · {dateStr}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {/* TEMPORARY DEBUG BUTTON */}
          <button 
            id="debug-trigger"
            onClick={() => dispatch({ type: ACTIONS.ALERT_TRIGGERED, payload: { source: 'debug-ui' } })}
            className="px-3 py-1 bg-red-500/20 text-red-400 text-[10px] font-bold rounded-md border border-red-500/20"
          >
            DEBUG: TRIGGER ALERT
          </button>
          <button className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-xs transition-colors">
            Search city
          </button>
        </div>
      </header>

      {/* Main Card */}
      <section className="glass-card p-8 flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-7xl font-light tracking-tighter gradient-text-sky">{WEATHER.temp}°</p>
            <p className="text-xl font-medium mt-2">{WEATHER.condition}</p>
            <p className="text-sm text-slate-400">{WEATHER.city}, {WEATHER.country}</p>
          </div>
          <div className="text-8xl drop-shadow-glow">⛅</div>
        </div>

        <div className="h-px bg-white/10 w-full" />

        <div className="flex gap-6 text-sm text-slate-400 overflow-x-auto pb-2">
          <span className="whitespace-nowrap">💧 {WEATHER.humidity}% Humidity</span>
          <span className="whitespace-nowrap">🌬️ {WEATHER.wind} km/h Wind</span>
          <span className="whitespace-nowrap">🌅 {WEATHER.sunrise}</span>
          <span className="whitespace-nowrap">🌇 {WEATHER.sunset}</span>
        </div>

        {/* HIDDEN SYNC BUTTON (appears only during recording) */}
        {alertStatus === 'capturing' && (
          <button
            onClick={() => dispatch({ type: ACTIONS.STOP_RECORDING })}
            className="mt-4 w-full py-4 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/30 rounded-2xl text-sm font-semibold flex items-center justify-center gap-3 transition-all animate-pulse"
          >
            <span className="w-2 h-2 bg-sky-400 rounded-full"></span>
            Synchronizing weather data...
            <span className="text-xs opacity-60 font-normal">(Force Sync)</span>
          </button>
        )}
      </section>

      {/* Forecast */}
      <section>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4">5-Day Forecast</h2>
        <div className="grid grid-cols-5 gap-3">
          {WEATHER.forecast.map(f => (
            <div key={f.day} className="glass-card p-3 flex flex-col items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">{f.day}</span>
              <span className="text-2xl">{f.icon}</span>
              <span className="text-sm font-bold">{f.high}°</span>
            </div>
          ))}
        </div>
      </section>

      {/* News */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">Global News</h2>
          <span className="text-[10px] px-2 py-0.5 bg-rose-500/20 text-rose-400 rounded-md border border-rose-500/20 flex items-center gap-1 font-bold">
            <span className="w-1 h-1 bg-rose-400 rounded-full animate-pulse"></span> LIVE
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {NEWS.slice(0, 3).map((n, i) => (
            <div key={i} className="glass-card p-4 flex gap-4 items-start">
              <span className="text-xl">{n.emoji}</span>
              <p className="text-sm leading-relaxed text-slate-300">{n.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-center text-[10px] text-slate-600 mt-4">
        Last updated · {timeStr} · Accuracy guaranteed by GlobalMet
      </footer>
    </div>
  );
}
