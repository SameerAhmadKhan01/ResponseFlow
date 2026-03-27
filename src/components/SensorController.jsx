import React, { useEffect, useRef, useCallback } from 'react';
import { useApp, ACTIONS } from '../context/AppContext';

// ─── Constants ────────────────────────────────────────────────────────────────
const SHOUT_THRESHOLD_DB = -30;   // dBFS above which we consider it a "shout"
const SHOUT_SUSTAIN_MS   = 500;   // must sustain for this long to trigger
const GESTURE_MODEL_URL  =
  'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';
const GESTURE_INTERVAL_MS = 200;  // inference every 200 ms

/**
 * Convert a raw Float32 RMS reading to dBFS.
 */
function rmsToDb(rms) {
  return rms === 0 ? -Infinity : 20 * Math.log10(rms);
}

/**
 * SensorController
 * Mounts invisibly. Only active when mode === 'silent'.
 * Starts two detection pipelines:
 *   1. MediaPipe Gesture Recognizer (Closed_Fist → TRIGGER_ALERT)
 *   2. Audio-volume monitor (shout → TRIGGER_ALERT)
 */
export default function SensorController() {
  const { state, dispatch } = useApp();
  const { mode, alertStatus } = state;

  // — shared refs for cleanup
  const streamRef       = useRef(null);  // shared camera stream
  const audioStreamRef  = useRef(null);  // mic stream
  const videoRef        = useRef(null);  // offscreen video element
  const gestureLoopRef  = useRef(null);  // rAF id
  const audioCtxRef     = useRef(null);
  const shoutTimerRef   = useRef(null);
  const recognizerRef   = useRef(null);

  const trigger = useCallback((source) => {
    dispatch({ type: ACTIONS.ALERT_TRIGGERED, payload: { source } });
  }, [dispatch]);

  // ──────────────────────────────────────────────────────────────────────────
  // Gesture pipeline
  // ──────────────────────────────────────────────────────────────────────────
  const startGesturePipeline = useCallback(async () => {
    try {
      const loaders = window.__mpLoaders;
      if (!loaders) {
        console.warn('[SENSOR] MediaPipe CDN not loaded yet, retrying in 2 s…');
        setTimeout(startGesturePipeline, 2000);
        return;
      }
      const { GestureRecognizer, FilesetResolver } = loaders;

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm'
      );

      recognizerRef.current = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: GESTURE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      });

      console.info('[SENSOR] GestureRecognizer ready');

      // Acquire camera
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 320, height: 240 },
      });
      streamRef.current = stream;

      // Attach to offscreen video
      const video = document.createElement('video');
      video.srcObject = stream;
      video.playsInline = true;
      video.muted = true;
      await video.play();
      videoRef.current = video;

      // Inference loop
      let lastTs = -1;
      const loop = () => {
        gestureLoopRef.current = setTimeout(() => {
          if (!recognizerRef.current || !videoRef.current) return;
          const now = performance.now();
          if (now - lastTs >= GESTURE_INTERVAL_MS) {
            lastTs = now;
            const result = recognizerRef.current.recognizeForVideo(videoRef.current, now);
            if (result?.gestures?.length) {
              const topGesture = result.gestures[0][0]?.categoryName;
              if (topGesture === 'Closed_Fist') {
                console.info('[SENSOR] Closed fist detected!');
                trigger('gesture');
                return; // don't re-schedule once triggered
              }
            }
          }
          loop();
        }, GESTURE_INTERVAL_MS);
      };
      loop();
    } catch (err) {
      console.error('[SENSOR] Gesture pipeline error:', err);
    }
  }, [trigger]);

  // ──────────────────────────────────────────────────────────────────────────
  // Audio volume pipeline
  // ──────────────────────────────────────────────────────────────────────────
  const startAudioPipeline = useCallback(async () => {
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      audioStreamRef.current = micStream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      const source   = ctx.createMediaStreamSource(micStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      let shoutStart = null;

      const poll = () => {
        if (!audioCtxRef.current) return;
        analyser.getFloatTimeDomainData(buffer);

        // RMS
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) sum += buffer[i] ** 2;
        const rms = Math.sqrt(sum / buffer.length);
        const db  = rmsToDb(rms);

        if (db > SHOUT_THRESHOLD_DB) {
          if (!shoutStart) shoutStart = Date.now();
          else if (Date.now() - shoutStart >= SHOUT_SUSTAIN_MS) {
            console.info('[SENSOR] Shout detected! dB:', db.toFixed(1));
            trigger('audio');
            stopAudio();
            return;
          }
        } else {
          shoutStart = null;
        }

        shoutTimerRef.current = setTimeout(poll, 50);
      };
      poll();
    } catch (err) {
      console.error('[SENSOR] Audio pipeline error:', err);
    }
  }, [trigger]);

  const stopAudio = () => {
    if (shoutTimerRef.current) clearTimeout(shoutTimerRef.current);
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null; }
    audioStreamRef.current?.getTracks().forEach(t => t.stop());
    audioStreamRef.current = null;
  };

  const stopGesture = () => {
    if (gestureLoopRef.current) clearTimeout(gestureLoopRef.current);
    recognizerRef.current?.close?.();
    recognizerRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    videoRef.current = null;
  };

  // ──────────────────────────────────────────────────────────────────────────
  // Lifecycle: mount when silent mode, unmount on exit or after alert fires
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (mode !== 'silent') return;
    if (alertStatus !== 'idle') return; // already triggered, sensors no longer needed

    console.info('[SENSOR] Starting sensor pipelines…');
    startGesturePipeline();
    startAudioPipeline();

    return () => {
      console.info('[SENSOR] Stopping sensor pipelines…');
      stopGesture();
      stopAudio();
    };
  }, [mode, alertStatus, startGesturePipeline, startAudioPipeline]);

  // This component renders nothing visible
  return null;
}
