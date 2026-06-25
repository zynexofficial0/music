'use client';

import { useRef, useState, useEffect } from 'react';
import { useStudioStore } from '@/lib/studio/store';
import { playSynthNote, initAudio } from '@/lib/audio/engine';
import { midiToName, MidiNote } from '@/types/studio';
import { cn } from '@/lib/utils';

const PX_PER_BEAT = 30;
const ROW_HEIGHT = 14;
const MIN_MIDI = 36; // C2
const MAX_MIDI = 84; // C6
const NUM_BEATS = 16;

export function PianoRoll() {
  const project = useStudioStore((s) => s.project);
  const selectedTrackId = useStudioStore((s) => s.selectedTrackId);
  const addMidiNote = useStudioStore((s) => s.addMidiNote);
  const removeMidiNote = useStudioStore((s) => s.removeMidiNote);
  const updateMidiNote = useStudioStore((s) => s.updateMidiNote);
  const setAudioReady = useStudioStore((s) => s.setAudioReady);

  const track = project.tracks.find((t) => t.id === selectedTrackId && (t.type === 'instrument' || t.type === 'drum'))
    || project.tracks.find((t) => t.type === 'instrument');

  const [dragging, setDragging] = useState<{ noteId: string; startX: number; origStart: number } | null>(null);
  const [resizing, setResizing] = useState<{ noteId: string; startX: number; origDur: number } | null>(null);
  const rollRef = useRef<HTMLDivElement>(null);

  if (!track) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
        No instrument track found. Add an instrument track from the Instruments panel.
      </div>
    );
  }

  const notes = track.instrument?.notes || [];

  async function handleGridClick(e: React.MouseEvent) {
    if (!rollRef.current) return;
    const rect = rollRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left + rollRef.current.scrollLeft;
    const y = e.clientY - rect.top + rollRef.current.scrollTop;
    const beat = Math.floor(x / PX_PER_BEAT);
    const row = Math.floor(y / ROW_HEIGHT);
    const midi = MAX_MIDI - row;
    if (midi < MIN_MIDI || midi > MAX_MIDI || beat < 0 || beat >= NUM_BEATS) return;

    if (!useStudioStore.getState().audioReady) {
      await initAudio();
      setAudioReady(true);
      useStudioStore.getState().rebuildGraph(track!.id);
    }
    playSynthNote(track!, midi, '8n');
    addMidiNote(track!.id, { pitch: midi, start: beat, duration: 1, velocity: 0.8 });
  }

  useEffectDragging(dragging, resizing, updateMidiNote);

  const totalRows = MAX_MIDI - MIN_MIDI + 1;

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 p-3 pb-2">
        <span className="text-sm font-medium">{track.name}</span>
        <span className="text-xs text-muted-foreground">Click to add notes · drag to move · drag right edge to resize · click note to delete</span>
      </div>
      <div className="flex-1 overflow-auto relative" ref={rollRef}>
        <div className="relative" style={{ width: NUM_BEATS * PX_PER_BEAT, height: totalRows * ROW_HEIGHT }} onClick={handleGridClick}>
          {/* row backgrounds */}
          {Array.from({ length: totalRows }).map((_, i) => {
            const midi = MAX_MIDI - i;
            const isBlack = [1, 3, 6, 8, 10].includes(midi % 12);
            return (
              <div
                key={i}
                className={cn('absolute left-0 right-0', isBlack ? 'bg-white/[0.02]' : 'bg-transparent')}
                style={{ top: i * ROW_HEIGHT, height: ROW_HEIGHT }}
              />
            );
          })}
          {/* beat lines */}
          {Array.from({ length: NUM_BEATS + 1 }).map((_, i) => (
            <div key={i} className={cn('absolute top-0 bottom-0 w-px', i % 4 === 0 ? 'bg-border/60' : 'bg-border/20')} style={{ left: i * PX_PER_BEAT }} />
          ))}
          {/* row lines */}
          {Array.from({ length: totalRows + 1 }).map((_, i) => (
            <div key={i} className="absolute left-0 right-0 h-px bg-border/10" style={{ top: i * ROW_HEIGHT }} />
          ))}
          {/* note labels (left gutter) */}
          {Array.from({ length: totalRows }).map((_, i) => {
            const midi = MAX_MIDI - i;
            if (midi % 12 === 0) {
              return (
                <div key={i} className="absolute text-[9px] text-muted-foreground -left-12 flex items-center" style={{ top: i * ROW_HEIGHT, height: ROW_HEIGHT }}>
                  {midiToName(midi)}
                </div>
              );
            }
            return null;
          })}
          {/* notes */}
          {notes.map((note) => {
            const row = MAX_MIDI - note.pitch;
            return (
              <div
                key={note.id}
                className="absolute rounded-sm bg-sky-500/80 border border-sky-400 cursor-move group hover:bg-sky-400"
                style={{
                  left: note.start * PX_PER_BEAT,
                  top: row * ROW_HEIGHT + 1,
                  width: Math.max(8, note.duration * PX_PER_BEAT - 1),
                  height: ROW_HEIGHT - 2,
                }}
                onClick={(e) => { e.stopPropagation(); removeMidiNote(track.id, note.id); }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDragging({ noteId: note.id, startX: e.clientX, origStart: note.start });
                }}
              >
                <div
                  className="absolute right-0 top-0 bottom-0 w-1.5 bg-sky-300/60 cursor-ew-resize"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    setResizing({ noteId: note.id, startX: e.clientX, origDur: note.duration });
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function useEffectDragging(
  dragging: { noteId: string; startX: number; origStart: number } | null,
  resizing: { noteId: string; startX: number; origDur: number } | null,
  update: (trackId: string, noteId: string, patch: Partial<MidiNote>) => void
) {
  const trackId = useStudioStore.getState().selectedTrackId;
  useEffect(() => {
    function move(e: MouseEvent) {
      if (dragging) {
        const dx = e.clientX - dragging.startX;
        const newStart = Math.max(0, dragging.origStart + dx / PX_PER_BEAT);
        if (trackId) update(trackId, dragging.noteId, { start: Math.round(newStart) });
      } else if (resizing) {
        const dx = e.clientX - resizing.startX;
        const newDur = Math.max(0.5, resizing.origDur + dx / PX_PER_BEAT);
        if (trackId) update(trackId, resizing.noteId, { duration: Math.round(newDur * 2) / 2 });
      }
    }
    function up() {
      // handled by parent re-render
    }
    if (dragging || resizing) {
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      return () => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
    }
  }, [dragging, resizing]);
}
