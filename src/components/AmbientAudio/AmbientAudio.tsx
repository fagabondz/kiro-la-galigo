import { useCallback, useEffect, useRef } from 'react';
import { createAmbientSynth } from './synth';
import type { SynthHandle } from './synth';

const TRACK_SRC = '/audio/mystic-ambient.mp3';
const TARGET_VOLUME = 0.42;
const FADE_MS = 1800;

/**
 * Headless ambient horror audio controller — no visible UI.
 * Attempts to autoplay /audio/mystic-ambient.mp3 on load (looped, fading
 * in); when the file is missing or autoplay is blocked, the Web Audio
 * drone/wind synth sustains the atmosphere and the very first pointer,
 * touch, or key interaction anywhere starts playback seamlessly.
 */
export default function AmbientAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<SynthHandle | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef(false);
  const sourceRef = useRef<'file' | 'synth' | 'idle'>('idle');

  const stopFade = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const startSynth = useCallback(() => {
    if (!synthRef.current) synthRef.current = createAmbientSynth();
    const synth = synthRef.current;
    if (!synth) return;
    synth.resume();
    synth.setLevel(0.14, FADE_MS / 1000);
    startedRef.current = true;
    sourceRef.current = 'synth';
  }, []);

  const startFile = useCallback(async (): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio) return false;
    try {
      audio.loop = true;
      audio.volume = 0;
      const result = audio.play() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') await result;
    } catch {
      return false;
    }
    stopFade();
    const steps = 18;
    let step = 0;
    fadeTimerRef.current = setInterval(() => {
      step += 1;
      const audioEl = audioRef.current;
      if (!audioEl) return;
      audioEl.volume = Math.min(TARGET_VOLUME, (TARGET_VOLUME * step) / steps);
      if (step >= steps) stopFade();
    }, FADE_MS / steps);
    startedRef.current = true;
    sourceRef.current = 'file';
    return true;
  }, [stopFade]);

  const attemptStart = useCallback(async () => {
    if (startedRef.current) return;
    const ok = await startFile();
    if (!ok) startSynth();
  }, [startFile, startSynth]);

  // Autoplay attempt on mount.
  useEffect(() => {
    void attemptStart();
  }, [attemptStart]);

  // One-time first-interaction unlock when autoplay is blocked.
  useEffect(() => {
    const unlock = () => {
      void attemptStart();
    };
    const options: AddEventListenerOptions = { once: true };
    window.addEventListener('pointerdown', unlock, options);
    window.addEventListener('touchstart', unlock, options);
    window.addEventListener('keydown', unlock, options);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [attemptStart]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      stopFade();
      synthRef.current?.dispose();
      synthRef.current = null;
      audioRef.current?.pause();
    };
  }, [stopFade]);

  const handleError = useCallback(() => {
    // Custom track missing/unreadable — synth sustains the atmosphere.
    startedRef.current = false;
    startSynth();
  }, [startSynth]);

  return (
    <audio
      ref={audioRef}
      src={TRACK_SRC}
      loop
      preload="auto"
      aria-hidden="true"
      data-testid="ambient-audio"
      onError={handleError}
    />
  );
}
