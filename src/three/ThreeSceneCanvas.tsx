import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TankerSideState } from '../physics/simulationController';
import { createRadialHeatmapTexture } from './heatmapMaterials';
import { createTanker3DRig, Tanker3DRig } from './tankerGeometry';

export type SceneMode = 'impact' | 'slosh' | 'containment' | 'exposure';
export type CameraPreset = 'iso' | 'rear' | 'top';

interface ThreeSceneCanvasProps {
  side: TankerSideState;
  mode: SceneMode;
  defaultCamera: CameraPreset;
  heightClass?: string;
  caption?: string;
}

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  iso: [-14.5, 8.2, 13.5],
  rear: [-15.2, 3.1, 0.0],
  top: [0.0, 26.0, 0.01],
};

export const ThreeSceneCanvas: React.FC<ThreeSceneCanvasProps> = ({
  side,
  mode,
  defaultCamera,
  heightClass = 'h-[320px]',
  caption,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sideRef = useRef<TankerSideState>(side);
  sideRef.current = side;

  const [camPreset, setCamPreset] = useState<CameraPreset>(defaultCamera);
  const camControlRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 800);
    const initPos =
      mode === 'exposure' && defaultCamera === 'top'
        ? ([0, 145, 0.01] as [number, number, number])
        : mode === 'exposure' && defaultCamera === 'iso'
          ? ([-42, 34, 46] as [number, number, number])
          : CAMERA_POSITIONS[defaultCamera];
    camera.position.set(initPos[0], initPos[1], initPos[2]);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(mode === 'exposure' ? 0 : -1.5, 1.4, 0);
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();
    camControlRef.current = { camera, controls };

    // Studio Light-Mode Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.05);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(16, 28, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 90;
    const d = 24;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Light Academic Asphalt & Engineering Grid Ground
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(120, 60, 0x94a3b8, 0xcbd5e1);
    grid.position.y = 0.01;
    scene.add(grid);

    // 4-Lane Highway Surface Strip (-9m to +9m along Z)
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.88,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(620, 18.4), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.015;
    road.receiveShadow = true;
    scene.add(road);

    // Geofence Corridor Border Lines
    const leftEdgeMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
    const rightEdgeMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
    const edgeGeo = new THREE.PlaneGeometry(620, 0.22);
    const leftEdge = new THREE.Mesh(edgeGeo, leftEdgeMat);
    leftEdge.rotation.x = -Math.PI / 2;
    leftEdge.position.set(0, 0.02, -9.2);
    scene.add(leftEdge);
    const rightEdge = new THREE.Mesh(edgeGeo, rightEdgeMat);
    rightEdge.rotation.x = -Math.PI / 2;
    rightEdge.position.set(0, 0.02, 9.2);
    scene.add(rightEdge);

    // 3D Elliptical Tanker + Sedan Rig
    const rig: Tanker3DRig = createTanker3DRig(sideRef.current.id === 'compliant');
    scene.add(rig.root);

    // Module 3 / 4 Radial Scientific Heat Map Overlay on Asphalt
    const thermalTex = createRadialHeatmapTexture('thermal');
    const vaporTex = createRadialHeatmapTexture('vapor');
    const exposureTex = createRadialHeatmapTexture('exposure');

    const heatmapMat = new THREE.MeshBasicMaterial({
      map:
        mode === 'exposure'
          ? exposureTex
          : sideRef.current.containment.ignited
            ? thermalTex
            : vaporTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const heatmapPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      heatmapMat
    );
    heatmapPlane.rotation.x = -Math.PI / 2;
    heatmapPlane.position.y = 0.03;
    heatmapPlane.visible = false;
    scene.add(heatmapPlane);

    // Ambient Traffic Vehicles Pool (Module 4)
    const vehiclePool: THREE.Mesh[] = [];
    const carGeo = new THREE.BoxGeometry(4.2, 1.35, 1.8);
    if (mode === 'exposure') {
      for (let i = 0; i < 42; i++) {
        const carMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
        const car = new THREE.Mesh(carGeo, carMat);
        car.position.y = 0.7;
        car.visible = false;
        car.castShadow = true;
        scene.add(car);
        vehiclePool.push(car);
      }
    }

    let rafId = 0;
    const animate = () => {
      const current = sideRef.current;
      rig.update(current, mode === 'slosh', mode === 'impact');

      // Update Geofence rail color
      const geoColor = current.exposure.geofenceCompliant ? 0x10b981 : 0xe11d48;
      leftEdgeMat.color.setHex(geoColor);
      rightEdgeMat.color.setHex(geoColor);

      // Update Heat Map plane for Containment & Exposure modes
      if (mode === 'containment') {
        const rad = Math.max(0.1, current.containment.vaporCloudRadiusM);
        heatmapPlane.visible =
          current.slosh.isRolledOver && current.containment.spillVolumeLiters > 0;
        heatmapPlane.scale.set(rad, rad, 1);
        heatmapMat.map = current.containment.ignited ? thermalTex : vaporTex;
        heatmapMat.needsUpdate = true;
      } else if (mode === 'exposure') {
        const rad = current.containment.ignited
          ? 300
          : current.slosh.isRolledOver && current.containment.spillVolumeLiters > 0
            ? Math.max(100, current.containment.vaporCloudRadiusM)
            : 100;
        heatmapPlane.visible = true;
        heatmapPlane.scale.set(rad, rad, 1);
        heatmapMat.opacity = current.containment.spillVolumeLiters > 0 || current.containment.ignited ? 0.85 : 0.35;
      } else {
        heatmapPlane.visible = false;
      }

      // Update Ambient Vehicles in Module 4
      if (mode === 'exposure') {
        const vehicles = current.exposure.vehicles;
        for (let i = 0; i < vehiclePool.length; i++) {
          const mesh = vehiclePool[i];
          if (i < vehicles.length) {
            const v = vehicles[i];
            mesh.visible = true;
            mesh.position.set(v.xM, 0.7, v.yM);
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (current.containment.ignited && v.inOuterBlast) {
              mat.color.setHex(0xdc2626);
            } else if (v.inInnerBlast) {
              mat.color.setHex(0xd97706);
            } else {
              mat.color.setHex(0x475569);
            }
          } else {
            mesh.visible = false;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      rig.dispose();
      thermalTex.dispose();
      vaporTex.dispose();
      exposureTex.dispose();
      renderer.dispose();
    };
  }, [defaultCamera, mode]);

  const handleSelectCamera = (preset: CameraPreset) => {
    setCamPreset(preset);
    if (!camControlRef.current) return;
    const { camera, controls } = camControlRef.current;
    const pos =
      mode === 'exposure' && preset === 'top'
        ? ([0, 145, 0.01] as [number, number, number])
        : mode === 'exposure' && preset === 'iso'
          ? ([-42, 34, 46] as [number, number, number])
          : CAMERA_POSITIONS[preset];
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(mode === 'exposure' ? 0 : -1.5, 1.3, 0);
    controls.update();
  };

  return (
    <div className="space-y-1.5">
      <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        <div ref={mountRef} className={`${heightClass} w-full cursor-grab active:cursor-grabbing`} />

        {/* Minimalist Camera Preset Controls */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-md border border-slate-200/90 bg-white/90 p-0.5 shadow-sm backdrop-blur">
          {(['iso', 'rear', 'top'] as CameraPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSelectCamera(p)}
              className={`rounded px-2 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase transition ${
                camPreset === p
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {caption && (
        <p className="text-[11px] leading-relaxed text-slate-600">
          {caption}
        </p>
      )}
    </div>
  );
};
