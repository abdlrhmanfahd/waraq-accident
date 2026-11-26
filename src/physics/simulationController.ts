import {
  BASELINE_TOGGLES,
  CorridorMode,
  DEFAULT_COMPLIANT_TOGGLES,
  SafetyToggles,
} from './constants';
import {
  applyImpactImpulseToSlosh,
  createInitialSloshState,
  forceSloshRollover,
  SloshState,
  stepSloshPhysics,
} from './sloshEngine';
import {
  CollisionWorldState,
  createCollisionWorld,
  stepCollisionWorld,
} from './collisionEngine';
import {
  ContainmentState,
  createInitialContainmentState,
  stepContainmentPhysics,
} from './containmentEngine';
import {
  createInitialExposureState,
  ExposureState,
  stepExposurePhysics,
} from './exposureEngine';

export interface TankerSideState {
  id: 'baseline' | 'compliant';
  label: string;
  toggles: SafetyToggles;
  slosh: SloshState;
  collision: CollisionWorldState;
  containment: ContainmentState;
  exposure: ExposureState;
}

export interface TelemetryPoint {
  timeS: number;
  baselineLatG: number;
  compliantLatG: number;
  baselineRollDeg: number;
  compliantRollDeg: number;
  baselineCogCm: number;
  compliantCogCm: number;
  baselineSpillL: number;
  compliantSpillL: number;
}

export interface SimulationSnapshot {
  simTimeS: number;
  phase: 'idle' | 'running' | 'paused';
  fillPercent: number;
  corridorMode: CorridorMode;
  compliantToggles: SafetyToggles;
  baseline: TankerSideState;
  compliant: TankerSideState;
  telemetry: TelemetryPoint[];
}

export class SimulationController {
  private fillPercent = 60;
  private corridorMode: CorridorMode = 'peak_ring_road';
  private compliantToggles: SafetyToggles = { ...DEFAULT_COMPLIANT_TOGGLES };
  private simTimeS = 0;
  private phase: 'idle' | 'running' | 'paused' = 'idle';
  private lastTelemetryRecordS = -1;

  private baseline!: TankerSideState;
  private compliant!: TankerSideState;
  private telemetry: TelemetryPoint[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.simTimeS = 0;
    this.phase = 'idle';
    this.lastTelemetryRecordS = -1;

    this.baseline = {
      id: 'baseline',
      label: 'BASELINE (UNMITIGATED)',
      toggles: { ...BASELINE_TOGGLES },
      slosh: createInitialSloshState(this.fillPercent, BASELINE_TOGGLES),
      collision: createCollisionWorld(BASELINE_TOGGLES),
      containment: createInitialContainmentState(BASELINE_TOGGLES),
      exposure: createInitialExposureState(this.corridorMode),
    };

    this.compliant = {
      id: 'compliant',
      label: 'ENGINEERED COMPLIANT (ADR / DOT-406)',
      toggles: { ...this.compliantToggles },
      slosh: createInitialSloshState(this.fillPercent, this.compliantToggles),
      collision: createCollisionWorld(this.compliantToggles),
      containment: createInitialContainmentState(this.compliantToggles),
      exposure: createInitialExposureState(this.corridorMode),
    };

    this.telemetry = [this.buildTelemetryPoint()];
  }

  public startImpact(): void {
    if (this.phase === 'idle') {
      this.phase = 'running';
    } else if (this.phase === 'paused') {
      this.phase = 'running';
    }
  }

  public pause(): void {
    if (this.phase === 'running') {
      this.phase = 'paused';
    }
  }

  public forceRollover(): void {
    this.phase = 'running';
    forceSloshRollover(this.baseline.slosh, this.simTimeS);
    forceSloshRollover(this.compliant.slosh, this.simTimeS);
    this.recordTelemetryIfDue(true);
  }

  public setFillPercent(value: number): void {
    this.fillPercent = Math.max(20, Math.min(100, value));
    // Recompute static geometry immediately when idle
    if (this.phase === 'idle') {
      this.baseline.slosh = createInitialSloshState(this.fillPercent, BASELINE_TOGGLES);
      this.compliant.slosh = createInitialSloshState(this.fillPercent, this.compliantToggles);
    }
  }

  public setCorridorMode(mode: CorridorMode): void {
    if (this.corridorMode === mode) return;
    this.corridorMode = mode;
    this.baseline.exposure = createInitialExposureState(mode);
    this.compliant.exposure = createInitialExposureState(mode);
  }

  public setCompliantToggles(next: SafetyToggles): void {
    this.compliantToggles = { ...next };
    this.compliant.toggles = { ...next };
    if (this.phase === 'idle') {
      this.compliant.slosh = createInitialSloshState(this.fillPercent, this.compliantToggles);
      this.compliant.collision = createCollisionWorld(this.compliantToggles);
      this.compliant.containment = createInitialContainmentState(this.compliantToggles);
    }
  }

  public step(dt: number): void {
    if (this.phase !== 'running') return;

    const clampedDt = Math.min(0.033, Math.max(0.001, dt));
    this.simTimeS += clampedDt;

    this.stepSide(this.baseline, clampedDt);
    this.stepSide(this.compliant, clampedDt);

    this.recordTelemetryIfDue(false);
  }

  private stepSide(side: TankerSideState, dt: number): void {
    stepCollisionWorld(
      side.collision,
      true,
      side.slosh.isRolledOver,
      dt,
      this.simTimeS
    );

    if (side.collision.pendingImpulse) {
      const imp = side.collision.pendingImpulse;
      applyImpactImpulseToSlosh(
        side.slosh,
        imp.lateralG,
        imp.rollRateKick,
        imp.blowout
      );
      side.collision.pendingImpulse = null;
    }

    stepSloshPhysics(
      side.slosh,
      this.fillPercent,
      side.toggles,
      dt,
      this.simTimeS
    );

    stepContainmentPhysics(
      side.containment,
      side.slosh.isRolledOver,
      side.slosh.payloadLiters,
      side.toggles,
      this.corridorMode,
      dt,
      this.simTimeS
    );

    stepExposurePhysics(
      side.exposure,
      side.containment.vaporCloudRadiusM,
      side.slosh.isRolledOver,
      side.containment.ignited,
      dt
    );
  }

  private buildTelemetryPoint(): TelemetryPoint {
    return {
      timeS: Number(this.simTimeS.toFixed(1)),
      baselineLatG: Number(this.baseline.slosh.lateralAccelG.toFixed(3)),
      compliantLatG: Number(this.compliant.slosh.lateralAccelG.toFixed(3)),
      baselineRollDeg: Number(this.baseline.slosh.rollAngleDeg.toFixed(1)),
      compliantRollDeg: Number(this.compliant.slosh.rollAngleDeg.toFixed(1)),
      baselineCogCm: Number(this.baseline.slosh.cogShiftCm.toFixed(1)),
      compliantCogCm: Number(this.compliant.slosh.cogShiftCm.toFixed(1)),
      baselineSpillL: Math.round(this.baseline.containment.spillVolumeLiters),
      compliantSpillL: Math.round(this.compliant.containment.spillVolumeLiters),
    };
  }

  private recordTelemetryIfDue(force: boolean): void {
    if (!force && this.simTimeS - this.lastTelemetryRecordS < 0.12) return;
    this.lastTelemetryRecordS = this.simTimeS;
    this.telemetry.push(this.buildTelemetryPoint());
    if (this.telemetry.length > 260) {
      this.telemetry.shift();
    }
  }

  public getSnapshot(): SimulationSnapshot {
    return {
      simTimeS: this.simTimeS,
      phase: this.phase,
      fillPercent: this.fillPercent,
      corridorMode: this.corridorMode,
      compliantToggles: { ...this.compliantToggles },
      baseline: this.baseline,
      compliant: this.compliant,
      telemetry: [...this.telemetry],
    };
  }
}
