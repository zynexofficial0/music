'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStudioStore } from '@/lib/studio/store';
import { createDefaultProject, saveProject } from '@/lib/project/storage';
import { getCurrentUser } from '@/lib/supabase/auth';
import { Loader2 } from 'lucide-react';

export default function StudioIndexPage() {
  const router = useRouter();
  const setProject = useStudioStore((s) => s.setProject);

  useEffect(() => {
    (async () => {
      const user = await getCurrentUser();
      if (!user) {
        const isDemo = new URLSearchParams(window.location.search).get('demo') === '1';
        if (!isDemo) {
          router.push('/login');
          return;
        }
      }
      const p = createDefaultProject('New Project');
      await saveProject(p);
      setProject(p);
      router.replace(`/studio/${p.id}`);
    })();
  }, [router, setProject]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
    </div>
  );
}
