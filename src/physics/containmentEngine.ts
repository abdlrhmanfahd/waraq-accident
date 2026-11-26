import { CorridorMode, SafetyToggles, THRESHOLDS } from './constants';

export type ValveStatus = 'NORMAL' | 'SEALED' | 'BREACHED';

export interface ContainmentState {
  valveStatus: ValveStatus;
  spillVolumeLiters: number;
  spillRateLitersPerSec: number;
  poolRadiusM: number;
  vaporCloudRadiusM: number;
  vaporConcentrationPct: number;
  timeSinceRolloverS: number;
  ignitionThresholdS: number;
  ignited: boolean;
  ignitionTimeS: number | null;
  peakThermalFluxKWm2: number;
  vaporLelPct: number;
  statusMessage: string;
}

export function createInitialContainmentState(toggles: SafetyToggles): ContainmentState {
  return {
    valveStatus: 'NORMAL',
    spillVolumeLiters: 0,
    spillRateLitersPerSec: 0,
    poolRadiusM: 0,
    vaporCloudRadiusM: 0,
    vaporConcentrationPct: 0,
    timeSinceRolloverS: 0,
    ignitionThresholdS: 18,
    ignited: false,
    ignitionTimeS: null,
    peakThermalFluxKWm2: 0,
    vaporLelPct: 0,
    statusMessage: toggles.emergencyShutOffValves
      ? 'Internal emergency shut-off valves armed'
      : 'Unprotected P-V vents & non-isolated manhole seals',
  };
}

/**
 * Steps post-rollover containment, heavier-than-air gasoline vapor cloud dispersion,
 * and <=30s ignition timeline.
 */
export function stepContainmentPhysics(
  state: ContainmentState,
  isRolledOver: boolean,
  payloadLiters: number,
  toggles: SafetyToggles,
  corridorMode: CorridorMode,
  dt: number,
  simTimeS: number
): void {
  if (!isRolledOver) {
    state.valveStatus = 'NORMAL';
    state.spillRateLitersPerSec = 0;
    return;
  }

  state.timeSinceRolloverS += dt;

  if (toggles.emergencyShutOffValves) {
    // Compliant: Rollover-rated internal emergency shut-off valves snap shut automatically
    state.valveStatus = 'SEALED';
    state.spillRateLitersPerSec = 0;
    state.spillVolumeLiters = 0;
    state.poolRadiusM = 0;
    state.vaporCloudRadiusM = 0;
    state.vaporConcentrationPct = 0;
    state.ignited = false;
    state.statusMessage = 'VALVES SEALED — 0 L spilled, payload isolated';
    return;
  }

  // Baseline: Hydrodynamic surge breaches P-V vents & manhole seals -> rapid spill
  state.valveStatus = 'BREACHED';
  // Ignition occurs within 30 seconds (faster in Peak Hour due to nearby hot exhausts/sparks)
  state.ignitionThresholdS =
    corridorMode === 'peak_ring_road' ? 14 : 24;

  const remainingPayload = Math.max(0, payloadLiters - state.spillVolumeLiters);
  if (remainingPayload > 0) {
    // Rapid breach flow (~420 L/s initially, decaying as head drops)
    const rate = Math.min(remainingPayload / Math.max(dt, 0.016), 440);
    state.spillRateLitersPerSec = rate;
    state.spillVolumeLiters = Math.min(payloadLiters, state.spillVolumeLiters + rate * dt);
  } else {
    state.spillRateLitersPerSec = 0;
  }

  // Liquid pool radius on asphalt (m)
  state.poolRadiusM = Math.min(34, 2.2 * Math.sqrt(state.spillVolumeLiters / 120));

  // Heavier-than-air gasoline vapor cloud spreads rapidly along asphalt toward 100m-300m
  const targetMaxVaporRadius =
    corridorMode === 'peak_ring_road'
      ? THRESHOLDS.BLAST_OUTER_RADIUS_M * 0.72
      : THRESHOLDS.BLAST_INNER_RADIUS_M * 1.45;
  const spreadSpeedMs = state.ignited ? 18.0 : 8.8;
  state.vaporCloudRadiusM = Math.min(
    targetMaxVaporRadius,
    state.vaporCloudRadiusM + spreadSpeedMs * dt
  );
  state.vaporConcentrationPct = Math.min(
    100,
    (state.vaporCloudRadiusM / THRESHOLDS.BLAST_INNER_RADIUS_M) * 65
  );

  // Ignition check <= 30s
  if (
    !state.ignited &&
    state.timeSinceRolloverS >= Math.min(THRESHOLDS.IGNITION_MAX_SECONDS, state.ignitionThresholdS)
  ) {
    state.ignited = true;
    state.ignitionTimeS = simTimeS;
  }

  // Scientific Heat Map Telemetry: % LEL (Gasoline LEL ~1.4% vol) & Thermal Radiation (kW/m^2)
  state.vaporLelPct = Math.min(450, (state.vaporCloudRadiusM / 12) * 100);
  if (state.ignited) {
    const timeAfterIgn = state.ignitionTimeS !== null ? Math.max(0, simTimeS - state.ignitionTimeS) : 1;
    state.peakThermalFluxKWm2 = Math.min(46.5, 24.0 + timeAfterIgn * 6.5);
  } else {
    state.peakThermalFluxKWm2 = 0;
  }

  if (state.ignited) {
    state.statusMessage = `VAPOR CLOUD IGNITED (${state.ignitionThresholdS}s) — Pool Fire & Thermal Blast`;
  } else {
    const countdown = Math.max(0, state.ignitionThresholdS - state.timeSinceRolloverS);
    state.statusMessage = `P-V VENT BREACH — Vapor Spreading (Ignition in ${countdown.toFixed(1)}s)`;
  }
}
