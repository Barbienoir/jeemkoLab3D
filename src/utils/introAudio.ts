/**
 * Configuration audio de l'introduction Jeemko Lab.
 *
 * Par défaut, `customAudioSrc` vaut `null` afin de ne jamais référencer un fichier
 * inexistant. Une musique instrumentale douce est alors générée localement via
 * Web Audio API (aucune voix off, aucun dialogue, aucun service externe).
 *
 * Pour utiliser votre propre fichier audio instrumental (MP3 / OGG / WAV) :
 * 1. Placez le fichier dans `public/audio/jeemko-intro.mp3`
 * 2. Remplacez `null` ci-dessous par `'/audio/jeemko-intro.mp3'`
 */
export const INTRO_AUDIO_CONFIG: {
  customAudioSrc: string | null;
  volume: number;
} = {
  customAudioSrc: null,
  volume: 0.34,
};

export interface InstrumentalPlayer {
  start: (elapsedSec?: number) => Promise<boolean>;
  stop: (fadeMs?: number) => void;
  isPlaying: () => boolean;
}

/**
 * Crée un lecteur instrumental léger et autonome :
 * - Si `INTRO_AUDIO_CONFIG.customAudioSrc` est renseigné, lit le fichier local.
 * - Sinon, synthétise en direct une nappe électronique douce et inspirante
 *   (progression Fmaj7 -> G6 -> Em7 -> Am7) avec une légère montée pendant la
 *   phase de fabrication (3s–11s) et une conclusion apaisante (11s–15s).
 */
export function createInstrumentalPlayer(): InstrumentalPlayer {
  let audioEl: HTMLAudioElement | null = null;
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let seqTimer: number | null = null;
  let active = false;

  const cleanupSynth = () => {
    if (seqTimer !== null) {
      window.clearInterval(seqTimer);
      seqTimer = null;
    }
    if (ctx) {
      const c = ctx;
      ctx = null;
      masterGain = null;
      c.close().catch(() => {
        // ignore close errors
      });
    }
  };

  const stop = (fadeMs = 350) => {
    active = false;

    if (audioEl) {
      const el = audioEl;
      audioEl = null;
      const startVol = el.volume;
      const steps = Math.max(1, Math.floor(fadeMs / 30));
      let i = 0;
      const fade = window.setInterval(() => {
        i += 1;
        el.volume = Math.max(0, startVol * (1 - i / steps));
        if (i >= steps) {
          window.clearInterval(fade);
          el.pause();
          el.currentTime = 0;
        }
      }, 30);
    }

    if (ctx && masterGain) {
      const now = ctx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeMs / 1000);
      } catch {
        // ignore automation errors
      }
      window.setTimeout(cleanupSynth, fadeMs + 60);
    } else {
      cleanupSynth();
    }
  };

  const startFileAudio = async (src: string, elapsedSec = 0): Promise<boolean> => {
    try {
      const el = new Audio(src);
      el.volume = INTRO_AUDIO_CONFIG.volume;
      el.loop = false;
      if (elapsedSec > 0 && elapsedSec < 14) {
        el.currentTime = elapsedSec;
      }
      await el.play();
      audioEl = el;
      active = true;
      el.onended = () => {
        active = false;
      };
      return true;
    } catch {
      return false;
    }
  };

  const startSynth = async (elapsedSec = 0): Promise<boolean> => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      const c = new AudioCtx();
      if (c.state === 'suspended') {
        await c.resume();
      }
      ctx = c;

      const master = c.createGain();
      master.gain.setValueAtTime(0.0001, c.currentTime);
      master.gain.exponentialRampToValueAtTime(INTRO_AUDIO_CONFIG.volume, c.currentTime + 0.9);
      master.connect(c.destination);
      masterGain = master;

      // Low-pass filter for warm modern studio tone
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(820, c.currentTime);
      filter.Q.setValueAtTime(0.9, c.currentTime);
      filter.connect(master);

      // Dynamic filter opening (lift during Scenes 2 & 3: fabrication + customization)
      const now = c.currentTime;
      const t2 = Math.max(0, 3 - elapsedSec);
      const t3 = Math.max(0, 7 - elapsedSec);
      const t4 = Math.max(0, 11 - elapsedSec);
      const tEnd = Math.max(0.5, 14.2 - elapsedSec);

      filter.frequency.linearRampToValueAtTime(1250, now + t2 + 1.5);
      filter.frequency.linearRampToValueAtTime(1950, now + t3 + 1.8);
      filter.frequency.linearRampToValueAtTime(980, now + t4 + 1.5);

      // Gentle concluding fade-out
      master.gain.setValueAtTime(INTRO_AUDIO_CONFIG.volume, now + Math.max(0.2, tEnd - 2.2));
      master.gain.exponentialRampToValueAtTime(0.0001, now + tEnd);

      // Chords (warm inspiring ambient electronic progression)
      const chords: number[][] = [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7 (Scene 1)
        [196.0, 246.94, 293.66, 329.63], // G6    (Scene 2)
        [164.81, 196.0, 246.94, 293.66], // Em7   (Scene 3)
        [220.0, 261.63, 329.63, 392.0],  // Am7   (Scene 4)
      ];

      const playPadChord = (freqs: number[], startOffset: number, dur: number) => {
        freqs.forEach((f, idx) => {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, now + startOffset);
          osc.detune.setValueAtTime((idx - 1.5) * 4, now + startOffset);

          g.gain.setValueAtTime(0.0001, now + startOffset);
          g.gain.linearRampToValueAtTime(0.11 / freqs.length, now + startOffset + 0.6);
          g.gain.setValueAtTime(0.11 / freqs.length, now + startOffset + Math.max(0.7, dur - 0.8));
          g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);

          osc.connect(g);
          g.connect(filter);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + dur + 0.08);
        });
      };

      const startChordIdx = Math.min(3, Math.floor(elapsedSec / 3.5));
      for (let i = startChordIdx; i < chords.length; i += 1) {
        const offset = Math.max(0, i * 3.5 - elapsedSec);
        playPadChord(chords[i], offset, 3.85);
      }

      // Soft crystalline arpeggio notes & subtle precision pulse
      const melodyScale = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
      let step = Math.floor(elapsedSec * 2.5);
      active = true;

      const triggerPluck = () => {
        if (!active || !ctx) return;
        const pos = elapsedSec + (ctx.currentTime - now);
        if (pos >= 13.6) return;

        // Soft pluck
        const noteIdx = [0, 2, 3, 1, 4, 2, 5, 3][step % 8];
        const freq = melodyScale[noteIdx];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        // Slight energy lift during Scenes 2 & 3 (fabrication & customization)
        const intensity = pos >= 3 && pos < 11 ? 0.085 : 0.05;
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.linearRampToValueAtTime(intensity, ctx.currentTime + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);

        osc.connect(g);
        g.connect(filter);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.6);

        // Subtle warm sub-pulse during fabrication (3s-11s)
        if (pos >= 3 && pos < 11 && step % 2 === 0) {
          const bass = ctx.createOscillator();
          const bg = ctx.createGain();
          bass.type = 'sine';
          bass.frequency.setValueAtTime(98, ctx.currentTime);
          bass.frequency.exponentialRampToValueAtTime(64, ctx.currentTime + 0.14);

          bg.gain.setValueAtTime(0.0001, ctx.currentTime);
          bg.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.015);
          bg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);

          bass.connect(bg);
          bg.connect(master);
          bass.start(ctx.currentTime);
          bass.stop(ctx.currentTime + 0.25);
        }

        step += 1;
      };

      triggerPluck();
      seqTimer = window.setInterval(triggerPluck, 380);
      return true;
    } catch {
      cleanupSynth();
      return false;
    }
  };

  const start = async (elapsedSec = 0): Promise<boolean> => {
    stop(80);
    if (INTRO_AUDIO_CONFIG.customAudioSrc) {
      const ok = await startFileAudio(INTRO_AUDIO_CONFIG.customAudioSrc, elapsedSec);
      if (ok) return true;
    }
    return startSynth(elapsedSec);
  };

  return {
    start,
    stop,
    isPlaying: () => active,
  };
}
