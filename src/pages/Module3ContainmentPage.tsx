import React from 'react';
import { Flame } from 'lucide-react';
import { SimulationSnapshot } from '../physics/simulationController';
import { ThreeSceneCanvas } from '../three/ThreeSceneCanvas';
import { HeatmapColorbar } from '../components/HeatmapColorbar';

interface Module3ContainmentPageProps {
  snapshot: SimulationSnapshot;
  onForceRollover: () => void;
  onToggleValves: () => void;
}

export const Module3ContainmentPage: React.FC<Module3ContainmentPageProps> = ({
  snapshot,
  onForceRollover,
  onToggleValves,
}) => {
  const { baseline, compliant } = snapshot;

  return (
    <div className="space-y-8 py-4">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="max-w-3xl">
          <div className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Module 03 • ADR Ch. 6.8 / DOT-406 Rollover Containment &amp; NFPA 30 Thermal Model
          </div>
          <h1 className="font-academic mt-1 text-2xl font-bold text-slate-950">
            Post-Rollover Containment, Vapor Cloud Dispersion &amp; Ignition Heat Map
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Evaluates post-rollover failure of un-isolated P-V vents and manhole seals versus
            rollover-rated internal emergency shut-off valves. Force a rollover state directly or
            run the 110 km/h crash to inspect the 3D thermal radiation and heavier-than-air vapor
            dispersion heat map.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onForceRollover}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-900 transition hover:bg-rose-100"
          >
            <Flame className="h-4 w-4" />
            Force Rollover State
          </button>

          <button
            type="button"
            onClick={onToggleValves}
            className={`flex items-center gap-3 rounded-lg border px-3.5 py-2 text-left transition ${
              snapshot.compliantToggles.emergencyShutOffValves
                ? 'border-emerald-300 bg-emerald-50/70'
                : 'border-slate-300 bg-white'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-slate-900">
                Rollover Shut-Off Valves
              </div>
              <div className="text-[11px] text-slate-600">
                {snapshot.compliantToggles.emergencyShutOffValves
                  ? 'ARMED — Snap shut on tilt'
                  : 'DISABLED — Unprotected domes'}
              </div>
            </div>
            <span
              className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition ${
                snapshot.compliantToggles.emergencyShutOffValves
                  ? 'bg-emerald-600'
                  : 'bg-slate-300'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white transition-transform ${
                  snapshot.compliantToggles.emergencyShutOffValves
                    ? 'translate-x-4'
                    : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>
      </section>

      {/* Split-Screen 3D Viewports with Thermal/Vapor Heat Map */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-academic text-sm font-bold text-slate-900">
              Fig. 3.1 — Baseline Breach &amp; Vapor / Thermal Heat Map
            </h2>
            <span
              className={`font-mono-tabular rounded px-2 py-0.5 text-[11px] font-bold ${
                baseline.containment.ignited
                  ? 'bg-rose-100 text-rose-800'
                  : baseline.containment.valveStatus === 'BREACHED'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {baseline.containment.ignited
                ? `IGNITED (${baseline.containment.peakThermalFluxKWm2.toFixed(1)} kW/m²)`
                : baseline.containment.valveStatus}
            </span>
          </div>
          <ThreeSceneCanvas
            side={baseline}
            mode="containment"
            defaultCamera="iso"
            heightClass="h-[340px]"
            caption={baseline.containment.statusMessage}
          />
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="font-academic text-sm font-bold text-slate-900">
              Fig. 3.2 — Compliant Emergency Shut-Off Containment
            </h2>
            <span
              className={`font-mono-tabular rounded px-2 py-0.5 text-[11px] font-bold ${
                compliant.containment.valveStatus === 'SEALED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {compliant.containment.valveStatus} (0 L SPILLED)
            </span>
          </div>
          <ThreeSceneCanvas
            side={compliant}
            mode="containment"
            defaultCamera="iso"
            heightClass="h-[340px]"
            caption={compliant.containment.statusMessage}
          />
        </div>
      </section>

      <HeatmapColorbar
        title="Fig. 3.3 — Post-Rollover Thermal Radiation Flux & Gasoline Vapor Concentration"
        unit="kW/m² / % LEL"
        ticks={[
          '0 kW/m² (Safe)',
          '4.0 kW/m² (Pain Threshold)',
          '12.5 kW/m² (Pilot Ignition)',
          '25.0 kW/m²',
          '37.5+ kW/m² (Pool Fire Core)',
        ]}
      />

      {/* Table 3.1 */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h3 className="font-academic text-sm font-bold text-slate-900">
            Table 3.1 — Containment &amp; Vapor Hazard Comparison
          </h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2">Containment Metric</th>
              <th className="px-4 py-2">Baseline</th>
              <th className="px-4 py-2">Compliant</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono-tabular">
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Internal Valve / Seal State</td>
              <td className="px-4 py-2 font-semibold text-rose-700">{baseline.containment.valveStatus}</td>
              <td className="px-4 py-2 font-semibold text-emerald-700">{compliant.containment.valveStatus}</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Cumulative Spill Volume</td>
              <td className="px-4 py-2">{Math.round(baseline.containment.spillVolumeLiters).toLocaleString()} L</td>
              <td className="px-4 py-2">{Math.round(compliant.containment.spillVolumeLiters).toLocaleString()} L</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Heavier-than-Air Vapor Radius</td>
              <td className="px-4 py-2">{baseline.containment.vaporCloudRadiusM.toFixed(1)} m</td>
              <td className="px-4 py-2">{compliant.containment.vaporCloudRadiusM.toFixed(1)} m</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Peak Thermal Flux / Ignition</td>
              <td className="px-4 py-2 text-rose-700">
                {baseline.containment.ignited
                  ? `${baseline.containment.peakThermalFluxKWm2.toFixed(1)} kW/m² (IGNITED)`
                  : baseline.slosh.isRolledOver
                    ? `Ignition in ${Math.max(0, baseline.containment.ignitionThresholdS - baseline.containment.timeSinceRolloverS).toFixed(1)} s`
                    : '0.0 kW/m²'}
              </td>
              <td className="px-4 py-2 text-emerald-700">0.0 kW/m² (No Ignition)</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
};
