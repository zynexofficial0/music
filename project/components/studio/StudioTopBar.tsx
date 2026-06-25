'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Pause, Square, Circle, Save, Download, Undo2, Redo2, Music, Volume2, Loader2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStudioStore } from '@/lib/studio/store';
import { initAudio, play, pause, stop, setMasterVolume, setBpm as engineSetBpm, getTransportSeconds } from '@/lib/audio/engine';
import { toast } from 'sonner';
import { ExportModal } from '@/components/export/ExportModal';
import { useRecorder } from '@/hooks/use-recorder';

export function StudioTopBar() {
  const project = useStudioStore((s) => s.project);
  const setProjectName = useStudioStore((s) => s.setProjectName);
  const setBpm = useStudioStore((s) => s.setBpm);
  const setMasterVolume = useStudioStore((s) => s.setMasterVolume);
  const save = useStudioStore((s) => s.save);
  const isSaving = useStudioStore((s) => s.isSaving);
  const isDirty = useStudioStore((s) => s.isDirty);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const setPlaying = useStudioStore((s) => s.setPlaying);
  const setAudioReady = useStudioStore((s) => s.setAudioReady);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const currentTime = useStudioStore((s) => s.currentTime);

  const [exportOpen, setExportOpen] = useState(false);
  const { isRecording, startRecording, stopRecording } = useRecorder();

  useEffect(() => {
    engineSetBpm(project.bpm);
  }, [project.bpm]);

  useEffect(() => {
    setMasterVolume(project.masterSettings.volume);
  }, [project.masterSettings.volume]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(getTransportSeconds());
    }, 50);
    return () => clearInterval(interval);
  }, [setCurrentTime]);

  async function handlePlay() {
    if (!useStudioStore.getState().audioReady) {
      await initAudio();
      setAudioReady(true);
      const { project: p } = useStudioStore.getState();
      p.tracks.forEach((t) => useStudioStore.getState().rebuildGraph(t.id));
    }
    play();
    setPlaying(true);
  }

  function handlePause() {
    pause();
    setPlaying(false);
  }

  function handleStop() {
    stop();
    setPlaying(false);
    setCurrentTime(0);
  }

  async function handleRecord() {
    if (isRecording) {
      stopRecording();
    } else {
      await startRecording();
    }
  }

  async function handleSave() {
    await save();
    toast.success('Project saved');
  }

  function formatTime(s: number): string {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    const ms = Math.floor((s % 1) * 100);
    return `${m}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }

  return (
    <>
      <div className="h-14 bg-[hsl(222,42%,7%)] border-b border-border/60 flex items-center px-3 gap-2 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2 px-2 hover:opacity-80 transition-opacity">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center">
            <Music className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm hidden lg:block">Karsaaz</span>
        </Link>

        <div className="w-px h-6 bg-border/60" />

        <Input
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
          className="h-8 w-40 lg:w-56 bg-transparent border-transparent hover:border-border focus-visible:border-border text-sm font-medium"
        />

        <Button variant="ghost" size="sm" className="h-8 px-2" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : isDirty ? <Save className="w-4 h-4" /> : <Check className="w-4 h-4 text-green-400" />}
          <span className="hidden lg:inline ml-1.5 text-xs">{isSaving ? 'Saving' : isDirty ? 'Save' : 'Saved'}</span>
        </Button>

        <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setExportOpen(true)}>
          <Download className="w-4 h-4" />
          <span className="hidden lg:inline ml-1.5 text-xs">Export</span>
        </Button>

        <div className="w-px h-6 bg-border/60" />

        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-40" disabled>
          <Undo2 className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-40" disabled>
          <Redo2 className="w-4 h-4" />
        </Button>

        <div className="w-px h-6 bg-border/60" />

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={isPlaying ? handlePause : handlePlay}>
            {isPlaying ? <Pause className="w-4 h-4 text-sky-400" /> : <Play className="w-4 h-4 text-sky-400" />}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleStop}>
            <Square className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleRecord}>
            <Circle className={`w-4 h-4 ${isRecording ? 'text-red-500 animate-pulse-glow' : 'text-red-500'}`} />
          </Button>
        </div>

        <div className="px-3 py-1 rounded-md bg-[hsl(222,40%,10%)] border border-border/60 font-mono text-sm text-sky-400 min-w-[90px] text-center">
          {formatTime(currentTime)}
        </div>

        <div className="flex items-center gap-1.5 px-2">
          <span className="text-xs text-muted-foreground">BPM</span>
          <Input
            type="number"
            value={project.bpm}
            onChange={(e) => setBpm(Number(e.target.value) || 120)}
            className="h-8 w-16 text-sm font-mono"
            min={40}
            max={300}
          />
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2 px-2">
          <Volume2 className="w-4 h-4 text-muted-foreground" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={project.masterSettings.volume}
            onChange={(e) => setMasterVolume(Number(e.target.value))}
            className="w-20 accent-sky-500"
          />
        </div>
      </div>

      <ExportModal open={exportOpen} onOpenChange={setExportOpen} />
    </>
  );
}
