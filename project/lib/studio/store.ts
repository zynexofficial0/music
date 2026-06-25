import { create } from 'zustand';
import { Project, Track, AudioClip, Effect, EffectType, EFFECT_DEFAULTS, TRACK_COLORS, MidiNote } from '@/types/studio';
import { createDefaultProject, createDefaultTrack, uid, saveProject, loadProject } from '@/lib/project/storage';
import { buildTrackGraph, disposeTrackGraph, setTrackVolume, setTrackPan, applyTrackMuteSolo, setBpm as engineSetBpm } from '@/lib/audio/engine';

interface StudioState {
  project: Project;
  selectedTrackId: string | null;
  selectedClipId: string | null;
  isPlaying: boolean;
  isRecording: boolean;
  currentTime: number;
  bottomTab: 'mixer' | 'piano' | 'drum' | 'clip';
  leftTab: 'files' | 'instruments' | 'effects' | 'samples' | 'presets';
  isDirty: boolean;
  isSaving: boolean;
  lastSaved: string | null;
  audioReady: boolean;

  // actions
  loadProjectIntoStudio: (id: string) => Promise<void>;
  newProject: (name?: string) => void;
  setProject: (p: Project) => void;
  setProjectName: (name: string) => void;
  setBpm: (bpm: number) => void;
  setMasterVolume: (vol: number) => void;
  save: () => Promise<void>;

  addTrack: (type?: Track['type']) => void;
  removeTrack: (id: string) => void;
  renameTrack: (id: string, name: string) => void;
  duplicateTrack: (id: string) => void;
  selectTrack: (id: string | null) => void;
  setTrackVolume: (id: string, vol: number) => void;
  setTrackPan: (id: string, pan: number) => void;
  toggleMute: (id: string) => void;
  toggleSolo: (id: string) => void;
  toggleArm: (id: string) => void;
  setTrackColor: (id: string, color: string) => void;

  addClipToTrack: (trackId: string, clip: AudioClip) => void;
  removeClip: (trackId: string, clipId: string) => void;
  moveClip: (trackId: string, clipId: string, newStart: number) => void;
  trimClip: (trackId: string, clipId: string, trimStart: number, trimEnd: number) => void;
  selectClip: (id: string | null) => void;

  addEffect: (trackId: string, type: EffectType) => void;
  removeEffect: (trackId: string, effectId: string) => void;
  toggleEffect: (trackId: string, effectId: string) => void;
  updateEffectParam: (trackId: string, effectId: string, key: string, value: number | boolean | string) => void;
  updateEffectWet: (trackId: string, effectId: string, wet: number) => void;

  setSequencerStep: (trackId: string, row: number, step: number, on: boolean) => void;
  addMidiNote: (trackId: string, note: Omit<MidiNote, 'id'>) => void;
  removeMidiNote: (trackId: string, noteId: string) => void;
  updateMidiNote: (trackId: string, noteId: string, patch: Partial<MidiNote>) => void;

  setPlaying: (p: boolean) => void;
  setRecording: (r: boolean) => void;
  setCurrentTime: (t: number) => void;
  setBottomTab: (t: StudioState['bottomTab']) => void;
  setLeftTab: (t: StudioState['leftTab']) => void;
  setAudioReady: (r: boolean) => void;
  rebuildGraph: (trackId: string) => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  project: createDefaultProject(),
  selectedTrackId: null,
  selectedClipId: null,
  isPlaying: false,
  isRecording: false,
  currentTime: 0,
  bottomTab: 'drum',
  leftTab: 'files',
  isDirty: false,
  isSaving: false,
  lastSaved: null,
  audioReady: false,

  loadProjectIntoStudio: async (id) => {
    const p = await loadProject(id);
    if (p) {
      // dispose old graphs
      get().project.tracks.forEach((t) => disposeTrackGraph(t.id));
      set({ project: p, selectedTrackId: p.tracks[0]?.id || null, isDirty: false, currentTime: 0 });
      engineSetBpm(p.bpm);
    }
  },

  newProject: (name) => {
    get().project.tracks.forEach((t) => disposeTrackGraph(t.id));
    const p = createDefaultProject(name);
    set({ project: p, selectedTrackId: p.tracks[0].id, selectedClipId: null, isDirty: false, currentTime: 0 });
    engineSetBpm(p.bpm);
  },

  setProject: (p) => {
    get().project.tracks.forEach((t) => disposeTrackGraph(t.id));
    set({ project: p, selectedTrackId: p.tracks[0]?.id || null, isDirty: false });
    engineSetBpm(p.bpm);
  },

  setProjectName: (name) => set((s) => ({ project: { ...s.project, name }, isDirty: true })),

  setBpm: (bpm) => {
    engineSetBpm(bpm);
    set((s) => ({ project: { ...s.project, bpm }, isDirty: true }));
  },

  setMasterVolume: (vol) => set((s) => ({ project: { ...s.project, masterSettings: { ...s.project.masterSettings, volume: vol } }, isDirty: true })),

  save: async () => {
    set({ isSaving: true });
    const { ok, error } = await saveProject(get().project);
    set({ isSaving: false, isDirty: !ok, lastSaved: ok ? new Date().toISOString() : null });
    if (!ok) console.error('Save error', error);
  },

  addTrack: (type = 'audio') => {
    const idx = get().project.tracks.length;
    const track = createDefaultTrack(idx, type);
    set((s) => ({
      project: { ...s.project, tracks: [...s.project.tracks, track] },
      selectedTrackId: track.id,
      isDirty: true,
    }));
  },

  removeTrack: (id) => {
    disposeTrackGraph(id);
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.filter((t) => t.id !== id) },
      selectedTrackId: s.selectedTrackId === id ? null : s.selectedTrackId,
      isDirty: true,
    }));
  },

  renameTrack: (id, name) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, name } : t) },
    isDirty: true,
  })),

  duplicateTrack: (id) => {
    const track = get().project.tracks.find((t) => t.id === id);
    if (!track) return;
    const copy: Track = JSON.parse(JSON.stringify(track));
    copy.id = uid();
    copy.name = `${track.name} Copy`;
    set((s) => ({
      project: { ...s.project, tracks: [...s.project.tracks, copy] },
      isDirty: true,
    }));
  },

  selectTrack: (id) => set({ selectedTrackId: id }),

  setTrackVolume: (id, vol) => {
    setTrackVolume(id, vol);
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, volume: vol } : t) },
      isDirty: true,
    }));
  },

  setTrackPan: (id, pan) => {
    setTrackPan(id, pan);
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, pan } : t) },
      isDirty: true,
    }));
  },

  toggleMute: (id) => {
    const track = get().project.tracks.find((t) => t.id === id);
    if (track) applyTrackMuteSolo({ ...track, muted: !track.muted });
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, muted: !t.muted } : t) },
      isDirty: true,
    }));
  },

  toggleSolo: (id) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, solo: !t.solo } : t) },
    isDirty: true,
  })),

  toggleArm: (id) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, armed: !t.armed } : t) },
    isDirty: true,
  })),

  setTrackColor: (id, color) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === id ? { ...t, color } : t) },
    isDirty: true,
  })),

  addClipToTrack: (trackId, clip) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, clips: [...t.clips, clip] } : t) },
    isDirty: true,
  })),

  removeClip: (trackId, clipId) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, clips: t.clips.filter((c) => c.id !== clipId) } : t) },
    selectedClipId: s.selectedClipId === clipId ? null : s.selectedClipId,
    isDirty: true,
  })),

  moveClip: (trackId, clipId, newStart) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, clips: t.clips.map((c) => c.id === clipId ? { ...c, startTime: Math.max(0, newStart) } : c) } : t) },
    isDirty: true,
  })),

  trimClip: (trackId, clipId, trimStart, trimEnd) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, clips: t.clips.map((c) => c.id === clipId ? { ...c, trimStart, trimEnd } : c) } : t) },
    isDirty: true,
  })),

  selectClip: (id) => set({ selectedClipId: id }),

  addEffect: (trackId, type) => {
    const effect: Effect = { id: uid(), ...EFFECT_DEFAULTS[type] };
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, effects: [...t.effects, effect] } : t) },
      isDirty: true,
    }));
    get().rebuildGraph(trackId);
  },

  removeEffect: (trackId, effectId) => {
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, effects: t.effects.filter((e) => e.id !== effectId) } : t) },
      isDirty: true,
    }));
    get().rebuildGraph(trackId);
  },

  toggleEffect: (trackId, effectId) => {
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, effects: t.effects.map((e) => e.id === effectId ? { ...e, enabled: !e.enabled } : e) } : t) },
      isDirty: true,
    }));
    get().rebuildGraph(trackId);
  },

  updateEffectParam: (trackId, effectId, key, value) => {
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, effects: t.effects.map((e) => e.id === effectId ? { ...e, params: { ...e.params, [key]: value } } : e) } : t) },
      isDirty: true,
    }));
    get().rebuildGraph(trackId);
  },

  updateEffectWet: (trackId, effectId, wet) => {
    set((s) => ({
      project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, effects: t.effects.map((e) => e.id === effectId ? { ...e, wet } : e) } : t) },
      isDirty: true,
    }));
    get().rebuildGraph(trackId);
  },

  setSequencerStep: (trackId, row, step, on) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => {
      if (t.id !== trackId || !t.instrument?.pattern) return t;
      const steps = t.instrument.pattern.steps.map((r, ri) => ri === row ? r.map((v, si) => si === step ? on : v) : r);
      return { ...t, instrument: { ...t.instrument, pattern: { ...t.instrument.pattern, steps } } };
    }) },
    isDirty: true,
  })),

  addMidiNote: (trackId, note) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId ? { ...t, instrument: { ...(t.instrument || { type: 'synth' as const, notes: [] }), notes: [...(t.instrument?.notes || []), { ...note, id: uid() }] } } : t) },
    isDirty: true,
  })),

  removeMidiNote: (trackId, noteId) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId && t.instrument ? { ...t, instrument: { ...t.instrument, notes: (t.instrument.notes || []).filter((n) => n.id !== noteId) } } : t) },
    isDirty: true,
  })),

  updateMidiNote: (trackId, noteId, patch) => set((s) => ({
    project: { ...s.project, tracks: s.project.tracks.map((t) => t.id === trackId && t.instrument ? { ...t, instrument: { ...t.instrument, notes: (t.instrument.notes || []).map((n) => n.id === noteId ? { ...n, ...patch } : n) } } : t) },
    isDirty: true,
  })),

  setPlaying: (p) => set({ isPlaying: p }),
  setRecording: (r) => set({ isRecording: r }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setBottomTab: (t) => set({ bottomTab: t }),
  setLeftTab: (t) => set({ leftTab: t }),
  setAudioReady: (r) => set({ audioReady: r }),

  rebuildGraph: (trackId) => {
    const track = get().project.tracks.find((t) => t.id === trackId);
    if (track && get().audioReady) {
      buildTrackGraph(track);
    }
  },
}));
