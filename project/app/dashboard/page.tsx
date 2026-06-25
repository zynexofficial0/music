'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Music, Plus, Search, MoreVertical, Trash2, Copy, Play, Clock, Loader2, LogOut, Layers, Gauge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { listProjects, deleteProject, duplicateProject, createDefaultProject, saveProject, ProjectMeta } from '@/lib/project/storage';
import { getCurrentUser, signOut, onAuthChange, AuthUser } from '@/lib/supabase/auth';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-sky-400" /></div>}>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDemo = searchParams.get('demo') === '1';

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectMeta[]>([]);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const refresh = useCallback(async () => {
    const list = await listProjects();
    setProjects(list);
  }, []);

  useEffect(() => {
    (async () => {
      const u = await getCurrentUser();
      if (!u && !isDemo) {
        router.push('/login');
        return;
      }
      setUser(u);
      await refresh();
      setLoading(false);
    })();
    const unsub = onAuthChange((nu) => { if (!nu && !isDemo) router.push('/login'); });
    return unsub;
  }, [router, isDemo, refresh]);

  async function handleNew() {
    setCreating(true);
    const p = createDefaultProject(`New Project ${projects.length + 1}`);
    await saveProject(p);
    toast.success('Project created');
    router.push(`/studio/${p.id}`);
  }

  async function handleDelete(id: string) {
    await deleteProject(id);
    setDeleteId(null);
    toast.success('Project deleted');
    refresh();
  }

  async function handleDuplicate(id: string) {
    await duplicateProject(id);
    toast.success('Project duplicated');
    refresh();
  }

  const filtered = projects.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-mesh">
      {/* Header */}
      <header className="border-b border-border/40 glass sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center glow-blue">
              <Music className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-lg">Karsaaz<span className="text-sky-400"> Studio</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.email || 'demo@karsaaz.studio'}</span>
            <Button variant="ghost" size="sm" onClick={async () => { await signOut(); router.push('/'); }}>
              <LogOut className="w-4 h-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your Projects</h1>
            <p className="text-muted-foreground mt-1">Create, open, and manage your studio sessions.</p>
          </div>
          <Button onClick={handleNew} disabled={creating} className="glow-blue">
            {creating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            New Project
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-md mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Projects grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center mx-auto mb-6">
              <Music className="w-8 h-8 text-sky-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">{projects.length === 0 ? 'No projects yet' : 'No projects match your search'}</h3>
            <p className="text-muted-foreground mb-6">{projects.length === 0 ? 'Create your first project to start making music.' : 'Try a different search term.'}</p>
            {projects.length === 0 && <Button onClick={handleNew} className="glow-blue"><Plus className="w-4 h-4 mr-2" /> Create your first project</Button>}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
              >
                <Card className="p-5 glass group hover:border-sky-500/40 transition-all cursor-pointer" onClick={() => router.push(`/studio/${p.id}`)}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-sky-500/20 to-blue-600/20 border border-sky-500/20 flex items-center justify-center">
                      <Music className="w-6 h-6 text-sky-400" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuItem onClick={() => router.push(`/studio/${p.id}`)}>
                          <Play className="w-4 h-4 mr-2" /> Open
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDuplicate(p.id)}>
                          <Copy className="w-4 h-4 mr-2" /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-400" onClick={() => setDeleteId(p.id)}>
                          <Trash2 className="w-4 h-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <h3 className="font-semibold text-lg mb-1 truncate">{p.name}</h3>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                    <span className="flex items-center gap-1"><Gauge className="w-3.5 h-3.5" /> {p.bpm} BPM</span>
                    <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {p.track_count} tracks</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {formatDuration(p.duration)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Updated {formatDistanceToNow(new Date(p.updated_at), { addSuffix: true })}
                    </span>
                    <Button size="sm" variant="outline" className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-3.5 h-3.5 mr-1" /> Open Studio
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone. The project and all its data will be permanently removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => deleteId && handleDelete(deleteId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function formatDuration(seconds: number): string {
  if (!seconds) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
