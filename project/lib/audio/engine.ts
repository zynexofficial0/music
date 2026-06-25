import * as Tone from 'tone';
import { Track, Effect, midiToFreq, SequencerPattern } from '@/types/studio';

// In-memory cache of decoded AudioBuffers keyed by bufferKey
const bufferCache = new Map<string, AudioBuffer>();

export function setBuffer(key: string, buffer: AudioBuffer) {
  bufferCache.set(key, buffer);
}

export function getBuffer(key: string): AudioBuffer | undefined {
  return bufferCache.get(key);
}

export function makeBufferKey(): string {
  return `buf-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

// Per-track audio graph nodes
interface TrackGraph {
  gain: Tone.Gain;
  pan: Tone.Panner;
  // effect nodes in order
  nodes: Tone.ToneAudioNode[];
  chain: Tone.ToneAudioNode[]; // full chain including effects
  players: Map<string, Tone.Player>; // clipId -> player
  synth?: any;
  meter: Tone.Meter;
}

const trackGraphs = new Map<string, TrackGraph>();
let masterGain: Tone.Gain | null = null;
let masterMeter: Tone.Meter | null = null;

export async function initAudio(): Promise<void> {
  await Tone.start();
  if (!masterGain) {
    masterGain = new Tone.Gain(0.9);
    masterMeter = new Tone.Meter();
    masterGain.connect(masterMeter);
    masterGain.toDestination();
  }
}

export function getMasterMeter(): Tone.Meter | null {
  return masterMeter;
}

export function setMasterVolume(vol: number) {
  if (masterGain) masterGain.gain.value = vol;
}

// Build effect node from Effect definition
function buildEffectNode(effect: Effect): Tone.ToneAudioNode {
  const p = effect.params;
  switch (effect.type) {
    case 'reverb': {
      const node = new Tone.Reverb({ decay: (p.decay as number) || 2.5, preDelay: (p.preDelay as number) || 0.01 });
      node.wet.value = effect.wet;
      return node;
    }
    case 'delay': {
      const node = new Tone.FeedbackDelay({ delayTime: (p.time as number) || 0.25, feedback: (p.feedback as number) || 0.3 });
      node.wet.value = effect.wet;
      return node;
    }
    case 'eq': {
      return new Tone.EQ3((p.low as number) || 0, (p.mid as number) || 0, (p.high as number) || 0);
    }
    case 'compressor': {
      return new Tone.Compressor({
        threshold: (p.threshold as number) || -24,
        ratio: (p.ratio as number) || 4,
        attack: (p.attack as number) || 0.003,
        release: (p.release as number) || 0.25,
      });
    }
    case 'distortion': {
      const node = new Tone.Distortion((p.amount as number) || 0.4);
      node.wet.value = effect.wet;
      return node;
    }
    case 'filter':
    case 'lowpass':
    case 'highpass': {
      const type = effect.type === 'highpass' ? 'highpass' : effect.type === 'lowpass' ? 'lowpass' : (p.type as string) || 'lowpass';
      return new Tone.Filter({ frequency: (p.frequency as number) || 1000, type: type as BiquadFilterType });
    }
    case 'chorus': {
      const node = new Tone.Chorus({ depth: (p.depth as number) || 0.7, frequency: (p.rate as number) || 4 }).start();
      node.wet.value = effect.wet;
      return node;
    }
    case 'limiter': {
      return new Tone.Limiter((p.threshold as number) || -3);
    }
    case 'pitchCorrection': {
      // Simplified pitch correction: a detune-based pitch shift placeholder.
      // Real autotune would require an AudioWorklet pitch detection + resynthesis.
      const shift = new Tone.PitchShift({ pitch: 0, windowSize: 0.03, delayTime: 0 });
      return shift;
    }
    case 'noiseGate': {
      return new Tone.Gate({ threshold: (p.threshold as number) || -50, smoothing: 0.1 });
    }
    default:
      return new Tone.Gain(1);
  }
}

export function buildTrackGraph(track: Track): TrackGraph {
  // dispose old
  disposeTrackGraph(track.id);

  const gain = new Tone.Gain(track.volume);
  const pan = new Tone.Panner(track.pan);
  const meter = new Tone.Meter();

  const nodes: Tone.ToneAudioNode[] = track.effects
    .filter((e) => e.enabled)
    .map((e) => buildEffectNode(e));

  // chain: gain -> effects... -> pan -> meter -> master
  const chain: Tone.ToneAudioNode[] = [gain, ...nodes, pan, meter];
  for (let i = 0; i < chain.length - 1; i++) {
    chain[i].connect(chain[i + 1]);
  }
  meter.connect(masterGain!);

  const graph: TrackGraph = { gain, pan, nodes, chain, players: new Map(), meter };

  // build synth for instrument/drum tracks
  if (track.instrument && (track.type === 'instrument' || track.type === 'drum')) {
    if (track.instrument.type === 'fm') {
      graph.synth = new Tone.FMSynth();
    } else if (track.instrument.type === 'pluck') {
      graph.synth = new Tone.Synth({ oscillator: { type: 'pluck' } as any });
    } else if (track.instrument.type === 'bass') {
      graph.synth = new Tone.MonoSynth({ oscillator: { type: 'sawtooth' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.4 } });
    } else if (track.instrument.type === 'pad') {
      graph.synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth' }, envelope: { attack: 0.4, decay: 0.4, sustain: 0.6, release: 1.2 } });
    } else {
      graph.synth = new Tone.PolySynth(Tone.Synth);
    }
    graph.synth.connect(gain);
  }

  trackGraphs.set(track.id, graph);
  applyTrackMuteSolo(track);
  return graph;
}

export function disposeTrackGraph(trackId: string) {
  const g = trackGraphs.get(trackId);
  if (!g) return;
  g.players.forEach((p) => p.dispose());
  g.nodes.forEach((n) => n.dispose());
  g.gain.dispose();
  g.pan.dispose();
  g.meter.dispose();
  g.synth?.dispose();
  trackGraphs.delete(trackId);
}

export function applyTrackMuteSolo(track: Track) {
  const g = trackGraphs.get(track.id);
  if (!g) return;
  // solo logic handled at transport level; here just mute
  g.gain.gain.value = track.muted ? 0 : track.volume;
}

export function setTrackVolume(trackId: string, vol: number) {
  const g = trackGraphs.get(trackId);
  if (g) g.gain.gain.value = vol;
}

export function setTrackPan(trackId: string, pan: number) {
  const g = trackGraphs.get(trackId);
  if (g) g.pan.pan.value = pan;
}

// Schedule an audio clip on the transport
export function scheduleClip(track: Track, clip: Track['clips'][number], onended?: () => void) {
  const g = trackGraphs.get(track.id);
  if (!g) return;
  const buffer = clip.bufferKey ? getBuffer(clip.bufferKey) : undefined;
  if (!buffer) return;

  const player = new Tone.Player({
    url: buffer as any,
    autostart: false,
  }).connect(g.gain);
  g.players.set(clip.id, player);

  // schedule playback at clip.startTime, with trim
  const offset = clip.trimStart;
  const duration = clip.duration - clip.trimStart - clip.trimEnd;
  const eventId = Tone.getTransport().schedule((time) => {
    player.start(time, offset, duration);
  }, clip.startTime);
  (player as any)._eventId = eventId;
}

export function clearTrackSchedule(trackId: string) {
  const g = trackGraphs.get(trackId);
  if (!g) return;
  g.players.forEach((p) => {
    if ((p as any)._eventId !== undefined) {
      Tone.getTransport().clear((p as any)._eventId);
    }
    p.stop();
    p.dispose();
  });
  g.players.clear();
}

// ---- Drum sounds (synthesized) ----
let drumKit: Record<string, Tone.MembraneSynth | Tone.NoiseSynth | Tone.MetalSynth> | null = null;

function getDrumKit() {
  if (drumKit) return drumKit;
  drumKit = {
    Kick: new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 6, envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 0.4 } }),
    Snare: new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.2, sustain: 0 } }),
    Clap: new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.15, sustain: 0 } }),
    Hat: new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.05, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32, resonance: 4000, octaves: 1.5 }),
    OpenHat: new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.3, release: 0.1 }, harmonicity: 5.1, modulationIndex: 32, resonance: 4000, octaves: 1.5 }),
    Tom: new Tone.MembraneSynth({ pitchDecay: 0.1, octaves: 3, envelope: { attack: 0.001, decay: 0.3, sustain: 0.01, release: 0.3 } }),
    Rim: new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.05, release: 0.01 } }),
    Cymbal: new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.8, release: 0.2 }, harmonicity: 4.1, modulationIndex: 20, resonance: 2000, octaves: 2 }),
  };
  return drumKit;
}

export function playDrumHit(row: string, time?: number, velocity = 1) {
  const kit = getDrumKit();
  const synth = kit[row];
  if (!synth) return;
  const t = time ?? Tone.now();
  if (synth instanceof Tone.MembraneSynth) {
    const freq = row === 'Kick' ? 'C1' : row === 'Tom' ? 'A2' : 'C2';
    synth.triggerAttackRelease(freq, '8n', t, velocity);
  } else if (synth instanceof Tone.NoiseSynth) {
    synth.triggerAttackRelease('16n', t, velocity);
  } else {
    synth.triggerAttackRelease('C5', '16n', t, velocity);
  }
}

export function connectDrumKitToTrack(trackId: string) {
  const g = trackGraphs.get(trackId);
  if (!g) return;
  const kit = getDrumKit();
  Object.values(kit).forEach((s) => s.connect(g.gain));
}

// ---- Synth playback ----
export function playSynthNote(track: Track, midi: number, duration = '8n', time?: number, velocity = 0.8) {
  const g = trackGraphs.get(track.id);
  if (!g || !g.synth) return;
  const freq = midiToFreq(midi);
  g.synth.triggerAttackRelease(freq, duration, time ?? Tone.now(), velocity);
}

// ---- Sequencer scheduling ----
export function schedulePattern(track: Track, pattern: SequencerPattern, bpm: number) {
  const g = trackGraphs.get(track.id);
  if (!g) return;
  if (track.type === 'drum') {
    connectDrumKitToTrack(track.id);
  }
  const stepDur = 60 / bpm / 4; // 16th note
  pattern.rows.forEach((row, r) => {
    pattern.steps[r]?.forEach((on, s) => {
      if (on) {
        const time = s * stepDur;
        if (track.type === 'drum') {
          Tone.getTransport().schedule((t) => playDrumHit(row, t), time);
        }
      }
    });
  });
}

// ---- Transport helpers ----
export function setBpm(bpm: number) {
  Tone.getTransport().bpm.value = bpm;
}

export function play() {
  Tone.getTransport().start();
}

export function pause() {
  Tone.getTransport().pause();
}

export function stop() {
  Tone.getTransport().stop();
  Tone.getTransport().seconds = 0;
}

export function getTransportSeconds(): number {
  return Tone.getTransport().seconds;
}

export function onTransportTick(cb: (seconds: number) => void): number {
  return Tone.getTransport().scheduleRepeat((time) => {
    cb(Tone.getTransport().seconds);
  }, 0.05);
}

export function clearTransportSchedule(id: number) {
  Tone.getTransport().clear(id);
}

export function getTrackMeter(trackId: string): Tone.Meter | null {
  return trackGraphs.get(trackId)?.meter || null;
}

export function disposeAll() {
  trackGraphs.forEach((_, id) => disposeTrackGraph(id));
  if (masterGain) {
    masterGain.dispose();
    masterGain = null;
  }
  if (masterMeter) {
    masterMeter.dispose();
    masterMeter = null;
  }
  if (drumKit) {
    Object.values(drumKit).forEach((s) => s.dispose());
    drumKit = null;
  }
}
