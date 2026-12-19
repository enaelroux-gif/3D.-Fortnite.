import * as THREE from 'three';
import type {
  AirplaneVariant,
  BoatVariant,
  CarVariant,
  HelicopterVariant,
  VehicleEntity,
} from './types';

interface VehicleAssetCache {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];

  // Shared materials
  glassMat: THREE.MeshPhysicalMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  darkTrimMat: THREE.MeshStandardMaterial;
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  beaconAmberMat: THREE.MeshStandardMaterial;
  navRedMat: THREE.MeshBasicMaterial;
  navGreenMat: THREE.MeshBasicMaterial;
  exhaustGlowMat: THREE.MeshBasicMaterial;
  exhaustRedMat: THREE.MeshBasicMaterial;
  exhaustCyanMat: THREE.MeshBasicMaterial;
  exhaustEmeraldMat: THREE.MeshBasicMaterial;
  exhaustGoldMat: THREE.MeshBasicMaterial;
  afterburnerBlueMat: THREE.MeshBasicMaterial;
  afterburnerRedMat: THREE.MeshBasicMaterial;
  afterburnerCyanMat: THREE.MeshBasicMaterial;
  afterburnerEmeraldMat: THREE.MeshBasicMaterial;
  afterburnerGoldMat: THREE.MeshBasicMaterial;
  afterburnerCoreMat: THREE.MeshBasicMaterial;
  planeCanopyMats: Record<AirplaneVariant, THREE.MeshPhysicalMaterial>;
  planeFuselageMats: Record<AirplaneVariant, THREE.MeshPhysicalMaterial>;
  planeAccentMats: Record<AirplaneVariant, THREE.MeshPhysicalMaterial>;
  planeTrimMats: Record<AirplaneVariant, THREE.MeshStandardMaterial>;
  planeRadomeMat: THREE.MeshStandardMaterial;
  missileBodyMat: THREE.MeshStandardMaterial;
  missileTipMat: THREE.MeshStandardMaterial;
  hudGlassMat: THREE.MeshBasicMaterial;
  pilotHelmetMat: THREE.MeshStandardMaterial;
  beaconRedMat: THREE.MeshBasicMaterial;
  laserRailGlowMat: THREE.MeshBasicMaterial;
  titaniumNozzleMat: THREE.MeshStandardMaterial;

  // Airplane shared geos
  fuselageGeo: THREE.BufferGeometry;
  radomeGeo: THREE.BufferGeometry;
  pitotGeo: THREE.BufferGeometry;
  dorsalSpineGeo: THREE.BufferGeometry;
  canopyGeo: THREE.BufferGeometry;
  canopyFrameGeo: THREE.BufferGeometry;
  pilotHelmetGeo: THREE.BufferGeometry;
  hudCombinerGeo: THREE.BufferGeometry;
  wingHalfGeo: THREE.BufferGeometry;
  deltaWingHalfGeo: THREE.BufferGeometry;
  arrowWingHalfGeo: THREE.BufferGeometry;
  acroWingHalfGeo: THREE.BufferGeometry;
  lerxGeo: THREE.BufferGeometry;
  wingStripeGeo: THREE.BufferGeometry;
  aileronGeo: THREE.BufferGeometry;
  canardGeo: THREE.BufferGeometry;
  wingTipRailGeo: THREE.BufferGeometry;
  tipMissileBodyGeo: THREE.BufferGeometry;
  tipMissileTipGeo: THREE.BufferGeometry;
  tipMissileFinGeo: THREE.BufferGeometry;
  tipPodGeo: THREE.BufferGeometry;
  wingletGeo: THREE.BufferGeometry;
  tailFinGeo: THREE.BufferGeometry;
  stealthTailFinGeo: THREE.BufferGeometry;
  ventralFinGeo: THREE.BufferGeometry;
  hStabGeo: THREE.BufferGeometry;
  nacelleGeo: THREE.BufferGeometry;
  intakeDuctGeo: THREE.BufferGeometry;
  intakeLipGeo: THREE.BufferGeometry;
  intakeInnerGeo: THREE.BufferGeometry;
  intakeRingGeo: THREE.BufferGeometry;
  fanBladeGeo: THREE.BufferGeometry;
  propBladeGeo: THREE.BufferGeometry;
  spinnerGeo: THREE.BufferGeometry;
  pylonGeo: THREE.BufferGeometry;
  gearStrutGeo: THREE.BufferGeometry;
  planeTireGeo: THREE.BufferGeometry;
  planeHubGeo: THREE.BufferGeometry;
  portholeGeo: THREE.BufferGeometry;
  navBulbGeo: THREE.BufferGeometry;
  exhaustConeGeo: THREE.BufferGeometry;
  nozzleShroudGeo: THREE.BufferGeometry;
  rectNozzleGeo: THREE.BufferGeometry;
  flameOuterGeo: THREE.BufferGeometry;
  flameInnerGeo: THREE.BufferGeometry;
  chineGeo: THREE.BufferGeometry;
  wingBoomGeo: THREE.BufferGeometry;
  stripeBandGeo: THREE.BufferGeometry;

  // Weapon pods (Airplanes & Helicopters)
  gunPodBodyGeo: THREE.BufferGeometry;
  gunBarrelGeo: THREE.BufferGeometry;
  rocketPodGeo: THREE.BufferGeometry;
  rocketCapGeo: THREE.BufferGeometry;

  // Helicopter shared geos
  heliCabinGeo: THREE.BufferGeometry;
  heliCanopyGeo: THREE.BufferGeometry;
  heliTailBoomGeo: THREE.BufferGeometry;
  heliTailFinGeo: THREE.BufferGeometry;
  heliHStabGeo: THREE.BufferGeometry;
  heliEnginePodGeo: THREE.BufferGeometry;
  heliSkidRunnerGeo: THREE.BufferGeometry;
  heliSkidStrutGeo: THREE.BufferGeometry;
  heliStubWingGeo: THREE.BufferGeometry;
  heliRotorMastGeo: THREE.BufferGeometry;
  heliMainBladeGeo: THREE.BufferGeometry;
  heliTailBladeGeo: THREE.BufferGeometry;

  // Car shared geos
  sportBodyGeo: THREE.BufferGeometry;
  suvBodyGeo: THREE.BufferGeometry;
  carGlassGeo: THREE.BufferGeometry;
  suvGlassGeo: THREE.BufferGeometry;
  carTireGeo: THREE.BufferGeometry;
  carRimGeo: THREE.BufferGeometry;
  bumperGeo: THREE.BufferGeometry;
  grilleGeo: THREE.BufferGeometry;
  headlightGeo: THREE.BufferGeometry;
  spoilerBladeGeo: THREE.BufferGeometry;
  spoilerStrutGeo: THREE.BufferGeometry;
  mirrorGeo: THREE.BufferGeometry;
  lightBarGeo: THREE.BufferGeometry;
  bullBarGeo: THREE.BufferGeometry;
  spareWheelGeo: THREE.BufferGeometry;
  exhaustPipeGeo: THREE.BufferGeometry;

  // Formula 1 shared geos
  f1ChassisGeo: THREE.BufferGeometry;
  f1FloorGeo: THREE.BufferGeometry;
  f1SidepodGeo: THREE.BufferGeometry;
  f1FrontWingGeo: THREE.BufferGeometry;
  f1FrontEndplateGeo: THREE.BufferGeometry;
  f1RearWingGeo: THREE.BufferGeometry;
  f1RearEndplateGeo: THREE.BufferGeometry;
  f1RearPylonGeo: THREE.BufferGeometry;
  f1AirboxGeo: THREE.BufferGeometry;
  f1HaloGeo: THREE.BufferGeometry;
  f1HaloPillarGeo: THREE.BufferGeometry;
  f1TireGeo: THREE.BufferGeometry;
  f1RimGeo: THREE.BufferGeometry;
  f1AxleGeo: THREE.BufferGeometry;
  f1RainLightGeo: THREE.BufferGeometry;

  // Boat shared geos
  boatHullGeo: THREE.BufferGeometry;
  boatKeelGeo: THREE.BufferGeometry;
  boatDeckGeo: THREE.BufferGeometry;
  boatCabinGeo: THREE.BufferGeometry;
  boatGlassGeo: THREE.BufferGeometry;
  boatRadarArchGeo: THREE.BufferGeometry;
  boatMotorGeo: THREE.BufferGeometry;
  boatPropBladeGeo: THREE.BufferGeometry;
  boatTurretBaseGeo: THREE.BufferGeometry;
  boatTurretShieldGeo: THREE.BufferGeometry;
  boatCannonBreechGeo: THREE.BufferGeometry;
  boatCannonBarrelGeo: THREE.BufferGeometry;
  boatMuzzleBrakeGeo: THREE.BufferGeometry;
  boatScopeTubeGeo: THREE.BufferGeometry;
  boatScopeBellGeo: THREE.BufferGeometry;
}

let cachedAssets: VehicleAssetCache | null = null;

function createPlaneVariantTexture(variant: AirplaneVariant): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (variant === 'stealth_black') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#060a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Sawtooth radar-absorbing stealth RAM tape seams
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 64);
      ctx.lineTo(x, 128);
      ctx.lineTo(x + 32, 192);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.2;
    for (let y = 32; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Luminous cyber-stealth trim band
    ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.fillRect(0, 122, 512, 5);
  } else if (variant === 'jet_red') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#fff5f5');
    grad.addColorStop(0.42, '#f1f5f9');
    grad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Aggressive crimson racing chevrons & spine band
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 114, 512, 18);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 134, 512, 4);
    for (let x = 40; x < 512; x += 128) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x, 142);
      ctx.lineTo(x + 48, 192);
      ctx.lineTo(x + 26, 192);
      ctx.lineTo(x - 22, 142);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'bush_gold') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#fef3c7');
    grad.addColorStop(0.5, '#fde68a');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Classic aerobatic racing stripes & checkered accent
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 108, 512, 24);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 134, 512, 6);
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#0f172a' : '#fef9c3';
      ctx.fillRect(i * 16, 16, 16, 12);
    }
  } else if (variant === 'interceptor_emerald') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#e2e8f0');
    grad.addColorStop(0.45, '#94a3b8');
    grad.addColorStop(1, '#475569');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Sleek emerald aero stripes & mint tech seams
    ctx.fillStyle = '#059669';
    ctx.fillRect(0, 96, 512, 22);
    ctx.fillStyle = '#6ee7b7';
    ctx.fillRect(0, 120, 512, 5);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 220, 512, 36);
  } else {
    // jet_blue: Falcon Bleu Air-Superiority livery
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.45, '#dbeafe');
    grad.addColorStop(1, '#93c5fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 98, 512, 24);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 124, 512, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 232, 512, 24);
  }

  // Crisp riveted panel seams across all liveries
  ctx.strokeStyle = variant === 'stealth_black' ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.16)';
  ctx.lineWidth = 1.4;
  for (let x = 32; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  // Rivet dots
  ctx.fillStyle = variant === 'stealth_black' ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.22)';
  for (let x = 36; x < 512; x += 48) {
    for (let y = 12; y < 256; y += 28) {
      ctx.fillRect(x, y, 2, 2);
      ctx.fillRect(x + 40, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCarPaintTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle metallic flake speckle
  for (let i = 0; i < 420; i++) {
    const x = (i * 47) % 128;
    const y = (i * 83) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function getVehicleAssets(): VehicleAssetCache {
  if (cachedAssets) return cachedAssets;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const planeVariants: AirplaneVariant[] = [
    'jet_blue',
    'jet_red',
    'bush_gold',
    'stealth_black',
    'interceptor_emerald',
  ];
  const planeTextures = {} as Record<AirplaneVariant, THREE.CanvasTexture>;
  for (const pv of planeVariants) {
    planeTextures[pv] = createPlaneVariantTexture(pv);
    textures.push(planeTextures[pv]);
  }
  const carFlakeTex = createCarPaintTexture();
  textures.push(carFlakeTex);

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f2942,
      roughness: 0.08,
      metalness: 0.82,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.9,
      envMapIntensity: 1.35,
    }),
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.62,
      metalness: 0.28,
    }),
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.88,
      metalness: 0.06,
    }),
  );
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 1.3,
    }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.78,
      roughness: 0.2,
      metalness: 0.2,
    }),
  );
  const beaconAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.25,
    }),
  );
  const navRedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  const navGreenMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const exhaustGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const exhaustRedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  const exhaustCyanMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  const exhaustEmeraldMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  const exhaustGoldMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));

  const makeFlameMat = (color: number, opacity: number) =>
    trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  const afterburnerBlueMat = makeFlameMat(0x38bdf8, 0.72);
  const afterburnerRedMat = makeFlameMat(0xf97316, 0.76);
  const afterburnerCyanMat = makeFlameMat(0x22d3ee, 0.8);
  const afterburnerEmeraldMat = makeFlameMat(0x10b981, 0.78);
  const afterburnerGoldMat = makeFlameMat(0xfbbf24, 0.7);
  const afterburnerCoreMat = makeFlameMat(0xfef9c3, 0.92);

  const planeRadomeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.65 }),
  );
  const missileBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.35 }),
  );
  const missileTipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.45 }),
  );
  const hudGlassMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  const pilotHelmetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.5 }),
  );
  const beaconRedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
  const laserRailGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
  const titaniumNozzleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.26,
      metalness: 0.88,
      envMapIntensity: 1.4,
    }),
  );

  // --- SCULPTED FIGHTER JET FUSELAGE (+Z forward, centered around y=1.88) ---
  const fusePts = [
    new THREE.Vector2(0.0, -7.15),
    new THREE.Vector2(0.36, -6.95),
    new THREE.Vector2(0.68, -5.6),
    new THREE.Vector2(0.98, -3.2),
    new THREE.Vector2(1.16, -0.4),
    new THREE.Vector2(1.18, 2.3),
    new THREE.Vector2(1.02, 4.1),
    new THREE.Vector2(0.76, 5.4),
    new THREE.Vector2(0.45, 6.4),
    new THREE.Vector2(0.0, 6.9),
  ];
  const fuselageGeo = trackGeo(new THREE.LatheGeometry(fusePts, 28));
  fuselageGeo.rotateX(Math.PI / 2);

  // Pointed Radar Nosecone
  const radomeGeo = trackGeo(new THREE.ConeGeometry(0.62, 2.25, 22));
  radomeGeo.rotateX(Math.PI / 2);

  // Sharp Supersonic Pitot Probe
  const pitotGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.042, 1.35, 8));
  pitotGeo.rotateX(Math.PI / 2);

  // Dorsal Avionics Spine Hump running canopy -> tail
  const spineShape = new THREE.Shape();
  spineShape.moveTo(-6.1, 0);
  spineShape.lineTo(2.4, 0);
  spineShape.lineTo(1.1, 0.56);
  spineShape.lineTo(-4.8, 0.44);
  spineShape.lineTo(-6.1, 0.14);
  spineShape.closePath();
  const dorsalSpineGeo = trackGeo(
    new THREE.ExtrudeGeometry(spineShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 2,
    }),
  );
  dorsalSpineGeo.translate(0, 0, -0.36);
  dorsalSpineGeo.rotateY(-Math.PI / 2);

  // Sleek Bubble Fighter Canopy
  const canopyGeo = trackGeo(
    new THREE.SphereGeometry(0.84, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
  );
  canopyGeo.scale(0.82, 0.74, 2.15);

  const canopyFrameGeo = trackGeo(new THREE.TorusGeometry(0.69, 0.042, 8, 22, Math.PI));
  canopyFrameGeo.scale(1.0, 0.88, 1.0);

  const pilotHelmetGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
  const hudCombinerGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.28));

  // Swept Airfoil Right/Left Half-Wing (Falcon Bleu / Rapace Rouge)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.85);
  wingShape.lineTo(7.4, -0.65);
  wingShape.lineTo(7.4, -1.78);
  wingShape.lineTo(0, -1.95);
  wingShape.closePath();
  const wingHalfGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  wingHalfGeo.rotateX(Math.PI / 2);
  wingHalfGeo.translate(0, 0.16, 0);

  // Broad Stealth Diamond Delta Half-Wing (Spectre F-22)
  const deltaWingShape = new THREE.Shape();
  deltaWingShape.moveTo(0, 3.05);
  deltaWingShape.lineTo(7.35, -1.55);
  deltaWingShape.lineTo(7.35, -2.95);
  deltaWingShape.lineTo(1.25, -4.15);
  deltaWingShape.lineTo(0, -3.55);
  deltaWingShape.closePath();
  const deltaWingHalfGeo = trackGeo(
    new THREE.ExtrudeGeometry(deltaWingShape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  deltaWingHalfGeo.rotateX(Math.PI / 2);
  deltaWingHalfGeo.translate(0, 0.15, 0);

  // Swept Arrow Supersonic Half-Wing (Éclair Émeraude)
  const arrowWingShape = new THREE.Shape();
  arrowWingShape.moveTo(0, 2.55);
  arrowWingShape.lineTo(7.65, -1.35);
  arrowWingShape.lineTo(7.15, -2.65);
  arrowWingShape.lineTo(2.4, -1.85);
  arrowWingShape.lineTo(0, -2.25);
  arrowWingShape.closePath();
  const arrowWingHalfGeo = trackGeo(
    new THREE.ExtrudeGeometry(arrowWingShape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  arrowWingHalfGeo.rotateX(Math.PI / 2);
  arrowWingHalfGeo.translate(0, 0.15, 0);

  // High-lift Rounded Aerobatic Half-Wing (Voltigeur Or)
  const acroWingShape = new THREE.Shape();
  acroWingShape.moveTo(0, 1.55);
  acroWingShape.lineTo(7.1, 0.72);
  acroWingShape.quadraticCurveTo(8.15, -0.05, 7.25, -1.05);
  acroWingShape.lineTo(0, -1.45);
  acroWingShape.closePath();
  const acroWingHalfGeo = trackGeo(
    new THREE.ExtrudeGeometry(acroWingShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  acroWingHalfGeo.rotateX(Math.PI / 2);
  acroWingHalfGeo.translate(0, 0.2, 0);

  // Leading-Edge Root Extension (LERX strakes)
  const lerxShape = new THREE.Shape();
  lerxShape.moveTo(0, 3.6);
  lerxShape.lineTo(0.95, 1.1);
  lerxShape.lineTo(0, -0.5);
  lerxShape.closePath();
  const lerxGeo = trackGeo(
    new THREE.ExtrudeGeometry(lerxShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 1,
    }),
  );
  lerxGeo.rotateX(Math.PI / 2);
  lerxGeo.translate(0, 0.1, 0);

  const wingStripeGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.24, 1.35));
  const aileronGeo = trackGeo(new THREE.BoxGeometry(2.85, 0.09, 0.36));

  // Forward Canard Foreplane (Rapace Rouge)
  const canardShape = new THREE.Shape();
  canardShape.moveTo(0, 0.92);
  canardShape.lineTo(2.45, -0.28);
  canardShape.lineTo(2.45, -0.88);
  canardShape.lineTo(0, -0.78);
  canardShape.closePath();
  const canardGeo = trackGeo(
    new THREE.ExtrudeGeometry(canardShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 1,
    }),
  );
  canardGeo.rotateX(Math.PI / 2);
  canardGeo.translate(0, 0.09, 0);

  const wingTipRailGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 2.75));
  const tipMissileBodyGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 2.25, 10));
  tipMissileBodyGeo.rotateX(Math.PI / 2);
  const tipMissileTipGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.38, 10));
  tipMissileTipGeo.rotateX(Math.PI / 2);
  const tipMissileFinGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.28));
  const tipPodGeo = trackGeo(new THREE.CapsuleGeometry(0.22, 1.85, 6, 12));
  tipPodGeo.rotateX(Math.PI / 2);

  // Sculpted Upturned Winglet
  const wingletShape = new THREE.Shape();
  wingletShape.moveTo(0, 0);
  wingletShape.lineTo(1.25, 0);
  wingletShape.lineTo(0.85, 1.18);
  wingletShape.lineTo(0.22, 1.18);
  wingletShape.closePath();
  const wingletGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingletShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    }),
  );
  wingletGeo.translate(0, 0, -0.045);
  wingletGeo.rotateY(-Math.PI / 2);

  // Swept Vertical Tail Fin
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-2.15, 0);
  tailShape.lineTo(1.75, 0);
  tailShape.lineTo(-0.35, 3.25);
  tailShape.lineTo(-1.75, 3.25);
  tailShape.closePath();
  const tailFinGeo = trackGeo(
    new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  tailFinGeo.translate(0, 0, -0.08);
  tailFinGeo.rotateY(-Math.PI / 2);

  // Angular Diamond Stealth Tail Fin (Spectre F-22)
  const stealthTailShape = new THREE.Shape();
  stealthTailShape.moveTo(-2.25, 0);
  stealthTailShape.lineTo(1.45, 0);
  stealthTailShape.lineTo(-0.45, 3.05);
  stealthTailShape.lineTo(-1.95, 2.55);
  stealthTailShape.closePath();
  const stealthTailFinGeo = trackGeo(
    new THREE.ExtrudeGeometry(stealthTailShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 1,
    }),
  );
  stealthTailFinGeo.translate(0, 0, -0.07);
  stealthTailFinGeo.rotateY(-Math.PI / 2);

  // Ventral Stability Fin (under aft tail)
  const ventralShape = new THREE.Shape();
  ventralShape.moveTo(-1.1, 0);
  ventralShape.lineTo(1.1, 0);
  ventralShape.lineTo(-0.4, -0.82);
  ventralShape.lineTo(-1.05, -0.68);
  ventralShape.closePath();
  const ventralFinGeo = trackGeo(
    new THREE.ExtrudeGeometry(ventralShape, { depth: 0.08, bevelEnabled: false }),
  );
  ventralFinGeo.translate(0, 0, -0.04);
  ventralFinGeo.rotateY(-Math.PI / 2);

  // Swept Horizontal Stabilizer Half
  const hStabShape = new THREE.Shape();
  hStabShape.moveTo(0, 0.95);
  hStabShape.lineTo(3.15, -0.35);
  hStabShape.lineTo(3.15, -1.18);
  hStabShape.lineTo(0, -1.05);
  hStabShape.closePath();
  const hStabGeo = trackGeo(
    new THREE.ExtrudeGeometry(hStabShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 1,
    }),
  );
  hStabGeo.rotateX(Math.PI / 2);
  hStabGeo.translate(0, 0.11, 0);

  // Turbofan Nacelle Cowling (Voltigeur Or & under-wing accents)
  const nacPts = [
    new THREE.Vector2(0.32, -1.25),
    new THREE.Vector2(0.5, -0.7),
    new THREE.Vector2(0.54, 0.35),
    new THREE.Vector2(0.49, 1.15),
    new THREE.Vector2(0.4, 1.25),
  ];
  const nacelleGeo = trackGeo(new THREE.LatheGeometry(nacPts, 16));
  nacelleGeo.rotateX(Math.PI / 2);

  // Sculpted Side Supersonic Air Intake Ducts
  const intakeDuctGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.72, 3.85));
  const intakeLipGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.78, 0.18));
  const intakeInnerGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.56, 0.16));

  const intakeRingGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.055, 8, 18));
  const fanBladeGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.08, 0.04));
  const propBladeGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.16, 0.05));
  const spinnerGeo = trackGeo(new THREE.ConeGeometry(0.34, 0.85, 16));
  spinnerGeo.rotateX(Math.PI / 2);

  const pylonGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.52, 1.45));
  const gearStrutGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 0.92, 8));
  const planeTireGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12));
  planeTireGeo.rotateZ(Math.PI / 2);
  const planeHubGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 10));
  planeHubGeo.rotateZ(Math.PI / 2);
  const portholeGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10));
  portholeGeo.rotateZ(Math.PI / 2);
  const navBulbGeo = trackGeo(new THREE.SphereGeometry(0.13, 10, 8));
  const exhaustConeGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.22, 0.42, 14));
  exhaustConeGeo.rotateX(Math.PI / 2);
  const nozzleShroudGeo = trackGeo(new THREE.CylinderGeometry(0.48, 0.56, 0.85, 16));
  nozzleShroudGeo.rotateX(Math.PI / 2);
  const rectNozzleGeo = trackGeo(new THREE.BoxGeometry(0.88, 0.52, 0.92));

  // Luminous Afterburner Mach-Cone Plumes
  const flameOuterGeo = trackGeo(new THREE.ConeGeometry(0.42, 2.85, 14, 1, true));
  flameOuterGeo.rotateX(-Math.PI / 2);
  const flameInnerGeo = trackGeo(new THREE.ConeGeometry(0.24, 1.65, 12));
  flameInnerGeo.rotateX(-Math.PI / 2);

  // Stealth fuselage side chines & twin-tail booms
  const chineGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.22, 5.4));
  const wingBoomGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.42, 4.9));
  const stripeBandGeo = trackGeo(new THREE.CylinderGeometry(1.168, 1.11, 0.72, 28, 1, true));
  stripeBandGeo.rotateX(Math.PI / 2);

  // --- CAR SCULPTED BODY PROFILES (Side silhouette in Z, Y extruded across X) ---
  // Sport Coupé / Sedan silhouette
  const sportShape = new THREE.Shape();
  sportShape.moveTo(-2.22, 0.36);
  sportShape.lineTo(2.26, 0.36);
  sportShape.lineTo(2.28, 0.72);
  sportShape.lineTo(1.96, 0.96);
  sportShape.lineTo(0.95, 1.04); // hood
  sportShape.lineTo(0.28, 1.56); // windshield rake
  sportShape.lineTo(-1.05, 1.56); // roof
  sportShape.lineTo(-1.88, 1.06); // fastback rear glass
  sportShape.lineTo(-2.25, 0.94); // trunk
  sportShape.closePath();
  const sportBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(sportShape, {
      depth: 1.9,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  sportBodyGeo.translate(0, 0, -0.95);
  sportBodyGeo.rotateY(-Math.PI / 2);

  // Military / Utility SUV silhouette (muscular flat roof & upright stance)
  const suvShape = new THREE.Shape();
  suvShape.moveTo(-2.24, 0.42);
  suvShape.lineTo(2.28, 0.42);
  suvShape.lineTo(2.3, 0.94);
  suvShape.lineTo(2.05, 1.08);
  suvShape.lineTo(0.98, 1.12);
  suvShape.lineTo(0.55, 1.72);
  suvShape.lineTo(-1.75, 1.72);
  suvShape.lineTo(-2.15, 1.16);
  suvShape.lineTo(-2.26, 1.04);
  suvShape.closePath();
  const suvBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(suvShape, {
      depth: 1.98,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  suvBodyGeo.translate(0, 0, -0.99);
  suvBodyGeo.rotateY(-Math.PI / 2);

  // Recessed glass greenhouse envelopes
  const carGlassShape = new THREE.Shape();
  carGlassShape.moveTo(0.84, 1.04);
  carGlassShape.lineTo(0.26, 1.51);
  carGlassShape.lineTo(-1.02, 1.51);
  carGlassShape.lineTo(-1.76, 1.06);
  carGlassShape.closePath();
  const carGlassGeo = trackGeo(
    new THREE.ExtrudeGeometry(carGlassShape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 1,
    }),
  );
  carGlassGeo.translate(0, 0, -0.88);
  carGlassGeo.rotateY(-Math.PI / 2);

  const suvGlassShape = new THREE.Shape();
  suvGlassShape.moveTo(0.9, 1.12);
  suvGlassShape.lineTo(0.54, 1.66);
  suvGlassShape.lineTo(-1.68, 1.66);
  suvGlassShape.lineTo(-2.06, 1.16);
  suvGlassShape.closePath();
  const suvGlassGeo = trackGeo(
    new THREE.ExtrudeGeometry(suvGlassShape, {
      depth: 1.84,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 1,
    }),
  );
  suvGlassGeo.translate(0, 0, -0.92);
  suvGlassGeo.rotateY(-Math.PI / 2);

  // Car wheels & accents
  const carTireGeo = trackGeo(new THREE.CylinderGeometry(0.43, 0.43, 0.34, 16));
  carTireGeo.rotateZ(Math.PI / 2);
  const carRimGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.36, 10));
  carRimGeo.rotateZ(Math.PI / 2);

  const bumperGeo = trackGeo(new THREE.BoxGeometry(2.06, 0.24, 0.22));
  const grilleGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.26, 0.1));
  const headlightGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.16, 0.12));
  const spoilerBladeGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.08, 0.34));
  const spoilerStrutGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.22, 0.18));
  const mirrorGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.16));
  const lightBarGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.14, 0.24));
  const bullBarGeo = trackGeo(new THREE.BoxGeometry(1.55, 0.38, 0.18));
  const spareWheelGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14));
  spareWheelGeo.rotateX(Math.PI / 2);
  const exhaustPipeGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 8));
  exhaustPipeGeo.rotateX(Math.PI / 2);

  // --- FORMULA 1 RACE CAR GEOMETRIES (+Z forward, grounded at y = 0) ---
  const f1Shape = new THREE.Shape();
  f1Shape.moveTo(-2.35, 0.22); // rear diffuser base
  f1Shape.lineTo(1.75, 0.16); // flat carbon floor front
  f1Shape.lineTo(2.75, 0.24); // low pointed nose tip
  f1Shape.lineTo(2.65, 0.42); // upper nosecone slope
  f1Shape.lineTo(1.15, 0.66); // front bulkhead
  f1Shape.lineTo(0.45, 0.62); // open cockpit rim front
  f1Shape.lineTo(0.2, 0.42); // cockpit cutout dip
  f1Shape.lineTo(-0.35, 0.42); // cockpit seat
  f1Shape.lineTo(-0.55, 0.88); // headrest / roll-hoop rise
  f1Shape.lineTo(-1.45, 0.78); // engine cover taper
  f1Shape.lineTo(-2.35, 0.46); // rear tail
  f1Shape.closePath();
  const f1ChassisGeo = trackGeo(
    new THREE.ExtrudeGeometry(f1Shape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  f1ChassisGeo.translate(0, 0, -0.36);
  f1ChassisGeo.rotateY(-Math.PI / 2);

  const f1FloorGeo = trackGeo(new THREE.BoxGeometry(1.72, 0.07, 4.15));
  const f1SidepodGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.36, 1.92));
  const f1FrontWingGeo = trackGeo(new THREE.BoxGeometry(2.22, 0.07, 0.56));
  const f1FrontEndplateGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.28, 0.62));
  const f1RearWingGeo = trackGeo(new THREE.BoxGeometry(1.74, 0.08, 0.44));
  const f1RearEndplateGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.54, 0.54));
  const f1RearPylonGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.62, 0.28));
  const f1AirboxGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.36, 1.15));

  const f1HaloGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.045, 8, 16, Math.PI));
  f1HaloGeo.rotateX(Math.PI / 2);
  const f1HaloPillarGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.42, 8));
  f1HaloPillarGeo.rotateX(-0.95);

  const f1TireGeo = trackGeo(new THREE.CylinderGeometry(0.41, 0.41, 0.38, 18));
  f1TireGeo.rotateZ(Math.PI / 2);
  const f1RimGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 12));
  f1RimGeo.rotateZ(Math.PI / 2);
  const f1AxleGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.06, 0.14));
  const f1RainLightGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.08));

  // --- AIRCRAFT & HELICOPTER WEAPON PODS ---
  const gunPodBodyGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.45, 10));
  gunPodBodyGeo.rotateX(Math.PI / 2);
  const gunBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 1.35, 8));
  gunBarrelGeo.rotateX(Math.PI / 2);
  const rocketPodGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.38, 12));
  rocketPodGeo.rotateX(Math.PI / 2);
  const rocketCapGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 12));
  rocketCapGeo.rotateX(Math.PI / 2);

  // --- COMPOSITE HELICOPTER GEOMETRIES (+Z forward, grounded at y = 0) ---
  const heliShape = new THREE.Shape();
  heliShape.moveTo(-2.15, 0.72);
  heliShape.lineTo(1.75, 0.72);
  heliShape.lineTo(2.95, 1.15); // nose chin
  heliShape.lineTo(2.45, 1.72); // nose upper
  heliShape.lineTo(1.15, 2.38); // windshield top
  heliShape.lineTo(-1.85, 2.38); // cabin roof
  heliShape.lineTo(-2.45, 1.65); // aft taper
  heliShape.closePath();
  const heliCabinGeo = trackGeo(
    new THREE.ExtrudeGeometry(heliShape, {
      depth: 1.68,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    }),
  );
  heliCabinGeo.translate(0, 0, -0.84);
  heliCabinGeo.rotateY(-Math.PI / 2);

  const heliCanopyGeo = trackGeo(
    new THREE.SphereGeometry(0.92, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  heliCanopyGeo.scale(0.92, 0.85, 1.48);

  const heliTailBoomGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 4.9, 10));
  heliTailBoomGeo.rotateX(Math.PI / 2);

  const hTailShape = new THREE.Shape();
  hTailShape.moveTo(-0.55, 0);
  hTailShape.lineTo(0.65, 0);
  hTailShape.lineTo(-0.15, 1.65);
  hTailShape.lineTo(-0.92, 1.65);
  hTailShape.closePath();
  const heliTailFinGeo = trackGeo(
    new THREE.ExtrudeGeometry(hTailShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 1,
    }),
  );
  heliTailFinGeo.translate(0, 0, -0.07);
  heliTailFinGeo.rotateY(-Math.PI / 2);

  const heliHStabGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.09, 0.52));
  const heliEnginePodGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 2.45, 12));
  heliEnginePodGeo.rotateX(Math.PI / 2);

  const heliSkidRunnerGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 4.45, 8));
  heliSkidRunnerGeo.rotateX(Math.PI / 2);
  const heliSkidStrutGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.85, 8));
  const heliStubWingGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.14, 0.82));
  const heliRotorMastGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.65, 10));
  const heliMainBladeGeo = trackGeo(new THREE.BoxGeometry(4.95, 0.045, 0.28));
  const heliTailBladeGeo = trackGeo(new THREE.BoxGeometry(0.04, 1.35, 0.14));

  // --- PATROL BOAT GEOMETRIES (+Z pointed bow, -Z stern, waterline y = 0) ---
  const boatPlanShape = new THREE.Shape();
  boatPlanShape.moveTo(-1.32, -3.4);
  boatPlanShape.lineTo(1.32, -3.4);
  boatPlanShape.lineTo(1.48, -0.35);
  boatPlanShape.lineTo(1.06, 1.95);
  boatPlanShape.lineTo(0.0, 3.82);
  boatPlanShape.lineTo(-1.06, 1.95);
  boatPlanShape.lineTo(-1.48, -0.35);
  boatPlanShape.closePath();

  const boatHullGeo = trackGeo(
    new THREE.ExtrudeGeometry(boatPlanShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.14,
      bevelSegments: 2,
    }),
  );
  boatHullGeo.rotateX(Math.PI / 2);
  boatHullGeo.translate(0, 0.88, 0);

  const boatKeelGeo = trackGeo(
    new THREE.ExtrudeGeometry(boatPlanShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 1,
    }),
  );
  boatKeelGeo.rotateX(Math.PI / 2);
  boatKeelGeo.scale(0.84, 1, 0.94);
  boatKeelGeo.translate(0, 0.28, 0);

  const boatDeckGeo = trackGeo(
    new THREE.ExtrudeGeometry(boatPlanShape, {
      depth: 0.12,
      bevelEnabled: false,
    }),
  );
  boatDeckGeo.rotateX(Math.PI / 2);
  boatDeckGeo.scale(0.86, 1, 0.9);
  boatDeckGeo.translate(0, 1.06, -0.05);

  const boatCabinShape = new THREE.Shape();
  boatCabinShape.moveTo(-1.55, 0);
  boatCabinShape.lineTo(0.85, 0);
  boatCabinShape.lineTo(0.55, 0.92);
  boatCabinShape.lineTo(-1.25, 0.92);
  boatCabinShape.closePath();
  const boatCabinGeo = trackGeo(
    new THREE.ExtrudeGeometry(boatCabinShape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  boatCabinGeo.translate(0, 0, -0.86);
  boatCabinGeo.rotateY(-Math.PI / 2);

  const boatGlassShape = new THREE.Shape();
  boatGlassShape.moveTo(0.82, 0.08);
  boatGlassShape.lineTo(0.56, 0.86);
  boatGlassShape.lineTo(-1.18, 0.86);
  boatGlassShape.lineTo(-1.46, 0.08);
  boatGlassShape.closePath();
  const boatGlassGeo = trackGeo(
    new THREE.ExtrudeGeometry(boatGlassShape, {
      depth: 1.78,
      bevelEnabled: false,
    }),
  );
  boatGlassGeo.translate(0, 0, -0.89);
  boatGlassGeo.rotateY(-Math.PI / 2);

  const boatRadarArchGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.14, 0.34));
  const boatMotorGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.72, 0.56));
  const boatPropBladeGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.09, 0.04));

  const boatTurretBaseGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 0.32, 12));
  const boatTurretShieldGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.44, 0.68));
  const boatCannonBreechGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.88));
  const boatCannonBarrelGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.068, 2.35, 10));
  boatCannonBarrelGeo.rotateX(Math.PI / 2);
  const boatMuzzleBrakeGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.072, 0.28, 8));
  boatMuzzleBrakeGeo.rotateX(Math.PI / 2);
  const boatScopeTubeGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.78, 10));
  boatScopeTubeGeo.rotateX(Math.PI / 2);
  const boatScopeBellGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.07, 0.24, 10));
  boatScopeBellGeo.rotateX(Math.PI / 2);

  const planeFuselageMats: Record<AirplaneVariant, THREE.MeshPhysicalMaterial> = {
    jet_blue: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planeTextures.jet_blue,
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.58,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.35,
      }),
    ),
    jet_red: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planeTextures.jet_red,
        color: 0xffffff,
        roughness: 0.18,
        metalness: 0.56,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.4,
      }),
    ),
    bush_gold: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planeTextures.bush_gold,
        color: 0xffffff,
        roughness: 0.22,
        metalness: 0.64,
        clearcoat: 0.88,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.45,
      }),
    ),
    stealth_black: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planeTextures.stealth_black,
        color: 0xffffff,
        roughness: 0.36,
        metalness: 0.72,
        clearcoat: 0.38,
        clearcoatRoughness: 0.26,
        envMapIntensity: 1.25,
      }),
    ),
    interceptor_emerald: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: planeTextures.interceptor_emerald,
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.68,
        clearcoat: 0.86,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.4,
      }),
    ),
  };

  const planeCanopyMats: Record<AirplaneVariant, THREE.MeshPhysicalMaterial> = {
    jet_blue: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c4a6e,
        emissive: 0x0369a1,
        emissiveIntensity: 0.16,
        roughness: 0.06,
        metalness: 0.85,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.82,
      }),
    ),
    jet_red: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x78350f,
        emissive: 0xb45309,
        emissiveIntensity: 0.18,
        roughness: 0.05,
        metalness: 0.88,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.82,
      }),
    ),
    bush_gold: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.06,
        metalness: 0.82,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.76,
      }),
    ),
    stealth_black: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x164e63,
        emissive: 0x0891b2,
        emissiveIntensity: 0.34,
        roughness: 0.05,
        metalness: 0.92,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.86,
      }),
    ),
    interceptor_emerald: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x064e3b,
        emissive: 0x059669,
        emissiveIntensity: 0.25,
        roughness: 0.05,
        metalness: 0.88,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.82,
      }),
    ),
  };

  const planeAccentMats: Record<AirplaneVariant, THREE.MeshPhysicalMaterial> = {
    jet_blue: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1d4ed8,
        roughness: 0.22,
        metalness: 0.56,
        clearcoat: 0.88,
      }),
    ),
    jet_red: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xb91c1c,
        roughness: 0.2,
        metalness: 0.54,
        clearcoat: 0.9,
      }),
    ),
    bush_gold: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd97706,
        roughness: 0.2,
        metalness: 0.72,
        clearcoat: 0.9,
      }),
    ),
    stealth_black: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.78,
        clearcoat: 0.9,
      }),
    ),
    interceptor_emerald: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x059669,
        roughness: 0.2,
        metalness: 0.62,
        clearcoat: 0.88,
      }),
    ),
  };

  const planeTrimMats: Record<AirplaneVariant, THREE.MeshStandardMaterial> = {
    jet_blue: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.26, metalness: 0.65 }),
    ),
    jet_red: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.4 }),
    ),
    bush_gold: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.22, metalness: 0.72 }),
    ),
    stealth_black: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.5,
        roughness: 0.2,
        metalness: 0.5,
      }),
    ),
    interceptor_emerald: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.58,
      }),
    ),
  };

  cachedAssets = {
    geometries,
    materials,
    textures,
    glassMat,
    chromeMat,
    darkTrimMat,
    tireMat,
    rimMat,
    headlightMat,
    taillightMat,
    beaconAmberMat,
    navRedMat,
    navGreenMat,
    exhaustGlowMat,
    exhaustRedMat,
    exhaustCyanMat,
    exhaustEmeraldMat,
    exhaustGoldMat,
    afterburnerBlueMat,
    afterburnerRedMat,
    afterburnerCyanMat,
    afterburnerEmeraldMat,
    afterburnerGoldMat,
    afterburnerCoreMat,
    planeCanopyMats,
    planeFuselageMats,
    planeAccentMats,
    planeTrimMats,
    planeRadomeMat,
    missileBodyMat,
    missileTipMat,
    hudGlassMat,
    pilotHelmetMat,
    beaconRedMat,
    laserRailGlowMat,
    titaniumNozzleMat,
    fuselageGeo,
    radomeGeo,
    pitotGeo,
    dorsalSpineGeo,
    canopyGeo,
    canopyFrameGeo,
    pilotHelmetGeo,
    hudCombinerGeo,
    wingHalfGeo,
    deltaWingHalfGeo,
    arrowWingHalfGeo,
    acroWingHalfGeo,
    lerxGeo,
    wingStripeGeo,
    aileronGeo,
    canardGeo,
    wingTipRailGeo,
    tipMissileBodyGeo,
    tipMissileTipGeo,
    tipMissileFinGeo,
    tipPodGeo,
    wingletGeo,
    tailFinGeo,
    stealthTailFinGeo,
    ventralFinGeo,
    hStabGeo,
    nacelleGeo,
    intakeDuctGeo,
    intakeLipGeo,
    intakeInnerGeo,
    intakeRingGeo,
    fanBladeGeo,
    propBladeGeo,
    spinnerGeo,
    pylonGeo,
    gearStrutGeo,
    planeTireGeo,
    planeHubGeo,
    portholeGeo,
    navBulbGeo,
    exhaustConeGeo,
    nozzleShroudGeo,
    rectNozzleGeo,
    flameOuterGeo,
    flameInnerGeo,
    chineGeo,
    wingBoomGeo,
    stripeBandGeo,
    gunPodBodyGeo,
    gunBarrelGeo,
    rocketPodGeo,
    rocketCapGeo,
    heliCabinGeo,
    heliCanopyGeo,
    heliTailBoomGeo,
    heliTailFinGeo,
    heliHStabGeo,
    heliEnginePodGeo,
    heliSkidRunnerGeo,
    heliSkidStrutGeo,
    heliStubWingGeo,
    heliRotorMastGeo,
    heliMainBladeGeo,
    heliTailBladeGeo,
    sportBodyGeo,
    suvBodyGeo,
    carGlassGeo,
    suvGlassGeo,
    carTireGeo,
    carRimGeo,
    bumperGeo,
    grilleGeo,
    headlightGeo,
    spoilerBladeGeo,
    spoilerStrutGeo,
    mirrorGeo,
    lightBarGeo,
    bullBarGeo,
    spareWheelGeo,
    exhaustPipeGeo,
    f1ChassisGeo,
    f1FloorGeo,
    f1SidepodGeo,
    f1FrontWingGeo,
    f1FrontEndplateGeo,
    f1RearWingGeo,
    f1RearEndplateGeo,
    f1RearPylonGeo,
    f1AirboxGeo,
    f1HaloGeo,
    f1HaloPillarGeo,
    f1TireGeo,
    f1RimGeo,
    f1AxleGeo,
    f1RainLightGeo,
    boatHullGeo,
    boatKeelGeo,
    boatDeckGeo,
    boatCabinGeo,
    boatGlassGeo,
    boatRadarArchGeo,
    boatMotorGeo,
    boatPropBladeGeo,
    boatTurretBaseGeo,
    boatTurretShieldGeo,
    boatCannonBreechGeo,
    boatCannonBarrelGeo,
    boatMuzzleBrakeGeo,
    boatScopeTubeGeo,
    boatScopeBellGeo,
  };

  return cachedAssets;
}

export function disposeSharedVehicleAssets() {
  if (!cachedAssets) return;
  for (const g of cachedAssets.geometries) g.dispose();
  for (const m of cachedAssets.materials) m.dispose();
  for (const t of cachedAssets.textures) t.dispose();
  cachedAssets = null;
}

export function createAirplaneEntity(
  uid: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  variant: AirplaneVariant,
  _perVehicleMaterials: THREE.Material[],
  castShadows = true,
  lightweight = false,
): VehicleEntity {
  const assets = getVehicleAssets();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;

  const visualPivot = new THREE.Group();
  group.add(visualPivot);

  const fuselageMat = assets.planeFuselageMats[variant];
  const accentMat = assets.planeAccentMats[variant];
  const trimMat = assets.planeTrimMats[variant];
  const canopyMat = assets.planeCanopyMats[variant];
  const isBlue = variant === 'jet_blue';
  const isRed = variant === 'jet_red';
  const isGold = variant === 'bush_gold';
  const isStealth = variant === 'stealth_black';
  const isEmerald = variant === 'interceptor_emerald';

  const wingGeo = isStealth
    ? assets.deltaWingHalfGeo
    : isEmerald
      ? assets.arrowWingHalfGeo
      : isGold
        ? assets.acroWingHalfGeo
        : assets.wingHalfGeo;
  const wingMat = isStealth ? fuselageMat : isEmerald ? accentMat : fuselageMat;
  const cockpitHideParts: THREE.Object3D[] = [];

  // 1. Sculpted Fighter Fuselage + Dorsal Avionics Spine + Nose Radome + Pitot
  const fuselage = new THREE.Mesh(assets.fuselageGeo, fuselageMat);
  fuselage.position.y = 1.88;
  fuselage.castShadow = castShadows;
  fuselage.receiveShadow = castShadows;
  visualPivot.add(fuselage);

  const wingDihedral = isGold ? 0.055 : isStealth ? 0.02 : 0.035;
  const wingTopThickness = isGold ? 0.2 : isStealth || isEmerald ? 0.15 : 0.16;
  const wingMidY = (absX: number) => 1.54 + Math.max(0, absX - 0.72) * Math.sin(wingDihedral);

  // Contrasting fuselage squadron band (tapered flush around midsection)
  if (!lightweight) {
    const band = new THREE.Mesh(assets.stripeBandGeo, accentMat);
    band.position.set(0, 1.88, -0.75);
    visualPivot.add(band);
  }

  // Sculpted dorsal spine leading from cockpit to vertical stabilizer
  const spine = new THREE.Mesh(assets.dorsalSpineGeo, isStealth ? fuselageMat : accentMat);
  spine.position.set(0, 2.52, -0.35);
  spine.castShadow = castShadows;
  visualPivot.add(spine);

  // Pointed nose radome & pitot boom (skip pitot on nose-prop Voltigeur Or)
  if (!isGold) {
    const radome = new THREE.Mesh(
      assets.radomeGeo,
      isStealth ? assets.planeRadomeMat : accentMat,
    );
    radome.position.set(0, 1.88, 7.25);
    radome.castShadow = castShadows;
    visualPivot.add(radome);

    if (!lightweight) {
      const pitot = new THREE.Mesh(assets.pitotGeo, assets.chromeMat);
      pitot.position.set(0, 1.88, 8.8);
      visualPivot.add(pitot);
    }
  }

  // Angular stealth chines along forward flanks (Spectre F-22)
  if (isStealth) {
    for (const sx of [-0.96, 0.96]) {
      const chine = new THREE.Mesh(assets.chineGeo, fuselageMat);
      chine.position.set(sx, 1.78, 1.25);
      chine.rotation.z = sx > 0 ? -0.18 : 0.18;
      visualPivot.add(chine);
    }
  }

  // 2. Multi-Layer Bubble Canopy + Frame Arch + Pilot Helmet & Green HUD Combiner
  const canopy = new THREE.Mesh(assets.canopyGeo, canopyMat);
  canopy.position.set(0, 2.58, 3.65);
  visualPivot.add(canopy);
  cockpitHideParts.push(canopy);

  if (!lightweight) {
    const frameArch = new THREE.Mesh(assets.canopyFrameGeo, assets.darkTrimMat);
    frameArch.position.set(0, 2.68, 3.45);
    visualPivot.add(frameArch);
    cockpitHideParts.push(frameArch);

    const frameBack = new THREE.Mesh(assets.canopyFrameGeo, assets.darkTrimMat);
    frameBack.position.set(0, 2.62, 2.45);
    frameBack.scale.set(0.95, 0.78, 1);
    visualPivot.add(frameBack);
    cockpitHideParts.push(frameBack);

    const helmet = new THREE.Mesh(assets.pilotHelmetGeo, assets.pilotHelmetMat);
    helmet.position.set(0, 2.86, 3.65);
    visualPivot.add(helmet);
    cockpitHideParts.push(helmet);

    const hudGlass = new THREE.Mesh(assets.hudCombinerGeo, assets.hudGlassMat);
    hudGlass.position.set(0, 2.95, 4.45);
    hudGlass.rotation.x = -0.35;
    visualPivot.add(hudGlass);
    cockpitHideParts.push(hudGlass);

    // Anti-collision spine strobe beacon seated flush on dorsal spine
    const spineBeacon = new THREE.Mesh(assets.navBulbGeo, assets.beaconRedMat);
    spineBeacon.position.set(0, 2.98, -2.55);
    spineBeacon.scale.setScalar(0.88);
    visualPivot.add(spineBeacon);
  }

  // 3. Main Wings + Leading-Edge Root Extensions (LERX) + Accent Stripes + Control Surfaces
  const portWing = new THREE.Mesh(wingGeo, wingMat);
  portWing.position.set(0.72, 1.54, isStealth ? -0.4 : 0);
  portWing.rotation.z = wingDihedral;
  portWing.castShadow = castShadows;
  portWing.receiveShadow = castShadows;
  visualPivot.add(portWing);

  const starWing = new THREE.Mesh(wingGeo, wingMat);
  starWing.scale.x = -1;
  starWing.position.set(-0.72, 1.54, isStealth ? -0.4 : 0);
  starWing.rotation.z = -wingDihedral;
  starWing.castShadow = castShadows;
  starWing.receiveShadow = castShadows;
  visualPivot.add(starWing);

  // Leading-edge root extensions blending wings into the nose fuselage
  if (!isGold) {
    const lerxL = new THREE.Mesh(assets.lerxGeo, accentMat);
    lerxL.position.set(0.76, 1.66, 0.85);
    const lerxR = new THREE.Mesh(assets.lerxGeo, accentMat);
    lerxR.scale.x = -1;
    lerxR.position.set(-0.76, 1.66, 0.85);
    visualPivot.add(lerxL, lerxR);
  }

  // Contrasting squadron wing stripes & trailing-edge ailerons aligned to true wing dihedral/edges
  if (!lightweight) {
    const stripeX = isStealth ? 5.15 : 5.45;
    const stripeZ = isStealth ? -2.25 : isEmerald ? -0.82 : isGold ? -0.18 : -0.78;
    const aileronX = 4.35;
    const aileronZ = isStealth ? -3.65 : isEmerald ? -2.02 : isGold ? -1.16 : -1.82;
    for (const sx of [-1, 1]) {
      const stripe = new THREE.Mesh(assets.wingStripeGeo, trimMat);
      stripe.position.set(sx * stripeX, wingMidY(stripeX) + wingTopThickness * 0.55, stripeZ);
      stripe.rotation.y = sx * (isStealth ? -0.58 : -0.32);
      stripe.rotation.z = sx * wingDihedral;
      visualPivot.add(stripe);

      const aileron = new THREE.Mesh(assets.aileronGeo, assets.darkTrimMat);
      aileron.position.set(sx * aileronX, wingMidY(aileronX) + wingTopThickness * 0.48, aileronZ);
      aileron.rotation.y = sx * (isStealth ? 0.19 : isEmerald ? -0.16 : 0.04);
      aileron.rotation.z = sx * wingDihedral;
      visualPivot.add(aileron);
    }
  }

  // Forward swept canard foreplanes on Rapace Rouge
  if (isRed) {
    const canardL = new THREE.Mesh(assets.canardGeo, accentMat);
    canardL.position.set(0.72, 1.84, 4.15);
    const canardR = new THREE.Mesh(assets.canardGeo, accentMat);
    canardR.scale.x = -1;
    canardR.position.set(-0.72, 1.84, 4.15);
    visualPivot.add(canardL, canardR);
  }

  // Wingtip hardware: unique silhouette per class (dihedral-matched)
  if (isEmerald) {
    const railY = wingMidY(8.25) + 0.08;
    for (const sx of [-8.25, 8.25]) {
      const rail = new THREE.Mesh(assets.wingTipRailGeo, assets.darkTrimMat);
      rail.position.set(sx, railY, -1.85);
      const glow = new THREE.Mesh(assets.gunBarrelGeo, assets.laserRailGlowMat);
      glow.scale.set(0.95, 0.95, 2.25);
      glow.position.set(sx, railY, -1.15);
      visualPivot.add(rail, glow);
    }
  } else if (isGold) {
    const podY = wingMidY(8.1) + 0.1;
    for (const sx of [-8.1, 8.1]) {
      const pod = new THREE.Mesh(assets.tipPodGeo, accentMat);
      pod.position.set(sx, podY, -0.05);
      visualPivot.add(pod);
    }
  } else if (isBlue || isRed) {
    const tipY = wingMidY(8.08) + 0.08;
    for (const sx of [-8.08, 8.08]) {
      const winglet = new THREE.Mesh(assets.wingletGeo, accentMat);
      winglet.position.set(sx, tipY, -1.65);
      winglet.rotation.z = sx > 0 ? -0.22 : 0.22;
      visualPivot.add(winglet);

      if (!lightweight) {
        const rail = new THREE.Mesh(assets.wingTipRailGeo, assets.darkTrimMat);
        rail.position.set(sx + (sx > 0 ? 0.14 : -0.14), tipY - 0.02, -1.12);
        const mBody = new THREE.Mesh(assets.tipMissileBodyGeo, assets.missileBodyMat);
        mBody.position.set(sx + (sx > 0 ? 0.24 : -0.24), tipY - 0.02, -0.95);
        const mTip = new THREE.Mesh(assets.tipMissileTipGeo, assets.missileTipMat);
        mTip.position.set(sx + (sx > 0 ? 0.24 : -0.24), tipY - 0.02, 0.35);
        const mFin = new THREE.Mesh(assets.tipMissileFinGeo, assets.darkTrimMat);
        mFin.position.set(sx + (sx > 0 ? 0.24 : -0.24), tipY - 0.02, -1.85);
        visualPivot.add(rail, mBody, mTip, mFin);
      }
    }
  }

  if (!lightweight) {
    const tipX = isStealth ? 8.05 : isEmerald ? 8.3 : isGold ? 8.12 : 8.22;
    const tipZ = isStealth ? -2.3 : isEmerald ? -1.4 : isGold ? -0.05 : -1.05;
    const navY = wingMidY(tipX) + 0.12;
    const navL = new THREE.Mesh(assets.navBulbGeo, assets.navRedMat);
    navL.position.set(tipX, navY, tipZ);
    const navR = new THREE.Mesh(assets.navBulbGeo, assets.navGreenMat);
    navR.position.set(-tipX, navY, tipZ);
    visualPivot.add(navL, navR);
  }

  // 4. Tail Fin Configuration + Ventral Stability Fins
  if (isRed || isStealth) {
    const finTilt = isStealth ? 0.42 : -0.4;
    const finGeo = isStealth ? assets.stealthTailFinGeo : assets.tailFinGeo;
    const finMat = isStealth ? fuselageMat : accentMat;
    const tailL = new THREE.Mesh(finGeo, finMat);
    tailL.position.set(isStealth ? 1.1 : 0.78, 2.15, -5.35);
    tailL.rotation.z = finTilt;
    tailL.castShadow = castShadows;
    const tailR = new THREE.Mesh(finGeo, finMat);
    tailR.position.set(isStealth ? -1.1 : -0.78, 2.15, -5.35);
    tailR.rotation.z = -finTilt;
    tailR.castShadow = castShadows;
    visualPivot.add(tailL, tailR);
  } else {
    const tailFin = new THREE.Mesh(assets.tailFinGeo, accentMat);
    tailFin.position.set(0, 2.28, -5.35);
    tailFin.castShadow = castShadows;
    visualPivot.add(tailFin);

    if (isEmerald) {
      for (const sx of [-2.55, 2.55]) {
        const boom = new THREE.Mesh(assets.wingBoomGeo, fuselageMat);
        boom.position.set(sx, 1.86, -4.15);
        const subFin = new THREE.Mesh(assets.stealthTailFinGeo, trimMat);
        subFin.position.set(sx, 2.12, -5.85);
        subFin.scale.set(0.85, 0.85, 0.82);
        subFin.rotation.z = sx > 0 ? -0.18 : 0.18;
        visualPivot.add(boom, subFin);
      }
    }
  }

  // Ventral tail fins for sleek military silhouette
  if (!lightweight && !isGold) {
    for (const sx of [-0.62, 0.62]) {
      const vFin = new THREE.Mesh(assets.ventralFinGeo, accentMat);
      vFin.position.set(sx, 1.48, -5.55);
      vFin.rotation.z = sx > 0 ? 0.35 : -0.35;
      visualPivot.add(vFin);
    }
  }

  const hStabMat = isStealth ? fuselageMat : accentMat;
  const hStabL = new THREE.Mesh(assets.hStabGeo, hStabMat);
  hStabL.position.set(0.32, 1.92, -5.75);
  hStabL.castShadow = castShadows;
  const hStabR = new THREE.Mesh(assets.hStabGeo, hStabMat);
  hStabR.scale.x = -1;
  hStabR.position.set(-0.32, 1.92, -5.75);
  hStabR.castShadow = castShadows;
  visualPivot.add(hStabL, hStabR);

  // 5. Sculpted Side Supersonic Air Intakes (or classic turbofans on Voltigeur Or)
  const spinParts: THREE.Object3D[] = [];
  const exhaustMat = isRed
    ? assets.exhaustRedMat
    : isStealth
      ? assets.exhaustCyanMat
      : isEmerald
        ? assets.exhaustEmeraldMat
        : isGold
          ? assets.exhaustGoldMat
          : assets.exhaustGlowMat;
  const flameOuterMat = isRed
    ? assets.afterburnerRedMat
    : isStealth
      ? assets.afterburnerCyanMat
      : isEmerald
        ? assets.afterburnerEmeraldMat
        : isGold
          ? assets.afterburnerGoldMat
          : assets.afterburnerBlueMat;

  if (isGold) {
    // Classic twin wing turbo-nacelles + front 3-blade propeller
    for (const sx of [-3.25, 3.25]) {
      if (!lightweight) {
        const pylon = new THREE.Mesh(assets.pylonGeo, assets.darkTrimMat);
        pylon.position.set(sx, 1.46, 0.55);
        visualPivot.add(pylon);
      }
      const nac = new THREE.Mesh(assets.nacelleGeo, accentMat);
      nac.position.set(sx, 1.08, 0.65);
      nac.castShadow = castShadows;
      visualPivot.add(nac);
      if (!lightweight) {
        const lip = new THREE.Mesh(assets.intakeRingGeo, assets.chromeMat);
        lip.position.set(sx, 1.08, 1.88);
        visualPivot.add(lip);
        const fanGroup = new THREE.Group();
        fanGroup.position.set(sx, 1.08, 1.7);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(assets.fanBladeGeo, assets.chromeMat);
          blade.rotation.z = (b / 3) * Math.PI;
          fanGroup.add(blade);
        }
        visualPivot.add(fanGroup);
        spinParts.push(fanGroup);
      }
      const ex = new THREE.Mesh(assets.exhaustConeGeo, exhaustMat);
      ex.position.set(sx, 1.08, -0.68);
      visualPivot.add(ex);
    }

    const noseProp = new THREE.Group();
    noseProp.position.set(0, 1.88, 6.95);
    const spinner = new THREE.Mesh(assets.spinnerGeo, accentMat);
    spinner.position.z = 0.35;
    noseProp.add(spinner);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(assets.propBladeGeo, assets.darkTrimMat);
      blade.rotation.z = (b / 3) * Math.PI;
      noseProp.add(blade);
    }
    visualPivot.add(noseProp);
    spinParts.push(noseProp);
    cockpitHideParts.push(noseProp);
  } else {
    // Sleek fuselage-flanking supersonic air intakes
    for (const sx of [-1.32, 1.32]) {
      const duct = new THREE.Mesh(assets.intakeDuctGeo, isStealth ? fuselageMat : accentMat);
      duct.position.set(sx, 1.66, 1.45);
      duct.castShadow = castShadows;
      visualPivot.add(duct);

      const lip = new THREE.Mesh(assets.intakeLipGeo, isStealth ? trimMat : assets.darkTrimMat);
      lip.position.set(sx, 1.66, 3.38);
      const inner = new THREE.Mesh(assets.intakeInnerGeo, assets.planeRadomeMat);
      inner.position.set(sx, 1.66, 3.44);
      visualPivot.add(lip, inner);
    }
  }

  // 6. Twin Rear Afterburner Exhaust Nozzles + Glowing Mach-Cone Plumes!
  const nozzleX = isGold ? 0 : 0.62;
  const nozzleOffsets = isGold ? [0] : [-nozzleX, nozzleX];
  for (const nx of nozzleOffsets) {
    if (isStealth) {
      const rect = new THREE.Mesh(assets.rectNozzleGeo, assets.titaniumNozzleMat);
      rect.position.set(nx, 1.84, -7.08);
      visualPivot.add(rect);
    } else {
      const shroud = new THREE.Mesh(assets.nozzleShroudGeo, assets.titaniumNozzleMat);
      shroud.position.set(nx, 1.84, -7.05);
      visualPivot.add(shroud);
    }

    const glowRing = new THREE.Mesh(assets.exhaustConeGeo, exhaustMat);
    glowRing.position.set(nx, 1.84, -7.32);
    glowRing.scale.set(isStealth ? 1.1 : 0.95, isStealth ? 0.72 : 0.95, 0.7);
    visualPivot.add(glowRing);

    const flameOuter = new THREE.Mesh(assets.flameOuterGeo, flameOuterMat);
    flameOuter.position.set(nx, 1.84, -8.75);
    flameOuter.scale.set(isStealth ? 1.05 : 0.92, isStealth ? 0.68 : 0.92, lightweight ? 0.85 : 1.08);
    visualPivot.add(flameOuter);

    if (!lightweight) {
      const flameInner = new THREE.Mesh(assets.flameInnerGeo, assets.afterburnerCoreMat);
      flameInner.position.set(nx, 1.84, -8.08);
      flameInner.scale.set(isStealth ? 0.92 : 0.88, isStealth ? 0.6 : 0.88, 1.0);
      visualPivot.add(flameInner);
    }
  }

  // 7. Tricycle Landing Gear grounded cleanly at y = 0 (main struts reach wing roots)
  const wheelMeshes: THREE.Object3D[] = [];
  if (!lightweight) {
    const gearSpecs: [number, number, number, number][] = [
      [0, 4.65, 0.76, 1.0],
      [-1.62, -0.35, 0.94, 1.38],
      [1.62, -0.35, 0.94, 1.38],
    ];
    for (const [gx, gz, strutY, strutScaleY] of gearSpecs) {
      const strut = new THREE.Mesh(assets.gearStrutGeo, assets.chromeMat);
      strut.position.set(gx, strutY, gz);
      strut.scale.y = strutScaleY;
      visualPivot.add(strut);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(gx, 0.32, gz);
      const tire = new THREE.Mesh(assets.planeTireGeo, assets.tireMat);
      tire.castShadow = castShadows;
      const hub = new THREE.Mesh(assets.planeHubGeo, assets.rimMat);
      wheelGroup.add(tire, hub);
      visualPivot.add(wheelGroup);
      wheelMeshes.push(wheelGroup);
    }
  }

  // 8. Under-Wing Twin Autocannon Pods + Pylon-Mounted Rocket Pods
  if (!lightweight) {
    const gunWingY = wingMidY(4.75);
    const gunPylonH = Math.max(0.28, gunWingY - 1.24);
    for (const sx of [-4.75, 4.75]) {
      const pylon = new THREE.Mesh(assets.pylonGeo, assets.darkTrimMat);
      pylon.position.set(sx, 1.24 + gunPylonH * 0.5, 0.42);
      pylon.scale.set(0.65, gunPylonH / 0.52, 0.85);
      const gunPod = new THREE.Mesh(assets.gunPodBodyGeo, assets.darkTrimMat);
      gunPod.position.set(sx, 1.24, 0.55);
      const gunBarrelL = new THREE.Mesh(assets.gunBarrelGeo, assets.chromeMat);
      gunBarrelL.position.set(sx - 0.055, 1.24, 1.65);
      const gunBarrelR = new THREE.Mesh(assets.gunBarrelGeo, assets.chromeMat);
      gunBarrelR.position.set(sx + 0.055, 1.24, 1.65);
      visualPivot.add(pylon, gunPod, gunBarrelL, gunBarrelR);
    }
    const rWingY = wingMidY(6.05);
    const rPylonH = Math.max(0.32, rWingY - 1.24);
    for (const sx of [-6.05, 6.05]) {
      const rPylon = new THREE.Mesh(assets.pylonGeo, assets.darkTrimMat);
      rPylon.position.set(sx, 1.24 + rPylonH * 0.5, 0.12);
      rPylon.scale.set(0.62, rPylonH / 0.52, 0.72);
      const rPod = new THREE.Mesh(assets.rocketPodGeo, accentMat);
      rPod.position.set(sx, 1.24, 0.15);
      const rCap = new THREE.Mesh(assets.rocketCapGeo, assets.darkTrimMat);
      rCap.position.set(sx, 1.24, 0.84);
      visualPivot.add(rPylon, rPod, rCap);
    }
  }

  const labelMap: Record<AirplaneVariant, string> = {
    jet_blue: 'Falcon Bleu',
    jet_red: 'Rapace Rouge',
    bush_gold: 'Voltigeur Or',
    stealth_black: 'Spectre F-22',
    interceptor_emerald: 'Éclair Émeraude',
  };

  return {
    uid,
    kind: 'airplane',
    variant,
    name: labelMap[variant],
    x,
    y,
    z,
    yaw,
    pitch: 0,
    roll: 0,
    speed: 0,
    strafeSpeed: 0,
    verticalSpeed: 0,
    steerAngle: 0,
    airborne: false,
    wheelSpin: 0,
    propSpin: 0,
    group,
    visualPivot,
    wheelMeshes,
    frontWheelPivots: [],
    spinParts,
    rotorParts: [],
    tailRotorParts: [],
    radius: 2.35,
    halfLength: 6.8,
    height: 4.5,
    hp: 500,
    maxHp: 500,
    fuel: 100,
    maxFuel: 100,
    hasWeapons: true,
    hasRockets: true,
    gunCooldown: 0,
    rocketCooldown: 0,
    muzzleAlternator: 0,
    engineOff: false,
    occupantBotId: null,
    destroyed: false,
    cockpitHideParts,
  };
}

export function createCarEntity(
  uid: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  variant: CarVariant,
  perVehicleMaterials: THREE.Material[],
): VehicleEntity {
  const assets = getVehicleAssets();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;

  const visualPivot = new THREE.Group();
  group.add(visualPivot);

  if (variant === 'formula1') {
    const f1BodyHex = uid % 2 === 0 ? 0xdc2626 : 0x0284c7;
    const f1BodyMat = new THREE.MeshPhysicalMaterial({
      map: assets.textures[1],
      color: f1BodyHex,
      roughness: 0.18,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const f1AccentMat = new THREE.MeshStandardMaterial({
      color: uid % 2 === 0 ? 0xfbbf24 : 0xf8fafc,
      roughness: 0.24,
      metalness: 0.68,
    });
    perVehicleMaterials.push(f1BodyMat, f1AccentMat);

    // 1. Low-slung monocoque chassis + carbon floor plank
    const chassis = new THREE.Mesh(assets.f1ChassisGeo, f1BodyMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    const floorPlank = new THREE.Mesh(assets.f1FloorGeo, assets.darkTrimMat);
    floorPlank.position.set(0, 0.14, -0.2);
    floorPlank.receiveShadow = true;
    visualPivot.add(chassis, floorPlank);

    // 2. Sculpted twin aerodynamic sidepods + accent intake trims
    for (const sx of [-0.62, 0.62]) {
      const sidepod = new THREE.Mesh(assets.f1SidepodGeo, f1BodyMat);
      sidepod.position.set(sx, 0.38, -0.42);
      sidepod.castShadow = true;
      const intake = new THREE.Mesh(assets.f1RearPylonGeo, assets.darkTrimMat);
      intake.scale.set(4.5, 0.48, 0.2);
      intake.position.set(sx, 0.39, 0.56);
      visualPivot.add(sidepod, intake);
    }

    // 3. Multi-element front wing + endplates
    const frontWing = new THREE.Mesh(assets.f1FrontWingGeo, f1AccentMat);
    frontWing.position.set(0, 0.19, 2.48);
    frontWing.castShadow = true;
    visualPivot.add(frontWing);
    for (const sx of [-1.08, 1.08]) {
      const ep = new THREE.Mesh(assets.f1FrontEndplateGeo, f1BodyMat);
      ep.position.set(sx, 0.29, 2.46);
      visualPivot.add(ep);
    }

    // 4. Overhead airbox + shark fin + titanium cockpit Halo + rain light
    const airbox = new THREE.Mesh(assets.f1AirboxGeo, f1BodyMat);
    airbox.position.set(0, 0.96, -0.82);
    const halo = new THREE.Mesh(assets.f1HaloGeo, assets.chromeMat);
    halo.position.set(0, 0.72, -0.18);
    halo.rotation.z = Math.PI;
    const haloPillar = new THREE.Mesh(assets.f1HaloPillarGeo, assets.chromeMat);
    haloPillar.position.set(0, 0.63, 0.24);
    const rainLight = new THREE.Mesh(assets.f1RainLightGeo, assets.taillightMat);
    rainLight.position.set(0, 0.34, -2.38);
    visualPivot.add(airbox, halo, haloPillar, rainLight);

    // 5. High twin-pylon DRS rear wing + carbon endplates
    const rearWingMain = new THREE.Mesh(assets.f1RearWingGeo, assets.darkTrimMat);
    rearWingMain.position.set(0, 1.06, -2.14);
    rearWingMain.rotation.x = 0.14;
    rearWingMain.castShadow = true;
    const rearWingFlap = new THREE.Mesh(assets.f1RearWingGeo, f1AccentMat);
    rearWingFlap.scale.set(0.98, 0.7, 0.52);
    rearWingFlap.position.set(0, 1.18, -2.28);
    rearWingFlap.rotation.x = 0.28;
    visualPivot.add(rearWingMain, rearWingFlap);
    for (const sx of [-0.85, 0.85]) {
      const rep = new THREE.Mesh(assets.f1RearEndplateGeo, f1BodyMat);
      rep.position.set(sx, 0.94, -2.18);
      visualPivot.add(rep);
    }
    for (const sx of [-0.26, 0.26]) {
      const pylon = new THREE.Mesh(assets.f1RearPylonGeo, assets.darkTrimMat);
      pylon.position.set(sx, 0.74, -2.06);
      visualPivot.add(pylon);
    }

    // 6. 4 Wide Open-Wheel F1 Slick Tires + Gold/Silver Center-Lock Rims + Wishbones
    const wheelMeshes: THREE.Object3D[] = [];
    const frontWheelPivots: THREE.Object3D[] = [];
    const f1WheelCoords: [number, number, boolean][] = [
      [-1.06, 1.62, true],
      [1.06, 1.62, true],
      [-1.08, -1.56, false],
      [1.08, -1.56, false],
    ];
    for (const [wx, wz, isFront] of f1WheelCoords) {
      const wishbone = new THREE.Mesh(assets.f1AxleGeo, assets.darkTrimMat);
      wishbone.position.set(wx * 0.62, 0.36, wz);
      visualPivot.add(wishbone);

      const steerPivot = new THREE.Group();
      steerPivot.position.set(wx, 0.41, wz);

      const spinMesh = new THREE.Group();
      const tire = new THREE.Mesh(assets.f1TireGeo, assets.tireMat);
      tire.castShadow = true;
      const rim = new THREE.Mesh(assets.f1RimGeo, f1AccentMat);
      spinMesh.add(tire, rim);
      steerPivot.add(spinMesh);
      visualPivot.add(steerPivot);

      wheelMeshes.push(spinMesh);
      if (isFront) frontWheelPivots.push(steerPivot);
    }

    return {
      uid,
      kind: 'car',
      variant,
      name: uid % 2 === 0 ? 'Formule 1 Rosso' : 'Formule 1 Azur',
      x,
      y,
      z,
      yaw,
      pitch: 0,
      roll: 0,
      speed: 0,
      strafeSpeed: 0,
      verticalSpeed: 0,
      steerAngle: 0,
      airborne: false,
      wheelSpin: 0,
      propSpin: 0,
      group,
      visualPivot,
      wheelMeshes,
      frontWheelPivots,
      spinParts: [],
      rotorParts: [],
      tailRotorParts: [],
      radius: 1.75,
      halfLength: 2.55,
      height: 1.25,
      hp: 420,
      maxHp: 420,
      fuel: 100,
      maxFuel: 100,
      hasWeapons: false,
      hasRockets: false,
      gunCooldown: 0,
      rocketCooldown: 0,
      muzzleAlternator: 0,
      engineOff: false,
      occupantBotId: null,
      destroyed: false,
    };
  }

  const isSuv = variant === 'military' || variant === 'service';
  const bodyColor =
    variant === 'military'
      ? 0x4d5d42
      : variant === 'service'
        ? 0xf1f5f9
        : uid % 2 === 0
          ? 0xdc2626
          : 0x2563eb;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: assets.textures[1],
    color: bodyColor,
    roughness: variant === 'military' ? 0.65 : 0.24,
    metalness: variant === 'military' ? 0.18 : 0.48,
    clearcoat: variant === 'military' ? 0.15 : 1.0,
    clearcoatRoughness: 0.1,
  });
  perVehicleMaterials.push(bodyMat);

  // 1. Sculpted beveled chassis body
  const body = new THREE.Mesh(isSuv ? assets.suvBodyGeo : assets.sportBodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  visualPivot.add(body);

  // 2. Tinted wraparound windshield & cabin greenhouse
  const glass = new THREE.Mesh(isSuv ? assets.suvGlassGeo : assets.carGlassGeo, assets.glassMat);
  visualPivot.add(glass);

  // 3. Front & Rear Bumpers + Radiator Grille
  const frontBumper = new THREE.Mesh(assets.bumperGeo, assets.darkTrimMat);
  frontBumper.position.set(0, 0.46, 2.32);
  const rearBumper = new THREE.Mesh(assets.bumperGeo, assets.darkTrimMat);
  rearBumper.position.set(0, 0.46, -2.32);
  const grille = new THREE.Mesh(assets.grilleGeo, assets.chromeMat);
  grille.position.set(0, 0.72, 2.32);
  visualPivot.add(frontBumper, rearBumper, grille);

  // 4. Headlights & Taillights
  for (const sx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(assets.headlightGeo, assets.headlightMat);
    hl.position.set(sx, 0.78, 2.3);
    const tl = new THREE.Mesh(assets.headlightGeo, assets.taillightMat);
    tl.position.set(sx, 0.84, -2.29);
    const mirror = new THREE.Mesh(assets.mirrorGeo, bodyMat);
    mirror.position.set(sx * 1.48, 1.12, 0.56);
    visualPivot.add(hl, tl, mirror);
  }

  // 5. Variant-specific details
  if (variant === 'civil') {
    const spoilerBlade = new THREE.Mesh(assets.spoilerBladeGeo, assets.darkTrimMat);
    spoilerBlade.position.set(0, 1.24, -2.06);
    const sL = new THREE.Mesh(assets.spoilerStrutGeo, assets.darkTrimMat);
    sL.position.set(-0.62, 1.1, -2.06);
    const sR = new THREE.Mesh(assets.spoilerStrutGeo, assets.darkTrimMat);
    sR.position.set(0.62, 1.1, -2.06);
    const exL = new THREE.Mesh(assets.exhaustPipeGeo, assets.chromeMat);
    exL.position.set(-0.56, 0.36, -2.34);
    const exR = new THREE.Mesh(assets.exhaustPipeGeo, assets.chromeMat);
    exR.position.set(0.56, 0.36, -2.34);
    visualPivot.add(spoilerBlade, sL, sR, exL, exR);
  } else if (variant === 'military') {
    const bullBar = new THREE.Mesh(assets.bullBarGeo, assets.darkTrimMat);
    bullBar.position.set(0, 0.72, 2.42);
    const roofBar = new THREE.Mesh(assets.lightBarGeo, assets.headlightMat);
    roofBar.position.set(0, 1.82, 0.25);
    const spare = new THREE.Mesh(assets.spareWheelGeo, assets.tireMat);
    spare.position.set(0, 0.96, -2.36);
    visualPivot.add(bullBar, roofBar, spare);
  } else {
    // Airport Follow-Me service SUV
    const beacon = new THREE.Mesh(assets.lightBarGeo, assets.beaconAmberMat);
    beacon.position.set(0, 1.82, -0.35);
    visualPivot.add(beacon);
  }

  // 6. 4 Articulated Wheels grounded at y = 0 (center at y = 0.43)
  const wheelMeshes: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const wheelCoords: [number, number, boolean][] = [
    [-1.04, 1.42, true],
    [1.04, 1.42, true],
    [-1.04, -1.42, false],
    [1.04, -1.42, false],
  ];
  for (const [wx, wz, isFront] of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.43, wz);

    const spinMesh = new THREE.Group();
    const tire = new THREE.Mesh(assets.carTireGeo, assets.tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(assets.carRimGeo, assets.rimMat);
    spinMesh.add(tire, rim);

    steerPivot.add(spinMesh);
    visualPivot.add(steerPivot);

    wheelMeshes.push(spinMesh);
    if (isFront) {
      frontWheelPivots.push(steerPivot);
    }
  }

  const labelMap: Record<CarVariant, string> = {
    civil: 'Coupé Sport',
    military: '4x4 Tactique',
    service: 'SUV Aéroport',
    formula1: 'Formule 1 Apex',
  };

  return {
    uid,
    kind: 'car',
    variant,
    name: labelMap[variant],
    x,
    y,
    z,
    yaw,
    pitch: 0,
    roll: 0,
    speed: 0,
    strafeSpeed: 0,
    verticalSpeed: 0,
    steerAngle: 0,
    airborne: false,
    wheelSpin: 0,
    propSpin: 0,
    group,
    visualPivot,
    wheelMeshes,
    frontWheelPivots,
    spinParts: [],
    rotorParts: [],
    tailRotorParts: [],
    radius: 1.75,
    halfLength: 2.3,
    height: 1.85,
    hp: 500,
    maxHp: 500,
    fuel: 100,
    maxFuel: 100,
    hasWeapons: false,
    hasRockets: false,
    gunCooldown: 0,
    rocketCooldown: 0,
    muzzleAlternator: 0,
    engineOff: false,
    occupantBotId: null,
    destroyed: false,
  };
}

export function createHelicopterEntity(
  uid: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  variant: HelicopterVariant,
  perVehicleMaterials: THREE.Material[],
): VehicleEntity {
  const assets = getVehicleAssets();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;

  const visualPivot = new THREE.Group();
  group.add(visualPivot);

  const hullColor =
    variant === 'tactical_green'
      ? 0x3f4f38
      : variant === 'rescue_red'
        ? 0xdc2626
        : 0x1e293b;
  const accentColor =
    variant === 'tactical_green'
      ? 0xf59e0b
      : variant === 'rescue_red'
        ? 0xf8fafc
        : 0x38bdf8;

  const hullMat = new THREE.MeshPhysicalMaterial({
    map: assets.textures[1],
    color: hullColor,
    roughness: variant === 'tactical_green' ? 0.56 : 0.28,
    metalness: variant === 'stealth_black' ? 0.65 : 0.36,
    clearcoat: variant === 'tactical_green' ? 0.25 : 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.32,
    metalness: 0.45,
  });
  perVehicleMaterials.push(hullMat, accentMat);

  // 1. Sculpted helicopter fuselage cabin + wraparound cockpit canopy
  const cabin = new THREE.Mesh(assets.heliCabinGeo, hullMat);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  visualPivot.add(cabin);

  const canopy = new THREE.Mesh(assets.heliCanopyGeo, assets.glassMat);
  canopy.position.set(0, 1.48, 1.48);
  visualPivot.add(canopy);

  // 2. Twin upper turbine engine pods
  for (const sx of [-0.46, 0.46]) {
    const pod = new THREE.Mesh(assets.heliEnginePodGeo, assets.darkTrimMat);
    pod.position.set(sx, 2.58, -0.35);
    pod.castShadow = true;
    const exhaust = new THREE.Mesh(assets.exhaustConeGeo, assets.chromeMat);
    exhaust.position.set(sx, 2.58, -1.62);
    visualPivot.add(pod, exhaust);
  }

  // 3. Tail boom, horizontal stabilizer, vertical tail fin & spinning tail rotor
  const boom = new THREE.Mesh(assets.heliTailBoomGeo, hullMat);
  boom.position.set(0, 1.72, -4.45);
  boom.castShadow = true;
  visualPivot.add(boom);

  const hStab = new THREE.Mesh(assets.heliHStabGeo, accentMat);
  hStab.position.set(0, 1.78, -5.55);
  visualPivot.add(hStab);

  const tailFin = new THREE.Mesh(assets.heliTailFinGeo, accentMat);
  tailFin.position.set(0, 1.82, -6.52);
  tailFin.castShadow = true;
  visualPivot.add(tailFin);

  const tailRotorGroup = new THREE.Group();
  tailRotorGroup.position.set(0.24, 2.65, -6.75);
  for (let i = 0; i < 2; i++) {
    const tb = new THREE.Mesh(assets.heliTailBladeGeo, assets.darkTrimMat);
    tb.rotation.x = (i / 2) * Math.PI;
    tailRotorGroup.add(tb);
  }
  visualPivot.add(tailRotorGroup);

  // 4. Landing skids grounded cleanly at y = 0 (runner radius 0.065 -> y = 0.065)
  for (const sx of [-1.05, 1.05]) {
    const runner = new THREE.Mesh(assets.heliSkidRunnerGeo, assets.darkTrimMat);
    runner.position.set(sx, 0.065, 0.15);
    runner.castShadow = true;
    visualPivot.add(runner);
    for (const sz of [-1.05, 1.25]) {
      const strut = new THREE.Mesh(assets.heliSkidStrutGeo, assets.chromeMat);
      strut.position.set(sx * 0.88, 0.46, sz);
      strut.rotation.z = sx > 0 ? 0.28 : -0.28;
      visualPivot.add(strut);
    }
  }

  // 5. Stub wings with Twin Miniguns & Rocket Pods
  const stubWings = new THREE.Mesh(assets.heliStubWingGeo, hullMat);
  stubWings.position.set(0, 1.38, 0.05);
  stubWings.castShadow = true;
  visualPivot.add(stubWings);

  for (const sx of [-1.55, 1.55]) {
    const gunPod = new THREE.Mesh(assets.gunPodBodyGeo, assets.darkTrimMat);
    gunPod.position.set(sx, 1.16, 0.35);
    const barrel = new THREE.Mesh(assets.gunBarrelGeo, assets.chromeMat);
    barrel.position.set(sx, 1.16, 1.45);
    visualPivot.add(gunPod, barrel);
  }
  for (const sx of [-2.05, 2.05]) {
    const rPod = new THREE.Mesh(assets.rocketPodGeo, accentMat);
    rPod.position.set(sx, 1.12, 0.12);
    const rCap = new THREE.Mesh(assets.rocketCapGeo, assets.darkTrimMat);
    rCap.position.set(sx, 1.12, 0.82);
    visualPivot.add(rPod, rCap);
  }

  // Nav strobes & top beacon
  const navL = new THREE.Mesh(assets.navBulbGeo, assets.navRedMat);
  navL.position.set(2.22, 1.44, 0.05);
  const navR = new THREE.Mesh(assets.navBulbGeo, assets.navGreenMat);
  navR.position.set(-2.22, 1.44, 0.05);
  const beacon = new THREE.Mesh(assets.navBulbGeo, assets.beaconAmberMat);
  beacon.position.set(0, 3.55, -6.72);
  visualPivot.add(navL, navR, beacon);

  // 6. Main 4-blade Overhead Rotor Assembly
  const rotorMast = new THREE.Mesh(assets.heliRotorMastGeo, assets.chromeMat);
  rotorMast.position.set(0, 2.95, 0.1);
  visualPivot.add(rotorMast);

  const mainRotorGroup = new THREE.Group();
  mainRotorGroup.position.set(0, 3.24, 0.1);
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group();
    arm.rotation.y = (b / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(assets.heliMainBladeGeo, assets.darkTrimMat);
    blade.position.x = 2.55;
    blade.castShadow = true;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.29), accentMat);
    tip.position.x = 4.92;
    arm.add(blade, tip);
    mainRotorGroup.add(arm);
  }
  visualPivot.add(mainRotorGroup);

  const labelMap: Record<HelicopterVariant, string> = {
    tactical_green: 'Hélicoptère Tactique',
    rescue_red: 'Hélico Secours Horizon',
    stealth_black: 'Hélicoptère Furtif',
  };

  return {
    uid,
    kind: 'helicopter',
    variant,
    name: labelMap[variant],
    x,
    y,
    z,
    yaw,
    pitch: 0,
    roll: 0,
    speed: 0,
    strafeSpeed: 0,
    verticalSpeed: 0,
    steerAngle: 0,
    airborne: false,
    wheelSpin: 0,
    propSpin: 0,
    group,
    visualPivot,
    wheelMeshes: [],
    frontWheelPivots: [],
    spinParts: [],
    rotorParts: [mainRotorGroup],
    tailRotorParts: [tailRotorGroup],
    radius: 2.2,
    halfLength: 4.5,
    height: 3.4,
    hp: 500,
    maxHp: 500,
    fuel: 100,
    maxFuel: 100,
    hasWeapons: true,
    hasRockets: true,
    gunCooldown: 0,
    rocketCooldown: 0,
    muzzleAlternator: 0,
    engineOff: false,
    occupantBotId: null,
    destroyed: false,
  };
}

export function createBoatEntity(
  uid: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  variant: BoatVariant,
  perVehicleMaterials: THREE.Material[],
): VehicleEntity {
  const assets = getVehicleAssets();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;

  const visualPivot = new THREE.Group();
  group.add(visualPivot);

  const hullHex =
    variant === 'patrol_navy'
      ? 0x1e3a5f
      : variant === 'coastguard_red'
        ? 0xf8fafc
        : 0x0f172a;
  const accentHex =
    variant === 'patrol_navy'
      ? 0x38bdf8
      : variant === 'coastguard_red'
        ? 0xdc2626
        : 0x14b8a6;

  const hullMat = new THREE.MeshPhysicalMaterial({
    map: assets.textures[1],
    color: hullHex,
    roughness: 0.28,
    metalness: 0.42,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.3,
    metalness: 0.35,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.82,
    metalness: 0.12,
  });
  perVehicleMaterials.push(hullMat, accentMat, deckMat);

  // 1. Sculpted V-Hull & Lower Keel
  const hull = new THREE.Mesh(assets.boatHullGeo, hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  visualPivot.add(hull);

  const keel = new THREE.Mesh(assets.boatKeelGeo, accentMat);
  visualPivot.add(keel);

  const deck = new THREE.Mesh(assets.boatDeckGeo, deckMat);
  deck.receiveShadow = true;
  visualPivot.add(deck);

  // 2. Bridge Cabin + Wraparound Tinted Glass
  const cabin = new THREE.Mesh(assets.boatCabinGeo, hullMat);
  cabin.position.set(0, 1.06, -0.78);
  cabin.castShadow = true;
  visualPivot.add(cabin);

  const glass = new THREE.Mesh(assets.boatGlassGeo, assets.glassMat);
  glass.position.set(0, 1.06, -0.78);
  visualPivot.add(glass);

  // 3. Radar Arch, Nav Lights & Beacon
  const arch = new THREE.Mesh(assets.boatRadarArchGeo, accentMat);
  arch.position.set(0, 2.26, -1.65);
  visualPivot.add(arch);

  const radarBar = new THREE.Mesh(assets.boatScopeTubeGeo, assets.chromeMat);
  radarBar.rotation.y = Math.PI / 2;
  radarBar.position.set(0, 2.42, -1.65);
  visualPivot.add(radarBar);

  const beacon = new THREE.Mesh(assets.navBulbGeo, assets.beaconAmberMat);
  beacon.position.set(0, 2.55, -1.65);
  const navL = new THREE.Mesh(assets.navBulbGeo, assets.navRedMat);
  navL.position.set(0.92, 2.26, -1.55);
  const navR = new THREE.Mesh(assets.navBulbGeo, assets.navGreenMat);
  navR.position.set(-0.92, 2.26, -1.55);
  visualPivot.add(beacon, navL, navR);

  // 4. Twin Stern Outboard Motors + Spinning Propellers
  const spinParts: THREE.Object3D[] = [];
  for (const sx of [-0.54, 0.54]) {
    const motor = new THREE.Mesh(assets.boatMotorGeo, assets.darkTrimMat);
    motor.position.set(sx, 0.92, -3.72);
    motor.castShadow = true;
    visualPivot.add(motor);

    const propGroup = new THREE.Group();
    propGroup.position.set(sx, 0.36, -3.98);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(assets.boatPropBladeGeo, assets.chromeMat);
      blade.rotation.z = (b / 3) * Math.PI;
      propGroup.add(blade);
    }
    visualPivot.add(propGroup);
    spinParts.push(propGroup);
  }

  // 5. Foredeck Articulated Long-Range 20mm Naval Autocannon + Mega Optical Sight
  const turretYawPivot = new THREE.Group();
  turretYawPivot.position.set(0, 1.06, 1.48);
  visualPivot.add(turretYawPivot);

  const turretBase = new THREE.Mesh(assets.boatTurretBaseGeo, accentMat);
  turretBase.position.y = 0.16;
  turretYawPivot.add(turretBase);

  const turretShield = new THREE.Mesh(assets.boatTurretShieldGeo, assets.darkTrimMat);
  turretShield.position.set(0, 0.48, -0.04);
  turretShield.castShadow = true;
  turretYawPivot.add(turretShield);

  const turretPitchPivot = new THREE.Group();
  turretPitchPivot.position.set(0, 0.56, 0.08);
  turretYawPivot.add(turretPitchPivot);

  const breech = new THREE.Mesh(assets.boatCannonBreechGeo, assets.darkTrimMat);
  breech.position.set(0, 0, 0.2);
  const barrel = new THREE.Mesh(assets.boatCannonBarrelGeo, assets.chromeMat);
  barrel.position.set(0, 0, 1.55);
  barrel.castShadow = true;
  const muzzleBrake = new THREE.Mesh(assets.boatMuzzleBrakeGeo, assets.darkTrimMat);
  muzzleBrake.position.set(0, 0, 2.74);

  // Oversized High-Power Optical Sight mounted over 20mm receiver
  const scopeTube = new THREE.Mesh(assets.boatScopeTubeGeo, assets.darkTrimMat);
  scopeTube.position.set(0, 0.25, 0.22);
  const scopeBell = new THREE.Mesh(assets.boatScopeBellGeo, assets.chromeMat);
  scopeBell.position.set(0, 0.25, 0.66);
  const scopeLens = new THREE.Mesh(assets.navBulbGeo, assets.exhaustGlowMat);
  scopeLens.scale.set(0.75, 0.75, 0.45);
  scopeLens.position.set(0, 0.25, 0.78);
  turretPitchPivot.add(breech, barrel, muzzleBrake, scopeTube, scopeBell, scopeLens);

  const labelMap: Record<BoatVariant, string> = {
    patrol_navy: 'Patrouilleur 20mm',
    coastguard_red: 'Vedette Garde-Côte',
    stealth_teal: 'Intercepteur Naval',
  };

  return {
    uid,
    kind: 'boat',
    variant,
    name: labelMap[variant],
    x,
    y,
    z,
    yaw,
    pitch: 0,
    roll: 0,
    speed: 0,
    strafeSpeed: 0,
    verticalSpeed: 0,
    steerAngle: 0,
    airborne: false,
    wheelSpin: 0,
    propSpin: 0,
    group,
    visualPivot,
    wheelMeshes: [],
    frontWheelPivots: [],
    spinParts,
    rotorParts: [],
    tailRotorParts: [],
    turretYawPivot,
    turretPitchPivot,
    radius: 1.65,
    halfLength: 3.9,
    height: 2.35,
    hp: 500,
    maxHp: 500,
    fuel: 100,
    maxFuel: 100,
    hasWeapons: true,
    hasRockets: false,
    gunCooldown: 0,
    rocketCooldown: 0,
    muzzleAlternator: 0,
    engineOff: false,
    occupantBotId: null,
    destroyed: false,
  };
}
