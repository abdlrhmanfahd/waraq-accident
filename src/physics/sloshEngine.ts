import { SafetyToggles, TANKER_SPECS, THRESHOLDS } from './constants';

export interface EllipticalFillGeometry {
  fillFraction: number;
  fluidTopY: number; // Relative to ellipse center [-b, b]
  freeSurfaceHalfWidth: number; // m
  fluidCentroidY: number; // Relative to ellipse center (negative = below center)
  sloshMassFraction: number;
  pendulumLengthM: number;
  naturalFreqRadS: number;
}

export interface SloshState {
  rollAngleRad: number;
  rollAngleDeg: number;
  rollRateRadS: number;
  pendulumAngleRad: number;
  pendulumRateRadS: number;
  fluidSurfaceAngleRad: number;
  lateralAccelG: number;
  lateralForceKN: number;
  cogWorldX: number; // m relative to road centerline (+ = right)
  cogWorldY: number; // m above road
  cogShiftCm: number; // cm lateral shift from static centerline
  loadTransferRatio: number; // |cogWorldX| / HALF_TRACK_M (>= 1.0 -> unstable)
  rscActive: boolean;
  rscBrakingTorqueNm: number;
  isRolledOver: boolean;
  rolloverTimeS: number | null;
  tireBlowout: boolean;
  geometry: EllipticalFillGeometry;
  totalMassKg: number;
  payloadMassKg: number;
  payloadLiters: number;
  // External impulse state
  externalLatImpulseG: number;
  blowoutDropFactor: number;
}

/**
 * Computes exact fluid height, free-surface half-width, static centroid,
 * and effective slosh pendulum parameters inside an ellipse of semi-axes (a, b).
 */
export function computeEllipticalGeometry(
  fillFraction: number,
  internalBaffles: boolean
): EllipticalFillGeometry {
  const f = Math.max(0.05, Math.min(1.0, fillFraction));
  const a = TANKER_SPECS.SEMI_MAJOR_A_M;
  const b = TANKER_SPECS.SEMI_MINOR_B_M;
  const totalArea = Math.PI * a * b;
  const targetArea = f * totalArea;

  // Bisection for y_f in [-b, b]
  let lo: number = -b;
  let hi: number = b;
  for (let i = 0; i < 32; i++) {
    const mid = 0.5 * (lo + hi);
    const ratio = Math.max(-1, Math.min(1, mid / b));
    const area = a * b * (Math.PI / 2 + Math.asin(ratio) + ratio * Math.sqrt(Math.max(0, 1 - ratio * ratio)));
    if (area < targetArea) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const yf = 0.5 * (lo + hi);
  const ratio = Math.max(-1, Math.min(1, yf / b));
  const sqrtTerm = Math.sqrt(Math.max(0, 1 - ratio * ratio));
  const freeSurfaceHalfWidth = a * sqrtTerm;

  // Exact static centroid y_c0 relative to ellipse center
  const fluidCentroidY =
    targetArea > 1e-6
      ? (-2 * a * b * b * Math.pow(sqrtTerm, 3)) / (3 * targetArea)
      : -b;

  // Mobile slosh mass fraction peaks around 55%-65% fill (~0.60)
  const rawPeakShape = Math.pow(f, 1.35) * Math.pow(Math.max(0.0001, 1 - f), 0.9) / 0.22;
  const baseSloshFraction = f >= 0.995 ? 0 : Math.min(0.75, 0.72 * rawPeakShape);
  const sloshMassFraction = internalBaffles ? baseSloshFraction * 0.30 : baseSloshFraction;

  // Equivalent mechanical pendulum length
  const baseLp = Math.max(0.28, 0.56 * freeSurfaceHalfWidth + 0.24 * b);
  const pendulumLengthM = internalBaffles ? baseLp * 0.58 : baseLp;
  const naturalFreqRadS = Math.sqrt(TANKER_SPECS.GRAVITY / pendulumLengthM);

  return {
    fillFraction: f,
    fluidTopY: yf,
    freeSurfaceHalfWidth,
    fluidCentroidY,
    sloshMassFraction,
    pendulumLengthM,
    naturalFreqRadS,
  };
}

export function createInitialSloshState(
  fillPercent: number,
  toggles: SafetyToggles
): SloshState {
  const fillFraction = Math.max(0.2, Math.min(1.0, fillPercent / 100));
  const geometry = computeEllipticalGeometry(fillFraction, toggles.internalBaffles);
  const payloadLiters = Math.round(TANKER_SPECS.CAPACITY_LITERS * fillFraction);
  const payloadMassKg = payloadLiters * TANKER_SPECS.GASOLINE_DENSITY_KG_PER_L;
  const totalMassKg = TANKER_SPECS.TARE_MASS_KG + payloadMassKg;

  // Static CoG height (tare + payload centroid)
  const tankCy = TANKER_SPECS.TANK_CENTER_Y_M;
  const tareCgY = 1.28;
  const payloadCgY = tankCy + geometry.fluidCentroidY;
  const cogWorldY =
    (TANKER_SPECS.TARE_MASS_KG * tareCgY + payloadMassKg * payloadCgY) / totalMassKg;

  return {
    rollAngleRad: 0,
    rollAngleDeg: 0,
    rollRateRadS: 0,
    pendulumAngleRad: 0,
    pendulumRateRadS: 0,
    fluidSurfaceAngleRad: 0,
    lateralAccelG: 0,
    lateralForceKN: 0,
    cogWorldX: 0,
    cogWorldY,
    cogShiftCm: 0,
    loadTransferRatio: 0,
    rscActive: false,
    rscBrakingTorqueNm: 0,
    isRolledOver: false,
    rolloverTimeS: null,
    tireBlowout: false,
    geometry,
    totalMassKg,
    payloadMassKg,
    payloadLiters,
    externalLatImpulseG: 0,
    blowoutDropFactor: 0,
  };
}

/**
 * Applies a lateral crash/evasive impulse to the chassis & fluid pendulum.
 */
export function applyImpactImpulseToSlosh(
  state: SloshState,
  lateralImpulseG: number,
  rollRateKickRadS: number,
  blowoutOccurred: boolean
): void {
  state.externalLatImpulseG += lateralImpulseG;
  state.rollRateRadS += rollRateKickRadS;
  if (blowoutOccurred) {
    state.tireBlowout = true;
    state.blowoutDropFactor = 1.0;
  }
}

/**
 * Forces an immediate rollover state for Module 3 containment inspection.
 */
export function forceSloshRollover(state: SloshState, simTimeS: number): void {
  state.isRolledOver = true;
  if (state.rolloverTimeS === null) {
    state.rolloverTimeS = simTimeS;
  }
  state.rollAngleRad = Math.PI / 2;
  state.rollAngleDeg = 90;
  state.rollRateRadS = 0;
  state.pendulumAngleRad = 0.55;
  state.fluidSurfaceAngleRad = Math.PI / 2;
  state.cogWorldX = TANKER_SPECS.HALF_TRACK_M + 0.45;
  state.cogShiftCm = Math.round(state.cogWorldX * 100);
  state.loadTransferRatio = state.cogWorldX / TANKER_SPECS.HALF_TRACK_M;
}

/**
 * Advances coupled vehicle roll + elliptical damped mechanical pendulum dynamics.
 */
export function stepSloshPhysics(
  state: SloshState,
  fillPercent: number,
  toggles: SafetyToggles,
  dt: number,
  simTimeS: number
): void {
  const fillFraction = Math.max(0.2, Math.min(1.0, fillPercent / 100));
  const geom = computeEllipticalGeometry(fillFraction, toggles.internalBaffles);
  state.geometry = geom;
  state.payloadLiters = Math.round(TANKER_SPECS.CAPACITY_LITERS * fillFraction);
  state.payloadMassKg = state.payloadLiters * TANKER_SPECS.GASOLINE_DENSITY_KG_PER_L;
  state.totalMassKg = TANKER_SPECS.TARE_MASS_KG + state.payloadMassKg;

  const g = TANKER_SPECS.GRAVITY;
  const halfTrack = TANKER_SPECS.HALF_TRACK_M;
  const tankCy = TANKER_SPECS.TANK_CENTER_Y_M;
  const tareCgY = 1.28;
  const staticPayloadCgY = tankCy + geom.fluidCentroidY;

  if (state.isRolledOver) {
    // Settle chassis cleanly onto right side (90 deg)
    const targetRoll = Math.PI / 2;
    const diff = targetRoll - state.rollAngleRad;
    state.rollRateRadS = Math.max(0, state.rollRateRadS + diff * 18 * dt) * Math.exp(-4.5 * dt);
    state.rollAngleRad = Math.min(targetRoll, state.rollAngleRad + state.rollRateRadS * dt + diff * 6 * dt);
    state.rollAngleDeg = (state.rollAngleRad * 180) / Math.PI;
    state.pendulumAngleRad *= Math.exp(-3 * dt);
    state.fluidSurfaceAngleRad = state.rollAngleRad + state.pendulumAngleRad * 0.4;
    state.lateralAccelG *= Math.exp(-2.8 * dt);
    state.lateralForceKN = (state.totalMassKg * state.lateralAccelG * g) / 1000;
    state.cogWorldX = Math.sin(state.rollAngleRad) * 1.48;
    state.cogWorldY = Math.max(0.95, Math.cos(state.rollAngleRad) * 1.4 + 0.95);
    state.cogShiftCm = state.cogWorldX * 100;
    state.loadTransferRatio = Math.max(1.0, Math.abs(state.cogWorldX) / halfTrack);
    state.rscActive = false;
    return;
  }

  // Sub-step 4x for numerical stability
  const subSteps = 4;
  const subDt = dt / subSteps;

  const zeta = toggles.internalBaffles ? 0.44 : 0.042;
  const mSlosh = state.payloadMassKg * geom.sloshMassFraction;
  const mRigid = state.totalMassKg - mSlosh;

  // Suspension & tire-track roll parameters
  const Iroll = state.totalMassKg * 1.85; // Effective roll moment of inertia (kg*m^2)
  const Kphi = 2_150_000; // Combined dual-tire + air suspension roll stiffness (N*m/rad)
  const Cphi = 145_000; // Suspension roll damping (N*m*s/rad)

  for (let s = 0; s < subSteps; s++) {
    // Decay external crash lateral excitation
    const rscTriggered =
      toggles.activeRSC &&
      (Math.abs(state.externalLatImpulseG) > THRESHOLDS.RSC_LATERAL_G ||
        Math.abs(state.rollAngleRad) > 0.025);

    if (rscTriggered) {
      state.rscActive = true;
      state.rscBrakingTorqueNm = 42_500;
      // Active RSC cuts torque & applies asymmetric outer-wheel counter-braking
      state.externalLatImpulseG *= Math.exp(-2.6 * subDt);
    } else {
      state.rscActive = false;
      state.rscBrakingTorqueNm = 0;
      state.externalLatImpulseG *= Math.exp(-0.48 * subDt);
    }

    // Tire blowout drops right-side tire/spring support -> asymmetric static lean + sustained lateral pull
    const blowoutRollBiasMoment = state.tireBlowout
      ? state.blowoutDropFactor * 210_000
      : 0;
    const blowoutLateralBiasG = state.tireBlowout ? 0.18 * state.blowoutDropFactor : 0;

    // Effective lateral acceleration (g)
    const effectiveLatG = state.externalLatImpulseG + blowoutLateralBiasG;
    state.lateralAccelG = effectiveLatG;
    const ay = effectiveLatG * g;

    // 1. Damped Mechanical Pendulum ODE
    const Lp = geom.pendulumLengthM;
    const wn = geom.naturalFreqRadS;
    const sinTheta = Math.sin(state.pendulumAngleRad);
    const cosTheta = Math.cos(state.pendulumAngleRad);

    // Restoring + damping + lateral excitation + chassis roll gravity coupling
    const thetaAcc =
      -(wn * wn) * sinTheta -
      2 * zeta * wn * state.pendulumRateRadS +
      (ay / Lp) * cosTheta +
      (g / Lp) * Math.sin(state.rollAngleRad) * cosTheta;

    state.pendulumRateRadS += thetaAcc * subDt;
    state.pendulumAngleRad += state.pendulumRateRadS * subDt;
    // Physical tank wall containment limit (~38 deg equivalent surface tilt)
    if (state.pendulumAngleRad > 0.68) {
      state.pendulumAngleRad = 0.68;
      state.pendulumRateRadS *= -0.25;
    } else if (state.pendulumAngleRad < -0.68) {
      state.pendulumAngleRad = -0.68;
      state.pendulumRateRadS *= -0.25;
    }

    // 2. Compute instantaneous combined CoG position in world frame
    const staticCgY =
      (TANKER_SPECS.TARE_MASS_KG * tareCgY + state.payloadMassKg * staticPayloadCgY) /
      state.totalMassKg;
    const rigidCgLocalY = staticCgY;
    const sloshPivotLocalY = tankCy + geom.fluidCentroidY + Lp * 0.25;
    const sloshLocalX = Lp * Math.sin(state.pendulumAngleRad) * 1.12;
    const sloshLocalY = sloshPivotLocalY - Lp * Math.cos(state.pendulumAngleRad) * 0.25;

    const combinedLocalX = (mSlosh * sloshLocalX) / state.totalMassKg;
    const combinedLocalY =
      (mRigid * rigidCgLocalY + mSlosh * sloshLocalY) / state.totalMassKg;

    const sinPhi = Math.sin(state.rollAngleRad);
    const cosPhi = Math.cos(state.rollAngleRad);

    // Rotate around road contact centerline
    const cogWorldX = combinedLocalX * cosPhi + combinedLocalY * sinPhi;
    const cogWorldY = combinedLocalY * cosPhi - combinedLocalX * sinPhi;

    state.cogWorldX = cogWorldX;
    state.cogWorldY = cogWorldY;

    // 3. Chassis Roll Moments
    // Lateral inertial overturning moment + destabilizing gravity moment from shifted CoG
    const lateralMoment = state.totalMassKg * ay * combinedLocalY;
    const gravityDestabilizingMoment = state.totalMassKg * g * cogWorldX;

    // Suspension restoring moment (weakened if right tires blew out and rolling right)
    const blowoutStiffnessFactor =
      state.tireBlowout && state.rollAngleRad >= 0 ? 0.32 : 1.0;
    const suspensionRestoringMoment =
      Kphi * blowoutStiffnessFactor * state.rollAngleRad +
      Cphi * state.rollRateRadS;

    // Active RSC counter-roll & yaw-damping moment when lateralG > 0.35g
    const rscStabilizingMoment =
      state.rscActive
        ? 950_000 * state.rollAngleRad + 85_000 * state.rollRateRadS
        : 0;

    const netRollMoment =
      lateralMoment +
      gravityDestabilizingMoment +
      blowoutRollBiasMoment -
      suspensionRestoringMoment -
      rscStabilizingMoment;

    const rollAcc = netRollMoment / Iroll;
    state.rollRateRadS += rollAcc * subDt;
    state.rollAngleRad += state.rollRateRadS * subDt;

    // Check rollover stability limit: combined CoG exceeds half-track width (1.08 m)
    // or roll angle passes critical tipping point (~17 deg)
    const ltr = Math.abs(cogWorldX) / halfTrack;
    state.loadTransferRatio = ltr;
    if (ltr >= 0.98 || Math.abs(state.rollAngleRad) >= 0.295) {
      state.isRolledOver = true;
      state.rolloverTimeS = simTimeS;
      break;
    }
  }

  state.rollAngleDeg = (state.rollAngleRad * 180) / Math.PI;
  state.cogShiftCm = state.cogWorldX * 100;
  state.lateralForceKN = (state.totalMassKg * state.lateralAccelG * g) / 1000;
  state.fluidSurfaceAngleRad = state.rollAngleRad + state.pendulumAngleRad;
}
