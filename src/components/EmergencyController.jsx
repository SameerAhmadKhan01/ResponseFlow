import { useEffect, useRef } from 'react';
import { useApp, ACTIONS } from '../context/AppContext';

const BACKEND_ENDPOINT = import.meta.env.VITE_ALERT_ENDPOINT || '/api/silent-alert';

/**
 * EmergencyController
 * Pure logic component – no UI rendered.
 * Watches for alertStatus === 'capturing' and runs the full emergency protocol:
 *   1. Capture GPS
 *   2. Record exactly 5 seconds of audio
 *   3. POST to backend
 *   4. Show disguised toast
 */
export default function EmergencyController() {
  const { state, dispatch } = useApp();
  const { alertStatus, isStopping } = state;
  const runningRef = useRef(false);
  const recorderRef = useRef(null);

  // Manual stop listener
  useEffect(() => {
    if (isStopping && recorderRef.current && recorderRef.current.state === 'recording') {
      console.info('[EMERGENCY] Manual stop triggered.');
      recorderRef.current.stop();
    }
  }, [isStopping]);

  useEffect(() => {
    if (alertStatus !== 'capturing') return;
    if (runningRef.current) return;

    // ── Helper: Capture GPS ──────────────────────────────────────────────────
    const getGPS = () => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          console.warn('[EMERGENCY] Geolocation not available');
          return resolve(null);
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
            dispatch({ type: ACTIONS.SET_COORDS, payload: coords });
            console.info('[EMERGENCY] GPS captured:', coords);
            resolve(coords);
          },
          (err) => {
            console.warn('[EMERGENCY] GPS error:', err.message);
            resolve(null);
          },
          { timeout: 8000, enableHighAccuracy: true }
        );
      });
    };

    // ── Helper: Record Audio (Fixed 5s with manual override) ──────────────────
    const recordAudio = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recorderRef.current = recorder;
        const chunks = [];

        return new Promise((resolve) => {
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };
          recorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            recorderRef.current = null;
            const blob = new Blob(chunks, { type: 'audio/webm' });
            console.info('[EMERGENCY] Audio recorded, size:', blob.size, 'bytes');
            resolve(blob);
          };

          recorder.start();
          // Still have the 5s safety cap, but manual stop can override
          setTimeout(() => {
            if (recorder.state === 'recording') recorder.stop();
          }, 5000);
        });
      } catch (err) {
        console.warn('[EMERGENCY] Audio recording error:', err.message);
        return null;
      }
    };

    // ── Main Protocol Execution ──────────────────────────────────────────────
    const runProtocol = async () => {
      runningRef.current = true;
      console.info('[EMERGENCY] Protocol initiated (Fixed 5s mode)...');

      try {
        const [coords, audioBlob] = await Promise.all([
          getGPS(),
          recordAudio(),
        ]);

        if (!audioBlob) {
          throw new Error('No audio captured');
        }

        // ── Step 3: Base64 & Send ─────────────────────────────────────────────
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result.split(',')[1];
          const payload = {
            timestamp: new Date().toISOString(),
            coords,
            audioBlob_base64: base64Audio,
            userAgent: navigator.userAgent,
          };

          console.info('[EMERGENCY] Sending alert payload (5s recording)...');

          try {
            const response = await fetch(BACKEND_ENDPOINT, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error(`Status ${response.status}`);

            console.info('[EMERGENCY] Alert sent successfully.');
            dispatch({ type: ACTIONS.ALERT_SENT });
            dispatch({
              type: ACTIONS.SHOW_TOAST,
              payload: '✓ Weather data updated successfully',
            });
          } catch (err) {
            console.error('[EMERGENCY] FAILED TO SEND ALERT:', err.message);
            dispatch({
              type: ACTIONS.SHOW_TOAST,
              payload: '⚠ Weather refresh delayed (network)',
            });
          } finally {
            runningRef.current = false;
          }
        };
      } catch (err) {
        console.error('[EMERGENCY] Fatal Error:', err.message);
        runningRef.current = false;
      }
    };

    runProtocol();
  }, [alertStatus, dispatch]);

  return null;
}
