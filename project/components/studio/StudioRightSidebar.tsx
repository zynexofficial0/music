'use client';

import { useStudioStore } from '@/lib/studio/store';
import { Effect, EffectType, NOTES, SCALES } from '@/types/studio';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, Power } from 'lucide-react';
import { cn } from '@/lib/utils';

const EFFECT_LABELS: Record<EffectType, string> = {
  reverb: 'Reverb',
  delay: 'Delay',
  eq: 'EQ',
  compressor: 'Compressor',
  distortion: 'Distortion',
  filter: 'Filter',
  chorus: 'Chorus',
  limiter: 'Limiter',
  pitchCorrection: 'Pitch Correction / AutoTune',
  noiseGate: 'Noise Gate',
  highpass: 'High-Pass Filter',
  lowpass: 'Low-Pass Filter',
};

export function StudioRightSidebar() {
  const project = useStudioStore((s) => s.project);
  const selectedTrackId = useStudioStore((s) => s.selectedTrackId);
  const removeEffect = useStudioStore((s) => s.removeEffect);
  const toggleEffect = useStudioStore((s) => s.toggleEffect);
  const updateEffectParam = useStudioStore((s) => s.updateEffectParam);
  const updateEffectWet = useStudioStore((s) => s.updateEffectWet);

  const track = project.tracks.find((t) => t.id === selectedTrackId);

  if (!track) {
    return (
      <div className="w-72 bg-[hsl(222,42%,7%)] border-l border-border/60 flex items-center justify-center text-sm text-muted-foreground">
        Select a track to edit its settings
      </div>
    );
  }

  return (
    <div className="w-72 bg-[hsl(222,42%,7%)] border-l border-border/60 flex flex-col shrink-0">
      <div className="p-3 border-b border-border/60">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-6 rounded-full" style={{ background: track.color }} />
          <h3 className="font-semibold text-sm">{track.name}</h3>
        </div>
        <p className="text-xs text-muted-foreground capitalize">{track.type} track · {track.effects.length} effects</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {track.effects.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted-foreground">
            No effects yet. Add effects from the Effects tab in the left panel.
          </div>
        ) : (
          track.effects.map((effect) => (
            <EffectCard
              key={effect.id}
              effect={effect}
              onToggle={() => toggleEffect(track.id, effect.id)}
              onRemove={() => removeEffect(track.id, effect.id)}
              onParam={(key, value) => updateEffectParam(track.id, effect.id, key, value)}
              onWet={(w) => updateEffectWet(track.id, effect.id, w)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function EffectCard({
  effect, onToggle, onRemove, onParam, onWet,
}: {
  effect: Effect;
  onToggle: () => void;
  onRemove: () => void;
  onParam: (key: string, value: number | boolean | string) => void;
  onWet: (w: number) => void;
}) {
  return (
    <div className={cn('rounded-lg border p-3 transition-colors', effect.enabled ? 'border-border/60 bg-white/[0.03]' : 'border-border/30 bg-transparent opacity-60')}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold">{EFFECT_LABELS[effect.type]}</span>
        <div className="flex items-center gap-1.5">
          <Switch checked={effect.enabled} onCheckedChange={onToggle} className="scale-75" />
          <button onClick={onRemove} className="text-muted-foreground hover:text-red-400">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {effect.enabled && (
        <div className="space-y-2">
          {effect.type === 'pitchCorrection' && <PitchCorrectionControls effect={effect} onParam={onParam} />}
          {effect.type === 'reverb' && (
            <>
              <ParamSlider label="Decay" value={effect.params.decay as number} min={0.1} max={10} step={0.1} onChange={(v) => onParam('decay', v)} />
              <ParamSlider label="Pre-Delay" value={effect.params.preDelay as number} min={0} max={0.1} step={0.001} onChange={(v) => onParam('preDelay', v)} />
            </>
          )}
          {effect.type === 'delay' && (
            <>
              <ParamSlider label="Time" value={effect.params.time as number} min={0.01} max={1} step={0.01} onChange={(v) => onParam('time', v)} />
              <ParamSlider label="Feedback" value={effect.params.feedback as number} min={0} max={0.9} step={0.01} onChange={(v) => onParam('feedback', v)} />
            </>
          )}
          {effect.type === 'eq' && (
            <>
              <ParamSlider label="Low" value={effect.params.low as number} min={-12} max={12} step={0.5} onChange={(v) => onParam('low', v)} />
              <ParamSlider label="Mid" value={effect.params.mid as number} min={-12} max={12} step={0.5} onChange={(v) => onParam('mid', v)} />
              <ParamSlider label="High" value={effect.params.high as number} min={-12} max={12} step={0.5} onChange={(v) => onParam('high', v)} />
            </>
          )}
          {effect.type === 'compressor' && (
            <>
              <ParamSlider label="Threshold" value={effect.params.threshold as number} min={-60} max={0} step={1} onChange={(v) => onParam('threshold', v)} unit="dB" />
              <ParamSlider label="Ratio" value={effect.params.ratio as number} min={1} max={20} step={0.5} onChange={(v) => onParam('ratio', v)} />
              <ParamSlider label="Attack" value={effect.params.attack as number} min={0.001} max={0.1} step={0.001} onChange={(v) => onParam('attack', v)} unit="s" />
              <ParamSlider label="Release" value={effect.params.release as number} min={0.01} max={1} step={0.01} onChange={(v) => onParam('release', v)} unit="s" />
            </>
          )}
          {effect.type === 'distortion' && (
            <ParamSlider label="Amount" value={effect.params.amount as number} min={0} max={1} step={0.01} onChange={(v) => onParam('amount', v)} />
          )}
          {(effect.type === 'filter' || effect.type === 'lowpass' || effect.type === 'highpass') && (
            <>
              <ParamSlider label="Frequency" value={effect.params.frequency as number} min={20} max={20000} step={10} onChange={(v) => onParam('frequency', v)} unit="Hz" log />
              {effect.type === 'filter' && (
                <Select value={effect.params.type as string} onValueChange={(v) => onParam('type', v)}>
                  <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lowpass">Low-Pass</SelectItem>
                    <SelectItem value="highpass">High-Pass</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </>
          )}
          {effect.type === 'chorus' && (
            <>
              <ParamSlider label="Depth" value={effect.params.depth as number} min={0} max={1} step={0.01} onChange={(v) => onParam('depth', v)} />
              <ParamSlider label="Rate" value={effect.params.rate as number} min={0.1} max={10} step={0.1} onChange={(v) => onParam('rate', v)} unit="Hz" />
            </>
          )}
          {effect.type === 'limiter' && (
            <ParamSlider label="Threshold" value={effect.params.threshold as number} min={-20} max={0} step={0.5} onChange={(v) => onParam('threshold', v)} unit="dB" />
          )}
          {effect.type === 'noiseGate' && (
            <>
              <ParamSlider label="Threshold" value={effect.params.threshold as number} min={-80} max={0} step={1} onChange={(v) => onParam('threshold', v)} unit="dB" />
              <ParamSlider label="Attack" value={effect.params.attack as number} min={0.001} max={0.1} step={0.001} onChange={(v) => onParam('attack', v)} unit="s" />
              <ParamSlider label="Release" value={effect.params.release as number} min={0.01} max={1} step={0.01} onChange={(v) => onParam('release', v)} unit="s" />
            </>
          )}
          {/* Wet/dry for applicable effects */}
          {['reverb', 'delay', 'distortion', 'chorus'].includes(effect.type) && (
            <ParamSlider label="Wet" value={effect.wet} min={0} max={1} step={0.01} onChange={onWet} />
          )}
        </div>
      )}
    </div>
  );
}

function PitchCorrectionControls({ effect, onParam }: { effect: Effect; onParam: (key: string, value: number | boolean | string) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-[10px] text-muted-foreground w-12">Key</label>
        <Select value={effect.params.key as string} onValueChange={(v) => onParam('key', v)}>
          <SelectTrigger className="h-7 text-xs flex-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            {NOTES.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <label className="text-[10px] text-muted-foreground w-12">Scale</label>
        <Select value={effect.params.scale as string} onValueChange={(v) => onParam('scale', v)}>
          <SelectTrigger className="h-7 text-xs flex-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.keys(SCALES).map((s) => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <ParamSlider label="Retune Speed" value={effect.params.retune as number} min={0} max={100} step={1} onChange={(v) => onParam('retune', v)} />
      <ParamSlider label="Humanize" value={effect.params.humanize as number} min={0} max={100} step={1} onChange={(v) => onParam('humanize', v)} />
      <ParamSlider label="Correction Amount" value={effect.params.amount as number} min={0} max={100} step={1} onChange={(v) => onParam('amount', v)} />
      <div className="flex items-center justify-between pt-1">
        <label className="text-[10px] text-muted-foreground">Bypass</label>
        <Switch checked={!(effect.params.bypass as boolean)} onCheckedChange={(v) => onParam('bypass', !v)} className="scale-75" />
      </div>
      <p className="text-[9px] text-muted-foreground/70 pt-1">
        Pitch correction uses a Tone.PitchShift node. For full autotune, plug an AudioWorklet engine into lib/audio/engine.ts buildEffectNode.
      </p>
    </div>
  );
}

function ParamSlider({
  label, value, min, max, step, onChange, unit, log,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  unit?: string;
  log?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <label className="text-[10px] text-muted-foreground">{label}</label>
        <span className="text-[10px] text-sky-400 font-mono">{value.toFixed(step < 0.01 ? 3 : step < 1 ? 1 : 0)}{unit || ''}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 accent-sky-500"
      />
    </div>
  );
}
