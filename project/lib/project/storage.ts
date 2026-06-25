import { Project, Track, EFFECT_DEFAULTS, TRACK_COLORS } from '@/types/studio';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { getCurrentUser } from '@/lib/supabase/auth';

const LOCAL_PROJECTS_KEY = 'karsaaz_projects';

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function createDefaultTrack(index: number, type: Track['type'] = 'audio', name?: string): Track {
  const names: Record<Track['type'], string> = {
    audio: 'Audio',
    vocal: 'Vocal',
    instrument: 'Instrument',
    drum: 'Drums',
    master: 'Master',
  };
  return {
    id: uid(),
    name: name || `${names[type]} ${index + 1}`,
    type,
    color: TRACK_COLORS[index % TRACK_COLORS.length],
    volume: 0.8,
    pan: 0,
    muted: false,
    solo: false,
    armed: false,
    clips: [],
    effects: [],
    instrument: type === 'instrument' || type === 'drum' ? {
      type: type === 'drum' ? 'drum' : 'synth',
      pattern: {
        rows: type === 'drum' ? ['Kick', 'Snare', 'Clap', 'Hat', 'OpenHat', 'Tom', 'Rim', 'Cymbal'] : [],
        steps: type === 'drum'
          ? Array.from({ length: 8 }, () => Array.from({ length: 16 }, () => false))
          : [],
      },
      notes: [],
    } : undefined,
  };
}

export function createDefaultProject(name = 'Untitled Project'): Project {
  const now = new Date().toISOString();
  return {
    id: uid(),
    name,
    bpm: 120,
    createdAt: now,
    updatedAt: now,
    tracks: [
      createDefaultTrack(0, 'drum', 'Drums'),
      createDefaultTrack(1, 'instrument', 'Synth'),
      createDefaultTrack(2, 'vocal', 'Vocal'),
      createDefaultTrack(3, 'audio', 'Audio 1'),
    ],
    masterSettings: { volume: 0.9, limiter: true, limiterThreshold: -3 },
  };
}

// Strip non-serializable data for storage (we keep bufferKey references; actual audio buffers
// are kept in-memory only and re-decoded on load from stored blob URLs if available)
function serializeProject(p: Project): Project {
  return JSON.parse(JSON.stringify(p));
}

// ---- Local fallback ----
function getLocalProjects(): Project[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveLocalProjects(projects: Project[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(projects));
}

// ---- Public API ----
export interface ProjectMeta {
  id: string;
  name: string;
  bpm: number;
  duration: number;
  track_count: number;
  created_at: string;
  updated_at: string;
}

export async function listProjects(): Promise<ProjectMeta[]> {
  if (isSupabaseConfigured && supabase) {
    const user = await getCurrentUser();
    if (!user) return [];
    const { data, error } = await supabase
      .from('projects')
      .select('id, name, bpm, duration, track_count, created_at, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (error) {
      console.warn('Supabase list error, falling back to local', error);
      return getLocalProjects().map(toMeta);
    }
    return (data || []) as ProjectMeta[];
  }
  return getLocalProjects().map(toMeta);
}

function toMeta(p: Project): ProjectMeta {
  const duration = p.tracks.reduce((acc, t) => {
    return Math.max(acc, t.clips.reduce((a, c) => Math.max(a, c.startTime + (c.duration - c.trimStart - c.trimEnd)), 0));
  }, 0);
  return {
    id: p.id,
    name: p.name,
    bpm: p.bpm,
    duration,
    track_count: p.tracks.length,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

export async function loadProject(id: string): Promise<Project | null> {
  if (isSupabaseConfigured && supabase) {
    const user = await getCurrentUser();
    if (!user) return null;
    const { data, error } = await supabase
      .from('projects')
      .select('data')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();
    if (error || !data) {
      console.warn('Supabase load error, falling back to local', error);
      const local = getLocalProjects().find((p) => p.id === id);
      return local || null;
    }
    return (data.data as unknown as Project) || null;
  }
  return getLocalProjects().find((p) => p.id === id) || null;
}

export async function saveProject(project: Project): Promise<{ ok: boolean; error: string | null }> {
  const updated = { ...project, updatedAt: new Date().toISOString() };
  const serialized = serializeProject(updated);

  if (isSupabaseConfigured && supabase) {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: 'Not authenticated' };
    const meta = toMeta(updated);
    const { error } = await supabase.from('projects').upsert({
      id: updated.id,
      user_id: user.id,
      name: updated.name,
      bpm: updated.bpm,
      data: serialized as any,
      duration: meta.duration,
      track_count: meta.track_count,
      updated_at: updated.updatedAt,
    });
    if (error) {
      console.warn('Supabase save error, falling back to local', error);
      saveLocal(updated);
      return { ok: true, error: null };
    }
    return { ok: true, error: null };
  }
  saveLocal(updated);
  return { ok: true, error: null };
}

function saveLocal(project: Project) {
  const all = getLocalProjects();
  const idx = all.findIndex((p) => p.id === project.id);
  if (idx >= 0) all[idx] = project;
  else all.push(project);
  saveLocalProjects(all);
}

export async function deleteProject(id: string): Promise<{ ok: boolean; error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: 'Not authenticated' };
    const { error } = await supabase.from('projects').delete().eq('id', id).eq('user_id', user.id);
    if (error) {
      console.warn('Supabase delete error, falling back to local', error);
    }
  }
  // always also remove from local
  const all = getLocalProjects().filter((p) => p.id !== id);
  saveLocalProjects(all);
  return { ok: true, error: null };
}

export async function duplicateProject(id: string): Promise<Project | null> {
  const original = await loadProject(id);
  if (!original) return null;
  const copy: Project = {
    ...JSON.parse(JSON.stringify(original)),
    id: uid(),
    name: `${original.name} (Copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await saveProject(copy);
  return copy;
}
