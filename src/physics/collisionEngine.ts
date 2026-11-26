import Matter from 'matter-js';
import { SafetyToggles, SEDAN_SPECS, TANKER_SPECS } from './constants';

export interface CollisionParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface CollisionWorldState {
  engine: Matter.Engine;
  tankerBody: Matter.Body;
  sedanBody: Matter.Body;
  impactOccurred: boolean;
  impactTimeS: number | null;
  guardDeflected: boolean;
  tireBlowout: boolean;
  impactSpeedKmh: number;
  impactEnergyKJ: number;
  guardAbsorbedEnergyKJ: number;
  pendingImpulse: {
    lateralG: number;
    rollRateKick: number;
    blowout: boolean;
  } | null;
  particles: CollisionParticle[];
  tankerLateralOffsetM: number;
  tankerYawDeg: number;
}

// Coordinate system in Matter.js:
// X = forward longitudinal axis along highway
// Y = lateral axis across highway (+Y = right flank, -Y = left flank)
const SCALE = 10; // 1 meter = 10 Matter.js units

export function createCollisionWorld(toggles: SafetyToggles): CollisionWorldState {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 0, scale: 0 },
  });

  const tankerLen = TANKER_SPECS.TANK_LENGTH_M * SCALE; // 136
  const tankerWidth = TANKER_SPECS.SEMI_MAJOR_A_M * 2 * SCALE; // 24.8

  // Compound rigid body parts so internal components never self-collide
  const hullPart = Matter.Bodies.rectangle(0, 0, tankerLen, tankerWidth, {
    label: 'tanker',
  });

  const rearRightTiresPart = Matter.Bodies.rectangle(
    -tankerLen * 0.34,
    tankerWidth * 0.44,
    3.9 * SCALE,
    0.6 * SCALE,
    {
      label: 'rear_right_tires',
    }
  );

  const parts: Matter.Body[] = [hullPart, rearRightTiresPart];

  if (toggles.sideUnderrideGuard) {
    const guardPart = Matter.Bodies.rectangle(
      -tankerLen * 0.14,
      tankerWidth * 0.58,
      9.4 * SCALE,
      0.45 * SCALE,
      {
        label: 'underride_guard',
      }
    );
    parts.push(guardPart);
  }

  const tankerBody = Matter.Body.create({
    parts,
    mass: TANKER_SPECS.TARE_MASS_KG + 22_000,
    frictionAir: 0.16,
    restitution: 0.35,
  });

  // 1,500 kg sedan behind and to the right, weaving left into rear-right flank at 110 km/h
  const sedanBody = Matter.Bodies.rectangle(
    -11.8 * SCALE,
    4.6 * SCALE,
    SEDAN_SPECS.LENGTH_M * SCALE,
    SEDAN_SPECS.WIDTH_M * SCALE,
    {
      label: 'sedan',
      mass: SEDAN_SPECS.MASS_KG,
      frictionAir: 0.015,
      restitution: toggles.sideUnderrideGuard ? 0.55 : 0.22,
    }
  );
  Matter.Body.setAngle(sedanBody, -0.26);

  Matter.Composite.add(engine.world, [tankerBody, sedanBody]);

  const worldState: CollisionWorldState = {
    engine,
    tankerBody,
    sedanBody,
    impactOccurred: false,
    impactTimeS: null,
    guardDeflected: false,
    tireBlowout: false,
    impactSpeedKmh: SEDAN_SPECS.SPEED_KMH,
    impactEnergyKJ: 0,
    guardAbsorbedEnergyKJ: 0,
    pendingImpulse: null,
    particles: [],
    tankerLateralOffsetM: 0,
    tankerYawDeg: 0,
  };

  Matter.Events.on(engine, 'collisionStart', (event) => {
    if (worldState.impactOccurred) return;

    for (const pair of event.pairs) {
      const labels = [pair.bodyA.label, pair.bodyB.label];
      if (!labels.includes('sedan')) continue;

      const hitGuard = labels.includes('underride_guard');
      const hitTiresOrTanker =
        labels.includes('rear_right_tires') || labels.includes('tanker');

      if (!hitGuard && !hitTiresOrTanker) continue;

      worldState.impactOccurred = true;
      const totalKeKJ =
        (0.5 * SEDAN_SPECS.MASS_KG * (SEDAN_SPECS.SPEED_MS * SEDAN_SPECS.SPEED_MS)) /
        1000;
      worldState.impactEnergyKJ = Math.round(totalKeKJ);
      const contactPt =
        pair.collision.supports[0] ?? worldState.sedanBody.position;

      if (hitGuard) {
        // Structural steel side underride guard absorbs & deflects sedan outward (+Y)
        worldState.guardDeflected = true;
        worldState.tireBlowout = false;
        worldState.guardAbsorbedEnergyKJ = Math.round(totalKeKJ * 0.64);

        Matter.Body.setVelocity(worldState.sedanBody, {
          x: 0.9,
          y: 2.4,
        });
        Matter.Body.setAngularVelocity(worldState.sedanBody, 0.09);
        Matter.Body.setVelocity(worldState.tankerBody, {
          x: 0.05,
          y: -0.22,
        });

        // Damped structural transfer (~0.42g peak -> triggers Active RSC > 0.35g)
        worldState.pendingImpulse = {
          lateralG: 0.42,
          rollRateKick: 0.14,
          blowout: false,
        };

        for (let i = 0; i < 18; i++) {
          worldState.particles.push({
            x: contactPt.x / SCALE,
            y: contactPt.y / SCALE,
            vx: (Math.random() - 0.3) * 8,
            vy: Math.random() * 7 + 1,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.35,
            color: '#38bdf8',
          });
        }
      } else {
        // Exposed rear-right tires struck directly -> tire blowout & destabilizing impulse
        worldState.tireBlowout = true;
        worldState.guardDeflected = false;
        worldState.guardAbsorbedEnergyKJ = 0;

        Matter.Body.setVelocity(worldState.sedanBody, {
          x: 0.45,
          y: 1.4,
        });
        Matter.Body.setAngularVelocity(worldState.sedanBody, -0.14);
        Matter.Body.setVelocity(worldState.tankerBody, {
          x: -0.05,
          y: 0.48,
        });
        Matter.Body.setAngularVelocity(worldState.tankerBody, 0.018);

        // Severe blowout + lateral destabilizing impulse (~0.56g + roll kick)
        worldState.pendingImpulse = {
          lateralG: 0.56,
          rollRateKick: 0.38,
          blowout: true,
        };

        for (let i = 0; i < 28; i++) {
          worldState.particles.push({
            x: contactPt.x / SCALE,
            y: contactPt.y / SCALE,
            vx: (Math.random() - 0.5) * 11,
            vy: (Math.random() - 0.2) * 10,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.6,
            color: i % 3 === 0 ? '#f97316' : '#ef4444',
          });
        }
      }
      break;
    }
  });

  return worldState;
}

export function stepCollisionWorld(
  worldState: CollisionWorldState,
  isRunningImpact: boolean,
  isRolledOver: boolean,
  dt: number,
  simTimeS: number
): void {
  if (isRunningImpact && !worldState.impactOccurred) {
    // Closing weave trajectory toward rear-right flank (~0.75s to impact)
    Matter.Body.setVelocity(worldState.sedanBody, {
      x: 1.45,
      y: -0.72,
    });
  }

  if (worldState.impactOccurred && worldState.impactTimeS === null) {
    worldState.impactTimeS = simTimeS;
  }

  if (isRolledOver) {
    Matter.Body.setVelocity(worldState.tankerBody, {
      x: worldState.tankerBody.velocity.x * 0.9,
      y: worldState.tankerBody.velocity.y * 0.9,
    });
    Matter.Body.setAngularVelocity(worldState.tankerBody, 0);
  } else {
    Matter.Body.setVelocity(worldState.tankerBody, {
      x: worldState.tankerBody.velocity.x * 0.92,
      y: worldState.tankerBody.velocity.y * 0.92,
    });
    Matter.Body.setAngularVelocity(
      worldState.tankerBody,
      worldState.tankerBody.angularVelocity * 0.9
    );
  }

  Matter.Engine.update(worldState.engine, dt * 1000);

  worldState.tankerLateralOffsetM = worldState.tankerBody.position.y / SCALE;
  worldState.tankerYawDeg = (worldState.tankerBody.angle * 180) / Math.PI;

  for (let i = worldState.particles.length - 1; i >= 0; i--) {
    const p = worldState.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life += dt;
    if (p.life >= p.maxLife) {
      worldState.particles.splice(i, 1);
    }
  }
}

export function getCollisionPositionsMeters(worldState: CollisionWorldState) {
  return {
    tankerX: worldState.tankerBody.position.x / SCALE,
    tankerY: worldState.tankerBody.position.y / SCALE,
    tankerAngleRad: worldState.tankerBody.angle,
    sedanX: worldState.sedanBody.position.x / SCALE,
    sedanY: worldState.sedanBody.position.y / SCALE,
    sedanAngleRad: worldState.sedanBody.angle,
  };
}
