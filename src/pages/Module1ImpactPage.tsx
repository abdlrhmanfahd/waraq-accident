import React from 'react';
import { SimulationSnapshot } from '../physics/simulationController';
import { SEDAN_SPECS } from '../physics/constants';
import { ThreeSceneCanvas } from '../three/ThreeSceneCanvas';
import { HeatmapColorbar } from '../components/HeatmapColorbar';

interface Module1ImpactPageProps {
  snapshot: SimulationSnapshot;
  onToggleGuard: () => void;
}

export const Module1ImpactPage: React.FC<Module1ImpactPageProps> = ({
  snapshot,
  onToggleGuard,
}) => {
  const { baseline, compliant } = snapshot;

  return (
    <div className="space-y-8 py-4">
      {/* Header & Engineering Control Toggle */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="max-w-3xl">
          <div className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Module 01 • UNECE R73 / Matter.js Rigid-Body Collision Solver
          </div>
          <h1 className="font-academic mt-1 text-2xl font-bold text-slate-950">
            Side-Impact Kinematics &amp; Structural Side Underride Guard
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            A {SEDAN_SPECS.MASS_KG.toLocaleString()} kg passenger sedan traveling at{' '}
            <strong className="text-slate-900">{SEDAN_SPECS.SPEED_KMH} km/h</strong> (30.56 m/s)
            weaves into the rear-right flank of the 51,000 L elliptical tanker. Both vehicles
            feature standard rear bumpers and top rollover coaming; the Compliant unit adds a
            structural steel side underride guard.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleGuard}
          className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 text-left transition ${
            snapshot.compliantToggles.sideUnderrideGuard
              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
              : 'border-slate-300 bg-white text-slate-700'
          }`}
        >
          <div>
            <div className="text-xs font-bold">Compliant Side Underride Guard</div>
            <div className="text-[11px] text-slate-600">
              {snapshot.compliantToggles.sideUnderrideGuard
                ? 'ACTIVE — Steel deflection beam installed'
                : 'DISABLED — Rear-right tires exposed'}
            </div>
          </div>
          <span
            className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition ${
              snapshot.compliantToggles.sideUnderrideGuard
                ? 'bg-emerald-600'
                : 'bg-slate-300'
            }`}
          >
            <span
              className={`h-4 w-4 rounded-full bg-white transition-transform ${
                snapshot.compliantToggles.sideUnderrideGuard
                  ? 'translate-x-4'
                  : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </section>

      {/* Split-Screen 3D Viewports */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-academic text-sm font-bold text-slate-900">
              Fig. 1.1 — Baseline (Unmitigated Rear-Right Flank)
            </h2>
            <span
              className={`font-mono-tabular rounded px-2 py-0.5 text-[11px] font-bold ${
                baseline.collision.tireBlowout
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {baseline.collision.tireBlowout ? 'TIRE BLOWOUT' : 'STANDBY'}
            </span>
          </div>
          <ThreeSceneCanvas
            side={baseline}
            mode="impact"
            defaultCamera="iso"
            heightClass="h-[340px]"
            caption="Direct impact on exposed rear-right dual tires triggers immediate blowout, asymmetric drop, and destabilizing yaw/roll impulse."
          />
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-academic text-sm font-bold text-slate-900">
              Fig. 1.2 — Compliant (Structural Steel Underride Guard)
            </h2>
            <span
              className={`font-mono-tabular rounded px-2 py-0.5 text-[11px] font-bold ${
                compliant.collision.guardDeflected
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {compliant.collision.guardDeflected ? 'SEDAN DEFLECTED' : 'ARMED'}
            </span>
          </div>
          <ThreeSceneCanvas
            side={compliant}
            mode="impact"
            defaultCamera="iso"
            heightClass="h-[340px]"
            caption="Steel side underride guard absorbs kinetic energy (heat map hotspot along beam) and deflects the sedan clear of the tri-axle tires."
          />
        </div>
      </section>

      <HeatmapColorbar
        title="Fig. 1.3 — Structural Impact Energy & Contact Stress Heat Map"
        unit="kJ absorbed / local stress"
        ticks={['0 kJ (Nominal)', '175 kJ', '350 kJ', '525 kJ', '700 kJ (Peak Impact)']}
      />

      {/* Table 1.1: Collision Kinetics & Governing Equation */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h3 className="font-academic text-sm font-bold text-slate-900">
              Table 1.1 — Side-Impact Collision Telemetry (Matter.js)
            </h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Metric</th>
                <th className="px-4 py-2">Baseline</th>
                <th className="px-4 py-2">Compliant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono-tabular">
              <tr>
                <td className="px-4 py-2 font-sans font-medium text-slate-800">Impact Kinetic Energy (E_k)</td>
                <td className="px-4 py-2">{baseline.collision.impactEnergyKJ} kJ</td>
                <td className="px-4 py-2">{compliant.collision.impactEnergyKJ} kJ</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans font-medium text-slate-800">Guard Absorbed Energy</td>
                <td className="px-4 py-2 text-rose-700">0 kJ (Direct Tire Hit)</td>
                <td className="px-4 py-2 text-emerald-700">{compliant.collision.guardAbsorbedEnergyKJ} kJ</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans font-medium text-slate-800">Rear-Right Tire Integrity</td>
                <td className="px-4 py-2 font-semibold text-rose-700">
                  {baseline.collision.tireBlowout ? 'BLOWOUT' : 'INTACT'}
                </td>
                <td className="px-4 py-2 font-semibold text-emerald-700">
                  {compliant.collision.tireBlowout ? 'BLOWOUT' : 'INTACT'}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-sans font-medium text-slate-800">Peak Lateral Acceleration</td>
                <td className="px-4 py-2">{baseline.slosh.lateralAccelG.toFixed(2)} g</td>
                <td className="px-4 py-2">{compliant.slosh.lateralAccelG.toFixed(2)} g</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
          <h3 className="font-academic text-sm font-bold text-slate-900">
            Governing Rigid-Body Impulse Model
          </h3>
          <div className="mt-3 rounded border border-slate-200 bg-white p-3 font-mono-tabular text-xs text-slate-800">
            E_k = ½ · m_sedan · v² = ½ (1500 kg)(30.56 m/s)² ≈ 700.2 kJ
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Without an R73-compliant side underride beam, the sedan strikes the rear-right tire
            bogie, inducing an asymmetric vertical stiffness loss (k_φ,eff = 0.56 k_φ) and a
            0.56 g lateral yaw-roll impulse. The structural guard converts the oblique impact into
            an elastic deflection (e = 0.52), preventing tire failure.
          </p>
        </div>
      </section>
    </div>
  );
};
