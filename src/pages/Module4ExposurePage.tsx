import React from 'react';
import { MapPin } from 'lucide-react';
import { CorridorMode } from '../physics/constants';
import { SimulationSnapshot } from '../physics/simulationController';
import { ThreeSceneCanvas } from '../three/ThreeSceneCanvas';
import { HeatmapColorbar } from '../components/HeatmapColorbar';

interface Module4ExposurePageProps {
  snapshot: SimulationSnapshot;
  onChangeCorridor: (mode: CorridorMode) => void;
}

export const Module4ExposurePage: React.FC<Module4ExposurePageProps> = ({
  snapshot,
  onChangeCorridor,
}) => {
  const { baseline, compliant, corridorMode } = snapshot;

  return (
    <div className="space-y-8 py-4">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="max-w-3xl">
          <div className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Module 04 • NIOSH Hierarchy of Controls — Spatio-Temporal Exposure Layer
          </div>
          <h1 className="font-academic mt-1 text-2xl font-bold text-slate-950">
            Traffic Density, 100 m – 300 m Blast Contours &amp; GPS Geofencing
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Engineering controls reduce failure probability, while administrative and spatial
            scheduling controls remove human receptors from the 100 m – 300 m hazard footprint.
            Switch between Peak Hour Ring Road (20:00) and Off-Peak Hazmat Window (00:00–05:00).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeCorridor('peak_ring_road')}
            className={`rounded-lg border px-3.5 py-2 text-left text-xs transition ${
              corridorMode === 'peak_ring_road'
                ? 'border-rose-400 bg-rose-50 font-bold text-rose-950'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            Peak Hour (8:00 PM — Ring Road)
          </button>
          <button
            type="button"
            onClick={() => onChangeCorridor('off_peak_geofence')}
            className={`rounded-lg border px-3.5 py-2 text-left text-xs transition ${
              corridorMode === 'off_peak_geofence'
                ? 'border-emerald-400 bg-emerald-50 font-bold text-emerald-950'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            Off-Peak (12–5 AM + GPS Geofence)
          </button>
        </div>
      </section>

      {/* Geofence Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs ${
          baseline.exposure.geofenceCompliant
            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
            : 'border-rose-300 bg-rose-50 text-rose-900'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          <MapPin className="h-4 w-4" />
          <span>{baseline.exposure.geofenceLabel}</span>
        </div>
        <span className="font-mono-tabular font-bold">
          100m Zone: {baseline.exposure.vehiclesIn100m} veh • 300m Zone:{' '}
          {baseline.exposure.vehiclesIn300m} veh
        </span>
      </div>

      {/* 3D Spatial Exposure Corridor Heat Map */}
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 className="font-academic text-sm font-bold text-slate-900">
            Fig. 4.1 — 3D Highway Corridor Spatial Risk Heat Map (100 m &amp; 300 m Contours)
          </h2>
          <span className="font-mono-tabular text-xs text-slate-600">
            Baseline Scenario • Ambient Traffic: {baseline.exposure.vehicles.length} vehicles
          </span>
        </div>
        <ThreeSceneCanvas
          side={baseline}
          mode="exposure"
          defaultCamera="top"
          heightClass="h-[380px]"
          caption="Top-down 3D corridor view showing live ambient traffic queuing inside the 100 m (inner) and 300 m (outer) vapor/blast heat map contours."
        />
      </section>

      <HeatmapColorbar
        title="Fig. 4.2 — Spatial Blast & Overpressure Exposure Risk Index"
        unit="distance from UN 1203 source"
        ticks={[
          '300 m Outer Boundary',
          '200 m',
          '100 m Inner Vapor Zone',
          '50 m',
          '0 m Tanker Core',
        ]}
      />

      {/* Table 4.1: Complete Required Exposure Metrics */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h3 className="font-academic text-sm font-bold text-slate-900">
            Table 4.1 — Complete Exposure &amp; Vehicle Stability Summary Metrics
          </h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2">Exposure / Stability Metric</th>
              <th className="px-4 py-2">Unit</th>
              <th className="px-4 py-2">Baseline</th>
              <th className="px-4 py-2">Compliant</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono-tabular">
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Vehicles in Blast Radius</td>
              <td className="px-4 py-2 text-slate-500">vehicles</td>
              <td className="px-4 py-2 font-bold text-rose-700">{baseline.exposure.vehiclesInBlastRadius}</td>
              <td className="px-4 py-2 font-bold text-emerald-700">
                {compliant.containment.spillVolumeLiters === 0 && compliant.slosh.isRolledOver
                  ? 0
                  : compliant.exposure.vehiclesInBlastRadius}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Spill Volume</td>
              <td className="px-4 py-2 text-slate-500">L</td>
              <td className="px-4 py-2">{Math.round(baseline.containment.spillVolumeLiters).toLocaleString()}</td>
              <td className="px-4 py-2">{Math.round(compliant.containment.spillVolumeLiters).toLocaleString()}</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Chassis Roll Angle</td>
              <td className="px-4 py-2 text-slate-500">°</td>
              <td className="px-4 py-2">{baseline.slosh.rollAngleDeg.toFixed(1)}°</td>
              <td className="px-4 py-2">{compliant.slosh.rollAngleDeg.toFixed(1)}°</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">Lateral G-Force</td>
              <td className="px-4 py-2 text-slate-500">g</td>
              <td className="px-4 py-2">{baseline.slosh.lateralAccelG.toFixed(2)} g</td>
              <td className="px-4 py-2">{compliant.slosh.lateralAccelG.toFixed(2)} g</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-sans font-medium text-slate-800">CoG Lateral Shift</td>
              <td className="px-4 py-2 text-slate-500">cm</td>
              <td className="px-4 py-2">{baseline.slosh.cogShiftCm.toFixed(1)} cm</td>
              <td className="px-4 py-2">{compliant.slosh.cogShiftCm.toFixed(1)} cm</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
};
