import { CorridorMode, THRESHOLDS } from './constants';

export interface AmbientVehicle {
  id: number;
  xM: number; // Relative to tanker longitudinal center [-180, +180]
  laneIndex: number; // 0..3 across 4-lane corridor
  yM: number; // Lateral position in meters
  speedMs: number;
  type: 'sedan' | 'suv' | 'van';
  trapped: boolean;
  inInnerBlast: boolean;
  inOuterBlast: boolean;
}

export interface ExposureState {
  corridorMode: CorridorMode;
  geofenceCompliant: boolean;
  geofenceLabel: string;
  vehicles: AmbientVehicle[];
  vehiclesIn100m: number;
  vehiclesIn300m: number;
  vehiclesInBlastRadius: number;
}

const LANE_CENTERS_M = [-6.2, -2.5, 2.5, 6.2];

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createInitialExposureState(corridorMode: CorridorMode): ExposureState {
  const rand = seededRandom(corridorMode === 'peak_ring_road' ? 8020 : 2005);
  const count = corridorMode === 'peak_ring_road' ? 38 : 3;
  const vehicles: AmbientVehicle[] = [];

  for (let i = 0; i < count; i++) {
    const laneIndex = i % 4;
    // Spread across -280m to +280m corridor
    const slotSpacing = 540 / count;
    const xM = -270 + i * slotSpacing + (rand() - 0.5) * slotSpacing * 0.55;
    // Keep clear of the immediate weaving sedan lane start
    const adjustedX =
      Math.abs(xM + 9) < 8 && laneIndex >= 2 ? xM - 16 : xM;
    const types: AmbientVehicle['type'][] = ['sedan', 'suv', 'van'];
    vehicles.push({
      id: i + 1,
      xM: adjustedX,
      laneIndex,
      yM: LANE_CENTERS_M[laneIndex] + (rand() - 0.5) * 0.4,
      speedMs:
        corridorMode === 'peak_ring_road'
          ? 11 + rand() * 5 // Congested peak ring road (~40-58 km/h)
          : 24 + rand() * 4, // Free-flow off-peak (~90 km/h)
      type: types[i % 3],
      trapped: false,
      inInnerBlast: false,
      inOuterBlast: false,
    });
  }

  return computeExposureCounts({
    corridorMode,
    geofenceCompliant: corridorMode === 'off_peak_geofence',
    geofenceLabel:
      corridorMode === 'off_peak_geofence'
        ? 'GPS GEOFENCE ACTIVE — OFF-PEAK CORRIDOR (00:00–05:00)'
        : 'GEOFENCE VIOLATION — PEAK RING ROAD (20:00)',
    vehicles,
    vehiclesIn100m: 0,
    vehiclesIn300m: 0,
    vehiclesInBlastRadius: 0,
  }, 0, false, false);
}

export function stepExposurePhysics(
  state: ExposureState,
  vaporCloudRadiusM: number,
  isRolledOver: boolean,
  ignited: boolean,
  dt: number
): void {
  const tankerSpeedMs = 19.44; // 70 km/h baseline reference

  for (const v of state.vehicles) {
    if (isRolledOver) {
      // Vehicles inside/approaching incident brake and queue up inside vapor/blast zone
      const dist = Math.hypot(v.xM, v.yM);
      if (dist < 180 || state.corridorMode === 'peak_ring_road') {
        v.speedMs = Math.max(0, v.speedMs - 8.5 * dt);
        v.trapped = v.speedMs < 1.5;
      }
      // Relative longitudinal motion vs stopped/slowing tanker
      v.xM += (v.speedMs - (isRolledOver ? 0 : tankerSpeedMs)) * dt;
    } else {
      // Normal traffic flow relative to tanker
      v.xM += (v.speedMs - tankerSpeedMs) * dt;
      if (v.xM > 285) v.xM -= 570;
      if (v.xM < -285) v.xM += 570;
    }
  }

  computeExposureCounts(state, vaporCloudRadiusM, isRolledOver, ignited);
}

function computeExposureCounts(
  state: ExposureState,
  vaporCloudRadiusM: number,
  isRolledOver: boolean,
  ignited: boolean
): ExposureState {
  let in100 = 0;
  let in300 = 0;
  let inActiveHazard = 0;

  const activeRadius = ignited
    ? THRESHOLDS.BLAST_OUTER_RADIUS_M
    : isRolledOver
      ? Math.max(THRESHOLDS.BLAST_INNER_RADIUS_M, vaporCloudRadiusM)
      : THRESHOLDS.BLAST_INNER_RADIUS_M;

  for (const v of state.vehicles) {
    const dist = Math.hypot(v.xM, v.yM);
    v.inInnerBlast = dist <= THRESHOLDS.BLAST_INNER_RADIUS_M;
    v.inOuterBlast = dist <= THRESHOLDS.BLAST_OUTER_RADIUS_M;
    if (v.inInnerBlast) in100++;
    if (v.inOuterBlast) in300++;
    if (dist <= activeRadius) inActiveHazard++;
  }

  state.vehiclesIn100m = in100;
  state.vehiclesIn300m = in300;
  state.vehiclesInBlastRadius = ignited
    ? in300
    : isRolledOver
      ? inActiveHazard
      : in100;

  return state;
}
