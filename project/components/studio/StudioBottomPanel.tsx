'use client';

import { useStudioStore } from '@/lib/studio/store';
import { DrumSequencer } from '@/components/sequencer/DrumSequencer';
import { PianoRoll } from '@/components/piano-roll/PianoRoll';
import { Mixer } from '@/components/mixer/Mixer';
import { ClipEditor } from '@/components/studio/ClipEditor';
import { Sliders, Piano, Drum, Scissors } from 'lucide-react';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'drum', label: 'Drum Sequencer', icon: Drum },
  { id: 'piano', label: 'Piano Roll', icon: Piano },
  { id: 'mixer', label: 'Mixer', icon: Sliders },
  { id: 'clip', label: 'Clip Editor', icon: Scissors },
] as const;

export function StudioBottomPanel() {
  const bottomTab = useStudioStore((s) => s.bottomTab);
  const setBottomTab = useStudioStore((s) => s.setBottomTab);

  return (
    <div className="h-64 bg-[hsl(222,42%,7%)] border-t border-border/60 flex flex-col shrink-0">
      <div className="flex border-b border-border/60">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setBottomTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-xs transition-colors border-r border-border/40',
              bottomTab === tab.id ? 'text-sky-400 bg-sky-500/5 border-b-2 border-b-sky-400' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-hidden">
        {bottomTab === 'drum' && <DrumSequencer />}
        {bottomTab === 'piano' && <PianoRoll />}
        {bottomTab === 'mixer' && <Mixer />}
        {bottomTab === 'clip' && <ClipEditor />}
      </div>
    </div>
  );
}
