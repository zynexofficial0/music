'use client';

import { useStudioStore } from '@/lib/studio/store';
import { toast } from 'sonner';

export function ClipEditor() {
  const project = useStudioStore((s) => s.project);
  const selectedClipId = useStudioStore((s) => s.selectedClipId);
  const trimClip = useStudioStore((s) => s.trimClip);

  const clip = project.tracks.flatMap((t) => t.clips.map((c) => ({ clip: c, track: t }))).find((x) => x.clip.id === selectedClipId);

  if (!clip) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
        Select an audio clip on the timeline to edit it.
      </div>
    );
  }

  const { clip: c, track } = clip;
  const effectiveDur = c.duration - c.trimStart - c.trimEnd;

  return (
    <div className="h-full overflow-auto p-4">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-medium">{c.fileName}</span>
        <span className="text-xs text-muted-foreground">on {track.name}</span>
      </div>
      <div className="grid grid-cols-2 gap-4 max-w-xl">
        <div>
          <label className="text-xs text-muted-foreground">Trim Start: {c.trimStart.toFixed(2)}s</label>
          <input
            type="range" min={0} max={Math.max(0, c.duration - 0.1)} step={0.01} value={c.trimStart}
            onChange={(e) => trimClip(track.id, c.id, Number(e.target.value), c.trimEnd)}
            className="w-full accent-sky-500"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Trim End: {c.trimEnd.toFixed(2)}s</label>
          <input
            type="range" min={0} max={Math.max(0, c.duration - c.trimStart - 0.1)} step={0.01} value={c.trimEnd}
            onChange={(e) => trimClip(track.id, c.id, c.trimStart, Number(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Position: {c.startTime.toFixed(2)}s</label>
          <input
            type="range" min={0} max={120} step={0.1} value={c.startTime}
            onChange={(e) => useStudioStore.getState().moveClip(track.id, c.id, Number(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Effective duration: {effectiveDur.toFixed(2)}s</label>
        </div>
      </div>
      {/* Waveform preview */}
      <div className="mt-6 h-24 bg-black/30 rounded-lg border border-border/40 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center px-2 gap-px">
          {(c.peaks || []).map((p, i) => (
            <div key={i} className="flex-1 min-w-px" style={{ height: `${Math.max(2, p * 100)}%`, background: track.color, opacity: 0.6 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
