'use client';

import { useRef } from 'react';
import { FolderOpen, Piano, Sliders, Music2, Sparkles, Upload, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStudioStore } from '@/lib/studio/store';
import { Track, EffectType, AudioClip } from '@/types/studio';
import { makeBufferKey, setBuffer, getBuffer } from '@/lib/audio/engine';
import { uid } from '@/lib/project/storage';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'files', label: 'Files', icon: FolderOpen },
  { id: 'instruments', label: 'Instruments', icon: Piano },
  { id: 'effects', label: 'Effects', icon: Sliders },
  { id: 'samples', label: 'Samples', icon: Music2 },
  { id: 'presets', label: 'Presets', icon: Sparkles },
] as const;

const INSTRUMENT_TYPES = [
  { type: 'synth', label: 'Poly Synth' },
  { type: 'fm', label: 'FM Synth' },
  { type: 'bass', label: 'Bass' },
  { type: 'pad', label: 'Pad' },
  { type: 'pluck', label: 'Pluck' },
  { type: 'keys', label: 'Keys' },
  { type: 'drum', label: 'Drum Kit' },
] as const;

const EFFECT_TYPES: { type: EffectType; label: string }[] = [
  { type: 'reverb', label: 'Reverb' },
  { type: 'delay', label: 'Delay' },
  { type: 'eq', label: 'EQ' },
  { type: 'compressor', label: 'Compressor' },
  { type: 'distortion', label: 'Distortion' },
  { type: 'filter', label: 'Filter' },
  { type: 'highpass', label: 'High-Pass' },
  { type: 'lowpass', label: 'Low-Pass' },
  { type: 'chorus', label: 'Chorus' },
  { type: 'pitchCorrection', label: 'Pitch Correction' },
  { type: 'noiseGate', label: 'Noise Gate' },
  { type: 'limiter', label: 'Limiter' },
];

export function StudioLeftSidebar() {
  const leftTab = useStudioStore((s) => s.leftTab);
  const setLeftTab = useStudioStore((s) => s.setLeftTab);
  const project = useStudioStore((s) => s.project);
  const selectedTrackId = useStudioStore((s) => s.selectedTrackId);
  const addTrack = useStudioStore((s) => s.addTrack);
  const addClipToTrack = useStudioStore((s) => s.addClipToTrack);
  const addEffect = useStudioStore((s) => s.addEffect);
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedTrack = project.tracks.find((t) => t.id === selectedTrackId);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('audio/')) {
      toast.error('Please upload an audio file (mp3, wav, ogg)');
      return;
    }
    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buffer = await audioCtx.decodeAudioData(arrayBuffer);
      const key = makeBufferKey();
      setBuffer(key, buffer);

      // compute peaks for waveform display
      const peaks = computePeaks(buffer, 200);

      const clip: AudioClip = {
        id: uid(),
        fileName: file.name,
        startTime: 0,
        duration: buffer.duration,
        trimStart: 0,
        trimEnd: 0,
        bufferKey: key,
        peaks,
      };

      const trackId = selectedTrackId || project.tracks[0]?.id;
      if (!trackId) {
        toast.error('No track available');
        return;
      }
      addClipToTrack(trackId, clip);
      toast.success(`Added "${file.name}" to track`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to decode audio file');
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  function handleAddInstrument(type: any) {
    addTrack(type === 'drum' ? 'drum' : 'instrument');
    toast.success(`${INSTRUMENT_TYPES.find((i) => i.type === type)?.label} track added`);
  }

  function handleAddEffect(type: EffectType) {
    if (!selectedTrackId) {
      toast.error('Select a track first');
      return;
    }
    addEffect(selectedTrackId, type);
    toast.success(`${EFFECT_TYPES.find((e) => e.type === type)?.label} added`);
  }

  return (
    <div className="w-56 bg-[hsl(222,42%,7%)] border-r border-border/60 flex flex-col shrink-0">
      {/* Tabs */}
      <div className="flex border-b border-border/60">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setLeftTab(tab.id)}
            className={cn(
              'flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] transition-colors',
              leftTab === tab.id ? 'text-sky-400 bg-sky-500/5' : 'text-muted-foreground hover:text-foreground'
            )}
            title={tab.label}
          >
            <tab.icon className="w-4 h-4" />
            <span className="truncate max-w-[50px]">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {leftTab === 'files' && (
          <div className="space-y-3">
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-border/60 rounded-lg p-6 text-center cursor-pointer hover:border-sky-500/50 hover:bg-sky-500/5 transition-colors"
            >
              <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Drop or click to upload audio</p>
              <p className="text-[10px] text-muted-foreground/60 mt-1">MP3, WAV, OGG</p>
            </div>
            <input ref={fileRef} type="file" accept="audio/*" onChange={handleUpload} className="hidden" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground px-1">Imported clips</p>
              {project.tracks.flatMap((t) => t.clips).length === 0 ? (
                <p className="text-xs text-muted-foreground/50 px-1 py-2">No clips yet</p>
              ) : (
                project.tracks.flatMap((t) => t.clips.map((c) => ({ ...c, trackName: t.name }))).map((c) => (
                  <div key={c.id} className="px-2 py-1.5 rounded bg-[hsl(222,30%,10%)] text-xs truncate">
                    <div className="truncate font-medium">{c.fileName}</div>
                    <div className="text-muted-foreground text-[10px]">{c.trackName} · {c.duration.toFixed(1)}s</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {leftTab === 'instruments' && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground px-1 mb-2">Add instrument track</p>
            {INSTRUMENT_TYPES.map((inst) => (
              <button
                key={inst.type}
                onClick={() => handleAddInstrument(inst.type)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md bg-[hsl(222,30%,10%)] hover:bg-sky-500/10 hover:text-sky-400 transition-colors text-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                {inst.label}
              </button>
            ))}
          </div>
        )}

        {leftTab === 'effects' && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground px-1 mb-2">
              Add to: <span className="text-sky-400">{selectedTrack?.name || 'no track'}</span>
            </p>
            {EFFECT_TYPES.map((eff) => (
              <button
                key={eff.type}
                onClick={() => handleAddEffect(eff.type)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md bg-[hsl(222,30%,10%)] hover:bg-sky-500/10 hover:text-sky-400 transition-colors text-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                {eff.label}
              </button>
            ))}
          </div>
        )}

        {leftTab === 'samples' && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Sample library coming soon. Upload your own via the Files tab.</p>
          </div>
        )}

        {leftTab === 'presets' && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Effect and instrument presets coming soon.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function computePeaks(buffer: AudioBuffer, count: number): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.floor(channel.length / count);
  const peaks: number[] = [];
  for (let i = 0; i < count; i++) {
    const start = i * blockSize;
    let max = 0;
    for (let j = 0; j < blockSize; j++) {
      const v = Math.abs(channel[start + j] || 0);
      if (v > max) max = v;
    }
    peaks.push(max);
  }
  return peaks;
}
