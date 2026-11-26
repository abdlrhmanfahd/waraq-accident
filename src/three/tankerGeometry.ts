import * as THREE from 'three';
import { getCollisionPositionsMeters } from '../physics/collisionEngine';
import { TANKER_SPECS } from '../physics/constants';
import { TankerSideState } from '../physics/simulationController';
import { createImpactStressTexture } from './heatmapMaterials';

const MAX_POLY_VERTS = 64;

/**
 * Dynamic 3D sloshing liquid volume constrained strictly inside the elliptical cross-section.
 * Updates vertices in-place with zero per-frame allocations.
 */
class EllipticalFluidMesh {
  public readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.BufferGeometry;
  private readonly posArray: Float32Array;
  private readonly maxTriangles: number;

  constructor(lengthM: number) {
    // 2 end-cap fans (each up to MAX_POLY_VERTS tris) + side strip (MAX_POLY_VERTS * 2 tris)
    this.maxTriangles = MAX_POLY_VERTS * 4;
    this.posArray = new Float32Array(this.maxTriangles * 3 * 3);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.posArray, 3)
    );

    const mat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x92400e,
      emissiveIntensity: 0.18,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, mat);
    this.updateGeometry(0.6, 0, lengthM - 0.35);
  }

  public updateGeometry(
    fillFraction: number,
    pendulumAngleRad: number,
    spanLengthM: number
  ): void {
    const a = TANKER_SPECS.SEMI_MAJOR_A_M - 0.04;
    const b = TANKER_SPECS.SEMI_MINOR_B_M - 0.04;
    const f = Math.max(0.05, Math.min(0.99, fillFraction));

    // Approximate planar cut level in tilted frame (bisection for accurate tilted area)
    const cosT = Math.cos(pendulumAngleRad);
    const sinT = Math.sin(pendulumAngleRad);
    // Normal pointing UP from fluid surface: n = (nz, ny) = (-sinT, cosT)
    // Fluid points satisfy: z * (-sinT) + y * cosT <= cutVal
    const samples = 48;
    const ellipsePts: Array<[number, number]> = [];
    for (let i = 0; i < samples; i++) {
      const ang = (i / samples) * Math.PI * 2;
      ellipsePts.push([a * Math.cos(ang), b * Math.sin(ang)]);
    }

    const totalArea = Math.PI * a * b;
    const targetArea = f * totalArea;

    const polyArea = (pts: Array<[number, number]>) => {
      if (pts.length < 3) return 0;
      let area = 0;
      for (let i = 0; i < pts.length; i++) {
        const [z1, y1] = pts[i];
        const [z2, y2] = pts[(i + 1) % pts.length];
        area += z1 * y2 - z2 * y1;
      }
      return Math.abs(area) * 0.5;
    };

    const clipHalfPlane = (cut: number): Array<[number, number]> => {
      const out: Array<[number, number]> = [];
      const evalPt = (p: [number, number]) => -sinT * p[0] + cosT * p[1] - cut;
      for (let i = 0; i < ellipsePts.length; i++) {
        const curr = ellipsePts[i];
        const next = ellipsePts[(i + 1) % ellipsePts.length];
        const dCurr = evalPt(curr);
        const dNext = evalPt(next);
        if (dCurr <= 0) out.push(curr);
        if ((dCurr <= 0 && dNext > 0) || (dCurr > 0 && dNext <= 0)) {
          const t = dCurr / (dCurr - dNext);
          out.push([
            curr[0] + t * (next[0] - curr[0]),
            curr[1] + t * (next[1] - curr[1]),
          ]);
        }
      }
      return out;
    };

    let lo = -Math.max(a, b) * 1.3;
    let hi = Math.max(a, b) * 1.3;
    for (let iter = 0; iter < 18; iter++) {
      const mid = 0.5 * (lo + hi);
      const clipped = clipHalfPlane(mid);
      if (polyArea(clipped) < targetArea) lo = mid;
      else hi = mid;
    }

    const poly = clipHalfPlane(0.5 * (lo + hi));
    if (poly.length < 3) {
      this.geometry.setDrawRange(0, 0);
      return;
    }

    // Centroid in (z, y)
    let cz = 0;
    let cy = 0;
    for (const [pz, py] of poly) {
      cz += pz;
      cy += py;
    }
    cz /= poly.length;
    cy /= poly.length;

    const xFront = spanLengthM / 2;
    const xRear = -spanLengthM / 2;
    let ptr = 0;

    const pushTri = (
      x1: number, y1: number, z1: number,
      x2: number, y2: number, z2: number,
      x3: number, y3: number, z3: number
    ) => {
      if (ptr + 9 > this.posArray.length) return;
      this.posArray[ptr++] = x1;
      this.posArray[ptr++] = y1;
      this.posArray[ptr++] = z1;
      this.posArray[ptr++] = x2;
      this.posArray[ptr++] = y2;
      this.posArray[ptr++] = z2;
      this.posArray[ptr++] = x3;
      this.posArray[ptr++] = y3;
      this.posArray[ptr++] = z3;
    };

    const n = Math.min(poly.length, MAX_POLY_VERTS - 2);
    for (let i = 0; i < n; i++) {
      const [z1, y1] = poly[i];
      const [z2, y2] = poly[(i + 1) % poly.length];
      // Front cap (+X)
      pushTri(xFront, cy, cz, xFront, y1, z1, xFront, y2, z2);
      // Rear cap (-X)
      pushTri(xRear, cy, cz, xRear, y2, z2, xRear, y1, z1);
      // Side quad strip
      pushTri(xRear, y1, z1, xFront, y1, z1, xFront, y2, z2);
      pushTri(xRear, y1, z1, xFront, y2, z2, xRear, y2, z2);
    }

    this.geometry.setDrawRange(0, ptr / 3);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

export interface Tanker3DRig {
  root: THREE.Group;
  tankerBodyGroup: THREE.Group;
  sedanGroup: THREE.Group;
  update: (side: TankerSideState, cutawayMode: boolean, showImpactHeat: boolean) => void;
  dispose: () => void;
}

export function createTanker3DRig(isCompliant: boolean): Tanker3DRig {
  const root = new THREE.Group();
  const tankerBodyGroup = new THREE.Group();
  const rollPivotGroup = new THREE.Group();
  tankerBodyGroup.add(rollPivotGroup);
  root.add(tankerBodyGroup);

  const L = TANKER_SPECS.TANK_LENGTH_M;
  const a = TANKER_SPECS.SEMI_MAJOR_A_M;
  const b = TANKER_SPECS.SEMI_MINOR_B_M;
  const tankCy = TANKER_SPECS.TANK_CENTER_Y_M;

  // 1. Elliptical Tank Shell (oriented along +X forward, Y up, Z right)
  const shellGeo = new THREE.CylinderGeometry(1, 1, L, 48, 1, false);
  shellGeo.rotateZ(Math.PI / 2);
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: isCompliant ? 0xe2e8f0 : 0xdbeafe,
    metalness: 0.35,
    roughness: 0.28,
    transparent: false,
    opacity: 1,
  });
  const shellMesh = new THREE.Mesh(shellGeo, shellMat);
  shellMesh.scale.set(1, b, a); // Elliptical cross-section (2.48m x 1.76m)
  shellMesh.position.set(0, tankCy, 0);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  rollPivotGroup.add(shellMesh);

  // End-cap wireframe/accent rings to emphasize elliptical silhouette
  const ellipseRingGeo = new THREE.TorusGeometry(1, 0.025, 10, 48);
  ellipseRingGeo.rotateY(Math.PI / 2);
  const ellipseRingMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.5,
    roughness: 0.4,
  });
  for (const xPos of [-L / 2 + 0.02, 0, L / 2 - 0.02]) {
    const ring = new THREE.Mesh(ellipseRingGeo, ellipseRingMat);
    ring.scale.set(1, b, a);
    ring.position.set(xPos, tankCy, 0);
    rollPivotGroup.add(ring);
  }

  // 2. Dynamic 3D Elliptical Sloshing Fluid (visible in cutaway / Module 2)
  const fluidObj = new EllipticalFluidMesh(L);
  fluidObj.mesh.position.set(0, tankCy, 0);
  fluidObj.mesh.visible = false;
  rollPivotGroup.add(fluidObj.mesh);

  // Internal Baffle Plates (Compliant when enabled)
  const baffleGroup = new THREE.Group();
  const baffleGeo = new THREE.CylinderGeometry(1, 1, 0.04, 36);
  baffleGeo.rotateZ(Math.PI / 2);
  const baffleMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.42,
    metalness: 0.3,
    roughness: 0.4,
  });
  for (const bx of [-4.2, -1.4, 1.4, 4.2]) {
    const bMesh = new THREE.Mesh(baffleGeo, baffleMat);
    bMesh.scale.set(1, b * 0.92, a * 0.92);
    bMesh.position.set(bx, tankCy, 0);
    baffleGroup.add(bMesh);
  }
  rollPivotGroup.add(baffleGroup);

  // 3. Top Rollover Coaming Rails & Manhole Domes (Mandatory on BOTH Baseline & Compliant)
  const coamingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.6,
    roughness: 0.4,
  });
  const railGeo = new THREE.BoxGeometry(L * 0.86, TANKER_SPECS.COAMING_HEIGHT_M, 0.09);
  for (const zOff of [-0.42, 0.42]) {
    const rail = new THREE.Mesh(railGeo, coamingMat);
    rail.position.set(0, tankCy + b + TANKER_SPECS.COAMING_HEIGHT_M / 2 - 0.03, zOff);
    rail.castShadow = true;
    rollPivotGroup.add(rail);
  }
  const domeGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.14, 16);
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });
  for (let i = -2; i <= 2; i++) {
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.set(i * 2.4, tankCy + b + 0.05, 0);
    rollPivotGroup.add(dome);
  }

  // 4. Chassis Frame & Standard Rear Underride Bumper (Mandatory on BOTH)
  const frameGeo = new THREE.BoxGeometry(L + 0.4, 0.22, 1.1);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.set(0, 1.08, 0);
  frame.castShadow = true;
  rollPivotGroup.add(frame);

  // Standard Rear Bumper (RIG) with red/white safety markings
  const rearBumperGeo = new THREE.BoxGeometry(0.18, 0.20, 2.34);
  const rearBumperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.4,
    roughness: 0.4,
  });
  const rearBumper = new THREE.Mesh(rearBumperGeo, rearBumperMat);
  rearBumper.position.set(-L / 2 - 0.12, 0.62, 0);
  rearBumper.castShadow = true;
  rollPivotGroup.add(rearBumper);

  // 5. Tri-Axle Dual Tires + 6x4 Tractor Cab
  const tireGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.26, 20);
  tireGeo.rotateX(Math.PI / 2);
  const normalTireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const blowoutTireMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.4,
    roughness: 0.7,
  });

  const rearRightTires: THREE.Mesh[] = [];
  for (const tx of [-5.2, -3.9, -2.6]) {
    for (const tz of [-1.06, -0.76, 0.76, 1.06]) {
      const tire = new THREE.Mesh(tireGeo, normalTireMat);
      tire.position.set(tx, 0.48, tz);
      tire.castShadow = true;
      rollPivotGroup.add(tire);
      if (tz > 0) rearRightTires.push(tire);
    }
  }

  // Tractor Cab at +X front
  const cabGroup = new THREE.Group();
  const cabBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.3, 2.3),
    new THREE.MeshStandardMaterial({
      color: isCompliant ? 0x1d4ed8 : 0x475569,
      metalness: 0.3,
      roughness: 0.45,
    })
  );
  cabBody.position.set(L / 2 + 1.5, 1.45, 0);
  cabBody.castShadow = true;
  cabGroup.add(cabBody);
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.75, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 })
  );
  windshield.position.set(L / 2 + 2.78, 1.95, 0);
  cabGroup.add(windshield);
  for (const tx of [L / 2 + 0.5, L / 2 + 2.2]) {
    for (const tz of [-1.0, 1.0]) {
      const t = new THREE.Mesh(tireGeo, normalTireMat);
      t.position.set(tx, 0.48, tz);
      cabGroup.add(t);
    }
  }
  rollPivotGroup.add(cabGroup);

  // 6. Structural Steel Side Underride Guard (Right Flank +Z)
  const guardMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.55,
    roughness: 0.35,
  });
  const guardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 0.38, 0.16),
    guardMat
  );
  guardMesh.position.set(-1.1, 0.70, a + 0.08);
  guardMesh.castShadow = true;
  rollPivotGroup.add(guardMesh);

  // 7. 3D Stability Telemetry Helpers (CoG Sphere, Lateral Force Arrow, Stability Limit Planes)
  const cogSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
    })
  );
  tankerBodyGroup.add(cogSphere);

  const lateralForceArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, tankCy, 0),
    1.2,
    0xdc2626,
    0.35,
    0.22
  );
  tankerBodyGroup.add(lateralForceArrow);

  const limitPlaneGeo = new THREE.PlaneGeometry(L * 0.45, 3.2);
  limitPlaneGeo.rotateY(Math.PI / 2);
  const limitPlaneMat = new THREE.MeshBasicMaterial({
    color: 0xdc2626,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
  });
  for (const sign of [-1, 1]) {
    const plane = new THREE.Mesh(limitPlaneGeo, limitPlaneMat);
    plane.position.set(-2.5, 1.6, sign * TANKER_SPECS.HALF_TRACK_M);
    tankerBodyGroup.add(plane);
  }

  // 8. 1,500 kg Weaving Sedan Mesh
  const sedanGroup = new THREE.Group();
  const sedanBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 0.95, 1.82),
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.4,
      roughness: 0.35,
    })
  );
  sedanBody.position.y = 0.62;
  sedanBody.castShadow = true;
  sedanGroup.add(sedanBody);
  const sedanCabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.62, 1.56),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25 })
  );
  sedanCabin.position.set(-0.2, 1.25, 0);
  sedanGroup.add(sedanCabin);
  root.add(sedanGroup);

  let lastImpactState = false;
  let lastGuardState = false;

  const update = (
    side: TankerSideState,
    cutawayMode: boolean,
    showImpactHeat: boolean
  ) => {
    const { slosh, collision, toggles, containment } = side;
    const pos = getCollisionPositionsMeters(collision);

    // Position tanker & sedan in 3D road frame (X = forward, Z = right)
    tankerBodyGroup.position.set(pos.tankerX, 0, pos.tankerY);
    tankerBodyGroup.rotation.y = -pos.tankerAngleRad;

    // Pivot roll cleanly around right tire track (+1.08m) when tipping
    const pivotZ = slosh.isRolledOver ? TANKER_SPECS.HALF_TRACK_M : 0;
    rollPivotGroup.position.set(0, 0, pivotZ);
    rollPivotGroup.rotation.x = slosh.rollAngleRad;
    // Offset internal children relative to pivotZ
    shellMesh.position.z = -pivotZ;
    fluidObj.mesh.position.z = -pivotZ;
    baffleGroup.position.z = -pivotZ;
    frame.position.z = -pivotZ;
    rearBumper.position.z = -pivotZ;
    cabGroup.position.z = -pivotZ;
    guardMesh.position.z = a + 0.08 - pivotZ;

    // Cutaway mode for Module 2 (translucent elliptical shell + live 3D slosh fluid)
    if (cutawayMode) {
      shellMat.transparent = true;
      shellMat.opacity = 0.24;
      shellMat.depthWrite = false;
      fluidObj.mesh.visible = true;
      fluidObj.updateGeometry(
        slosh.geometry.fillFraction,
        slosh.pendulumAngleRad,
        L - 0.35
      );
      baffleGroup.visible = toggles.internalBaffles;
    } else {
      shellMat.transparent = false;
      shellMat.opacity = 1.0;
      shellMat.depthWrite = true;
      fluidObj.mesh.visible = false;
      baffleGroup.visible = false;
    }

    // Rear-right tire blowout visual state
    for (const tire of rearRightTires) {
      tire.material = slosh.tireBlowout ? blowoutTireMat : normalTireMat;
      tire.scale.y = slosh.tireBlowout ? 0.62 : 1.0;
    }

    // Top dome breach color
    domeMat.color.setHex(
      containment.valveStatus === 'BREACHED'
        ? 0xdc2626
        : containment.valveStatus === 'SEALED'
          ? 0x059669
          : 0x475569
    );

    // Side Underride Guard visibility & Impact Stress Heat Map texture
    guardMesh.visible = toggles.sideUnderrideGuard;
    if (
      showImpactHeat &&
      (collision.impactOccurred !== lastImpactState ||
        toggles.sideUnderrideGuard !== lastGuardState)
    ) {
      lastImpactState = collision.impactOccurred;
      lastGuardState = toggles.sideUnderrideGuard;
      if (toggles.sideUnderrideGuard) {
        guardMat.map = createImpactStressTexture(collision.impactOccurred, true);
        guardMat.color.setHex(0xffffff);
        guardMat.needsUpdate = true;
      } else if (collision.impactOccurred) {
        // Highlight exposed tire/flank stress
        blowoutTireMat.emissiveIntensity = 0.85;
      }
    }

    // CoG sphere & Lateral Force vector
    cogSphere.position.set(-2.5, slosh.cogWorldY, slosh.cogWorldX);
    const fLen = Math.min(2.6, Math.abs(slosh.lateralAccelG) * 3.8);
    if (fLen > 0.08) {
      lateralForceArrow.visible = true;
      lateralForceArrow.position.copy(cogSphere.position);
      lateralForceArrow.setDirection(
        new THREE.Vector3(0, 0, slosh.lateralAccelG >= 0 ? 1 : -1)
      );
      lateralForceArrow.setLength(fLen, 0.32, 0.2);
    } else {
      lateralForceArrow.visible = false;
    }

    // Sedan position
    sedanGroup.position.set(pos.sedanX, 0, pos.sedanY);
    sedanGroup.rotation.y = -pos.sedanAngleRad;
  };

  const dispose = () => {
    shellGeo.dispose();
    shellMat.dispose();
    ellipseRingGeo.dispose();
    ellipseRingMat.dispose();
    guardMat.dispose();
  };

  return { root, tankerBodyGroup, sedanGroup, update, dispose };
}
