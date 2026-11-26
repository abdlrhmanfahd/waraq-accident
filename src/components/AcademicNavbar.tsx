import React from 'react';

export type PageId =
  | 'overview'
  | 'module1'
  | 'module2'
  | 'module3'
  | 'module4';

export interface PageDef {
  id: PageId;
  shortLabel: string;
  title: string;
  standardRef: string;
}

export const PAGES: PageDef[] = [
  {
    id: 'overview',
    shortLabel: 'Overview',
    title: 'System Abstract & Technical Specifications',
    standardRef: 'ADR 2025 / 49 CFR § 178.346',
  },
  {
    id: 'module1',
    shortLabel: '1. Side-Impact',
    title: 'Module 1: Side-Impact Kinematics & Underride Protection',
    standardRef: 'UNECE R73 / Matter.js 2D',
  },
  {
    id: 'module2',
    shortLabel: '2. Sloshing & RSC',
    title: 'Module 2: Elliptical Sloshing Dynamics & Active RSC',
    standardRef: 'UNECE R111 / Damped Pendulum',
  },
  {
    id: 'module3',
    shortLabel: '3. Containment',
    title: 'Module 3: Rollover Containment & Thermal/Vapor Dispersion',
    standardRef: 'ADR Ch. 6.8 / NFPA 30',
  },
  {
    id: 'module4',
    shortLabel: '4. Exposure',
    title: 'Module 4: Spatio-Temporal Exposure & Geofenced Routing',
    standardRef: 'NIOSH Hierarchy of Controls',
  },
];

interface AcademicNavbarProps {
  activePage: PageId;
  simTimeS: number;
  phase: 'idle' | 'running' | 'paused';
  onSelectPage: (page: PageId) => void;
}

export const AcademicNavbar: React.FC<AcademicNavbarProps> = ({
  activePage,
  simTimeS,
  phase,
  onSelectPage,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        {/* Left: ADR UN 1203 / 33 Formal Placard + Paper Title */}
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-11 w-14 flex-col items-center justify-center rounded-sm border-2 border-slate-900 bg-orange-500 text-slate-950"
            title="ADR Hazard ID 33 (Highly Flammable Liquid) / UN 1203 (Gasoline)"
          >
            <span className="font-mono-tabular text-[11px] font-extrabold leading-none">
              33
            </span>
            <div className="my-0.5 h-[1.5px] w-full bg-slate-900" />
            <span className="font-mono-tabular text-xs font-black leading-none">
              1203
            </span>
          </div>

          <div>
            <div className="font-academic text-base font-bold tracking-tight text-slate-900">
              51,000 L Elliptical Tanker Safety Simulation
            </div>
            <div className="text-[11px] text-slate-500">
              ADR / DOT-406 Engineering Standard •{' '}
              <span className="font-mono-tabular font-semibold text-slate-700">
                t = {simTimeS.toFixed(1)} s
              </span>{' '}
              ({phase.toUpperCase()})
            </div>
          </div>
        </div>

        {/* Minimalist Academic Page Tabs */}
        <nav aria-label="Simulation Modules" className="flex flex-wrap items-center gap-1">
          {PAGES.map((p) => {
            const active = activePage === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPage(p.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {p.shortLabel}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
