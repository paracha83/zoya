import { useCallback, useEffect, useRef, useState } from 'react';

export type DetectedGestureKey = 'open_palm' | 'thumbs_up' | 'swipe_left' | 'swipe_right' | null;

export interface HandLandmarkPoint {
  x: number;
  y: number;
}

export function useGestures(enabled: boolean, onGesture?: (gesture: DetectedGestureKey) => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [cameraActive, setCameraActive] = useState(false);
  const [lastGesture, setLastGesture] = useState<DetectedGestureKey>(null);
  const [landmarks, setLandmarks] = useState<HandLandmarkPoint[]>([]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const requestCamera = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setPermissionState('denied');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setPermissionState('granted');
      setCameraActive(true);
    } catch {
      setPermissionState('denied');
      setCameraActive(false);
    }
  }, []);

  // Local-only optical motion sampling (never uploads or persists frames)
  useEffect(() => {
    if (!enabled || !cameraActive) return;

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let prevData: Uint8ClampedArray | null = null;
    let prevCenterX = 32;
    let cooldownUntil = 0;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || !ctx || video.readyState < 2) return;
      ctx.drawImage(video, 0, 0, 64, 48);
      const frame = ctx.getImageData(0, 0, 64, 48).data;

      if (prevData) {
        let motionSum = 0;
        let weightedX = 0;
        let weightedY = 0;

        for (let y = 0; y < 48; y += 2) {
          for (let x = 0; x < 64; x += 2) {
            const idx = (y * 64 + x) * 4;
            const diff =
              Math.abs(frame[idx] - prevData[idx]) +
              Math.abs(frame[idx + 1] - prevData[idx + 1]) +
              Math.abs(frame[idx + 2] - prevData[idx + 2]);
            if (diff > 75) {
              motionSum += 1;
              weightedX += x;
              weightedY += y;
            }
          }
        }

        if (motionSum > 18) {
          const cx = weightedX / motionSum;
          const cy = weightedY / motionSum;
          const nx = cx / 64;
          const ny = cy / 48;
          setLandmarks([
            { x: nx, y: ny },
            { x: Math.max(0.1, nx - 0.08), y: Math.max(0.1, ny - 0.1) },
            { x: nx, y: Math.max(0.08, ny - 0.14) },
            { x: Math.min(0.9, nx + 0.08), y: Math.max(0.1, ny - 0.1) },
            { x: nx, y: Math.min(0.92, ny + 0.12) },
          ]);

          const now = Date.now();
          if (now > cooldownUntil) {
            const dx = cx - prevCenterX;
            let detected: DetectedGestureKey = null;
            if (dx > 9) detected = 'swipe_right';
            else if (dx < -9) detected = 'swipe_left';
            else if (motionSum > 95) detected = 'open_palm';

            if (detected) {
              setLastGesture(detected);
              onGesture?.(detected);
              cooldownUntil = now + 1200;
            }
          }
          prevCenterX = cx;
        }
      }
      prevData = new Uint8ClampedArray(frame);
    }, 180);

    return () => {
      window.clearInterval(timer);
    };
  }, [enabled, cameraActive, onGesture]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const simulateGesture = useCallback(
    (gesture: DetectedGestureKey) => {
      setLastGesture(gesture);
      setLandmarks([
        { x: 0.5, y: 0.54 },
        { x: 0.42, y: 0.4 },
        { x: 0.5, y: 0.34 },
        { x: 0.58, y: 0.41 },
        { x: 0.5, y: 0.68 },
      ]);
      onGesture?.(gesture);
    },
    [onGesture]
  );

  return {
    videoRef,
    permissionState,
    cameraActive,
    lastGesture,
    landmarks,
    requestCamera,
    stopCamera,
    simulateGesture,
  };
}
