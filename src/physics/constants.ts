export interface SafetyToggles {
  sideUnderrideGuard: boolean;
  internalBaffles: boolean;
  activeRSC: boolean;
  emergencyShutOffValves: boolean;
}

export type CorridorMode = 'peak_ring_road' | 'off_peak_geofence';

export type ScenarioPresetId = 'ring_road_incident' | 'full_load_peak' | 'off_peak_hazmat';

export interface ScenarioPreset {
  id: ScenarioPresetId;
  label: string;
  description: string;
  fillPercent: number;
  corridorMode: CorridorMode;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'ring_road_incident',
    label: '8:00 PM Ring Road (60% Fill)',
    description: 'Peak sloshing band (60%) + heavy evening traffic + 110 km/h right-rear weave impact',
    fillPercent: 60,
    corridorMode: 'peak_ring_road',
  },
  {
    id: 'full_load_peak',
    label: 'Full Payload (95% Fill)',
    description: 'Near-full 51,000 L tank (reduced free-surface slosh, maximum cargo mass)',
    fillPercent: 95,
    corridorMode: 'peak_ring_road',
  },
  {
    id: 'off_peak_hazmat',
    label: '2:00 AM Hazmat Window (60% Fill)',
    description: 'Dedicated corridor + active GPS geofencing + minimal ambient traffic',
    fillPercent: 60,
    corridorMode: 'off_peak_geofence',
  },
];

// Physical & ADR / DOT-406 Tanker Constants (UN 1203 / Hazard 33 Gasoline)
export const TANKER_SPECS = {
  UN_NUMBER: '1203',
  HAZARD_ID: '33',
  CARGO_NAME: 'GASOLINE (MOTOR SPIRIT)',
  STANDARD: 'ADR / DOT-406',
  CAPACITY_LITERS: 51_000,
  GASOLINE_DENSITY_KG_PER_L: 0.745, // ~37,995 kg full payload
  TARE_MASS_KG: 14_500, // Tractor + tri-axle semi-trailer + elliptical shell
  TANK_LENGTH_M: 13.6,
  SEMI_MAJOR_A_M: 1.24, // 2.48 m outer width (elliptical cross-section)
  SEMI_MINOR_B_M: 0.88, // 1.76 m outer height
  TANK_CENTER_Y_M: 2.08, // Lowered elliptical CoG height above road
  CHASSIS_DECK_Y_M: 1.15,
  COAMING_HEIGHT_M: 0.22, // Top rollover coaming rail height
  TRACK_WIDTH_M: 2.16,
  HALF_TRACK_M: 1.08, // Outer tire stability limit from centerline
  GRAVITY: 9.81,
  TANKER_SPEED_KMH: 70,
  TANKER_SPEED_MS: 70 / 3.6,
} as const;

export const SEDAN_SPECS = {
  MASS_KG: 1500,
  SPEED_KMH: 110,
  SPEED_MS: 110 / 3.6,
  LENGTH_M: 4.5,
  WIDTH_M: 1.82,
} as const;

export const THRESHOLDS = {
  RSC_LATERAL_G: 0.35,
  IGNITION_MAX_SECONDS: 30,
  BLAST_INNER_RADIUS_M: 100,
  BLAST_OUTER_RADIUS_M: 300,
  COMPARTMENT_COUNT: 5,
} as const;

export const DEFAULT_COMPLIANT_TOGGLES: SafetyToggles = {
  sideUnderrideGuard: true,
  internalBaffles: true,
  activeRSC: true,
  emergencyShutOffValves: true,
};

export const BASELINE_TOGGLES: SafetyToggles = {
  sideUnderrideGuard: false,
  internalBaffles: false,
  activeRSC: false,
  emergencyShutOffValves: false,
};
