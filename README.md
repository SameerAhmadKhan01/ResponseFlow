# Weather & News — Silent Crisis WebApp

A production-ready React + Tailwind CSS PWA that looks like an ordinary **Weather & News dashboard** while hiding a full silent-emergency alert system behind a secret trigger.

---

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5173** — you will see the weather dashboard.

---

## Secret Trigger

| Step | Action |
|------|--------|
| 1 | **Long-press** the ☁ weather icon (top-left) for **3 seconds** |
| 2 | A blue SVG ring appears around the icon while pressing |
| 3 | Release — `SensorController` mounts and sensors activate |
| 4 | Show a **Closed Fist** ✊ to the webcam **or** shout loudly near the mic |
| 5 | The emergency protocol fires silently |
| 6 | A toast "✓ Weather data updated successfully" appears |

---

## MediaPipe CDN Setup

MediaPipe is loaded directly in `index.html` via the jsDelivr CDN:

```html
<script type="module">
  import { GestureRecognizer, FilesetResolver }
    from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/+esm";
  window.__mpLoaders = { GestureRecognizer, FilesetResolver };
</script>
```

The WASM runtime is fetched lazily at:
```
https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm
```

> **Requires a secure context** — HTTPS in production, or `localhost` in dev (Vite satisfies this automatically).

---

## Hooking Up a Real Backend

1. Create a `.env` file at the project root:
   ```env
   VITE_ALERT_ENDPOINT=https://your-server.com/api/silent-alert
   ```
2. Your endpoint will receive a JSON POST:
   ```json
   {
     "timestamp": "2026-03-28T00:00:00.000Z",
     "coords": { "lat": 37.77, "lon": -122.41 },
     "audioBlob_base64": "<base64-encoded webm>",
     "userAgent": "Mozilla/5.0 ..."
   }
   ```
3. In production, decode `audioBlob_base64` → binary, store securely.

---

## PWA

```bash
npm run build
```

Service worker + `manifest.json` auto-generated via `vite-plugin-pwa`. Add icons to `public/icons/` (192×192 and 512×512 PNGs).

---

## Architecture

```
src/
├── context/
│   └── AppContext.jsx          # useReducer global state
├── hooks/
│   └── useLongPress.js         # 3-second long-press hook
├── components/
│   ├── WeatherDashboard.jsx    # Disguise UI
│   ├── SensorController.jsx    # MediaPipe gesture + audio shout
│   ├── EmergencyController.jsx # GPS + record + POST
│   └── Toast.jsx               # Success notification
├── App.jsx
├── main.jsx
└── index.css
```

## Configuration

| Variable / Constant | Default | Description |
|---|---|---|
| `VITE_ALERT_ENDPOINT` (.env) | `/api/silent-alert` | Backend POST URL |
| `SHOUT_THRESHOLD_DB` | `-30` dBFS | Volume level for shout detection |
| `SHOUT_SUSTAIN_MS` | `500` ms | Required sustain duration |
| `GESTURE_INTERVAL_MS` | `200` ms | MediaPipe inference rate |
