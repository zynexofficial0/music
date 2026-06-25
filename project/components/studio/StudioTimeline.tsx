'use client';

import { useRef, useState, useEffect } from 'react';
import { Plus, Trash2, Copy, Volume2, Mic, Music2, Drum, Headphones, GripVertical } from 'lucide-react';
import { useStudioStore } from '@/lib/studio/store';
import { Track, TrackType, TRACK_COLORS } from '@/types/studio';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const TRACK_TYPE_ICONS: Record<TrackType, typeof Volume2> = {
  audio: Headphones,
  vocal: Mic,
  instrument: Music2,
  drum: Drum,
  master: Volume2,
};

const PX_PER_SECOND = 50;

export function StudioTimeline() {
  const project = useStudioStore((s) => s.project);
  const selectedTrackId = useStudioStore((s) => s.selectedTrackId);
  const selectedClipId = useStudioStore((s) => s.selectedClipId);
  const selectTrack = useStudioStore((s) => s.selectTrack);
  const selectClip = useStudioStore((s) => s.selectClip);
  const addTrack = useStudioStore((s) => s.addTrack);
  const removeTrack = useStudioStore((s) => s.removeTrack);
  const duplicateTrack = useStudioStore((s) => s.duplicateTrack);
  const toggleMute = useStudioStore((s) => s.toggleMute);
  const toggleSolo = useStudioStore((s) => s.toggleSolo);
  const toggleArm = useStudioStore((s) => s.toggleArm);
  const setTrackVolume = useStudioStore((s) => s.setTrackVolume);
  const setTrackPan = useStudioStore((s) => s.setTrackPan);
  const moveClip = useStudioStore((s) => s.moveClip);
  const removeClip = useStudioStore((s) => s.removeClip);
  const currentTime = useStudioStore((s) => s.currentTime);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{ clipId: string; trackId: string; startX: number; origStart: number } | null>(null);

  // total timeline length
  const maxTime = Math.max(
    30,
    ...project.tracks.map((t) => t.clips.reduce((a, c) => Math.max(a, c.startTime + c.duration), 0))
  );
  const timelineWidth = maxTime * PX_PER_SECOND;

  useEffect(() => {
    function handleMove(e: MouseEvent) {
      if (!dragging) return;
      const dx = e.clientX - dragging.startX;
      const newStart = Math.max(0, dragging.origStart + dx / PX_PER_SECOND);
      moveClip(dragging.trackId, dragging.clipId, newStart);
    }
    function handleUp() {
      setDragging(null);
    }
    if (dragging) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
      return () => {
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleUp);
      };
    }
  }, [dragging, moveClip]);

  return (
    <div className="flex-1 flex flex-col bg-[hsl(222,45%,5%)] overflow-hidden">
      {/* Timeline ruler */}
      <div className="flex">
        <div className="w-48 shrink-0 border-b border-r border-border/60 bg-[hsl(222,42%,7%)]" />
        <div className="flex-1 overflow-x-auto" ref={scrollRef}>
          <div className="relative h-7 border-b border-border/60 bg-[hsl(222,42%,7%)]" style={{ width: timelineWidth }}>
            {Array.from({ length: Math.ceil(maxTime) + 1 }).map((_, i) => (
              <div key={i} className="absolute top-0 bottom-0 flex items-center" style={{ left: i * PX_PER_SECOND }}>
                <div className="w-px h-3 bg-border/60" />
                <span className="text-[10px] text-muted-foreground ml-1">{i}s</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tracks */}
      <div className="flex-1 flex overflow-hidden">
        {/* Track headers */}
        <div className="w-48 shrink-0 overflow-y-auto bg-[hsl(222,42%,7%)] border-r border-border/60">
          {project.tracks.map((track) => (
            <TrackHeader
              key={track.id}
              track={track}
              selected={track.id === selectedTrackId}
              onSelect={() => selectTrack(track.id)}
              onMute={() => toggleMute(track.id)}
              onSolo={() => toggleSolo(track.id)}
              onArm={() => toggleArm(track.id)}
              onVolume={(v) => setTrackVolume(track.id, v)}
              onPan={(p) => setTrackPan(track.id, p)}
              onRemove={() => removeTrack(track.id)}
              onDuplicate={() => duplicateTrack(track.id)}
            />
          ))}
          <button
            onClick={() => addTrack('audio')}
            className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground hover:text-sky-400 hover:bg-sky-500/5 transition-colors border-b border-border/60"
          >
            <Plus className="w-3.5 h-3.5" /> Add Track
          </button>
        </div>

        {/* Track lanes */}
        <div className="flex-1 overflow-auto">
          <div style={{ width: timelineWidth, minHeight: '100%' }}>
            {project.tracks.map((track) => (
              <div
                key={track.id}
                className={cn(
                  'h-20 border-b border-border/40 relative',
                  track.id === selectedTrackId ? 'bg-sky-500/5' : 'bg-transparent'
                )}
                onClick={() => selectTrack(track.id)}
              >
                {/* grid lines */}
                {Array.from({ length: Math.ceil(maxTime) }).map((_, i) => (
                  <div key={i} className="absolute top-0 bottom-0 w-px bg-border/20" style={{ left: i * PX_PER_SECOND }} />
                ))}
                {/* clips */}
                {track.clips.map((clip) => (
                  <div
                    key={clip.id}
                    className={cn(
                      'absolute top-1.5 bottom-1.5 rounded-md border overflow-hidden cursor-move group',
                      clip.id === selectedClipId ? 'border-sky-400 ring-1 ring-sky-400/50' : 'border-border'
                    )}
                    style={{
                      left: clip.startTime * PX_PER_SECOND,
                      width: (clip.duration - clip.trimStart - clip.trimEnd) * PX_PER_SECOND,
                      background: `${track.color}25`,
                    }}
                    onClick={(e) => { e.stopPropagation(); selectClip(clip.id); selectTrack(track.id); }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setDragging({ clipId: clip.id, trackId: track.id, startX: e.clientX, origStart: clip.startTime });
                    }}
                  >
                    <div className="absolute inset-0 flex items-center px-1 gap-px overflow-hidden">
                      {(clip.peaks || []).map((p, i) => (
                        <div
                          key={i}
                          className="flex-1 min-w-px"
                          style={{
                            height: `${Math.max(2, p * 100)}%`,
                            background: track.color,
                            opacity: 0.7,
                          }}
                        />
                      ))}
                    </div>
                    <div className="absolute top-0 left-0 right-0 px-1.5 py-0.5 bg-black/40 text-[10px] truncate text-white/90">
                      {clip.fileName}
                    </div>
                    <button
                      className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-red-500/80 rounded p-0.5"
                      onClick={(e) => { e.stopPropagation(); removeClip(track.id, clip.id); }}
                    >
                      <Trash2 className="w-2.5 h-2.5 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Playhead overlay */}
      <PlayheadOverlay currentTime={currentTime} timelineWidth={timelineWidth} />
    </div>
  );
}

function PlayheadOverlay({ currentTime, timelineWidth }: { currentTime: number; timelineWidth: number }) {
  const x = currentTime * PX_PER_SECOND;
  return (
    <div className="absolute top-0 bottom-0 w-px bg-sky-400 pointer-events-none z-20" style={{ left: 192 + x }}>
      <div className="w-2.5 h-2.5 -translate-x-1/2 bg-sky-400 rotate-45" />
    </div>
  );
}

function TrackHeader({
  track, selected, onSelect, onMute, onSolo, onArm, onVolume, onPan, onRemove, onDuplicate,
}: {
  track: Track;
  selected: boolean;
  onSelect: () => void;
  onMute: () => void;
  onSolo: () => void;
  onArm: () => void;
  onVolume: (v: number) => void;
  onPan: (p: number) => void;
  onRemove: () => void;
  onDuplicate: () => void;
}) {
  const Icon = TRACK_TYPE_ICONS[track.type];
  return (
    <div
      className={cn(
        'p-2.5 border-b border-border/60 cursor-pointer transition-colors',
        selected ? 'bg-sky-500/10' : 'hover:bg-white/5'
      )}
      onClick={onSelect}
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="w-1 h-8 rounded-full" style={{ background: track.color }} />
        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
        <input
          className="bg-transparent text-xs font-medium flex-1 outline-none focus:bg-white/5 rounded px-1"
          value={track.name}
          onChange={(e) => useStudioStore.getState().renameTrack(track.id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
      <div className="flex items-center gap-1 mb-2">
        <button
          onClick={(e) => { e.stopPropagation(); onMute(); }}
          className={cn('w-6 h-5 rounded text-[10px] font-bold', track.muted ? 'bg-yellow-500 text-black' : 'bg-white/5 text-muted-foreground hover:text-foreground')}
        >M</button>
        <button
          onClick={(e) => { e.stopPropagation(); onSolo(); }}
          className={cn('w-6 h-5 rounded text-[10px] font-bold', track.solo ? 'bg-sky-500 text-white' : 'bg-white/5 text-muted-foreground hover:text-foreground')}
        >S</button>
        {track.type !== 'master' && (
          <button
            onClick={(e) => { e.stopPropagation(); onArm(); }}
            className={cn('w-6 h-5 rounded text-[10px] font-bold', track.armed ? 'bg-red-500 text-white animate-pulse-glow' : 'bg-white/5 text-muted-foreground hover:text-foreground')}
          >R</button>
        )}
        <div className="flex-1" />
        <button onClick={(e) => { e.stopPropagation(); onDuplicate(); }} className="text-muted-foreground hover:text-foreground p-0.5">
          <Copy className="w-3 h-3" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="text-muted-foreground hover:text-red-400 p-0.5">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-[9px] text-muted-foreground">VOL</span>
        <input
          type="range" min={0} max={1} step={0.01} value={track.volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 h-1 accent-sky-500"
        />
      </div>
      <div className="flex items-center gap-1.5 mt-1">
        <span className="text-[9px] text-muted-foreground">PAN</span>
        <input
          type="range" min={-1} max={1} step={0.01} value={track.pan}
          onChange={(e) => onPan(Number(e.target.value))}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 h-1 accent-sky-500"
        />
      </div>
    </div>
  );
}
