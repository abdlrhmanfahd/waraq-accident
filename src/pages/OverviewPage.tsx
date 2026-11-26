import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PageId } from '../components/AcademicNavbar';
import { TANKER_SPECS, THRESHOLDS } from '../physics/constants';

interface OverviewPageProps {
  onNavigate: (page: PageId) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ onNavigate }) => {
  const modules: Array<{
    page: PageId;
    num: string;
    title: string;
    standard: string;
    summary: string;
  }> = [
    {
      page: 'module1',
      num: 'Module 01',
      title: 'Side-Impact Kinematics & Structural Underride Guard',
      standard: 'UNECE R73 / Matter.js 2D Rigid-Body Solver',
      summary:
        '3D split-screen analysis of a 1,500 kg sedan weaving at 110 km/h (700 kJ kinetic energy) into the rear-right flank, comparing exposed tire blowout vs. steel guard deflection with an Impact Stress Heat Map.',
    },
    {
      page: 'module2',
      num: 'Module 02',
      title: 'Elliptical Cross-Section Sloshing & Active RSC (> 0.35g)',
      standard: 'UNECE R111 / Damped Mechanical Pendulum',
      summary:
        '3D cutaway of the 2.48 m × 1.76 m elliptical tank showing free-surface slosh amplification at 50%–70% fill, internal baffle damping, Active RSC asymmetric braking, and CoG stability vectors.',
    },
    {
      page: 'module3',
      num: 'Module 03',
      title: 'Rollover Containment, Vapor Dispersion & Ignition Heat Map',
      standard: 'ADR 2025 Ch. 6.8 / 49 CFR § 178.346 / NFPA 30',
      summary:
        'Post-rollover comparison of non-rollover-rated P-V vent breach vs. automatic internal emergency shut-off valves, with 3D Thermal Radiation (kW/m²) & Vapor (% LEL) Heat Maps.',
    },
    {
      page: 'module4',
      num: 'Module 04',
      title: 'Spatio-Temporal Exposure & GPS Geofenced Hazmat Routing',
      standard: 'NIOSH Hierarchy of Controls (Elimination / Admin)',
      summary:
        '3D highway corridor heat map quantifying vehicles trapped inside 100 m – 300 m blast contours during Peak Hour (20:00 Ring Road) vs. Off-Peak Hazmat Window (00:00–05:00).',
    },
  ];

  return (
    <div className="space-y-10 py-4">
      {/* Academic Title & Abstract */}
      <section className="border-b border-slate-200 pb-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          Technical Simulation Study • ADR UN 1203 / Hazard 33
        </div>
        <h1 className="font-academic text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Multi-Layer Mitigation of Gasoline Tanker Rollover &amp; Vapor Cloud Ignition
        </h1>
        <p className="mt-4 max-w-4xl text-sm leading-relaxed text-slate-600">
          This interactive engineering study evaluates a{' '}
          <strong className="text-slate-900">51,000 L elliptical semi-trailer tanker</strong>{' '}
          transporting Motor Spirit (UN 1203, Hazard Identification 33) under{' '}
          <strong className="text-slate-900">ADR 2025</strong> and{' '}
          <strong className="text-slate-900">DOT-406 (49 CFR § 178.346)</strong> design rules.
          Both the Baseline and Engineered Compliant configurations include an elliptical
          cross-section, a standard rear underride bumper, and top rollover coaming. Each of the
          four coupled failure and mitigation layers is isolated on its own dedicated page for
          rigorous inspection.
        </p>
      </section>

      {/* Table 0.1: Tanker Geometric & Physical Parameters */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-academic text-lg font-bold text-slate-900">
            Table 0.1 — Reference Vehicle &amp; Payload Specifications (SI Units)
          </h2>
          <span className="font-mono-tabular text-xs text-slate-500">
            ADR Ch. 6.8 / DOT-406
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Parameter</th>
                <th className="px-4 py-2.5">Symbol</th>
                <th className="px-4 py-2.5">Value</th>
                <th className="px-4 py-2.5">Engineering Standard / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="px-4 py-2 font-medium text-slate-900">Nominal Tank Capacity</td>
                <td className="px-4 py-2 font-mono-tabular">V_max</td>
                <td className="px-4 py-2 font-mono-tabular font-semibold">
                  {TANKER_SPECS.CAPACITY_LITERS.toLocaleString()} L (51.0 m³)
                </td>
                <td className="px-4 py-2 text-slate-500">5 isolated compartments (Compliant)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-900">Elliptical Cross-Section</td>
                <td className="px-4 py-2 font-mono-tabular">2a × 2b</td>
                <td className="px-4 py-2 font-mono-tabular font-semibold">
                  {(TANKER_SPECS.SEMI_MAJOR_A_M * 2).toFixed(2)} m ×{' '}
                  {(TANKER_SPECS.SEMI_MINOR_B_M * 2).toFixed(2)} m
                </td>
                <td className="px-4 py-2 text-slate-500">
                  Lowered static CoG height (z_c = {TANKER_SPECS.TANK_CENTER_Y_M} m)
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-900">Wheelbase Track Width</td>
                <td className="px-4 py-2 font-mono-tabular">T_w (±b_t)</td>
                <td className="px-4 py-2 font-mono-tabular font-semibold">
                  {TANKER_SPECS.TRACK_WIDTH_M.toFixed(2)} m (±{TANKER_SPECS.HALF_TRACK_M.toFixed(2)} m)
                </td>
                <td className="px-4 py-2 text-slate-500">UNECE R111 static rollover threshold pivot</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-900">Payload Density (UN 1203)</td>
                <td className="px-4 py-2 font-mono-tabular">ρ_fuel</td>
                <td className="px-4 py-2 font-mono-tabular font-semibold">
                  {TANKER_SPECS.GASOLINE_DENSITY_KG_PER_L * 1000} kg/m³
                </td>
                <td className="px-4 py-2 text-slate-500">37,995 kg full payload + 14,500 kg tare</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-900">Top Rollover Coaming &amp; Rear Bumper</td>
                <td className="px-4 py-2 font-mono-tabular">h_coam</td>
                <td className="px-4 py-2 font-mono-tabular font-semibold">
                  {TANKER_SPECS.COAMING_HEIGHT_M.toFixed(2)} m / RIG
                </td>
                <td className="px-4 py-2 text-slate-500">Present on both Baseline &amp; Compliant</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium text-slate-900">Active RSC Trigger Threshold</td>
                <td className="px-4 py-2 font-mono-tabular">a_y,crit</td>
                <td className="px-4 py-2 font-mono-tabular font-semibold">
                  {THRESHOLDS.RSC_LATERAL_G.toFixed(2)} g (3.43 m/s²)
                </td>
                <td className="px-4 py-2 text-slate-500">Torque cut + outer-wheel asymmetric braking</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Module Directory Cards (One Page Per Module) */}
      <section className="space-y-3">
        <h2 className="font-academic text-lg font-bold text-slate-900">
          Simulation Modules — Dedicated Analysis Pages
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {modules.map((m) => (
            <button
              key={m.page}
              type="button"
              onClick={() => onNavigate(m.page)}
              className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 text-left transition hover:border-slate-400 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-blue-700">
                    {m.num}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {m.standard}
                  </span>
                </div>
                <h3 className="font-academic mt-2 text-base font-bold text-slate-900 group-hover:text-blue-800">
                  {m.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {m.summary}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 group-hover:text-blue-700">
                Open 3D Module Page
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
