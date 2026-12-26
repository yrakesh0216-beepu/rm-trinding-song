import type { AudioPresetId } from '../types/song';

interface PresetRecipe {
  bpm: number;
  chords: number[][];
  bass: number[];
  melody: number[];
  kickSteps: number[];
  snareSteps: number[];
  hatSteps: number[];
  padWave: OscillatorType;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  swing: number;
  reverbMix: number;
  crackle?: boolean;
  filterCutoff: number;
}

const PRESET_RECIPES: Record<AudioPresetId, PresetRecipe> = {
  'midnight-drive': {
    bpm: 108,
    chords: [
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [155.56, 196.0, 233.08, 293.66], // EbMaj7
      [138.59, 174.61, 207.65, 261.63], // DbMaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
    ],
    bass: [87.31, 77.78, 69.3, 65.41],
    melody: [523.25, 0, 466.16, 415.3, 392.0, 0, 349.23, 392.0, 415.3, 0, 466.16, 523.25, 622.25, 0, 523.25, 466.16],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    padWave: 'sawtooth',
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    swing: 0.0,
    reverbMix: 0.25,
    filterCutoff: 1350,
  },
  'monsoon-lofi': {
    bpm: 78,
    chords: [
      [155.56, 196.0, 233.08, 293.66], // EbMaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [116.54, 174.61, 207.65, 261.63], // Bb9
    ],
    bass: [77.78, 65.41, 87.31, 58.27],
    melody: [392.0, 0, 466.16, 0, 392.0, 349.23, 311.13, 0, 293.66, 0, 311.13, 349.23, 392.0, 0, 0, 0],
    kickSteps: [0, 6, 10],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    padWave: 'triangle',
    leadWave: 'sine',
    bassWave: 'triangle',
    swing: 0.14,
    reverbMix: 0.35,
    crackle: true,
    filterCutoff: 950,
  },
  'desi-bass': {
    bpm: 118,
    chords: [
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // C
      [116.54, 146.83, 174.61, 220.0], // BbMaj7
    ],
    bass: [73.42, 73.42, 65.41, 58.27],
    melody: [587.33, 523.25, 440.0, 0, 587.33, 659.25, 587.33, 523.25, 440.0, 0, 392.0, 440.0, 523.25, 0, 440.0, 392.0],
    kickSteps: [0, 3, 6, 8, 11, 14],
    snareSteps: [4, 12, 15],
    hatSteps: [0, 1, 2, 4, 6, 8, 9, 10, 12, 14],
    padWave: 'sawtooth',
    leadWave: 'square',
    bassWave: 'sine',
    swing: 0.05,
    reverbMix: 0.18,
    filterCutoff: 1650,
  },
  'golden-acoustic': {
    bpm: 92,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // GMaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 164.81, 196.0, 246.94], // CMaj7
      [146.83, 185.0, 220.0, 261.63], // D7
    ],
    bass: [98.0, 82.41, 65.41, 73.42],
    melody: [392.0, 493.88, 587.33, 493.88, 392.0, 329.63, 392.0, 0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0, 0],
    kickSteps: [0, 8],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    padWave: 'triangle',
    leadWave: 'triangle',
    bassWave: 'sine',
    swing: 0.08,
    reverbMix: 0.28,
    filterCutoff: 1850,
  },
  'neon-pop': {
    bpm: 122,
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // FMaj7
      [130.81, 164.81, 196.0, 246.94], // CMaj7
      [196.0, 246.94, 293.66, 392.0], // G
    ],
    bass: [110.0, 87.31, 65.41, 98.0],
    melody: [659.25, 0, 587.33, 523.25, 0, 523.25, 587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 493.88, 523.25],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatSteps: [2, 6, 10, 14],
    padWave: 'sawtooth',
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    swing: 0.0,
    reverbMix: 0.22,
    filterCutoff: 2100,
  },
  'velvet-night': {
    bpm: 86,
    chords: [
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [116.54, 138.59, 174.61, 207.65], // Bbm7
      [103.83, 130.81, 155.56, 196.0], // AbMaj7
      [196.0, 233.08, 293.66, 349.23], // G7alt feel
    ],
    bass: [65.41, 58.27, 51.91, 49.0],
    melody: [392.0, 0, 349.23, 311.13, 0, 293.66, 311.13, 0, 349.23, 0, 392.0, 466.16, 392.0, 349.23, 311.13, 0],
    kickSteps: [0, 7, 10],
    snareSteps: [4, 12],
    hatSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    padWave: 'sine',
    leadWave: 'sine',
    bassWave: 'triangle',
    swing: 0.12,
    reverbMix: 0.34,
    filterCutoff: 1100,
  },
};

function createNoiseBuffer(ctx: BaseAudioContext, seconds = 1): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function scheduleTrack(
  ctx: BaseAudioContext,
  destination: AudioNode,
  presetId: AudioPresetId,
  durationSec: number,
  startOffsetSec = 0,
  bpmOverride?: number,
) {
  const recipe = PRESET_RECIPES[presetId] || PRESET_RECIPES['midnight-drive'];
  const bpm = bpmOverride && bpmOverride >= 50 && bpmOverride <= 200 ? bpmOverride : recipe.bpm;
  const stepDur = 60 / bpm / 4; // 16th note duration
  const totalSteps = Math.ceil((durationSec + 0.5) / stepDur);
  const noiseBuffer = createNoiseBuffer(ctx, 1.2);

  // Master gentle compressor + warm low-pass
  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = 'lowpass';
  masterFilter.frequency.value = recipe.filterCutoff;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 3;

  masterFilter.connect(comp);
  comp.connect(destination);

  const now = ctx.currentTime;
  const baseTime = now - startOffsetSec;

  // Optional subtle vinyl crackle for lo-fi
  if (recipe.crackle) {
    const crackleLen = Math.min(durationSec, 40);
    const crackle = ctx.createBufferSource();
    crackle.buffer = noiseBuffer;
    crackle.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2600;
    hp.Q.value = 2;
    const cg = ctx.createGain();
    cg.gain.value = 0.015;
    crackle.connect(hp);
    hp.connect(cg);
    cg.connect(destination);
    crackle.start(now);
    crackle.stop(now + crackleLen);
  }

  for (let step = 0; step < totalSteps; step++) {
    const swingOffset = step % 2 === 1 ? stepDur * recipe.swing : 0;
    const t = baseTime + step * stepDur + swingOffset;
    if (t < now - 0.05) continue;
    if (t > now + (durationSec - startOffsetSec)) break;

    const bar = Math.floor(step / 16) % recipe.chords.length;
    const stepInBar = step % 16;

    // Kick drum
    if (recipe.kickSteps.includes(stepInBar)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.46, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(destination);
      osc.start(t);
      osc.stop(t + 0.26);
    }

    // Snare / Clap
    if (recipe.snareSteps.includes(stepInBar)) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      noise.connect(bp);
      bp.connect(g);
      g.connect(destination);
      noise.start(t);
      noise.stop(t + 0.15);
    }

    // Hi-hat
    if (recipe.hatSteps.includes(stepInBar)) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(stepInBar % 4 === 2 ? 0.055 : 0.032, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      noise.connect(hp);
      hp.connect(g);
      g.connect(destination);
      noise.start(t);
      noise.stop(t + 0.05);
    }

    // Warm chord pad on beat 1 of each bar
    if (stepInBar === 0) {
      const chord = recipe.chords[bar];
      const chordDur = stepDur * 16;
      for (const freq of chord) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = recipe.padWave;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.052, t + 0.16);
        g.gain.setValueAtTime(0.042, t + Math.max(0.2, chordDur - 0.35));
        g.gain.exponentialRampToValueAtTime(0.0001, t + chordDur);
        osc.connect(g);
        g.connect(masterFilter);
        osc.start(t);
        osc.stop(t + chordDur + 0.04);
      }
    }

    // Sub / groovy bassline on beats 1 and 9
    if (stepInBar === 0 || stepInBar === 8 || (presetId === 'desi-bass' && stepInBar === 6)) {
      const bassFreq = recipe.bass[bar];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = recipe.bassWave;
      osc.frequency.setValueAtTime(bassFreq, t);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 6);
      osc.connect(g);
      g.connect(masterFilter);
      osc.start(t);
      osc.stop(t + stepDur * 6.2);
    }

    // Melodic pluck
    const note = recipe.melody[stepInBar];
    if (note > 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = recipe.leadWave;
      osc.frequency.setValueAtTime(note, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 2.8);
      osc.connect(g);
      g.connect(masterFilter);
      osc.start(t);
      osc.stop(t + stepDur * 3);
    }
  }
}

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(buffer.numberOfChannels, 2);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}

export async function renderPresetToWavBlob(
  presetId: AudioPresetId,
  durationSec: number,
  bpm?: number,
): Promise<Blob> {
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (!OfflineCtx) {
    throw new Error('Audio export is not supported in this browser.');
  }
  const safeDuration = Math.max(10, Math.min(durationSec || 24, 36));
  const sampleRate = 44100;
  const offline = new OfflineCtx(2, sampleRate * safeDuration, sampleRate);
  const gain = offline.createGain();
  gain.gain.value = 0.85;
  gain.connect(offline.destination);

  scheduleTrack(offline, gain, presetId, safeDuration, 0, bpm);
  const rendered = await offline.startRendering();
  return encodeWav(rendered);
}

// Live Web Audio preset player with clean play/pause/seek/volume/analyser
export class PresetAudioPlayer {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private startedAt = 0;
  private offset = 0;
  private duration = 28;
  private presetId: AudioPresetId = 'midnight-drive';
  private bpm = 108;
  private playing = false;
  private volume = 0.78;
  private rafId: number | null = null;
  private freqData = new Uint8Array(64);
  public onTimeUpdate?: (currentTime: number, duration: number) => void;
  public onEnded?: () => void;

  private ensureContext() {
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
      }
    }
  }

  public start(presetId: AudioPresetId, durationSec: number, bpm: number, startOffset = 0) {
    this.stopInternal(false);
    this.presetId = presetId;
    this.duration = Math.max(10, durationSec || 28);
    this.bpm = bpm || 108;
    this.offset = Math.max(0, Math.min(startOffset, this.duration - 0.1));

    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }

    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = this.volume;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.78;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

    this.gainNode.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    scheduleTrack(this.ctx, this.gainNode, this.presetId, this.duration, this.offset, this.bpm);
    this.startedAt = this.ctx.currentTime;
    this.playing = true;
    this.tick();
  }

  public pause() {
    if (!this.playing) return;
    if (this.ctx) {
      this.offset = Math.min(this.duration, this.offset + (this.ctx.currentTime - this.startedAt));
    }
    this.stopInternal(false);
  }

  public stop() {
    this.offset = 0;
    this.stopInternal(true);
  }

  public seek(targetSec: number) {
    const clamped = Math.max(0, Math.min(targetSec, this.duration));
    if (this.playing) {
      this.start(this.presetId, this.duration, this.bpm, clamped);
    } else {
      this.offset = clamped;
      this.onTimeUpdate?.(this.offset, this.duration);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public getLevels(): number[] {
    if (!this.playing || !this.analyser) {
      return Array.from({ length: 28 }, (_, i) => 0.14 + Math.sin(i * 0.55) * 0.08);
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const out: number[] = [];
    const bins = 28;
    for (let i = 0; i < bins; i++) {
      const idx = Math.min(this.freqData.length - 1, Math.floor((i / bins) * this.freqData.length * 0.72));
      out.push(Math.max(0.12, this.freqData[idx] / 255));
    }
    return out;
  }

  private tick = () => {
    if (!this.playing || !this.ctx) return;
    const elapsed = this.offset + (this.ctx.currentTime - this.startedAt);
    if (elapsed >= this.duration) {
      this.offset = 0;
      this.stopInternal(true);
      this.onEnded?.();
      return;
    }
    this.onTimeUpdate?.(elapsed, this.duration);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private stopInternal(resetTime: boolean) {
    this.playing = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // ignore
      }
      this.gainNode = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore
      }
      this.analyser = null;
    }
    if (resetTime) {
      this.onTimeUpdate?.(0, this.duration);
    }
  }
}
