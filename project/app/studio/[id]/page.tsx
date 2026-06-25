'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useStudioStore } from '@/lib/studio/store';
import { loadProject } from '@/lib/project/storage';
import { getCurrentUser } from '@/lib/supabase/auth';
import { StudioTopBar } from '@/components/studio/StudioTopBar';
import { StudioLeftSidebar } from '@/components/studio/StudioLeftSidebar';
import { StudioTimeline } from '@/components/studio/StudioTimeline';
import { StudioBottomPanel } from '@/components/studio/StudioBottomPanel';
import { StudioRightSidebar } from '@/components/studio/StudioRightSidebar';
import { Loader2, Monitor } from 'lucide-react';

export default function StudioPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const loadProjectIntoStudio = useStudioStore((s) => s.loadProjectIntoStudio);
  const newProject = useStudioStore((s) => s.newProject);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const user = await getCurrentUser();
      if (!user) {
        // allow demo access via query but redirect otherwise
        const isDemo = new URLSearchParams(window.location.search).get('demo') === '1';
        if (!isDemo) {
          router.push('/login');
          return;
        }
      }
      if (projectId) {
        await loadProjectIntoStudio(projectId);
      } else {
        newProject();
      }
      setLoading(false);
    })();
  }, [projectId, loadProjectIntoStudio, newProject, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <StudioTopBar />
      <div className="flex-1 flex overflow-hidden relative">
        <StudioLeftSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <StudioTimeline />
          <StudioBottomPanel />
        </div>
        <StudioRightSidebar />
      </div>
      {/* Desktop recommended note */}
      <div className="md:hidden fixed bottom-4 inset-x-4 z-50 glass rounded-lg p-3 text-xs text-center text-muted-foreground flex items-center justify-center gap-2">
        <Monitor className="w-4 h-4" /> Desktop recommended for the studio experience.
      </div>
    </div>
  );
}
