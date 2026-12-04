/**
 * Zero-dependency Web Audio dark drone + eerie wind synthesizer.
 * Everything is generated locally — no samples, no network, offline-safe.
 * Returns null when Web Audio is unavailable (e.g. jsdom, very old browsers).
 */

export interface SynthHandle {
  /** Ramp the master gain to `value` over `seconds` (fade in/out). */
  setLevel: (value: number, seconds: number) => void;
  suspend: () => void;
  resume: () => void;
  dispose: () => void;
}

export function createAmbientSynth(): SynthHandle | null {
  const Ctor =
    typeof window !== 'undefined'
      ? (window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext)
      : undefined;
  if (!Ctor) return null;

  let ctx: AudioContext;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const nodes: AudioNode[] = [master];
  const timers: ReturnType<typeof setInterval>[] = [];

  try {
    // — Dark drone: two detuned low oscillators through a lowpass. —
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.5;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 220;
    lowpass.Q.value = 0.6;
    droneGain.connect(lowpass);
    lowpass.connect(master);
    nodes.push(droneGain, lowpass);

    const droneSpecs: Array<[OscillatorType, number, number]> = [
      ['sine', 55, 0.5], // A1 root
      ['triangle', 82.41, 0.18], // E2 fifth, quieter
      ['sine', 110.3, 0.08], // detuned shimmer
    ];
    for (const [type, freq, gainValue] of droneSpecs) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gainValue;
      osc.connect(g);
      g.connect(droneGain);
      osc.start();
      nodes.push(osc, g);
    }

    // Slow breathing LFO on the lowpass — the drone never sits still.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 70;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);
    lfo.start();
    nodes.push(lfo, lfoGain);

    // — Eerie wind: looped noise buffer through a wandering bandpass. —
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 480;
    bandpass.Q.value = 1.4;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.14;
    noise.connect(bandpass);
    bandpass.connect(windGain);
    windGain.connect(master);
    noise.start();
    nodes.push(noise, bandpass, windGain);

    // Wander the wind band slowly between haunted whistles.
    const wander = setInterval(() => {
      try {
        const t = ctx.currentTime;
        bandpass.frequency.setTargetAtTime(320 + Math.random() * 620, t, 1.6);
        windGain.gain.setTargetAtTime(0.07 + Math.random() * 0.13, t, 1.6);
      } catch {
        /* context closed — interval cleared on dispose */
      }
    }, 3400);
    timers.push(wander);
  } catch {
    try {
      void ctx.close();
    } catch {
      /* already closed */
    }
    return null;
  }

  return {
    setLevel(value: number, seconds: number) {
      try {
        master.gain.setTargetAtTime(
          Math.max(0, value),
          ctx.currentTime,
          Math.max(0.05, seconds / 3)
        );
      } catch {
        /* noop */
      }
    },
    suspend() {
      void ctx.suspend().catch(() => undefined);
    },
    resume() {
      void ctx.resume().catch(() => undefined);
    },
    dispose() {
      for (const timer of timers) clearInterval(timer);
      try {
        for (const node of nodes) node.disconnect();
      } catch {
        /* noop */
      }
      void ctx.close().catch(() => undefined);
    },
  };
}
