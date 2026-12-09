"use client";

export const SOUND_STORAGE_KEY = "kagaz:sound";

export type SoundEffectKind =
  | "penHover"
  | "penClick"
  | "pop"
  | "ding"
  | "stamp"
  | "bingoCross"
  | "bingoLine"
  | "bingoDouble"
  | "bombTick"
  | "bombDefuse"
  | "bombExplode"
  | "hit"
  | "miss"
  | "victoryChord"
  | "win";

let sharedAudioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastHoverAt = 0;

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.35);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    startAt: number;
    duration: number;
    freqStart: number;
    freqEnd?: number;
    type?: OscillatorType;
    gainPeak?: number;
  },
) {
  const {
    startAt,
    duration,
    freqStart,
    freqEnd = freqStart,
    type = "triangle",
    gainPeak = 0.08,
  } = options;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startAt);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      startAt + duration,
    );
  }

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + Math.min(0.014, duration * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

function scheduleNoiseSweep(
  ctx: AudioContext,
  options: {
    startAt: number;
    duration: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd: number;
    q?: number;
    gainPeak?: number;
  },
) {
  const {
    startAt,
    duration,
    filterType,
    freqStart,
    freqEnd,
    q = 2.2,
    gainPeak = 0.07,
  } = options;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freqStart, startAt);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(40, freqEnd),
    startAt + duration,
  );

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(startAt);
  src.stop(startAt + duration + 0.02);
}

/**
 * Procedural Web Audio API synthesizer for Kagaz tabletop interactions.
 * Requires no external audio files and honors the navbar sound toggle.
 */
export function playSound(effect: SoundEffectKind, force = false): void {
  if (typeof window === "undefined") return;
  if (!force && !isSoundEnabled()) return;

  if (effect === "penHover") {
    const nowMs = Date.now();
    if (nowMs - lastHoverAt < 65) return;
    lastHoverAt = nowMs;
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (effect) {
      case "penHover": {
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.022,
          freqStart: 980,
          freqEnd: 680,
          type: "sine",
          gainPeak: 0.018,
        });
        break;
      }

      case "penClick":
      case "pop": {
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.055,
          freqStart: 500,
          freqEnd: 740,
          type: "triangle",
          gainPeak: 0.065,
        });
        break;
      }

      case "ding": {
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.08,
          freqStart: 587.33,
          type: "triangle",
          gainPeak: 0.075,
        });
        scheduleTone(ctx, {
          startAt: now + 0.06,
          duration: 0.14,
          freqStart: 880,
          type: "triangle",
          gainPeak: 0.075,
        });
        break;
      }

      case "stamp": {
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.07,
          freqStart: 240,
          freqEnd: 115,
          type: "sine",
          gainPeak: 0.09,
        });
        scheduleTone(ctx, {
          startAt: now + 0.02,
          duration: 0.045,
          freqStart: 920,
          freqEnd: 1140,
          type: "triangle",
          gainPeak: 0.05,
        });
        break;
      }

      case "bingoCross": {
        scheduleNoiseSweep(ctx, {
          startAt: now,
          duration: 0.09,
          filterType: "bandpass",
          freqStart: 1200,
          freqEnd: 2700,
          q: 1.8,
          gainPeak: 0.085,
        });
        scheduleTone(ctx, {
          startAt: now + 0.01,
          duration: 0.06,
          freqStart: 220,
          freqEnd: 340,
          type: "triangle",
          gainPeak: 0.055,
        });
        break;
      }

      case "bingoLine": {
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          scheduleTone(ctx, {
            startAt: now + idx * 0.065,
            duration: 0.14,
            freqStart: freq,
            type: "triangle",
            gainPeak: 0.085,
          });
        });
        break;
      }

      case "bingoDouble": {
        const notes = [587.33, 783.99, 987.77, 1174.66];
        notes.forEach((freq, idx) => {
          scheduleTone(ctx, {
            startAt: now + idx * 0.055,
            duration: 0.18,
            freqStart: freq,
            type: "sine",
            gainPeak: 0.09,
          });
        });
        break;
      }

      case "bombTick": {
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.028,
          freqStart: 1180,
          freqEnd: 820,
          type: "square",
          gainPeak: 0.028,
        });
        break;
      }

      case "bombDefuse": {
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.075,
          freqStart: 420,
          freqEnd: 880,
          type: "triangle",
          gainPeak: 0.075,
        });
        scheduleTone(ctx, {
          startAt: now + 0.055,
          duration: 0.12,
          freqStart: 1046.5,
          type: "sine",
          gainPeak: 0.065,
        });
        break;
      }

      case "bombExplode": {
        scheduleNoiseSweep(ctx, {
          startAt: now,
          duration: 0.26,
          filterType: "lowpass",
          freqStart: 900,
          freqEnd: 110,
          q: 1.2,
          gainPeak: 0.13,
        });
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.24,
          freqStart: 155,
          freqEnd: 44,
          type: "sawtooth",
          gainPeak: 0.09,
        });
        break;
      }

      case "hit": {
        scheduleNoiseSweep(ctx, {
          startAt: now,
          duration: 0.14,
          filterType: "lowpass",
          freqStart: 1400,
          freqEnd: 240,
          gainPeak: 0.09,
        });
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.12,
          freqStart: 220,
          freqEnd: 95,
          type: "triangle",
          gainPeak: 0.09,
        });
        break;
      }

      case "miss": {
        scheduleNoiseSweep(ctx, {
          startAt: now,
          duration: 0.11,
          filterType: "bandpass",
          freqStart: 700,
          freqEnd: 320,
          gainPeak: 0.045,
        });
        scheduleTone(ctx, {
          startAt: now,
          duration: 0.08,
          freqStart: 360,
          freqEnd: 250,
          type: "sine",
          gainPeak: 0.04,
        });
        break;
      }

      case "victoryChord":
      case "win": {
        const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
        chord.forEach((freq, idx) => {
          scheduleTone(ctx, {
            startAt: now + idx * 0.065,
            duration: 0.42,
            freqStart: freq,
            type: idx % 2 === 0 ? "triangle" : "sine",
            gainPeak: 0.075,
          });
        });
        break;
      }
    }
  } catch {
    // Ignore Web Audio blocks when browser has not unlocked audio yet
  }
}
