'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Download, Loader2, Check, FileAudio } from 'lucide-react';
import { useStudioStore } from '@/lib/studio/store';
import { exportProject, ExportProgress, ExportFormat } from '@/lib/export/render';
import { downloadBlob } from '@/lib/export/wav';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function ExportModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const project = useStudioStore((s) => s.project);
  const [fileName, setFileName] = useState(project.name);
  const [format, setFormat] = useState<ExportFormat>('wav');
  const [progress, setProgress] = useState<ExportProgress>({ stage: 'idle', message: '', progress: 0 });
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    setProgress({ stage: 'preparing', message: 'Preparing...', progress: 0 });
    await exportProject(project, { format, fileName }, (p) => setProgress(p));
    setExporting(false);
    if (progress.stage === 'error' || progress.stage === 'done') {
      toast.success('Export complete');
    }
  }

  const stage = progress.stage;
  const isDone = stage === 'done' && !!progress.blob;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!exporting) onOpenChange(o); }}>
      <DialogContent className="glass max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FileAudio className="w-5 h-5 text-sky-400" /> Export Song</DialogTitle>
          <DialogDescription>Render your project to a downloadable audio file.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="filename">File name</Label>
            <Input id="filename" value={fileName} onChange={(e) => setFileName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Format</Label>
            <Select value={format} onValueChange={(v) => setFormat(v as ExportFormat)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="wav">WAV (16-bit PCM)</SelectItem>
                <SelectItem value="mp3" disabled>MP3 (coming soon)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="text-xs text-muted-foreground bg-white/5 rounded-md p-3">
            <p>Export renders all tracks, clips, drum patterns, and synth notes through the offline audio pipeline, applying track volumes, pan, and enabled effects.</p>
          </div>

          {exporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                  {progress.message}
                </span>
                <span className="text-muted-foreground">{Math.round(progress.progress * 100)}%</span>
              </div>
              <Progress value={progress.progress * 100} className="h-1.5" />
            </div>
          )}

          {isDone && progress.blob && (
            <div className="flex items-center gap-3 p-3 rounded-md bg-green-500/10 border border-green-500/20">
              <Check className="w-5 h-5 text-green-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-400">Export ready!</p>
                <p className="text-xs text-muted-foreground">{(progress.blob.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <Button size="sm" onClick={() => downloadBlob(progress.blob!, `${fileName}.${format === 'mp3' ? 'wav' : format}`)}>
                <Download className="w-3.5 h-3.5 mr-1.5" /> Download
              </Button>
            </div>
          )}

          {stage === 'error' && (
            <div className="p-3 rounded-md bg-red-500/10 border border-red-500/20 text-sm text-red-400">
              {progress.message}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={exporting}>Cancel</Button>
          <Button onClick={handleExport} disabled={exporting || isDone} className="glow-blue">
            {exporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
            {isDone ? 'Exported' : 'Export Mix'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
