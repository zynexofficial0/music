'use client';

import { useStudioStore } from '@/lib/studio/store';
import { getTrackMeter } from '@/lib/audio/engine';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Volume2 } from 'lucide-react';

export function Mixer() {
  const project = useStudioStore((s) => s.project);
  const setTrackVolume = useStudioStore((s) => s.setTrackVolume);
  const setTrackPan = useStudioStore((s) => s.setTrackPan);
  const toggleMute = useStudioStore((s) => s.toggleMute);
  const toggleSolo = useStudioStore((s) => s.toggleSolo);
  const setMasterVolume = useStudioStore((s) => s.setMasterVolume);
  const selectTrack = useStudioStore((s) => s.selectTrack);
  const selectedTrackId = useStudioStore((s) => s.selectedTrackId);

  return (
    <div className="h-full overflow-x-auto p-3">
      <div className="flex gap-2 h-full min-w-max">
        {project.tracks.map((track) => (
          <ChannelStrip
            key={track.id}
            track={track}
            selected={track.id === selectedTrackId}
            onSelect={() => selectTrack(track.id)}
            onVolume={(v) => setTrackVolume(track.id, v)}
            onPan={(p) => setTrackPan(track.id, p)}
            onMute={() => toggleMute(track.id)}
            onSolo={() => toggleSolo(track.id)}
          />
        ))}
        {/* Master strip */}
        <div className="w-20 shrink-0 rounded-lg bg-[hsl(222,40%,9%)] border border-sky-500/30 p-2 flex flex-col items-center gap-2">
          <div className="text-xs font-bold text-sky-400">MASTER</div>
          <Meter trackId={null} />
          <input
            type="range" min={0} max={1} step={0.01} value={project.masterSettings.volume}
            onChange={(e) => setMasterVolume(Number(e.target.value))}
            className="fader"
          />
          <div className="text-[10px] text-muted-foreground">{Math.round(project.masterSettings.volume * 100)}</div>
          <Volume2 className="w-3.5 h-3.5 text-sky-400" />
        </div>
      </div>
    </div>
  );
}

function ChannelStrip({
  track, selected, onSelect, onVolume, onPan, onMute, onSolo,
}: {
  track: any;
  selected: boolean;
  onSelect: () => void;
  onVolume: (v: number) => void;
  onPan: (p: number) => void;
  onMute: () => void;
  onSolo: () => void;
}) {
  return (
    <div
      className={cn(
        'w-20 shrink-0 rounded-lg bg-[hsl(222,40%,9%)] border p-2 flex flex-col items-center gap-2 cursor-pointer transition-colors',
        selected ? 'border-sky-500/50 bg-sky-500/5' : 'border-border/60 hover:border-border'
      )}
      onClick={onSelect}
    >
      <div className="text-xs font-medium truncate w-full text-center" title={track.name}>{track.name}</div>
      <div className="w-full h-1 rounded-full" style={{ background: track.color }} />
      <Meter trackId={track.id} />
      <input
        type="range" min={0} max={1} step={0.01} value={track.volume}
        onChange={(e) => onVolume(Number(e.target.value))}
        onClick={(e) => e.stopPropagation()}
        className="fader"
      />
      <div className="text-[10px] text-muted-foreground">{Math.round(track.volume * 100)}</div>
      <input
        type="range" min={-1} max={1} step={0.01} value={track.pan}
        onChange={(e) => onPan(Number(e.target.value))}
        onClick={(e) => e.stopPropagation()}
        className="w-16 h-1 accent-sky-500"
      />
      <div className="flex gap-1">
        <button
          onClick={(e) => { e.stopPropagation(); onMute(); }}
          className={cn('w-6 h-5 rounded text-[10px] font-bold', track.muted ? 'bg-yellow-500 text-black' : 'bg-white/5 text-muted-foreground')}
        >M</button>
        <button
          onClick={(e) => { e.stopPropagation(); onSolo(); }}
          className={cn('w-6 h-5 rounded text-[10px] font-bold', track.solo ? 'bg-sky-500 text-white' : 'bg-white/5 text-muted-foreground')}
        >S</button>
      </div>
      <div className="text-[9px] text-muted-foreground">{track.effects.length} fx</div>
    </div>
  );
}

function Meter({ trackId }: { trackId: string | null }) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const meter = trackId ? getTrackMeter(trackId) : null;
      if (meter) {
        const v = meter.getValue() as number;
        setLevel(Math.max(0, Math.min(1, (v + 60) / 60)));
      } else {
        setLevel(0);
      }
    }, 50);
    return () => clearInterval(interval);
  }, [trackId]);

  return (
    <div className="w-3 h-16 bg-black/40 rounded-sm relative overflow-hidden border border-border/40">
      <div
        className="absolute bottom-0 left-0 right-0 transition-all duration-75"
        style={{
          height: `${level * 100}%`,
          background: level > 0.85 ? 'hsl(0,80%,55%)' : level > 0.6 ? 'hsl(45,90%,55%)' : 'hsl(160,70%,45%)',
        }}
      />
    </div>
  );
}
