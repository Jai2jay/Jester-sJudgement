import gameplayMusicUrl from '../assets/gameplay-music.mp3';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

// --- Eerie Circus Waltz (Haunted Calliope) Music Engine ---

interface CircusStep {
  melody: number | null; // MIDI note
  bass: number | null; // MIDI note
  chord: number[] | null; // MIDI notes
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 16-bar 3/4 haunted carnival waltz in D harmonic minor (48 eighth-note/quarter-beat steps -> 24 beats = 8 bars * 3 beats, using 24-beat cycle with 8th-note subdivisions = 48 steps)
// Using 1 step = 1/2 beat (eighth note at ~116 BPM -> 0.258s per step)
const STEP_SEC = 0.26;

// MIDI reference: D4=62, E4=64, F4=65, G4=67, G#4=68, A4=69, Bb4=70, C#5=73, D5=74, E5=76, F5=77
// Bass: D2=38, A2=45, Bb1=34, G2=43, A1=33
const CIRCUS_SEQUENCE: CircusStep[] = [
  // Bar 1 (Dm): D2 bass + D5 -> F5 -> E5
  { melody: 74, bass: 38, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 77, bass: null, chord: [53, 57, 62] },
  { melody: null, bass: null, chord: null },
  { melody: 76, bass: null, chord: [53, 57, 62] },
  { melody: 74, bass: null, chord: null },

  // Bar 2 (A7/dim): A1 bass + C#5 -> Bb4 -> A4
  { melody: 73, bass: 33, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 70, bass: null, chord: [52, 55, 61] },
  { melody: null, bass: null, chord: null },
  { melody: 69, bass: null, chord: [52, 55, 61] },
  { melody: null, bass: null, chord: null },

  // Bar 3 (Gm6 / E°): G2 bass + Bb4 -> G#4 -> A4
  { melody: 70, bass: 43, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 68, bass: null, chord: [55, 58, 64] },
  { melody: null, bass: null, chord: null },
  { melody: 69, bass: null, chord: [55, 58, 64] },
  { melody: 70, bass: null, chord: null },

  // Bar 4 (A7): A2 bass + E4 -> F4 -> C#4 (creepy turnaround)
  { melody: 64, bass: 45, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 65, bass: null, chord: [55, 57, 61] },
  { melody: null, bass: null, chord: null },
  { melody: 61, bass: null, chord: [55, 57, 61] },
  { melody: null, bass: null, chord: null },

  // Bar 5 (Dm): D2 bass + D4 -> F4 -> A4
  { melody: 62, bass: 38, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 65, bass: null, chord: [53, 57, 62] },
  { melody: null, bass: null, chord: null },
  { melody: 69, bass: null, chord: [53, 57, 62] },
  { melody: 70, bass: null, chord: null },

  // Bar 6 (Bbmaj7#11): Bb1 bass + Bb4 -> A4 -> G#4
  { melody: 70, bass: 34, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 69, bass: null, chord: [53, 58, 64] },
  { melody: null, bass: null, chord: null },
  { melody: 68, bass: null, chord: [53, 58, 64] },
  { melody: 69, bass: null, chord: null },

  // Bar 7 (C#°7): C#2(37) bass + C#5 -> Bb4 -> G4
  { melody: 73, bass: 37, chord: null },
  { melody: null, bass: null, chord: null },
  { melody: 70, bass: null, chord: [55, 58, 61] },
  { melody: null, bass: null, chord: null },
  { melody: 67, bass: null, chord: [55, 58, 61] },
  { melody: 68, bass: null, chord: null },

  // Bar 8 (Dm -> A7): A1 bass + A4 slide down to D4
  { melody: 69, bass: 33, chord: null },
  { melody: 65, bass: null, chord: null },
  { melody: 64, bass: null, chord: [52, 55, 61] },
  { melody: 61, bass: null, chord: null },
  { melody: 62, bass: null, chord: [53, 57, 62] },
  { melody: null, bass: null, chord: null },
];

class EerieCircusMusicEngine {
  private timerId: number | null = null;
  private masterGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private isPlaying = false;

  public start(): void {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (this.isPlaying) {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return;
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.6);

    // Warm darkened carnival filter so calliope stays eerie, not harsh
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(2100, ctx.currentTime);
    toneFilter.Q.setValueAtTime(1.1, ctx.currentTime);

    toneFilter.connect(master);
    master.connect(ctx.destination);

    // Subtle slow tape/carousel pitch warble LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(3.6, ctx.currentTime);
    lfoGain.gain.setValueAtTime(9, ctx.currentTime); // +/- 9 cents detune wobble
    lfo.connect(lfoGain);
    lfo.start();

    this.masterGain = master;
    this.lfoOsc = lfo;
    this.lfoGain = lfoGain;
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.isPlaying = true;

    const lookaheadMs = 100;
    const scheduleAheadSec = 0.25;

    const scheduleTick = () => {
      if (!this.isPlaying || !this.masterGain) return;
      const activeCtx = getAudioContext();
      if (!activeCtx || activeCtx.state !== 'running') return;

      // Recover cleanly if tab was backgrounded
      if (this.nextNoteTime < activeCtx.currentTime - 0.5) {
        this.nextNoteTime = activeCtx.currentTime + 0.05;
      }

      while (this.nextNoteTime < activeCtx.currentTime + scheduleAheadSec) {
        this.scheduleStep(activeCtx, toneFilter, this.nextNoteTime, CIRCUS_SEQUENCE[this.stepIndex]);
        this.nextNoteTime += STEP_SEC;
        this.stepIndex = (this.stepIndex + 1) % CIRCUS_SEQUENCE.length;
      }
    };

    scheduleTick();
    this.timerId = window.setInterval(scheduleTick, lookaheadMs);
  }

  private scheduleStep(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    step: CircusStep,
  ): void {
    // 1. Calliope Melody (dual detuned oscillators + LFO warble)
    if (step.melody !== null) {
      const freq = midiToFreq(step.melody);
      const dur = STEP_SEC * 1.45;

      [-7, 6].forEach((detuneCents, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime(detuneCents, time);
        if (this.lfoGain) {
          this.lfoGain.connect(osc.detune);
        }

        const peak = idx === 0 ? 0.17 : 0.05;
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(peak, time + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      });
    }

    // 2. Oom-pah Bass on beat 1
    if (step.bass !== null) {
      const freq = midiToFreq(step.bass);
      const dur = STEP_SEC * 1.8;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.24, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    // 3. Creepy staccato waltz chord on beats 2 & 3
    if (step.chord !== null) {
      const dur = STEP_SEC * 0.82;
      step.chord.forEach((midi) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(midi), time);
        if (this.lfoGain) {
          this.lfoGain.connect(osc.detune);
        }

        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(0.045, time + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      });
    }
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    const ctx = sharedCtx;
    const master = this.masterGain;
    const lfo = this.lfoOsc;
    this.masterGain = null;
    this.lfoOsc = null;
    this.lfoGain = null;

    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      } catch {
        // Ignore teardown errors if context closed
      }
      window.setTimeout(() => {
        try {
          master.disconnect();
        } catch {
          // Ignore
        }
      }, 170);
    }

    if (lfo) {
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        // Ignore
      }
    }
  }

  public get active(): boolean {
    return this.isPlaying;
  }
}

const circusMusic = new EerieCircusMusicEngine();

export function startCircusMusic(): void {
  circusMusic.start();
}

export function stopCircusMusic(): void {
  circusMusic.stop();
}

export function isCircusMusicPlaying(): boolean {
  return circusMusic.active;
}

// --- Gameplay Music Track (Uploaded Audio) ---

let gameplayAudio: HTMLAudioElement | null = null;
let gameplayMusicActive = false;

function getGameplayAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!gameplayAudio) {
    gameplayAudio = new Audio(gameplayMusicUrl);
    gameplayAudio.loop = true;
    gameplayAudio.volume = 0.45;
  }
  return gameplayAudio;
}

export function startGameplayMusic(): void {
  const audio = getGameplayAudio();
  if (!audio) return;
  gameplayMusicActive = true;
  if (audio.paused) {
    try {
      const result = audio.play();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Will retry on next user interaction if blocked by autoplay policy
        });
      }
    } catch {
      // Ignore in non-media environments
    }
  }
}

export function stopGameplayMusic(resetPosition = false): void {
  gameplayMusicActive = false;
  if (!gameplayAudio) return;
  try {
    gameplayAudio.pause();
    if (resetPosition) {
      gameplayAudio.currentTime = 0;
    }
  } catch {
    // Ignore in non-media environments
  }
}

export function isGameplayMusicPlaying(): boolean {
  return gameplayMusicActive;
}

// --- Sound Effects ---

export function playFlipSound(enabled: boolean, stepIndex = 0): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const baseFreq = 320 + stepIndex * 22;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.08);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playErrorSting(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Dissonant Joker sting (tritone + descending saw)
  const freqs = [220, 311.13];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.62, now + 0.34);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09 - idx * 0.02, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.37);
  });
}

export function playWinJingle(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Playful carnival fanfare arpeggio
  const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
  notes.forEach((freq, i) => {
    const start = now + i * 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i === notes.length - 1 ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + (i === notes.length - 1 ? 0.45 : 0.18));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.48);
  });
}
