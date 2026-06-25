// Core data models for Karsaaz Studio

export type TrackType = 'audio' | 'vocal' | 'instrument' | 'drum' | 'master';

export type EffectType =
  | 'reverb'
  | 'delay'
  | 'eq'
  | 'compressor'
  | 'distortion'
  | 'filter'
  | 'chorus'
  | 'limiter'
  | 'pitchCorrection'
  | 'noiseGate'
  | 'highpass'
  | 'lowpass';

export interface EffectParams {
  [key: string]: number | boolean | string;
}

export interface Effect {
  id: string;
  type: EffectType;
  enabled: boolean;
  wet: number; // 0..1 wet/dry mix where applicable
  params: EffectParams;
}

export interface AudioClip {
  id: string;
  fileName: string;
  startTime: number; // seconds on timeline
  duration: number; // full clip duration in seconds
  trimStart: number; // seconds
  trimEnd: number; // seconds
  bufferKey?: string; // reference into audio buffer cache
  peaks?: number[]; // cached waveform peaks
  color?: string;
}

export interface MidiNote {
  id: string;
  pitch: number; // MIDI note number
  start: number; // beats
  duration: number; // beats
  velocity: number; // 0..1
}

export interface SequencerPattern {
  steps: boolean[][]; // [row][step] e.g. 8 rows x 16 steps
  rows: string[]; // row labels (kick, snare, hat...)
}

export interface InstrumentSettings {
  type: 'synth' | 'fm' | 'am' | 'pluck' | 'bass' | 'pad' | 'keys' | 'drum';
  preset?: string;
  pattern?: SequencerPattern;
  notes?: MidiNote[];
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  color: string;
  volume: number; // 0..1 (gain)
  pan: number; // -1..1
  muted: boolean;
  solo: boolean;
  armed: boolean;
  clips: AudioClip[];
  effects: Effect[];
  instrument?: InstrumentSettings;
}

export interface MasterSettings {
  volume: number;
  limiter: boolean;
  limiterThreshold: number; // dB
}

export interface Project {
  id: string;
  name: string;
  bpm: number;
  createdAt: string;
  updatedAt: string;
  tracks: Track[];
  masterSettings: MasterSettings;
  // sequencer + piano roll data stored within instrument tracks
}

export const TRACK_COLORS = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#14b8a6', // teal
  '#f97316', // orange
];

export const EFFECT_DEFAULTS: Record<EffectType, Omit<Effect, 'id'>> = {
  reverb: { type: 'reverb', enabled: true, wet: 0.3, params: { decay: 2.5, preDelay: 0.01 } },
  delay: { type: 'delay', enabled: true, wet: 0.25, params: { time: 0.25, feedback: 0.3 } },
  eq: { type: 'eq', enabled: true, wet: 1, params: { low: 0, mid: 0, high: 0 } },
  compressor: { type: 'compressor', enabled: true, wet: 1, params: { threshold: -24, ratio: 4, attack: 0.003, release: 0.25 } },
  distortion: { type: 'distortion', enabled: true, wet: 0.2, params: { amount: 0.4 } },
  filter: { type: 'filter', enabled: true, wet: 1, params: { frequency: 1000, type: 'lowpass' } },
  chorus: { type: 'chorus', enabled: true, wet: 0.3, params: { depth: 0.7, rate: 4 } },
  limiter: { type: 'limiter', enabled: true, wet: 1, params: { threshold: -3 } },
  pitchCorrection: {
    type: 'pitchCorrection',
    enabled: true,
    wet: 1,
    params: { key: 'C', scale: 'major', retune: 50, humanize: 20, amount: 80, bypass: false },
  },
  noiseGate: { type: 'noiseGate', enabled: true, wet: 1, params: { threshold: -50, attack: 0.01, release: 0.1 } },
  highpass: { type: 'highpass', enabled: true, wet: 1, params: { frequency: 200 } },
  lowpass: { type: 'lowpass', enabled: true, wet: 1, params: { frequency: 8000 } },
};

export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const name = NOTES[midi % 12];
  return `${name}${octave}`;
}
