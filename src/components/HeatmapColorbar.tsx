import React from 'react';

interface HeatmapColorbarProps {
  title: string;
  unit: string;
  ticks: string[];
}

export const HeatmapColorbar: React.FC<HeatmapColorbarProps> = ({
  title,
  unit,
  ticks,
}) => {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-slate-700">{title}</span>
        <span className="font-mono-tabular text-slate-500">[{unit}]</span>
      </div>
      <div
        className="h-2.5 w-full rounded-sm border border-slate-200"
        style={{
          background:
            'linear-gradient(to right, #2563eb 0%, #06b6d4 25%, #eab308 50%, #f97316 75%, #b91c1c 100%)',
        }}
      />
      <div className="mt-1 flex justify-between font-mono-tabular text-[10px] text-slate-600">
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
};
