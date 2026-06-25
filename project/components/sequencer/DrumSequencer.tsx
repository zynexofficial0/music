'use client';

import { useStudioStore } from '@/lib/studio/store';
import { playDrumHit, connectDrumKitToTrack, initAudio } from '@/lib/audio/engine';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function DrumSequencer() {
  const project = useStudioStore((s) => s.project);
  const setSequencerStep = useStudioStore((s) => s.setSequencerStep);
  const selectTrack = useStudioStore((s) => s.selectTrack);
  const selectedTrackId = useStudioStore((s) => s.selectedTrackId);
  const setAudioReady = useStudioStore((s) => s.setAudioReady);

  // find the selected drum track, or first drum track
  const drumTrack = project.tracks.find((t) => t.id === selectedTrackId && t.type === 'drum')
    || project.tracks.find((t) => t.type === 'drum');

  if (!drumTrack || !drumTrack.instrument?.pattern) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
        No drum track found. Add a Drum track from the Instruments panel.
      </div>
    );
  }

  const pattern = drumTrack.instrument.pattern;

  async function previewHit(row: string) {
    if (!useStudioStore.getState().audioReady) {
      await initAudio();
      setAudioReady(true);
    }
    connectDrumKitToTrack(drumTrack!.id);
    playDrumHit(row);
  }

  return (
    <div className="h-full overflow-auto p-3">
      <div className="flex items-center gap-3 mb-3">
        <span className="text-sm font-medium">{drumTrack.name}</span>
        <span className="text-xs text-muted-foreground">16-step sequencer</span>
        <button
          className="text-xs text-sky-400 hover:underline"
          onClick={() => selectTrack(drumTrack.id)}
        >select track</button>
      </div>
      <div className="space-y-1.5">
        {/* step numbers */}
        <div className="flex items-center gap-1 pl-24">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className={cn('w-9 text-center text-[10px]', i % 4 === 0 ? 'text-sky-400 font-bold' : 'text-muted-foreground')}>
              {i + 1}
            </div>
          ))}
        </div>
        {pattern.rows.map((row, r) => (
          <div key={r} className="flex items-center gap-1">
            <button
              onClick={() => previewHit(row)}
              className="w-24 text-xs text-left px-2 py-1.5 rounded bg-white/5 hover:bg-sky-500/10 hover:text-sky-400 transition-colors truncate"
            >
              {row}
            </button>
            {pattern.steps[r]?.map((on, s) => (
              <button
                key={s}
                onClick={() => setSequencerStep(drumTrack.id, r, s, !on)}
                className={cn(
                  'w-9 h-8 rounded border transition-all',
                  on
                    ? 'bg-sky-500 border-sky-400 shadow-[0_0_8px_hsl(199_89%_60%/0.5)]'
                    : s % 4 === 0
                    ? 'bg-white/5 border-border/60 hover:border-sky-500/50'
                    : 'bg-transparent border-border/40 hover:border-sky-500/30'
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
