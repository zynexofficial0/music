import { Project, Track, Effect, midiToFreq } from '@/types/studio';
import { getBuffer } from '@/lib/audio/engine';
import { audioBufferToWav, downloadBlob } from '@/lib/export/wav';

export type ExportFormat = 'wav' | 'mp3';
export type ExportStage = 'idle' | 'preparing' | 'rendering' | 'encoding' | 'done' | 'error';

export interface ExportOptions {
  format: ExportFormat;
  sampleRate?: number;
  fileName: string;
}

export interface ExportProgress {
  stage: ExportStage;
  message: string;
  progress: number; // 0..1
  blob?: Blob;
  url?: string;
}

// Build Web Audio nodes mirroring the effect chain in the offline context
function buildOfflineEffect(ctx: OfflineAudioContext, effect: Effect): AudioNode {
  const p = effect.params;
  switch (effect.type) {
    case 'reverb': {
      // Simple reverb approximation using a convolver with generated impulse
      const conv = ctx.createConvolver();
      const length = ctx.sampleRate * ((p.decay as number) || 2.5);
      const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const ch = impulse.getChannelData(c);
        for (let i = 0; i < length; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
        }
      }
      conv.buffer = impulse;
      return conv;
    }
    case 'delay': {
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = (p.time as number) || 0.25;
      const fb = ctx.createGain();
      fb.gain.value = (p.feedback as number) || 0.3;
      delay.connect(fb);
      fb.connect(delay);
      return delay;
    }
    case 'eq': {
      // 3-band using BiquadFilters
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = 250;
      low.gain.value = (p.low as number) || 0;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1000;
      mid.gain.value = (p.mid as number) || 0;
      const high = ctx.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = 4000;
      high.gain.value = (p.high as number) || 0;
      low.connect(mid);
      mid.connect(high);
      return low;
    }
    case 'compressor': {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = (p.threshold as number) || -24;
      comp.ratio.value = (p.ratio as number) || 4;
      comp.attack.value = (p.attack as number) || 0.003;
      comp.release.value = (p.release as number) || 0.25;
      return comp;
    }
    case 'distortion': {
      const ws = ctx.createWaveShaper();
      const amount = (p.amount as number) || 0.4;
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * 2 - 1;
        curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + Math.abs(amount * x * 20));
      }
      ws.curve = curve;
      return ws;
    }
    case 'filter':
    case 'lowpass':
    case 'highpass': {
      const type = effect.type === 'highpass' ? 'highpass' : effect.type === 'lowpass' ? 'lowpass' : (p.type as BiquadFilterType) || 'lowpass';
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = (p.frequency as number) || 1000;
      return f;
    }
    case 'limiter': {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = (p.threshold as number) || -3;
      comp.ratio.value = 20;
      comp.attack.value = 0.001;
      comp.release.value = 0.05;
      return comp;
    }
    case 'pitchCorrection': {
      // PitchShift not available offline easily; pass through
      return ctx.createGain();
    }
    case 'noiseGate': {
      // simplified: pass through (gate needs more work offline)
      return ctx.createGain();
    }
    case 'chorus': {
      // simplified: delay modulation
      const delay = ctx.createDelay(0.05);
      delay.delayTime.value = 0.025;
      return delay;
    }
    default:
      return ctx.createGain();
  }
}

// Compute total project duration in seconds
export function getProjectDuration(project: Project): number {
  let dur = 0;
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      dur = Math.max(dur, clip.startTime + (clip.duration - clip.trimStart - clip.trimEnd));
    }
    // account for sequencer pattern (1 bar = 4 beats)
    if (track.instrument?.pattern && track.type === 'drum') {
      const barDur = (60 / project.bpm) * 4;
      dur = Math.max(dur, barDur);
    }
    if (track.instrument?.notes) {
      for (const n of track.instrument.notes) {
        dur = Math.max(dur, (n.start + n.duration) * (60 / project.bpm));
      }
    }
  }
  return Math.max(dur, 4); // minimum 4 seconds
}

// Render a synth note using an oscillator in offline context
function scheduleSynthNote(ctx: OfflineAudioContext, dest: AudioNode, midi: number, startBeats: number, durBeats: number, bpm: number, velocity: number) {
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = midiToFreq(midi);
  const gain = ctx.createGain();
  const startSec = (startBeats * 60) / bpm;
  const durSec = (durBeats * 60) / bpm;
  gain.gain.setValueAtTime(0, startSec);
  gain.gain.linearRampToValueAtTime(velocity, startSec + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, startSec + durSec);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(startSec);
  osc.stop(startSec + durSec + 0.05);
}

// Render a drum hit using simple synthesized sounds
function scheduleDrumHit(ctx: OfflineAudioContext, dest: AudioNode, row: string, time: number, velocity: number) {
  if (row === 'Kick') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.1);
    gain.gain.setValueAtTime(velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.35);
  } else if (row === 'Snare' || row === 'Clap') {
    const bufferSize = ctx.sampleRate * 0.2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(velocity * 0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    src.connect(gain);
    gain.connect(dest);
    src.start(time);
  } else {
    // hat / cymbal - short noise burst
    const bufferSize = ctx.sampleRate * 0.1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    const gain = ctx.createGain();
    const dur = row === 'OpenHat' || row === 'Cymbal' ? 0.3 : 0.05;
    gain.gain.setValueAtTime(velocity * 0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
  }
}

export async function renderProject(
  project: Project,
  onProgress: (p: ExportProgress) => void
): Promise<Blob | null> {
  try {
    onProgress({ stage: 'preparing', message: 'Preparing tracks...', progress: 0.1 });

    const duration = getProjectDuration(project);
    const sampleRate = 44100;
    const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);

    // master chain
    const masterGain = ctx.createGain();
    masterGain.gain.value = project.masterSettings.volume;
    let masterLimiter: AudioNode | null = null;
    if (project.masterSettings.limiter) {
      masterLimiter = buildOfflineEffect(ctx, { id: '', type: 'limiter', enabled: true, wet: 1, params: { threshold: project.masterSettings.limiterThreshold } });
      masterGain.connect(masterLimiter);
      masterLimiter.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }

    onProgress({ stage: 'rendering', message: 'Rendering audio...', progress: 0.3 });

    const anySolo = project.tracks.some((t) => t.solo);

    for (const track of project.tracks) {
      // skip if muted or (another track soloed and this isn't)
      if (track.muted || (anySolo && !track.solo)) continue;
      if (track.type === 'master') continue;

      const trackGain = ctx.createGain();
      trackGain.gain.value = track.volume;
      const panner = ctx.createStereoPanner();
      panner.pan.value = track.pan;

      // build effect chain
      let lastNode: AudioNode = trackGain;
      for (const effect of track.effects) {
        if (!effect.enabled) continue;
        const node = buildOfflineEffect(ctx, effect);
        lastNode.connect(node);
        lastNode = node;
      }
      lastNode.connect(panner);
      panner.connect(masterGain);

      // schedule audio clips
      for (const clip of track.clips) {
        const buffer = clip.bufferKey ? getBuffer(clip.bufferKey) : undefined;
        if (!buffer) continue;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = 1;
        src.connect(gain);
        gain.connect(trackGain);
        const offset = clip.trimStart;
        const dur = clip.duration - clip.trimStart - clip.trimEnd;
        src.start(clip.startTime, offset, dur);
      }

      // schedule drum patterns (loop one bar for the project duration)
      if (track.type === 'drum' && track.instrument?.pattern) {
        const pattern = track.instrument.pattern;
        const stepDur = 60 / project.bpm / 4;
        const barDur = stepDur * 16;
        const bars = Math.ceil(duration / barDur);
        for (let bar = 0; bar < bars; bar++) {
          pattern.rows.forEach((row, r) => {
            pattern.steps[r]?.forEach((on, s) => {
              if (on) {
                const t = bar * barDur + s * stepDur;
                scheduleDrumHit(ctx, trackGain, row, t, 0.9);
              }
            });
          });
        }
      }

      // schedule synth notes
      if (track.instrument?.notes && track.instrument.notes.length > 0) {
        for (const note of track.instrument.notes) {
          scheduleSynthNote(ctx, trackGain, note.pitch, note.start, note.duration, project.bpm, note.velocity);
        }
      }
    }

    onProgress({ stage: 'rendering', message: 'Rendering audio...', progress: 0.6 });

    const rendered = await ctx.startRendering();

    onProgress({ stage: 'encoding', message: 'Encoding WAV...', progress: 0.85 });

    const blob = audioBufferToWav(rendered);

    onProgress({ stage: 'done', message: 'Export ready', progress: 1, blob });
    return blob;
  } catch (err) {
    console.error('Export error', err);
    onProgress({ stage: 'error', message: err instanceof Error ? err.message : 'Export failed', progress: 0 });
    return null;
  }
}

export async function exportProject(
  project: Project,
  options: ExportOptions,
  onProgress: (p: ExportProgress) => void
): Promise<void> {
  const blob = await renderProject(project, onProgress);
  if (!blob) return;

  if (options.format === 'mp3') {
    // MP3 encoding would plug in here (lamejs). For now, fall back to WAV.
    // See lib/export/mp3.ts for the extension point.
    onProgress({ stage: 'encoding', message: 'MP3 not yet available, exporting WAV...', progress: 0.9 });
  }

  const ext = options.format === 'mp3' ? 'wav' : options.format;
  const filename = `${options.fileName || project.name}.${ext}`;
  downloadBlob(blob, filename);
}
