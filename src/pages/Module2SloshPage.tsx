import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TANKER_SPECS, THRESHOLDS } from '../physics/constants';
import { SimulationSnapshot } from '../physics/simulationController';
import { ThreeSceneCanvas } from '../three/ThreeSceneCanvas';

interface Module2SloshPageProps {
  snapshot: SimulationSnapshot;
  onChangeFill: (fill: number) => void;
  onToggleBaffles: () => void;
  onToggleRSC: () => void;
}

export const Module2SloshPage: React.FC<Module2SloshPageProps> = ({
  snapshot,
  onChangeFill,
  onToggleBaffles,
  onToggleRSC,
}) => {
  const { baseline, compliant, fillPercent, telemetry } = snapshot;
  const inDangerZone = fillPercent >= 50 && fillPercent <= 70;

  return (
    <div className="space-y-8 py-4">
      {/* Header & Controls */}
      <section className="space-y-4 border-b border-slate-200 pb-6">
        <div>
          <div className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Module 02 • UNECE R111 / Damped Mechanical Pendulum Dynamics
          </div>
          <h1 className="font-academic mt-1 text-2xl font-bold text-slate-950">
            Elliptical Cross-Section Fluid Sloshing &amp; Active Roll Stability Control (RSC)
          </h1>
          <p className="mt-2 max-w-4xl text-xs leading-relaxed text-slate-600">
            3D cutaway visualization of the 2.48 m × 1.76 m elliptical shell showing live
            free-surface sloshing coupled to chassis roll dynamics. Partial fill levels
            (50%–70%) maximize the mobile sloshing mass fraction inside the tank.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Fill Level Slider */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                Payload Fill Level (f)
              </span>
              <span
                className={`font-mono-tabular rounded px-2 py-0.5 text-xs font-bold ${
                  inDangerZone
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-800'
                }`}
              >
                {fillPercent}% —{' '}
                {Math.round(
                  (TANKER_SPECS.CAPACITY_LITERS * fillPercent) / 100
                ).toLocaleString()}{' '}
                L
              </span>
            </div>

            <div className="relative mt-3">
              <div
                className="pointer-events-none absolute top-1 h-2 rounded bg-rose-200"
                style={{
                  left: `${((50 - 20) / 80) * 100}%`,
                  width: `${((70 - 50) / 80) * 100}%`,
                }}
              />
              <input
                type="range"
                min={20}
                max={100}
                step={1}
                value={fillPercent}
                aria-label="Fill Level Slider"
                onChange={(e) => onChangeFill(Number(e.target.value))}
                className="relative z-10 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-900"
              />
              <div className="mt-1 flex justify-between font-mono-tabular text-[10px] text-slate-500">
                <span>20%</span>
                <span className="font-semibold text-rose-700">
                  50%–70% Peak Slosh Amplification Band
                </span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* Baffles & Active RSC Toggles */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
            <button
              type="button"
              onClick={onToggleBaffles}
              className={`flex items-center justify-between rounded-lg border p-3.5 text-left transition ${
                snapshot.compliantToggles.internalBaffles
                  ? 'border-emerald-300 bg-emerald-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                <div className="text-xs font-bold text-slate-900">Internal Baffles</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  ζ = 0.44 damped compartments
                </div>
              </div>
              <span
                className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                  snapshot.compliantToggles.internalBaffles
                    ? 'bg-emerald-600'
                    : 'bg-slate-300'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white transition-transform ${
                    snapshot.compliantToggles.internalBaffles
                      ? 'translate-x-4'
                      : 'translate-x-0'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleRSC}
              className={`flex items-center justify-between rounded-lg border p-3.5 text-left transition ${
                snapshot.compliantToggles.activeRSC
                  ? 'border-emerald-300 bg-emerald-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                <div className="text-xs font-bold text-slate-900">Active RSC (&gt; 0.35g)</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  Torque cut + outer-wheel braking
                </div>
              </div>
              <span
                className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                  snapshot.compliantToggles.activeRSC
                    ? 'bg-emerald-600'
                    : 'bg-slate-300'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white transition-transform ${
                    snapshot.compliantToggles.activeRSC
                      ? 'translate-x-4'
                      : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Split-Screen 3D Cutaway Viewports */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-academic text-sm font-bold text-slate-900">
              Fig. 2.1 — Baseline Unbaffled Elliptical Cutaway
            </h2>
            <span className="font-mono-tabular text-xs font-semibold text-rose-700">
              Roll: {baseline.slosh.rollAngleDeg.toFixed(1)}° | CoG:{' '}
              {baseline.slosh.cogShiftCm >= 0 ? '+' : ''}
              {baseline.slosh.cogShiftCm.toFixed(1)} cm
            </span>
          </div>
          <ThreeSceneCanvas
            side={baseline}
            mode="slosh"
            defaultCamera="rear"
            heightClass="h-[340px]"
            caption="Yellow sphere: live CoG; Red arrow: Lateral Force (Fy); Red vertical planes: Wheelbase Stability Limit (±1.08 m)."
          />
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-academic text-sm font-bold text-slate-900">
              Fig. 2.2 — Compliant Baffled Tank + Active RSC
            </h2>
            <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
              {compliant.slosh.rscActive ? 'ACTIVE RSC ENGAGED • ' : ''}
              Roll: {compliant.slosh.rollAngleDeg.toFixed(1)}° | CoG:{' '}
              {compliant.slosh.cogShiftCm >= 0 ? '+' : ''}
              {compliant.slosh.cogShiftCm.toFixed(1)} cm
            </span>
          </div>
          <ThreeSceneCanvas
            side={compliant}
            mode="slosh"
            defaultCamera="rear"
            heightClass="h-[340px]"
            caption="Perforated internal baffles restrict slosh mass fraction by 70%; Active RSC arrests lateral impulse above 0.35 g."
          />
        </div>
      </section>

      {/* Academic Light-Mode Recharts Telemetry */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="font-academic mb-3 text-sm font-bold text-slate-900">
            Fig. 2.3 — Lateral Acceleration Time-History (g)
          </h3>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry} margin={{ top: 5, right: 16, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="timeS" stroke="#64748b" tick={{ fontSize: 10 }} tickFormatter={(v) => `${v}s`} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} domain={[-0.1, 0.8]} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine
                  y={THRESHOLDS.RSC_LATERAL_G}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{ value: '0.35g RSC', position: 'insideTopRight', fill: '#059669', fontSize: 10 }}
                />
                <Line type="monotone" dataKey="baselineLatG" name="Baseline (g)" stroke="#dc2626" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="compliantLatG" name="Compliant (g)" stroke="#2563eb" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="font-academic mb-3 text-sm font-bold text-slate-900">
            Fig. 2.4 — Chassis Roll Angle (°) &amp; CoG Lateral Shift (cm)
          </h3>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry} margin={{ top: 5, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="timeS" stroke="#64748b" tick={{ fontSize: 10 }} tickFormatter={(v) => `${v}s`} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', fontSize: '11px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="baselineRollDeg" name="Baseline Roll (°)" stroke="#dc2626" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="compliantRollDeg" name="Compliant Roll (°)" stroke="#059669" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="baselineCogCm" name="Baseline CoG (cm)" stroke="#d97706" strokeWidth={1.5} strokeDasharray="3 3" dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Governing Equations */}
      <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
        <h3 className="font-academic text-sm font-bold text-slate-900">
          Elliptical Damped Mechanical Pendulum Equations
        </h3>
        <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded border border-slate-200 bg-white p-3 font-mono-tabular text-xs text-slate-800">
            θ̈_p + 2ζω_n θ̇_p + ω_n² sin(θ_p) = (a_y / L_p) cos(θ_p) + (g / L_p) sin(φ) cos(θ_p)
          </div>
          <div className="rounded border border-slate-200 bg-white p-3 font-mono-tabular text-xs text-slate-800">
            LTR = |x_CoG| / (T_w / 2) ≥ 1.0 ⇒ Static Rollover Limit (±108 cm)
          </div>
        </div>
      </section>
    </div>
  );
};
