import React from 'react';
import { Flame, Pause, Play, RotateCcw } from 'lucide-react';
import { SCENARIO_PRESETS, ScenarioPresetId } from '../physics/constants';

interface SimulationToolbarProps {
  phase: 'idle' | 'running' | 'paused';
  activePreset: ScenarioPresetId | null;
  showForceRollover?: boolean;
  onSelectPreset: (id: ScenarioPresetId) => void;
  onStartImpact: () => void;
  onPause: () => void;
  onReset: () => void;
  onForceRollover: () => void;
}

export const SimulationToolbar: React.FC<SimulationToolbarProps> = ({
  phase,
  activePreset,
  showForceRollover = true,
  onSelectPreset,
  onStartImpact,
  onPause,
  onReset,
  onForceRollover,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Reference Case:
        </span>
        {SCENARIO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectPreset(preset.id)}
            className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
              activePreset === preset.id
                ? 'border-slate-900 bg-white text-slate-900 shadow-xs'
                : 'border-slate-200 bg-white/60 text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {phase === 'running' ? (
          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            <Pause className="h-3.5 w-3.5" />
            Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartImpact}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {phase === 'paused' ? 'Resume Simulation' : 'Run 110 km/h Impact'}
          </button>
        )}

        {showForceRollover && (
          <button
            type="button"
            onClick={onForceRollover}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
          >
            <Flame className="h-3.5 w-3.5" />
            Force Rollover
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>
    </div>
  );
};
