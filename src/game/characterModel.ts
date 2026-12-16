import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CharacterSkinId, WeaponId } from './types';
import { WEAPON_SPECS } from './weapons';

export interface CharacterAnimState {
  horizSpeed: number;
  isGrounded: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isAiming: boolean;
  recoil: number;
  aimPitch: number;
}

export interface CharacterRig {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  spinePivot: THREE.Group;
  headPivot: THREE.Group;
  leftHipPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightHipPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  leftShoulderPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  weaponGroup: THREE.Group;
  weaponBarrelMesh: THREE.Mesh;
  weaponStockMesh: THREE.Mesh;
  weaponPumpMesh: THREE.Mesh;
  weaponSniperOpticMesh: THREE.Mesh;
  muzzleFlashMesh: THREE.Mesh;
  contactShadow: THREE.Mesh;
  // Smoothed animation state (per-rig scalars, zero GC)
  crouchBlend: number;
  aimBlend: number;
  airBlend: number;
  runBlend: number;
  landBounce: number;
  wasGrounded: boolean;
  muzzleFlashTimer: number;
  muzzleRoll: number;
}

interface SharedCharacterAssets {
  // Sculpted Lathe / Extrude / Rounded Geometries
  pelvisGeo: THREE.BufferGeometry;
  beltGeo: THREE.BufferGeometry;
  buckleGeo: THREE.BufferGeometry;
  pouchGeo: THREE.BufferGeometry;
  holsterGeo: THREE.BufferGeometry;
  torsoGeo: THREE.BufferGeometry;
  shirtPlacketGeo: THREE.BufferGeometry;
  collarGeo: THREE.BufferGeometry;
  hoodGeo: THREE.BufferGeometry;
  vestGeo: THREE.BufferGeometry;
  chestPlateGeo: THREE.BufferGeometry;
  zipperGeo: THREE.BufferGeometry;
  lapelGeo: THREE.BufferGeometry;
  strapGeo: THREE.BufferGeometry;
  packGeo: THREE.BufferGeometry;
  packRollGeo: THREE.BufferGeometry;
  packCoreGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  cheekGeo: THREE.BufferGeometry;
  eyeWhiteGeo: THREE.BufferGeometry;
  eyeLimbalGeo: THREE.BufferGeometry;
  eyeIrisGeo: THREE.BufferGeometry;
  eyePupilGeo: THREE.BufferGeometry;
  eyeCatchGeo: THREE.BufferGeometry;
  eyeLashGeo: THREE.BufferGeometry;
  browGeo: THREE.BufferGeometry;
  mouthGeo: THREE.BufferGeometry;
  earGeo: THREE.BufferGeometry;
  earInnerGeo: THREE.BufferGeometry;
  headsetGeo: THREE.BufferGeometry;
  hairGeos: THREE.BufferGeometry[];
  visorGeo: THREE.BufferGeometry;
  gogglesGeo: THREE.BufferGeometry;

  shoulderPadGeo: THREE.BufferGeometry;
  shoulderEmblemGeo: THREE.BufferGeometry;
  upperArmGeo: THREE.BufferGeometry;
  cuffGeo: THREE.BufferGeometry;
  elbowPadGeo: THREE.BufferGeometry;
  forearmGeo: THREE.BufferGeometry;
  bracerGeo: THREE.BufferGeometry;
  wristScreenGeo: THREE.BufferGeometry;
  rightGloveGeo: THREE.BufferGeometry;
  leftGloveGeo: THREE.BufferGeometry;

  thighGeo: THREE.BufferGeometry;
  cargoPocketGeo: THREE.BufferGeometry;
  kneePadGeo: THREE.BufferGeometry;
  kneeStrapGeo: THREE.BufferGeometry;
  shinGeo: THREE.BufferGeometry;
  shoeUpperGeo: THREE.BufferGeometry;
  shoeTrimGeo: THREE.BufferGeometry;
  shoeToeGeo: THREE.BufferGeometry;
  shoeSoleGeo: THREE.BufferGeometry;

  gunStockGeo: THREE.BufferGeometry;
  gunReceiverGeo: THREE.BufferGeometry;
  gunBarrelGeo: THREE.BufferGeometry;
  gunMagGeo: THREE.BufferGeometry;
  gunScopeGeo: THREE.BufferGeometry;
  gunPumpGeo: THREE.BufferGeometry;
  gunSniperOpticGeo: THREE.BufferGeometry;
  muzzleFlashGeo: THREE.BufferGeometry;
  shadowGeo: THREE.BufferGeometry;

  // Procedural Micro-Detail Textures
  fabricTex: THREE.CanvasTexture;
  denimTex: THREE.CanvasTexture;

  // Materials
  skinMats: THREE.MeshStandardMaterial[];
  cheekMat: THREE.MeshStandardMaterial;
  hairMats: THREE.MeshStandardMaterial[];
  shirtMats: THREE.MeshStandardMaterial[];
  jacketMats: THREE.MeshStandardMaterial[];
  pantsMats: THREE.MeshStandardMaterial[];
  vestMat: THREE.MeshStandardMaterial;
  gloveMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshStandardMaterial;
  packMats: THREE.MeshStandardMaterial[];
  packAccentMats: THREE.MeshStandardMaterial[];
  packCoreMat: THREE.MeshBasicMaterial;
  shoeMats: THREE.MeshStandardMaterial[];
  soleMat: THREE.MeshStandardMaterial;
  beltMat: THREE.MeshStandardMaterial;
  buckleMat: THREE.MeshStandardMaterial;
  eyeWhiteMat: THREE.MeshStandardMaterial;
  irisMats: THREE.MeshStandardMaterial[];
  pupilMat: THREE.MeshStandardMaterial;
  mouthMat: THREE.MeshStandardMaterial;
  gunBodyMat: THREE.MeshStandardMaterial;
  gunDarkMat: THREE.MeshStandardMaterial;
  gunMetalMat: THREE.MeshStandardMaterial;
  muzzleFlashMat: THREE.MeshBasicMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  weaponAccentMats: Record<WeaponId, THREE.MeshStandardMaterial>;
  playerJacketMat: THREE.MeshStandardMaterial;
  playerShirtMat: THREE.MeshStandardMaterial;
  playerPantsMat: THREE.MeshStandardMaterial;
  playerHairMat: THREE.MeshStandardMaterial;
  playerPackMat: THREE.MeshStandardMaterial;

  // Apex Phantom skin bespoke geometries & PBR materials
  phantomHelmetGeo: THREE.BufferGeometry;
  phantomHelmetCrestGeo: THREE.BufferGeometry;
  phantomHelmVisorGeo: THREE.BufferGeometry;
  phantomMaskGeo: THREE.BufferGeometry;
  phantomChestArmorGeo: THREE.BufferGeometry;
  phantomChestTrimGeo: THREE.BufferGeometry;
  phantomChestCoreGeo: THREE.BufferGeometry;
  phantomCollarGeo: THREE.BufferGeometry;
  phantomCapeGeo: THREE.BufferGeometry;
  phantomCapeTrimGeo: THREE.BufferGeometry;
  phantomJetpackGeo: THREE.BufferGeometry;
  phantomJetTrimGeo: THREE.BufferGeometry;
  phantomJetGlowGeo: THREE.BufferGeometry;
  phantomPauldronGeo: THREE.BufferGeometry;
  phantomPauldronTrimGeo: THREE.BufferGeometry;
  phantomGauntletGeo: THREE.BufferGeometry;
  phantomShinGreaveGeo: THREE.BufferGeometry;

  phantomArmorMat: THREE.MeshPhysicalMaterial;
  phantomSuitMat: THREE.MeshStandardMaterial;
  phantomTrimGoldMat: THREE.MeshStandardMaterial;
  phantomNeonCyanMat: THREE.MeshStandardMaterial;
  phantomCrimsonMat: THREE.MeshStandardMaterial;

  // Formula 1 Driver ('f1_racer') bespoke geometries & PBR materials
  f1HelmetGeo: THREE.BufferGeometry;
  f1HelmetVisorGeo: THREE.BufferGeometry;
  f1VisorBrowGeo: THREE.BufferGeometry;
  f1HelmetAeroGeo: THREE.BufferGeometry;
  f1CollarGeo: THREE.BufferGeometry;
  f1ChestStripeGeo: THREE.BufferGeometry;
  f1HarnessGeo: THREE.BufferGeometry;
  f1HarnessBuckleGeo: THREE.BufferGeometry;
  f1BackPodGeo: THREE.BufferGeometry;
  f1RainLightGeo: THREE.BufferGeometry;
  f1PauldronGeo: THREE.BufferGeometry;
  f1LegStripeGeo: THREE.BufferGeometry;

  f1SuitRedMat: THREE.MeshPhysicalMaterial;
  f1CarbonMat: THREE.MeshStandardMaterial;
  f1WhiteMat: THREE.MeshStandardMaterial;
  f1GoldVisorMat: THREE.MeshPhysicalMaterial;
  f1RainLightMat: THREE.MeshStandardMaterial;
  f1SilverMat: THREE.MeshStandardMaterial;

  // Solar Valkyrie ('valkyrie_prime') bespoke geometries & PBR materials
  valkyrieHelmetGeo: THREE.BufferGeometry;
  valkyrieWingCrestGeo: THREE.BufferGeometry;
  valkyrieVisorGeo: THREE.BufferGeometry;
  valkyrieCuirassGeo: THREE.BufferGeometry;
  valkyrieFiligreeGeo: THREE.BufferGeometry;
  valkyrieCoreGeo: THREE.BufferGeometry;
  valkyrieWingPackGeo: THREE.BufferGeometry;
  valkyrieWingPackTrimGeo: THREE.BufferGeometry;
  valkyrieWingGlowGeo: THREE.BufferGeometry;
  valkyriePauldronGeo: THREE.BufferGeometry;
  valkyrieGreaveGeo: THREE.BufferGeometry;

  valkyriePearlMat: THREE.MeshPhysicalMaterial;
  valkyrieSlateMat: THREE.MeshStandardMaterial;
  valkyrieGoldMat: THREE.MeshStandardMaterial;
  valkyriePlasmaMat: THREE.MeshStandardMaterial;
}

let cachedAssets: SharedCharacterAssets | null = null;

function normGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return g;
}

function createWeaveTexture(
  baseHex: string,
  weaveHex: string,
  step: number,
  diagonalTwill = false,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = weaveHex;
  for (let y = 0; y < 128; y += step) {
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += step) {
    ctx.fillRect(x, 0, 1, 128);
  }
  if (diagonalTwill) {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.lineWidth = 1.5;
    for (let d = -128; d < 256; d += 8) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 128, 128);
      ctx.stroke();
    }
  } else {
    // Subtle stitched panel seam lines for crisp jacket tailoring
    ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    ctx.fillRect(0, 62, 128, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, 64, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSculptedHeadGeo(): THREE.BufferGeometry {
  // Stylized Fortnite-inspired human head: clean tapered jawline, rounded cheeks, sculpted cranium
  const pts = [
    new THREE.Vector2(0.001, -0.148),
    new THREE.Vector2(0.068, -0.136),
    new THREE.Vector2(0.128, -0.078),
    new THREE.Vector2(0.165, 0.012),
    new THREE.Vector2(0.175, 0.088),
    new THREE.Vector2(0.156, 0.15),
    new THREE.Vector2(0.096, 0.19),
    new THREE.Vector2(0.001, 0.198),
  ];
  const g = new THREE.LatheGeometry(pts, 26);
  g.scale(0.95, 1.0, 1.05);
  g.computeVertexNormals();
  return g;
}

function createSculptedTorsoGeo(): THREE.BufferGeometry {
  // Closed solid volumetric bomber/field jacket torso with ribbed waist hem & athletic V-taper
  const pts = [
    new THREE.Vector2(0.001, -0.025),
    new THREE.Vector2(0.154, -0.02),
    new THREE.Vector2(0.168, 0.024),
    new THREE.Vector2(0.164, 0.125),
    new THREE.Vector2(0.208, 0.285),
    new THREE.Vector2(0.236, 0.395),
    new THREE.Vector2(0.168, 0.456),
    new THREE.Vector2(0.001, 0.468),
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(1.08, 1.0, 0.74);
  g.computeVertexNormals();
  return g;
}

function createShirtPlacketGeo(): THREE.BufferGeometry {
  const chest = normGeo(new THREE.CapsuleGeometry(0.082, 0.24, 6, 10));
  chest.scale(0.95, 1.0, 0.55);
  chest.translate(0, 0.28, 0.128);
  return chest;
}

function createJacketLapelGeo(): THREE.BufferGeometry {
  const lSide = normGeo(new THREE.BoxGeometry(0.036, 0.25, 0.035));
  lSide.rotateZ(0.18);
  lSide.translate(-0.072, 0.29, 0.145);
  const rSide = normGeo(new THREE.BoxGeometry(0.036, 0.25, 0.035));
  rSide.rotateZ(-0.18);
  rSide.translate(0.072, 0.29, 0.145);
  const merged = mergeGeometries([lSide, rSide], false)!;
  lSide.dispose();
  rSide.dispose();
  return merged;
}

function createCollarGeo(): THREE.BufferGeometry {
  const g = new THREE.TorusGeometry(0.142, 0.038, 10, 18);
  g.rotateX(Math.PI / 2);
  g.scale(1.06, 0.85, 1.0);
  return g;
}

function createHoodGeo(): THREE.BufferGeometry {
  // Folded jacket hood resting behind the neck for rich back-view silhouette
  const fold = normGeo(new THREE.TorusGeometry(0.138, 0.048, 8, 16, Math.PI * 1.18));
  fold.rotateX(Math.PI * 0.62);
  fold.rotateZ(Math.PI * 0.91);
  fold.translate(0, 0.43, -0.072);
  return fold;
}

function createPelvisGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, -0.065),
    new THREE.Vector2(0.138, -0.04),
    new THREE.Vector2(0.174, 0.03),
    new THREE.Vector2(0.158, 0.11),
    new THREE.Vector2(0.001, 0.12),
  ];
  const g = new THREE.LatheGeometry(pts, 16);
  g.scale(1.05, 1.0, 0.76);
  g.computeVertexNormals();
  return g;
}

function createLimbLatheGeo(topR: number, midR: number, botR: number, len: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(topR * 0.92, -0.015),
    new THREE.Vector2(topR, -len * 0.18),
    new THREE.Vector2(midR, -len * 0.52),
    new THREE.Vector2(botR, -len * 0.92),
    new THREE.Vector2(botR * 0.78, -len),
    new THREE.Vector2(0.001, -len - 0.01),
  ];
  const g = new THREE.LatheGeometry(pts, 14);
  g.computeVertexNormals();
  return g;
}

function createGloveGeo(thumbSide: -1 | 1): THREE.BufferGeometry {
  const palm = normGeo(new THREE.SphereGeometry(0.05, 10, 8));
  palm.scale(0.92, 1.12, 1.06);
  const thumb = normGeo(new THREE.CapsuleGeometry(0.017, 0.042, 4, 6));
  thumb.rotateZ(-thumbSide * 0.58);
  thumb.rotateX(0.42);
  thumb.translate(thumbSide * 0.042, -0.005, 0.024);
  const wrist = normGeo(new THREE.CylinderGeometry(0.046, 0.047, 0.052, 10));
  wrist.translate(0, 0.042, 0);
  const knuckle = normGeo(new THREE.BoxGeometry(0.075, 0.02, 0.035));
  knuckle.translate(0, -0.01, 0.032);
  const merged = mergeGeometries([palm, thumb, wrist, knuckle], false)!;
  palm.dispose();
  thumb.dispose();
  wrist.dispose();
  knuckle.dispose();
  return merged;
}

function createShoeGeo(): {
  upper: THREE.BufferGeometry;
  trim: THREE.BufferGeometry;
  toe: THREE.BufferGeometry;
  sole: THREE.BufferGeometry;
} {
  const upperBody = normGeo(new THREE.CapsuleGeometry(0.073, 0.128, 6, 12));
  upperBody.rotateX(Math.PI / 2);
  upperBody.scale(1.0, 0.85, 1.05);
  upperBody.translate(0, -0.017, 0.04);

  const ankleCollar = normGeo(new THREE.CylinderGeometry(0.068, 0.076, 0.09, 12));
  ankleCollar.translate(0, 0.028, -0.01);

  const tongue = normGeo(new THREE.BoxGeometry(0.058, 0.068, 0.024));
  tongue.rotateX(0.38);
  tongue.translate(0, 0.056, 0.036);

  const heelTab = normGeo(new THREE.BoxGeometry(0.044, 0.068, 0.026));
  heelTab.rotateX(-0.24);
  heelTab.translate(0, 0.054, -0.084);

  const upper = mergeGeometries([upperBody, ankleCollar, tongue, heelTab], false)!;
  upperBody.dispose();
  ankleCollar.dispose();
  tongue.dispose();
  heelTab.dispose();

  // Lace cross-bars + side athletic chevrons + collar rim
  const lace1 = normGeo(new THREE.BoxGeometry(0.064, 0.014, 0.016));
  lace1.translate(0, 0.035, 0.046);
  const lace2 = normGeo(new THREE.BoxGeometry(0.068, 0.014, 0.016));
  lace2.translate(0, 0.025, 0.08);
  const lace3 = normGeo(new THREE.BoxGeometry(0.062, 0.014, 0.016));
  lace3.translate(0, 0.016, 0.11);
  const stripeL = normGeo(new THREE.BoxGeometry(0.018, 0.034, 0.12));
  stripeL.rotateX(0.15);
  stripeL.translate(0.069, -0.015, 0.035);
  const stripeR = normGeo(new THREE.BoxGeometry(0.018, 0.034, 0.12));
  stripeR.rotateX(0.15);
  stripeR.translate(-0.069, -0.015, 0.035);
  const trim = mergeGeometries([lace1, lace2, lace3, stripeL, stripeR], false)!;
  lace1.dispose();
  lace2.dispose();
  lace3.dispose();
  stripeL.dispose();
  stripeR.dispose();

  const toe = new THREE.SphereGeometry(0.068, 10, 8);
  toe.scale(1.05, 0.66, 1.16);
  toe.translate(0, -0.032, 0.114);

  const soleMain = normGeo(new THREE.CapsuleGeometry(0.082, 0.152, 6, 10));
  soleMain.rotateX(Math.PI / 2);
  soleMain.scale(1.04, 0.44, 1.1);
  soleMain.translate(0, -0.059, 0.045);
  const treadHeel = normGeo(new THREE.BoxGeometry(0.128, 0.024, 0.085));
  treadHeel.translate(0, -0.072, -0.025);
  const sole = mergeGeometries([soleMain, treadHeel], false)!;
  soleMain.dispose();
  treadHeel.dispose();

  return { upper, trim, toe, sole };
}

function createBackpackParts() {
  const mainPack = normGeo(new THREE.CapsuleGeometry(0.134, 0.21, 6, 12));
  mainPack.scale(1.25, 1.0, 0.75);
  const topFlap = normGeo(new THREE.BoxGeometry(0.3, 0.065, 0.175));
  topFlap.rotateX(0.14);
  topFlap.translate(0, 0.126, -0.035);
  const pocket = normGeo(new THREE.CapsuleGeometry(0.085, 0.095, 5, 10));
  pocket.scale(1.26, 1.0, 0.6);
  pocket.translate(0, -0.056, -0.088);
  const sideCanteen = normGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.145, 8));
  sideCanteen.translate(-0.175, -0.025, -0.01);
  const sidePouch = normGeo(new THREE.BoxGeometry(0.058, 0.115, 0.09));
  sidePouch.translate(0.174, -0.03, -0.01);
  const packGeo = mergeGeometries([mainPack, topFlap, pocket, sideCanteen, sidePouch], false)!;
  mainPack.dispose();
  topFlap.dispose();
  pocket.dispose();
  sideCanteen.dispose();
  sidePouch.dispose();

  const roll = normGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10));
  roll.rotateZ(Math.PI / 2);
  roll.translate(0, 0.194, 0.01);
  const antenna = normGeo(new THREE.CylinderGeometry(0.008, 0.013, 0.25, 6));
  antenna.rotateZ(-0.12);
  antenna.translate(0.144, 0.245, -0.02);
  const buckleL = normGeo(new THREE.BoxGeometry(0.03, 0.045, 0.022));
  buckleL.translate(-0.072, 0.082, -0.11);
  const buckleR = normGeo(new THREE.BoxGeometry(0.03, 0.045, 0.022));
  buckleR.translate(0.072, 0.082, -0.11);
  const ventL = normGeo(new THREE.BoxGeometry(0.045, 0.09, 0.024));
  ventL.translate(-0.085, -0.05, -0.115);
  const ventR = normGeo(new THREE.BoxGeometry(0.045, 0.09, 0.024));
  ventR.translate(0.085, -0.05, -0.115);
  const packRollGeo = mergeGeometries([roll, antenna, buckleL, buckleR, ventL, ventR], false)!;
  roll.dispose();
  antenna.dispose();
  buckleL.dispose();
  buckleR.dispose();
  ventL.dispose();
  ventR.dispose();

  const coreBar = normGeo(new THREE.BoxGeometry(0.12, 0.032, 0.026));
  const coreRing = normGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 10));
  coreRing.rotateX(Math.PI / 2);
  coreRing.translate(0, -0.055, -0.015);
  const packCoreGeo = mergeGeometries([coreBar, coreRing], false)!;
  coreBar.dispose();
  coreRing.dispose();

  return { packGeo, packRollGeo, packCoreGeo };
}

function createWeaponGeometries() {
  const stockMain = normGeo(new THREE.BoxGeometry(0.056, 0.115, 0.22));
  const stockPad = normGeo(new THREE.BoxGeometry(0.06, 0.135, 0.03));
  stockPad.translate(0, -0.008, -0.11);
  const gunStockGeo = mergeGeometries([stockMain, stockPad], false)!;
  stockMain.dispose();
  stockPad.dispose();

  const recUpper = normGeo(new THREE.BoxGeometry(0.076, 0.085, 0.34));
  const rail = normGeo(new THREE.BoxGeometry(0.042, 0.024, 0.32));
  rail.translate(0, 0.052, 0.02);
  const grip = normGeo(new THREE.BoxGeometry(0.046, 0.125, 0.062));
  grip.rotateX(0.32);
  grip.translate(0, -0.072, -0.065);
  const foregrip = normGeo(new THREE.CylinderGeometry(0.022, 0.02, 0.095, 8));
  foregrip.rotateX(-0.18);
  foregrip.translate(0, -0.068, 0.2);
  const gunReceiverGeo = mergeGeometries([recUpper, rail, grip, foregrip], false)!;
  recUpper.dispose();
  rail.dispose();
  grip.dispose();
  foregrip.dispose();

  const shroud = normGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.22, 10));
  shroud.rotateX(Math.PI / 2);
  shroud.translate(0, 0, -0.08);
  const barrel = normGeo(new THREE.CylinderGeometry(0.019, 0.022, 0.3, 10));
  barrel.rotateX(Math.PI / 2);
  barrel.translate(0, 0.004, 0.08);
  const brake = normGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.055, 8));
  brake.rotateX(Math.PI / 2);
  brake.translate(0, 0.004, 0.23);
  const gunBarrelGeo = mergeGeometries([shroud, barrel, brake], false)!;
  shroud.dispose();
  barrel.dispose();
  brake.dispose();

  const gunMagGeo = new THREE.BoxGeometry(0.044, 0.15, 0.068);
  gunMagGeo.rotateX(-0.26);

  const scopeBase = normGeo(new THREE.BoxGeometry(0.048, 0.05, 0.09));
  const scopeTube = normGeo(new THREE.CylinderGeometry(0.023, 0.023, 0.11, 10));
  scopeTube.rotateX(Math.PI / 2);
  scopeTube.translate(0, 0.022, 0);
  const gunScopeGeo = mergeGeometries([scopeBase, scopeTube], false)!;
  scopeBase.dispose();
  scopeTube.dispose();

  // Underbarrel shotgun pump grip + shell tube
  const pumpTube = normGeo(new THREE.CylinderGeometry(0.021, 0.021, 0.34, 8));
  pumpTube.rotateX(Math.PI / 2);
  pumpTube.translate(0, -0.024, 0.18);
  const pumpGrip = normGeo(new THREE.BoxGeometry(0.054, 0.058, 0.16));
  pumpGrip.translate(0, -0.036, 0.19);
  const gunPumpGeo = mergeGeometries([pumpTube, pumpGrip], false)!;
  pumpTube.dispose();
  pumpGrip.dispose();

  // Long precision sniper scope (tube + front objective bell + rear ocular + mounts)
  const snBase = normGeo(new THREE.BoxGeometry(0.044, 0.044, 0.18));
  const snTube = normGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10));
  snTube.rotateX(Math.PI / 2);
  snTube.translate(0, 0.034, 0.02);
  const snFront = normGeo(new THREE.CylinderGeometry(0.034, 0.024, 0.08, 10));
  snFront.rotateX(Math.PI / 2);
  snFront.translate(0, 0.034, 0.16);
  const snRear = normGeo(new THREE.CylinderGeometry(0.027, 0.023, 0.06, 10));
  snRear.rotateX(Math.PI / 2);
  snRear.translate(0, 0.034, -0.11);
  const gunSniperOpticGeo = mergeGeometries([snBase, snTube, snFront, snRear], false)!;
  snBase.dispose();
  snTube.dispose();
  snFront.dispose();
  snRear.dispose();

  const coneF = normGeo(new THREE.ConeGeometry(0.09, 0.34, 6));
  coneF.rotateX(Math.PI / 2);
  coneF.translate(0, 0, 0.16);
  const starA = normGeo(new THREE.ConeGeometry(0.11, 0.24, 4));
  starA.rotateZ(Math.PI / 4);
  const starB = normGeo(new THREE.ConeGeometry(0.11, 0.24, 4));
  starB.rotateX(Math.PI);
  starB.rotateZ(Math.PI / 4);
  const muzzleFlashGeo = mergeGeometries([coneF, starA, starB], false)!;
  coneF.dispose();
  starA.dispose();
  starB.dispose();

  return {
    gunStockGeo,
    gunReceiverGeo,
    gunBarrelGeo,
    gunMagGeo,
    gunScopeGeo,
    gunPumpGeo,
    gunSniperOpticGeo,
    muzzleFlashGeo,
  };
}

function createHairStyles(): THREE.BufferGeometry[] {
  // 0: Heroic Swept Quiff + fuller layered crown + textured back fade
  const qCap = normGeo(new THREE.SphereGeometry(0.186, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62));
  qCap.translate(0, 0.018, -0.012);
  const qWave = normGeo(new THREE.CapsuleGeometry(0.095, 0.155, 6, 10));
  qWave.rotateX(1.14);
  qWave.rotateZ(-0.2);
  qWave.scale(1.26, 0.88, 1.02);
  qWave.translate(0.012, 0.178, 0.068);
  const qRidge = normGeo(new THREE.CapsuleGeometry(0.064, 0.13, 5, 8));
  qRidge.rotateX(1.38);
  qRidge.rotateZ(0.14);
  qRidge.translate(-0.028, 0.155, 0.015);
  const qSideL = normGeo(new THREE.CapsuleGeometry(0.036, 0.088, 4, 6));
  qSideL.translate(-0.156, 0.04, 0.025);
  const qSideR = normGeo(new THREE.CapsuleGeometry(0.036, 0.088, 4, 6));
  qSideR.translate(0.156, 0.04, 0.025);
  const qBack = normGeo(new THREE.CapsuleGeometry(0.072, 0.12, 5, 8));
  qBack.rotateZ(Math.PI / 2);
  qBack.translate(0, 0.035, -0.145);
  const style0 = mergeGeometries([qCap, qWave, qRidge, qSideL, qSideR, qBack], false)!;
  qCap.dispose();
  qWave.dispose();
  qRidge.dispose();
  qSideL.dispose();
  qSideR.dispose();
  qBack.dispose();

  // 1: Tactical Cap with curved Extrude brim
  const capDome = normGeo(new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  capDome.translate(0, 0.03, -0.005);
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.14, 0);
  brimShape.quadraticCurveTo(0, 0.19, 0.14, 0);
  brimShape.lineTo(0.11, -0.03);
  brimShape.quadraticCurveTo(0, 0.09, -0.11, -0.03);
  brimShape.closePath();
  const brimRaw = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  brimRaw.rotateX(Math.PI * 0.45);
  brimRaw.translate(0, 0.075, 0.12);
  const brim = normGeo(brimRaw);
  brimRaw.dispose();
  const style1 = mergeGeometries([capDome, brim], false)!;
  capDome.dispose();
  brim.dispose();

  // 2: Ponytail swept back + front bangs
  const pCap = normGeo(new THREE.SphereGeometry(0.184, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));
  pCap.translate(0, 0.02, -0.01);
  const pBang = normGeo(new THREE.CapsuleGeometry(0.045, 0.11, 4, 8));
  pBang.rotateZ(Math.PI / 2);
  pBang.rotateY(0.15);
  pBang.translate(0.02, 0.115, 0.138);
  const pTie = normGeo(new THREE.TorusGeometry(0.042, 0.014, 6, 10));
  pTie.rotateX(Math.PI * 0.3);
  pTie.translate(0, 0.095, -0.175);
  const pTail = normGeo(createLimbLatheGeo(0.056, 0.068, 0.022, 0.26));
  pTail.rotateX(-0.45);
  pTail.translate(0, 0.09, -0.185);
  const style2 = mergeGeometries([pCap, pBang, pTie, pTail], false)!;
  pCap.dispose();
  pBang.dispose();
  pTie.dispose();
  pTail.dispose();

  // 3: Stylized Mohawk Crest
  const mBase = normGeo(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.46));
  mBase.translate(0, 0.03, -0.01);
  const crestParts: THREE.BufferGeometry[] = [mBase];
  for (let i = 0; i < 4; i++) {
    const spike = normGeo(new THREE.ConeGeometry(0.058, 0.15, 7));
    const ang = -0.35 + i * 0.34;
    spike.rotateX(ang);
    spike.translate(0, 0.2 + Math.cos(ang) * 0.03, 0.07 - i * 0.075);
    crestParts.push(spike);
  }
  const style3 = mergeGeometries(crestParts, false)!;
  crestParts.forEach((g) => g.dispose());

  // 4: Cozy Knit Beanie
  const bDome = normGeo(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
  bDome.translate(0, 0.03, -0.01);
  const bCuff = normGeo(new THREE.TorusGeometry(0.178, 0.034, 8, 16));
  bCuff.rotateX(Math.PI / 2);
  bCuff.translate(0, 0.065, -0.005);
  const style4 = mergeGeometries([bDome, bCuff], false)!;
  bDome.dispose();
  bCuff.dispose();

  // 5: Recon Pilot Helmet Shell
  const hShell = normGeo(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.66));
  hShell.scale(1.02, 1.0, 1.06);
  hShell.translate(0, 0.025, -0.01);
  const hFin = normGeo(new THREE.BoxGeometry(0.034, 0.075, 0.26));
  hFin.translate(0, 0.205, -0.03);
  const style5 = mergeGeometries([hShell, hFin], false)!;
  hShell.dispose();
  hFin.dispose();

  // 6: Tactical Bandana + Tousled Locks
  const bdCap = normGeo(new THREE.SphereGeometry(0.186, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
  bdCap.translate(0, 0.025, -0.01);
  const bdBand = normGeo(new THREE.TorusGeometry(0.174, 0.024, 6, 18));
  bdBand.rotateX(Math.PI * 0.5);
  bdBand.translate(0, 0.082, 0.0);
  const bdKnotL = normGeo(new THREE.ConeGeometry(0.032, 0.14, 5));
  bdKnotL.rotateX(-1.1);
  bdKnotL.rotateZ(-0.45);
  bdKnotL.translate(-0.04, 0.06, -0.2);
  const bdKnotR = normGeo(new THREE.ConeGeometry(0.03, 0.12, 5));
  bdKnotR.rotateX(-1.15);
  bdKnotR.rotateZ(0.42);
  bdKnotR.translate(0.04, 0.065, -0.195);
  const bdLock = normGeo(new THREE.CapsuleGeometry(0.042, 0.11, 4, 8));
  bdLock.rotateZ(Math.PI * 0.45);
  bdLock.rotateX(0.35);
  bdLock.translate(0.01, 0.135, 0.13);
  const style6 = mergeGeometries([bdCap, bdBand, bdKnotL, bdKnotR, bdLock], false)!;
  bdCap.dispose();
  bdBand.dispose();
  bdKnotL.dispose();
  bdKnotR.dispose();
  bdLock.dispose();

  // 7: Cyber-Aero Combat Helmet with Twin Air Scoops
  const cyShell = normGeo(new THREE.SphereGeometry(0.196, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68));
  cyShell.scale(1.03, 1.0, 1.08);
  cyShell.translate(0, 0.022, -0.012);
  const scoopL = normGeo(new THREE.BoxGeometry(0.042, 0.052, 0.19));
  scoopL.translate(-0.085, 0.178, -0.02);
  const scoopR = normGeo(new THREE.BoxGeometry(0.042, 0.052, 0.19));
  scoopR.translate(0.085, 0.178, -0.02);
  const chinGuard = normGeo(new THREE.TorusGeometry(0.155, 0.022, 6, 14, Math.PI * 0.8));
  chinGuard.rotateX(Math.PI * 0.42);
  chinGuard.rotateZ(-Math.PI * 0.1);
  chinGuard.translate(0, -0.045, 0.02);
  const style7 = mergeGeometries([cyShell, scoopL, scoopR, chinGuard], false)!;
  cyShell.dispose();
  scoopL.dispose();
  scoopR.dispose();
  chinGuard.dispose();

  return [style0, style1, style2, style3, style4, style5, style6, style7];
}

function createPhantomSkinGeometries() {
  // 1. Cyber-Samurai Apex Helmet Shell + Swept Side Plates + Ear Comm Pods
  const helmDome = normGeo(new THREE.SphereGeometry(0.194, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.64));
  helmDome.scale(1.02, 1.05, 1.12);
  const browPlate = normGeo(new THREE.BoxGeometry(0.24, 0.055, 0.14));
  browPlate.rotateX(0.22);
  browPlate.translate(0, 0.105, 0.11);
  const cheekL = normGeo(new THREE.BoxGeometry(0.054, 0.155, 0.185));
  cheekL.rotateZ(-0.15);
  cheekL.rotateY(0.18);
  cheekL.translate(0.144, -0.048, 0.025);
  const cheekR = normGeo(new THREE.BoxGeometry(0.054, 0.155, 0.185));
  cheekR.rotateZ(0.15);
  cheekR.rotateY(-0.18);
  cheekR.translate(-0.144, -0.048, 0.025);
  const rearGuard = normGeo(new THREE.BoxGeometry(0.25, 0.155, 0.11));
  rearGuard.rotateX(0.24);
  rearGuard.translate(0, -0.052, -0.148);
  const earPodL = normGeo(new THREE.CylinderGeometry(0.052, 0.048, 0.04, 12));
  earPodL.rotateZ(Math.PI / 2);
  earPodL.translate(0.195, -0.005, -0.005);
  const earPodR = normGeo(new THREE.CylinderGeometry(0.052, 0.048, 0.04, 12));
  earPodR.rotateZ(Math.PI / 2);
  earPodR.translate(-0.195, -0.005, -0.005);
  const phantomHelmetGeo = mergeGeometries(
    [helmDome, browPlate, cheekL, cheekR, rearGuard, earPodL, earPodR],
    false,
  )!;
  helmDome.dispose();
  browPlate.dispose();
  cheekL.dispose();
  cheekR.dispose();
  rearGuard.dispose();
  earPodL.dispose();
  earPodR.dispose();

  // Brushed Gold Swept Cyber-Katana Horn Blades + Crown Spine + Brow Rim
  const hornShape = new THREE.Shape();
  hornShape.moveTo(0, 0);
  hornShape.lineTo(0.036, 0.02);
  hornShape.lineTo(-0.075, 0.175);
  hornShape.lineTo(-0.155, 0.215);
  hornShape.lineTo(-0.085, 0.115);
  hornShape.closePath();
  const hornRaw = new THREE.ExtrudeGeometry(hornShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  hornRaw.rotateY(Math.PI / 2);
  const hornL = normGeo(hornRaw);
  hornL.rotateZ(-0.24);
  hornL.rotateY(0.14);
  hornL.translate(0.085, 0.095, 0.07);
  const hornR = normGeo(hornRaw);
  hornR.rotateZ(0.24);
  hornR.rotateY(-0.14);
  hornR.translate(-0.1, 0.095, 0.07);
  hornRaw.dispose();

  const centerSpine = normGeo(new THREE.BoxGeometry(0.026, 0.045, 0.24));
  centerSpine.translate(0, 0.195, -0.015);
  const browRim = normGeo(new THREE.TorusGeometry(0.184, 0.012, 6, 18, Math.PI * 0.88));
  browRim.rotateX(Math.PI * 0.48);
  browRim.rotateZ(Math.PI * 0.06);
  browRim.translate(0, 0.068, 0.022);
  const phantomHelmetCrestGeo = mergeGeometries([hornL, hornR, centerSpine, browRim], false)!;
  hornL.dispose();
  hornR.dispose();
  centerSpine.dispose();
  browRim.dispose();

  // Sharp Dual-Slant Cyber V-Visor + Cheek Optics
  const vStripL = normGeo(new THREE.BoxGeometry(0.115, 0.036, 0.046));
  vStripL.rotateZ(-0.22);
  vStripL.rotateY(-0.34);
  vStripL.translate(0.066, 0.008, 0.204);
  const vStripR = normGeo(new THREE.BoxGeometry(0.115, 0.036, 0.046));
  vStripR.rotateZ(0.22);
  vStripR.rotateY(0.34);
  vStripR.translate(-0.066, 0.008, 0.204);
  const vCenter = normGeo(new THREE.OctahedronGeometry(0.026, 0));
  vCenter.scale(1.0, 0.9, 0.75);
  vCenter.translate(0, -0.008, 0.222);
  const earRingL = normGeo(new THREE.TorusGeometry(0.034, 0.008, 6, 12));
  earRingL.rotateY(Math.PI / 2);
  earRingL.translate(0.214, -0.028, -0.022);
  const earRingR = normGeo(new THREE.TorusGeometry(0.034, 0.008, 6, 12));
  earRingR.rotateY(Math.PI / 2);
  earRingR.translate(-0.214, -0.028, -0.022);
  const phantomHelmVisorGeo = mergeGeometries([vStripL, vStripR, vCenter, earRingL, earRingR], false)!;
  vStripL.dispose();
  vStripR.dispose();
  vCenter.dispose();
  earRingL.dispose();
  earRingR.dispose();

  // Faceted Samurai-Oni Respirator Mandible Mask
  const jawMain = normGeo(new THREE.BoxGeometry(0.185, 0.095, 0.145));
  jawMain.rotateX(0.18);
  const jawTip = normGeo(new THREE.ConeGeometry(0.078, 0.12, 4));
  jawTip.rotateX(Math.PI * 0.56);
  jawTip.rotateZ(Math.PI / 4);
  jawTip.translate(0, -0.022, 0.08);
  const fangL = normGeo(new THREE.BoxGeometry(0.042, 0.068, 0.042));
  fangL.rotateZ(-0.3);
  fangL.rotateY(0.25);
  fangL.translate(0.072, -0.01, 0.065);
  const fangR = normGeo(new THREE.BoxGeometry(0.042, 0.068, 0.042));
  fangR.rotateZ(0.3);
  fangR.rotateY(-0.25);
  fangR.translate(-0.072, -0.01, 0.065);
  const phantomMaskGeo = mergeGeometries([jawMain, jawTip, fangL, fangR], false)!;
  jawMain.dispose();
  jawTip.dispose();
  fangL.dispose();
  fangR.dispose();

  // 2. Sculpted Multi-Plate Tactical Chest Armor
  const chestMain = normGeo(new THREE.BoxGeometry(0.38, 0.26, 0.27));
  const pecL = normGeo(new THREE.BoxGeometry(0.148, 0.125, 0.072));
  pecL.rotateY(0.2);
  pecL.rotateZ(-0.12);
  pecL.translate(0.092, 0.048, 0.134);
  const pecR = normGeo(new THREE.BoxGeometry(0.148, 0.125, 0.072));
  pecR.rotateY(-0.2);
  pecR.rotateZ(0.12);
  pecR.translate(-0.092, 0.048, 0.134);
  const absPlate = normGeo(new THREE.BoxGeometry(0.23, 0.145, 0.062));
  absPlate.translate(0, -0.085, 0.132);
  const backSpine = normGeo(new THREE.BoxGeometry(0.15, 0.3, 0.068));
  backSpine.translate(0, 0.015, -0.138);
  const phantomChestArmorGeo = mergeGeometries(
    [chestMain, pecL, pecR, absPlate, backSpine],
    false,
  )!;
  chestMain.dispose();
  pecL.dispose();
  pecR.dispose();
  absPlate.dispose();
  backSpine.dispose();

  // Gold Chest Ribs, Collar Clasp & Tactical Belt Trim
  const ribL = normGeo(new THREE.BoxGeometry(0.14, 0.022, 0.078));
  ribL.rotateZ(0.32);
  ribL.translate(0.096, 0.112, 0.142);
  const ribR = normGeo(new THREE.BoxGeometry(0.14, 0.022, 0.078));
  ribR.rotateZ(-0.32);
  ribR.translate(-0.096, 0.112, 0.142);
  const beltBuckle = normGeo(new THREE.BoxGeometry(0.11, 0.048, 0.072));
  beltBuckle.translate(0, -0.158, 0.134);
  const waistFlankL = normGeo(new THREE.BoxGeometry(0.04, 0.12, 0.22));
  waistFlankL.rotateZ(-0.12);
  waistFlankL.translate(0.195, -0.06, 0);
  const waistFlankR = normGeo(new THREE.BoxGeometry(0.04, 0.12, 0.22));
  waistFlankR.rotateZ(0.12);
  waistFlankR.translate(-0.195, -0.06, 0);
  const phantomChestTrimGeo = mergeGeometries(
    [ribL, ribR, beltBuckle, waistFlankL, waistFlankR],
    false,
  )!;
  ribL.dispose();
  ribR.dispose();
  beltBuckle.dispose();
  waistFlankL.dispose();
  waistFlankR.dispose();

  // Luminous Sternum Arc-Core + Clavicle Cyber Circuits
  const coreDiamond = normGeo(new THREE.OctahedronGeometry(0.048, 0));
  coreDiamond.scale(1.05, 1.32, 0.48);
  const coreBarL = normGeo(new THREE.BoxGeometry(0.072, 0.015, 0.02));
  coreBarL.rotateZ(-0.3);
  coreBarL.translate(0.074, 0.024, 0);
  const coreBarR = normGeo(new THREE.BoxGeometry(0.072, 0.015, 0.02));
  coreBarR.rotateZ(0.3);
  coreBarR.translate(-0.074, 0.024, 0);
  const absVeinL = normGeo(new THREE.BoxGeometry(0.014, 0.095, 0.018));
  absVeinL.rotateZ(0.2);
  absVeinL.translate(0.05, -0.095, -0.008);
  const absVeinR = normGeo(new THREE.BoxGeometry(0.014, 0.095, 0.018));
  absVeinR.rotateZ(-0.2);
  absVeinR.translate(-0.05, -0.095, -0.008);
  const phantomChestCoreGeo = mergeGeometries(
    [coreDiamond, coreBarL, coreBarR, absVeinL, absVeinR],
    false,
  )!;
  coreDiamond.dispose();
  coreBarL.dispose();
  coreBarR.dispose();
  absVeinL.dispose();
  absVeinR.dispose();

  // High Stealth Neck Collar
  const phantomCollarGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.105, 16, 1, true, 0.45, Math.PI * 1.72);
  phantomCollarGeo.rotateY(Math.PI * 0.64);

  // Flowing Asymmetric Tactical Cloak + Gold Cloak Hem Trim
  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.19, 0);
  capeShape.lineTo(0.16, 0);
  capeShape.lineTo(0.28, -0.68);
  capeShape.lineTo(0.05, -0.84);
  capeShape.lineTo(-0.16, -0.72);
  capeShape.closePath();
  const capeRaw = new THREE.ExtrudeGeometry(capeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  capeRaw.rotateX(0.24);
  capeRaw.rotateY(0.14);
  const phantomCapeGeo = normGeo(capeRaw);
  capeRaw.dispose();

  const clasp = normGeo(new THREE.OctahedronGeometry(0.036, 0));
  clasp.scale(1.2, 1.0, 0.55);
  clasp.translate(-0.14, 0.01, 0.04);
  const hemL = normGeo(new THREE.BoxGeometry(0.24, 0.022, 0.028));
  hemL.rotateZ(-0.56);
  hemL.translate(0.155, -0.74, -0.17);
  const hemR = normGeo(new THREE.BoxGeometry(0.24, 0.022, 0.028));
  hemR.rotateZ(0.45);
  hemR.translate(-0.055, -0.75, -0.17);
  const phantomCapeTrimGeo = mergeGeometries([clasp, hemL, hemR], false)!;
  clasp.dispose();
  hemL.dispose();
  hemR.dispose();

  // 3. Winged Twin-Thruster Jetpack with Swept Aero Blades
  const jpBody = normGeo(new THREE.BoxGeometry(0.24, 0.29, 0.135));
  const jpWingShape = new THREE.Shape();
  jpWingShape.moveTo(0, 0);
  jpWingShape.lineTo(0.25, 0.12);
  jpWingShape.lineTo(0.29, 0.03);
  jpWingShape.lineTo(0.04, -0.09);
  jpWingShape.closePath();
  const jpWingRaw = new THREE.ExtrudeGeometry(jpWingShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  const jpWingL = normGeo(jpWingRaw);
  jpWingL.rotateY(-0.24);
  jpWingL.translate(0.08, 0.08, -0.02);
  const jpWingR = normGeo(jpWingRaw);
  jpWingR.scale(-1, 1, 1);
  jpWingR.rotateY(0.24);
  jpWingR.translate(-0.08, 0.08, -0.02);
  jpWingRaw.dispose();

  const nozL = normGeo(new THREE.CylinderGeometry(0.038, 0.056, 0.11, 12));
  nozL.rotateX(0.22);
  nozL.translate(0.075, -0.16, -0.028);
  const nozR = normGeo(new THREE.CylinderGeometry(0.038, 0.056, 0.11, 12));
  nozR.rotateX(0.22);
  nozR.translate(-0.075, -0.16, -0.028);
  const phantomJetpackGeo = mergeGeometries([jpBody, jpWingL, jpWingR, nozL, nozR], false)!;
  jpBody.dispose();
  jpWingL.dispose();
  jpWingR.dispose();
  nozL.dispose();
  nozR.dispose();

  const trimWingL = normGeo(new THREE.BoxGeometry(0.23, 0.022, 0.038));
  trimWingL.rotateZ(0.42);
  trimWingL.rotateY(-0.24);
  trimWingL.translate(0.2, 0.145, -0.035);
  const trimWingR = normGeo(new THREE.BoxGeometry(0.23, 0.022, 0.038));
  trimWingR.rotateZ(-0.42);
  trimWingR.rotateY(0.24);
  trimWingR.translate(-0.2, 0.145, -0.035);
  const trimSpine = normGeo(new THREE.BoxGeometry(0.065, 0.24, 0.15));
  const phantomJetTrimGeo = mergeGeometries([trimWingL, trimWingR, trimSpine], false)!;
  trimWingL.dispose();
  trimWingR.dispose();
  trimSpine.dispose();

  const coreStrip = normGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.032, 10));
  coreStrip.rotateX(Math.PI / 2);
  coreStrip.translate(0, 0.04, -0.072);
  const flameL = normGeo(new THREE.ConeGeometry(0.038, 0.17, 10));
  flameL.rotateX(Math.PI + 0.22);
  flameL.translate(0.075, -0.255, -0.052);
  const flameR = normGeo(new THREE.ConeGeometry(0.038, 0.17, 10));
  flameR.rotateX(Math.PI + 0.22);
  flameR.translate(-0.075, -0.255, -0.052);
  const phantomJetGlowGeo = mergeGeometries([coreStrip, flameL, flameR], false)!;
  coreStrip.dispose();
  flameL.dispose();
  flameR.dispose();

  // 4. Angular Layered Shoulder Pauldrons, Gauntlets & Cyber Shin Greaves
  const pMain = normGeo(new THREE.BoxGeometry(0.155, 0.115, 0.175));
  pMain.rotateZ(0.2);
  const pPlate = normGeo(new THREE.BoxGeometry(0.125, 0.09, 0.155));
  pPlate.rotateZ(0.38);
  pPlate.translate(0.015, 0.05, 0);
  const pSpike = normGeo(new THREE.ConeGeometry(0.035, 0.095, 4));
  pSpike.rotateZ(-0.65);
  pSpike.translate(0.065, 0.095, 0);
  const phantomPauldronGeo = mergeGeometries([pMain, pPlate, pSpike], false)!;
  pMain.dispose();
  pPlate.dispose();
  pSpike.dispose();

  const phantomPauldronTrimGeo = new THREE.BoxGeometry(0.16, 0.022, 0.18);
  phantomPauldronTrimGeo.rotateZ(0.2);

  const gCuff = normGeo(new THREE.CylinderGeometry(0.064, 0.058, 0.175, 10));
  const gBlade = normGeo(new THREE.BoxGeometry(0.022, 0.18, 0.06));
  gBlade.translate(0, 0.015, -0.054);
  const phantomGauntletGeo = mergeGeometries([gCuff, gBlade], false)!;
  gCuff.dispose();
  gBlade.dispose();

  const greaveFront = normGeo(new THREE.CylinderGeometry(0.082, 0.064, 0.28, 10, 1, false, -1.0, 2.0));
  greaveFront.translate(0, -0.18, 0.014);
  const greaveGuard = normGeo(new THREE.BoxGeometry(0.062, 0.16, 0.045));
  greaveGuard.rotateX(-0.12);
  greaveGuard.translate(0, -0.16, 0.068);
  const phantomShinGreaveGeo = mergeGeometries([greaveFront, greaveGuard], false)!;
  greaveFront.dispose();
  greaveGuard.dispose();

  return {
    phantomHelmetGeo,
    phantomHelmetCrestGeo,
    phantomHelmVisorGeo,
    phantomMaskGeo,
    phantomChestArmorGeo,
    phantomChestTrimGeo,
    phantomChestCoreGeo,
    phantomCollarGeo,
    phantomCapeGeo,
    phantomCapeTrimGeo,
    phantomJetpackGeo,
    phantomJetTrimGeo,
    phantomJetGlowGeo,
    phantomPauldronGeo,
    phantomPauldronTrimGeo,
    phantomGauntletGeo,
    phantomShinGreaveGeo,
  };
}

function createF1SkinGeometries() {
  // 1. Sleek Aerodynamic Formula 1 Helmet + Aero Chin Splitter + Teardrop Tail Fairing + NACA Top Scoop
  const shell = normGeo(new THREE.SphereGeometry(0.194, 22, 16));
  shell.scale(0.95, 1.01, 1.14);
  const chin = normGeo(new THREE.CylinderGeometry(0.174, 0.162, 0.115, 18, 1, false, -0.95, 1.9));
  chin.translate(0, -0.085, 0.062);
  const chinLip = normGeo(new THREE.BoxGeometry(0.18, 0.022, 0.07));
  chinLip.translate(0, -0.132, 0.168);
  const topScoop = normGeo(new THREE.BoxGeometry(0.082, 0.048, 0.19));
  topScoop.translate(0, 0.188, -0.018);
  const rearCone = normGeo(new THREE.BoxGeometry(0.16, 0.11, 0.12));
  rearCone.rotateX(-0.18);
  rearCone.translate(0, 0.04, -0.175);
  const f1HelmetGeo = mergeGeometries([shell, chin, chinLip, topScoop, rearCone], false)!;
  shell.dispose();
  chin.dispose();
  chinLip.dispose();
  topScoop.dispose();
  rearCone.dispose();

  // Rear F1 Helmet Spoiler Wing + Twin Side Winglets + Top Racing Aero Strip
  const rearWing = normGeo(new THREE.BoxGeometry(0.21, 0.028, 0.105));
  rearWing.rotateX(0.26);
  rearWing.translate(0, 0.088, -0.21);
  const wingletL = normGeo(new THREE.BoxGeometry(0.018, 0.075, 0.115));
  wingletL.rotateX(0.18);
  wingletL.translate(0.102, 0.075, -0.2);
  const wingletR = normGeo(new THREE.BoxGeometry(0.018, 0.075, 0.115));
  wingletR.rotateX(0.18);
  wingletR.translate(-0.102, 0.075, -0.2);
  const centerStripe = normGeo(new THREE.BoxGeometry(0.052, 0.026, 0.26));
  centerStripe.translate(0, 0.196, 0.012);
  const chinVent = normGeo(new THREE.BoxGeometry(0.12, 0.024, 0.032));
  chinVent.translate(0, -0.095, 0.195);
  const f1HelmetAeroGeo = mergeGeometries(
    [rearWing, wingletL, wingletR, centerStripe, chinVent],
    false,
  )!;
  rearWing.dispose();
  wingletL.dispose();
  wingletR.dispose();
  centerStripe.dispose();
  chinVent.dispose();

  // Curved Metallic Gold-Iridium Racing Visor + Zylon Carbon Brow Banner
  const f1HelmetVisorGeo = new THREE.CylinderGeometry(0.198, 0.198, 0.074, 18, 1, false, -0.84, 1.68);
  f1HelmetVisorGeo.scale(0.96, 1.0, 1.15);

  const f1VisorBrowGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.026, 18, 1, false, -0.85, 1.7);
  f1VisorBrowGeo.scale(0.965, 1.0, 1.155);

  // HANS Carbon Collar Brace + Front Retaining Tethers
  const collarArc = normGeo(new THREE.TorusGeometry(0.15, 0.038, 10, 18, Math.PI * 1.44));
  collarArc.rotateX(Math.PI / 2);
  collarArc.rotateY(Math.PI * 0.78);
  const yokeL = normGeo(new THREE.BoxGeometry(0.058, 0.045, 0.12));
  yokeL.rotateX(0.24);
  yokeL.translate(0.105, -0.015, 0.085);
  const yokeR = normGeo(new THREE.BoxGeometry(0.058, 0.045, 0.12));
  yokeR.rotateX(0.24);
  yokeR.translate(-0.105, -0.015, 0.085);
  const f1CollarGeo = mergeGeometries([collarArc, yokeL, yokeR], false)!;
  collarArc.dispose();
  yokeL.dispose();
  yokeR.dispose();

  // Grand Prix Suit White Flank Chevrons, Racing Piping, Waist Belt & Arm Stripes
  const sL = normGeo(new THREE.BoxGeometry(0.062, 0.28, 0.035));
  sL.rotateZ(-0.24);
  sL.translate(0.09, 0.02, 0.144);
  const sR = normGeo(new THREE.BoxGeometry(0.062, 0.28, 0.035));
  sR.rotateZ(0.24);
  sR.translate(-0.09, 0.02, 0.144);
  const sideL = normGeo(new THREE.BoxGeometry(0.045, 0.3, 0.14));
  sideL.translate(0.195, 0.02, 0);
  const sideR = normGeo(new THREE.BoxGeometry(0.045, 0.3, 0.14));
  sideR.translate(-0.195, 0.02, 0);
  const beltStrip = normGeo(new THREE.BoxGeometry(0.35, 0.042, 0.26));
  beltStrip.translate(0, -0.105, 0);
  const f1ChestStripeGeo = mergeGeometries([sL, sR, sideL, sideR, beltStrip], false)!;
  sL.dispose();
  sR.dispose();
  sideL.dispose();
  sideR.dispose();
  beltStrip.dispose();

  // 6-Point Racing Shoulder & Lap Harness
  const hL = normGeo(new THREE.BoxGeometry(0.048, 0.31, 0.038));
  hL.rotateX(0.2);
  hL.translate(0.118, 0.045, 0.148);
  const hR = normGeo(new THREE.BoxGeometry(0.048, 0.31, 0.038));
  hR.rotateX(0.2);
  hR.translate(-0.118, 0.045, 0.148);
  const lapL = normGeo(new THREE.BoxGeometry(0.044, 0.13, 0.036));
  lapL.rotateZ(-0.48);
  lapL.translate(0.08, -0.075, 0.15);
  const lapR = normGeo(new THREE.BoxGeometry(0.044, 0.13, 0.036));
  lapR.rotateZ(0.48);
  lapR.translate(-0.08, -0.075, 0.15);
  const f1HarnessGeo = mergeGeometries([hL, hR, lapL, lapR], false)!;
  hL.dispose();
  hR.dispose();
  lapL.dispose();
  lapR.dispose();

  // Metallic Silver Cam-Lock Harness Buckle + Sternum Plate
  const f1HarnessBuckleGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.028, 12);
  f1HarnessBuckleGeo.rotateX(Math.PI / 2);

  // Aerodynamic Dorsal Spine Cooling Pod + Rear F1 Rain-Light Housing
  const podMain = normGeo(new THREE.BoxGeometry(0.195, 0.3, 0.092));
  const podFin = normGeo(new THREE.BoxGeometry(0.044, 0.26, 0.08));
  podFin.translate(0, 0.035, -0.062);
  const podHump = normGeo(new THREE.SphereGeometry(0.095, 12, 10));
  podHump.scale(1.0, 1.35, 0.65);
  podHump.translate(0, 0.06, -0.025);
  const f1BackPodGeo = mergeGeometries([podMain, podFin, podHump], false)!;
  podMain.dispose();
  podFin.dispose();
  podHump.dispose();

  const f1RainLightGeo = new THREE.BoxGeometry(0.038, 0.085, 0.022);

  const f1PauldronGeo = new THREE.BoxGeometry(0.135, 0.088, 0.155);
  f1PauldronGeo.rotateZ(0.22);

  const f1LegStripeGeo = new THREE.BoxGeometry(0.032, 0.31, 0.056);

  return {
    f1HelmetGeo,
    f1HelmetVisorGeo,
    f1VisorBrowGeo,
    f1HelmetAeroGeo,
    f1CollarGeo,
    f1ChestStripeGeo,
    f1HarnessGeo,
    f1HarnessBuckleGeo,
    f1BackPodGeo,
    f1RainLightGeo,
    f1PauldronGeo,
    f1LegStripeGeo,
  };
}

function createValkyrieSkinGeometries() {
  // 1. Sleek Pearl Aero Helm + Sculpted Cheek Shields + Crown Diadem
  const helmMain = normGeo(new THREE.SphereGeometry(0.192, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65));
  helmMain.scale(0.98, 1.04, 1.1);
  const cheekL = normGeo(new THREE.BoxGeometry(0.046, 0.15, 0.175));
  cheekL.rotateZ(-0.14);
  cheekL.rotateY(0.18);
  cheekL.translate(0.14, -0.045, 0.025);
  const cheekR = normGeo(new THREE.BoxGeometry(0.046, 0.15, 0.175));
  cheekR.rotateZ(0.14);
  cheekR.rotateY(-0.18);
  cheekR.translate(-0.14, -0.045, 0.025);
  const chinPlate = normGeo(new THREE.CylinderGeometry(0.156, 0.138, 0.095, 14, 1, false, -0.82, 1.64));
  chinPlate.translate(0, -0.085, 0.052);
  const rearTail = normGeo(new THREE.BoxGeometry(0.15, 0.11, 0.12));
  rearTail.rotateX(-0.2);
  rearTail.translate(0, 0.03, -0.16);
  const valkyrieHelmetGeo = mergeGeometries(
    [helmMain, cheekL, cheekR, chinPlate, rearTail],
    false,
  )!;
  helmMain.dispose();
  cheekL.dispose();
  cheekR.dispose();
  chinPlate.dispose();
  rearTail.dispose();

  // Imperial Gold Swept Valkyrie Wing-Crests + Crown Tiara
  const crestShape = new THREE.Shape();
  crestShape.moveTo(0, 0);
  crestShape.lineTo(0.045, 0.025);
  crestShape.lineTo(-0.12, 0.18);
  crestShape.lineTo(-0.22, 0.21);
  crestShape.lineTo(-0.14, 0.105);
  crestShape.lineTo(-0.19, 0.085);
  crestShape.lineTo(-0.08, 0.025);
  crestShape.closePath();
  const crestRaw = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  crestRaw.rotateY(Math.PI / 2);
  const wingL = normGeo(crestRaw);
  wingL.rotateZ(-0.2);
  wingL.rotateY(0.15);
  wingL.translate(0.185, 0.02, -0.01);
  const wingR = normGeo(crestRaw);
  wingR.rotateZ(0.2);
  wingR.rotateY(-0.15);
  wingR.translate(-0.195, 0.02, -0.01);
  crestRaw.dispose();

  const tiara = normGeo(new THREE.OctahedronGeometry(0.034, 0));
  tiara.scale(0.85, 1.45, 0.55);
  tiara.translate(0, 0.155, 0.178);
  const valkyrieWingCrestGeo = mergeGeometries([wingL, wingR, tiara], false)!;
  wingL.dispose();
  wingR.dispose();
  tiara.dispose();

  // Wrap-around Luminous Plasma-Violet Aero Visor
  const valkyrieVisorGeo = new THREE.CylinderGeometry(0.196, 0.192, 0.072, 18, 1, false, -0.92, 1.84);
  valkyrieVisorGeo.scale(0.99, 1.0, 1.13);

  // 2. Contoured Aerospace Valkyrie Cuirass + High Collar + Hip Tassets
  const chestCore = normGeo(new THREE.BoxGeometry(0.36, 0.25, 0.26));
  const bustL = normGeo(new THREE.BoxGeometry(0.145, 0.13, 0.068));
  bustL.rotateY(0.18);
  bustL.rotateZ(-0.1);
  bustL.translate(0.086, 0.055, 0.128);
  const bustR = normGeo(new THREE.BoxGeometry(0.145, 0.13, 0.068));
  bustR.rotateY(-0.18);
  bustR.rotateZ(0.1);
  bustR.translate(-0.086, 0.055, 0.128);
  const waist = normGeo(new THREE.BoxGeometry(0.22, 0.135, 0.06));
  waist.translate(0, -0.08, 0.122);
  const collar = normGeo(new THREE.CylinderGeometry(0.168, 0.19, 0.092, 14, 1, true, 0.45, Math.PI * 1.72));
  collar.rotateY(Math.PI * 0.64);
  collar.translate(0, 0.205, 0);
  const valkyrieCuirassGeo = mergeGeometries([chestCore, bustL, bustR, waist, collar], false)!;
  chestCore.dispose();
  bustL.dispose();
  bustR.dispose();
  waist.dispose();
  collar.dispose();

  // Imperial Gold Filigree V-Ribs + Belt Buckle + Tasset Trim
  const fL = normGeo(new THREE.BoxGeometry(0.15, 0.024, 0.072));
  fL.rotateZ(0.36);
  fL.translate(0.09, 0.105, 0.138);
  const fR = normGeo(new THREE.BoxGeometry(0.15, 0.024, 0.072));
  fR.rotateZ(-0.36);
  fR.translate(-0.09, 0.105, 0.138);
  const vL = normGeo(new THREE.BoxGeometry(0.032, 0.16, 0.035));
  vL.rotateZ(-0.24);
  vL.translate(0.052, -0.025, 0.155);
  const vR = normGeo(new THREE.BoxGeometry(0.032, 0.16, 0.035));
  vR.rotateZ(0.24);
  vR.translate(-0.052, -0.025, 0.155);
  const buckle = normGeo(new THREE.OctahedronGeometry(0.044, 0));
  buckle.scale(1.3, 0.75, 0.55);
  buckle.translate(0, -0.155, 0.145);
  const valkyrieFiligreeGeo = mergeGeometries([fL, fR, vL, vR, buckle], false)!;
  fL.dispose();
  fR.dispose();
  vL.dispose();
  vR.dispose();
  buckle.dispose();

  // Diamond Plasma Core Crystal
  const valkyrieCoreGeo = normGeo(new THREE.OctahedronGeometry(0.048, 0));
  valkyrieCoreGeo.scale(0.95, 1.38, 0.48);

  // 3. Deployable Golden V-Wing Aero Jet-Pack
  const packCenter = normGeo(new THREE.BoxGeometry(0.22, 0.28, 0.12));
  const vWingShape = new THREE.Shape();
  vWingShape.moveTo(0, 0);
  vWingShape.lineTo(0.42, 0.24);
  vWingShape.lineTo(0.48, 0.12);
  vWingShape.lineTo(0.18, -0.04);
  vWingShape.lineTo(0.28, -0.14);
  vWingShape.lineTo(0.04, -0.12);
  vWingShape.closePath();
  const vWingRaw = new THREE.ExtrudeGeometry(vWingShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  const wL = normGeo(vWingRaw);
  wL.rotateY(-0.26);
  wL.translate(0.075, 0.06, -0.02);
  const wR = normGeo(vWingRaw);
  wR.scale(-1, 1, 1);
  wR.rotateY(0.26);
  wR.translate(-0.075, 0.06, -0.02);
  vWingRaw.dispose();
  const valkyrieWingPackGeo = mergeGeometries([packCenter, wL, wR], false)!;
  packCenter.dispose();
  wL.dispose();
  wR.dispose();

  const tL = normGeo(new THREE.BoxGeometry(0.36, 0.024, 0.032));
  tL.rotateZ(0.46);
  tL.rotateY(-0.26);
  tL.translate(0.26, 0.175, -0.065);
  const tR = normGeo(new THREE.BoxGeometry(0.36, 0.024, 0.032));
  tR.rotateZ(-0.46);
  tR.rotateY(0.26);
  tR.translate(-0.26, 0.175, -0.065);
  const spineT = normGeo(new THREE.BoxGeometry(0.068, 0.24, 0.138));
  const valkyrieWingPackTrimGeo = mergeGeometries([tL, tR, spineT], false)!;
  tL.dispose();
  tR.dispose();
  spineT.dispose();

  const coreBack = normGeo(new THREE.OctahedronGeometry(0.048, 0));
  coreBack.scale(0.9, 1.35, 0.5);
  coreBack.translate(0, 0.04, -0.068);
  const thrL = normGeo(new THREE.ConeGeometry(0.036, 0.17, 10));
  thrL.rotateX(Math.PI + 0.2);
  thrL.translate(0.07, -0.22, -0.045);
  const thrR = normGeo(new THREE.ConeGeometry(0.036, 0.17, 10));
  thrR.rotateX(Math.PI + 0.2);
  thrR.translate(-0.07, -0.22, -0.045);
  const valkyrieWingGlowGeo = mergeGeometries([coreBack, thrL, thrR], false)!;
  coreBack.dispose();
  thrL.dispose();
  thrR.dispose();

  // 4. Swept Winged Pauldrons & Shin Greaves
  const vpBase = normGeo(new THREE.BoxGeometry(0.15, 0.1, 0.165));
  vpBase.rotateZ(0.24);
  const vpFin = normGeo(new THREE.BoxGeometry(0.13, 0.07, 0.19));
  vpFin.rotateZ(0.48);
  vpFin.translate(0.025, 0.065, -0.015);
  const valkyriePauldronGeo = mergeGeometries([vpBase, vpFin], false)!;
  vpBase.dispose();
  vpFin.dispose();

  const vgMain = normGeo(new THREE.CylinderGeometry(0.08, 0.062, 0.27, 12, 1, false, -1.0, 2.0));
  vgMain.translate(0, -0.18, 0.014);
  const vgKnee = normGeo(new THREE.OctahedronGeometry(0.056, 0));
  vgKnee.scale(0.95, 1.35, 0.55);
  vgKnee.translate(0, -0.015, 0.072);
  const valkyrieGreaveGeo = mergeGeometries([vgMain, vgKnee], false)!;
  vgMain.dispose();
  vgKnee.dispose();

  return {
    valkyrieHelmetGeo,
    valkyrieWingCrestGeo,
    valkyrieVisorGeo,
    valkyrieCuirassGeo,
    valkyrieFiligreeGeo,
    valkyrieCoreGeo,
    valkyrieWingPackGeo,
    valkyrieWingPackTrimGeo,
    valkyrieWingGlowGeo,
    valkyriePauldronGeo,
    valkyrieGreaveGeo,
  };
}

function getSharedAssets(): SharedCharacterAssets {
  if (cachedAssets) return cachedAssets;

  const fabricTex = createWeaveTexture('#ffffff', '#e2e8f0', 4, false);
  const denimTex = createWeaveTexture('#ffffff', '#cbd5e1', 3, true);

  const pelvisGeo = createPelvisGeo();
  const beltGeo = new THREE.CylinderGeometry(0.172, 0.174, 0.058, 16);
  beltGeo.scale(1.07, 1.0, 0.78);
  const buckleGeo = new THREE.BoxGeometry(0.088, 0.064, 0.038);
  const pouchGeo = new THREE.BoxGeometry(0.068, 0.1, 0.085);
  const holsterGeo = new THREE.BoxGeometry(0.058, 0.125, 0.078);
  const torsoGeo = createSculptedTorsoGeo();
  const shirtPlacketGeo = createShirtPlacketGeo();
  const lapelGeo = createJacketLapelGeo();
  const zipperGeo = new THREE.BoxGeometry(0.018, 0.28, 0.025);
  const collarGeo = createCollarGeo();
  const hoodGeo = createHoodGeo();

  const vestBase = normGeo(new THREE.CylinderGeometry(0.208, 0.188, 0.25, 18));
  vestBase.scale(1.11, 1.0, 0.8);
  const vestGeo = vestBase;

  // Multi-detail tactical chest rig: armored plate + twin mag pouches
  const cpMain = normGeo(new THREE.BoxGeometry(0.21, 0.145, 0.052));
  const cpMagL = normGeo(new THREE.BoxGeometry(0.048, 0.085, 0.032));
  cpMagL.translate(-0.052, -0.02, 0.034);
  const cpMagR = normGeo(new THREE.BoxGeometry(0.048, 0.085, 0.032));
  cpMagR.translate(0.052, -0.02, 0.034);
  const chestPlateGeo = mergeGeometries([cpMain, cpMagL, cpMagR], false)!;
  cpMain.dispose();
  cpMagL.dispose();
  cpMagR.dispose();

  const strapGeo = new THREE.CapsuleGeometry(0.02, 0.24, 4, 8);
  strapGeo.scale(1.5, 1.0, 0.55);

  const packParts = createBackpackParts();
  const neckGeo = new THREE.CylinderGeometry(0.068, 0.082, 0.13, 12);
  const headGeo = createSculptedHeadGeo();
  // Sculpted nose bridge + tip
  const nBridge = normGeo(new THREE.BoxGeometry(0.022, 0.044, 0.024));
  nBridge.rotateX(-0.22);
  nBridge.translate(0, 0.016, -0.004);
  const nTip = normGeo(new THREE.SphereGeometry(0.022, 8, 8));
  nTip.scale(0.95, 0.9, 1.18);
  const noseGeo = mergeGeometries([nBridge, nTip], false)!;
  nBridge.dispose();
  nTip.dispose();

  const cheekGeo = new THREE.SphereGeometry(0.026, 8, 6);
  cheekGeo.scale(1.2, 0.72, 0.45);

  const eyeWhiteGeo = new THREE.SphereGeometry(0.036, 12, 10);
  eyeWhiteGeo.scale(1.0, 1.18, 0.55);
  const eyeLimbalGeo = new THREE.SphereGeometry(0.025, 10, 8);
  eyeLimbalGeo.scale(1.0, 1.14, 0.54);
  const eyeIrisGeo = new THREE.SphereGeometry(0.021, 10, 8);
  eyeIrisGeo.scale(1.0, 1.14, 0.56);
  const eyePupilGeo = new THREE.SphereGeometry(0.011, 8, 8);
  eyePupilGeo.scale(1.0, 1.12, 0.58);
  const eyeCatchGeo = new THREE.SphereGeometry(0.0065, 6, 6);
  const eyeLashGeo = new THREE.TorusGeometry(0.035, 0.0075, 6, 10, Math.PI);
  const browGeo = new THREE.CapsuleGeometry(0.012, 0.046, 4, 6);
  browGeo.rotateZ(Math.PI / 2);
  const mouthGeo = new THREE.TorusGeometry(0.028, 0.0075, 6, 10, Math.PI * 0.76);
  mouthGeo.rotateZ(Math.PI + Math.PI * 0.12);
  const earGeo = new THREE.SphereGeometry(0.035, 8, 8);
  earGeo.scale(0.55, 1.16, 0.8);
  const earInnerGeo = new THREE.SphereGeometry(0.02, 6, 6);
  earInnerGeo.scale(0.45, 0.95, 0.65);

  // Sleek single-ear tactical headset with mic boom
  const hsCup = normGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 10));
  hsCup.rotateZ(Math.PI / 2);
  const hsBand = normGeo(new THREE.TorusGeometry(0.175, 0.011, 6, 14, Math.PI * 0.7));
  hsBand.rotateZ(-0.2);
  hsBand.translate(0.165, 0.01, 0);
  const hsMic = normGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.095, 6));
  hsMic.rotateX(Math.PI * 0.42);
  hsMic.rotateZ(-0.35);
  hsMic.translate(-0.025, -0.04, 0.045);
  const headsetGeo = mergeGeometries([hsCup, hsBand, hsMic], false)!;
  hsCup.dispose();
  hsBand.dispose();
  hsMic.dispose();

  const hairGeos = createHairStyles();

  // Tactical visor shades & forehead ski goggles
  const visorGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.065, 14, 1, false, -0.75, 1.5);
  visorGeo.scale(1.0, 1.0, 1.08);
  const goggleFrameL = normGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 10));
  goggleFrameL.rotateX(Math.PI / 2);
  goggleFrameL.translate(-0.06, 0, 0);
  const goggleFrameR = normGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 10));
  goggleFrameR.rotateX(Math.PI / 2);
  goggleFrameR.translate(0.06, 0, 0);
  const gogglesGeo = mergeGeometries([goggleFrameL, goggleFrameR], false)!;
  goggleFrameL.dispose();
  goggleFrameR.dispose();

  const shoulderPadGeo = new THREE.SphereGeometry(0.092, 12, 10);
  const shoulderEmblemGeo = new THREE.BoxGeometry(0.018, 0.058, 0.052);
  const upperArmGeo = createLimbLatheGeo(0.075, 0.068, 0.058, 0.28);
  const cuffGeo = new THREE.TorusGeometry(0.057, 0.013, 6, 12);
  cuffGeo.rotateX(Math.PI / 2);
  const elbowPadGeo = new THREE.SphereGeometry(0.052, 8, 8);
  elbowPadGeo.scale(0.95, 1.05, 0.65);
  const forearmGeo = createLimbLatheGeo(0.056, 0.052, 0.042, 0.25);
  const bracerGeo = new THREE.CylinderGeometry(0.054, 0.05, 0.098, 10);
  const wristScreenGeo = new THREE.BoxGeometry(0.034, 0.052, 0.018);
  const rightGloveGeo = createGloveGeo(1);
  const leftGloveGeo = createGloveGeo(-1);

  const thighGeo = createLimbLatheGeo(0.102, 0.091, 0.075, 0.36);
  const cargoPocketGeo = new THREE.BoxGeometry(0.044, 0.125, 0.108);
  const kneePadGeo = new THREE.SphereGeometry(0.066, 10, 8);
  kneePadGeo.scale(1.05, 1.15, 0.66);
  const kneeStrapGeo = new THREE.TorusGeometry(0.073, 0.011, 6, 12);
  kneeStrapGeo.rotateX(Math.PI / 2);
  const shinGeo = createLimbLatheGeo(0.074, 0.067, 0.053, 0.36);
  const shoeParts = createShoeGeo();

  const weaponGeos = createWeaponGeometries();

  const shadowGeo = new THREE.CircleGeometry(0.48, 16);
  shadowGeo.rotateX(-Math.PI / 2);

  const skinHexes = [0xf5cbb0, 0xe8b490, 0xc98b63, 0x99603d, 0x623b25];
  const hairHexes = [0x1e1b18, 0x5c3820, 0xd49b38, 0xb83b28, 0x38bdf8, 0xe2e8f0];
  const shirtHexes = [0xf8fafc, 0x1e293b, 0xe2e8f0, 0x0f172a];
  const jacketHexes = [
    0xef4444, // Crimson
    0xf97316, // Tangerine
    0x10b981, // Emerald
    0x8b5cf6, // Violet
    0x06b6d4, // Cyan
    0xec4899, // Magenta
    0xeab308, // Mustard Gold
    0x475569, // Slate Tactical
    0x65a30d, // Ranger Olive
    0xf43f5e, // Coral
  ];
  const pantsHexes = [0x1e293b, 0x334155, 0x3f3f46, 0x292524, 0x1e3a5f];
  const packHexes = [0x334155, 0x78350f, 0x14532d, 0x4c1d95, 0x1e293b];
  const packAccentHexes = [0xf59e0b, 0x38bdf8, 0xef4444, 0xa3e635];
  const shoeHexes = [0xf8fafc, 0xef4444, 0x38bdf8, 0xf59e0b];
  const irisHexes = [0x2563eb, 0x15803d, 0x78350f, 0x0284c7];

  const phantomGeos = createPhantomSkinGeometries();
  const f1Geos = createF1SkinGeometries();
  const valkyrieGeos = createValkyrieSkinGeometries();

  cachedAssets = {
    pelvisGeo,
    beltGeo,
    buckleGeo,
    pouchGeo,
    holsterGeo,
    torsoGeo,
    shirtPlacketGeo,
    lapelGeo,
    zipperGeo,
    collarGeo,
    hoodGeo,
    vestGeo,
    chestPlateGeo,
    strapGeo,
    packGeo: packParts.packGeo,
    packRollGeo: packParts.packRollGeo,
    packCoreGeo: packParts.packCoreGeo,
    neckGeo,
    headGeo,
    noseGeo,
    cheekGeo,
    eyeWhiteGeo,
    eyeLimbalGeo,
    eyeIrisGeo,
    eyePupilGeo,
    eyeCatchGeo,
    eyeLashGeo,
    browGeo,
    mouthGeo,
    earGeo,
    earInnerGeo,
    headsetGeo,
    hairGeos,
    visorGeo,
    gogglesGeo,
    shoulderPadGeo,
    shoulderEmblemGeo,
    upperArmGeo,
    cuffGeo,
    elbowPadGeo,
    forearmGeo,
    bracerGeo,
    wristScreenGeo,
    rightGloveGeo,
    leftGloveGeo,
    thighGeo,
    cargoPocketGeo,
    kneePadGeo,
    kneeStrapGeo,
    shinGeo,
    shoeUpperGeo: shoeParts.upper,
    shoeTrimGeo: shoeParts.trim,
    shoeToeGeo: shoeParts.toe,
    shoeSoleGeo: shoeParts.sole,
    ...weaponGeos,
    ...phantomGeos,
    ...f1Geos,
    ...valkyrieGeos,
    shadowGeo,

    fabricTex,
    denimTex,

    skinMats: skinHexes.map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.54, metalness: 0.02 }),
    ),
    cheekMat: new THREE.MeshStandardMaterial({
      color: 0xe88b7d,
      roughness: 0.65,
      metalness: 0.0,
      transparent: true,
      opacity: 0.55,
    }),
    hairMats: hairHexes.map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.08 }),
    ),
    shirtMats: shirtHexes.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          map: fabricTex,
          roughness: 0.8,
          metalness: 0.02,
        }),
    ),
    jacketMats: jacketHexes.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          map: fabricTex,
          roughness: 0.48,
          metalness: 0.12,
        }),
    ),
    pantsMats: pantsHexes.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          map: denimTex,
          roughness: 0.84,
          metalness: 0.04,
        }),
    ),
    vestMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: fabricTex,
      roughness: 0.62,
      metalness: 0.25,
    }),
    gloveMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.62,
      metalness: 0.15,
    }),
    visorMat: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.12,
      metalness: 0.88,
    }),
    packMats: packHexes.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          map: fabricTex,
          roughness: 0.72,
          metalness: 0.14,
        }),
    ),
    packAccentMats: packAccentHexes.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          map: fabricTex,
          roughness: 0.6,
          metalness: 0.15,
        }),
    ),
    packCoreMat: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    shoeMats: shoeHexes.map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.14 }),
    ),
    soleMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6, metalness: 0.05 }),
    beltMat: new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.48, metalness: 0.24 }),
    buckleMat: new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.86 }),
    eyeWhiteMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.02 }),
    irisMats: irisHexes.map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.15, metalness: 0.12 }),
    ),
    pupilMat: new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.15 }),
    mouthMat: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 }),
    gunBodyMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.84 }),
    gunDarkMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.46, metalness: 0.56 }),
    gunMetalMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.24, metalness: 0.88 }),
    muzzleFlashMat: new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    shadowMat: new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    weaponAccentMats: {
      pulse_pistol: new THREE.MeshStandardMaterial({
        color: WEAPON_SPECS.pulse_pistol.accentHex,
        roughness: 0.24,
        metalness: 0.78,
      }),
      cyclone_ar: new THREE.MeshStandardMaterial({
        color: WEAPON_SPECS.cyclone_ar.accentHex,
        roughness: 0.24,
        metalness: 0.78,
      }),
      thunder_shotgun: new THREE.MeshStandardMaterial({
        color: WEAPON_SPECS.thunder_shotgun.accentHex,
        roughness: 0.24,
        metalness: 0.78,
      }),
      tactical_shotgun: new THREE.MeshStandardMaterial({
        color: WEAPON_SPECS.tactical_shotgun.accentHex,
        roughness: 0.24,
        metalness: 0.78,
      }),
      nova_smg: new THREE.MeshStandardMaterial({
        color: WEAPON_SPECS.nova_smg.accentHex,
        roughness: 0.24,
        metalness: 0.78,
      }),
      bolt_carbine: new THREE.MeshStandardMaterial({
        color: WEAPON_SPECS.bolt_carbine.accentHex,
        roughness: 0.24,
        metalness: 0.78,
      }),
    },
    playerJacketMat: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      map: fabricTex,
      roughness: 0.44,
      metalness: 0.14,
    }),
    playerShirtMat: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      map: fabricTex,
      roughness: 0.78,
      metalness: 0.02,
    }),
    playerPantsMat: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      map: denimTex,
      roughness: 0.82,
      metalness: 0.05,
    }),
    playerHairMat: new THREE.MeshStandardMaterial({ color: 0x2a1d15, roughness: 0.68, metalness: 0.08 }),
    playerPackMat: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      map: fabricTex,
      roughness: 0.54,
      metalness: 0.22,
    }),

    phantomArmorMat: new THREE.MeshPhysicalMaterial({
      color: 0x0b1120,
      roughness: 0.16,
      metalness: 0.78,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.5,
    }),
    phantomSuitMat: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      map: denimTex,
      roughness: 0.48,
      metalness: 0.34,
    }),
    phantomTrimGoldMat: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.9,
      envMapIntensity: 1.45,
    }),
    phantomNeonCyanMat: new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.2,
      roughness: 0.12,
      metalness: 0.35,
    }),
    phantomCrimsonMat: new THREE.MeshStandardMaterial({
      color: 0xbe123c,
      map: fabricTex,
      roughness: 0.54,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),

    f1SuitRedMat: new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      map: fabricTex,
      roughness: 0.32,
      metalness: 0.2,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    }),
    f1CarbonMat: new THREE.MeshStandardMaterial({
      color: 0x111827,
      map: denimTex,
      roughness: 0.36,
      metalness: 0.45,
    }),
    f1WhiteMat: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.16,
    }),
    f1GoldVisorMat: new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.36,
      roughness: 0.08,
      metalness: 0.94,
      clearcoat: 1.0,
      iridescence: 1.0,
      iridescenceIOR: 1.45,
      envMapIntensity: 1.55,
    }),
    f1RainLightMat: new THREE.MeshStandardMaterial({
      color: 0xff1e1e,
      emissive: 0xef4444,
      emissiveIntensity: 1.35,
      roughness: 0.18,
    }),
    f1SilverMat: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.9,
      envMapIntensity: 1.4,
    }),

    valkyriePearlMat: new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.18,
      metalness: 0.22,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35,
    }),
    valkyrieSlateMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: denimTex,
      roughness: 0.46,
      metalness: 0.28,
    }),
    valkyrieGoldMat: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.9,
      envMapIntensity: 1.45,
    }),
    valkyriePlasmaMat: new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.2,
      roughness: 0.14,
      metalness: 0.35,
    }),
  };

  return cachedAssets;
}

export function createCharacterRig(
  isPlayer: boolean,
  variantIndex = 0,
  skinId: CharacterSkinId = 'horizon_scout',
): CharacterRig {
  const a = getSharedAssets();
  const root = new THREE.Group();
  const isPhantom = isPlayer && skinId === 'apex_phantom';
  const isF1 = isPlayer && skinId === 'f1_racer';
  const isValkyrie = isPlayer && skinId === 'valkyrie_prime';

  const skinMat = isPlayer ? a.skinMats[1] : a.skinMats[(variantIndex * 3 + 1) % a.skinMats.length];
  const hairStyleIdx = isPlayer ? 0 : (variantIndex * 2 + 1) % a.hairGeos.length;
  const hairMat = isPlayer ? a.playerHairMat : a.hairMats[(variantIndex * 5) % a.hairMats.length];
  const jacketMat = isPhantom
    ? a.phantomSuitMat
    : isF1
      ? a.f1SuitRedMat
      : isValkyrie
        ? a.valkyrieSlateMat
        : isPlayer
          ? a.playerJacketMat
          : a.jacketMats[variantIndex % a.jacketMats.length];
  const shirtMat = isPhantom
    ? a.phantomArmorMat
    : isF1
      ? a.f1WhiteMat
      : isValkyrie
        ? a.valkyriePearlMat
        : isPlayer
          ? a.playerShirtMat
          : a.shirtMats[variantIndex % a.shirtMats.length];
  const pantsMat = isPhantom
    ? a.phantomSuitMat
    : isF1
      ? a.f1SuitRedMat
      : isValkyrie
        ? a.valkyrieSlateMat
        : isPlayer
          ? a.playerPantsMat
          : a.pantsMats[(variantIndex * 3) % a.pantsMats.length];
  const packMat = isPlayer ? a.playerPackMat : a.packMats[(variantIndex * 2) % a.packMats.length];
  const packAccentMat = isF1
    ? a.f1WhiteMat
    : isValkyrie
      ? a.valkyrieGoldMat
      : isPlayer
        ? a.packAccentMats[0]
        : a.packAccentMats[variantIndex % a.packAccentMats.length];
  const shoeMat = isPhantom
    ? a.phantomArmorMat
    : isF1
      ? a.f1CarbonMat
      : isValkyrie
        ? a.valkyriePearlMat
        : isPlayer
          ? a.shoeMats[3]
          : a.shoeMats[variantIndex % a.shoeMats.length];
  const shoeTrimMat = isPhantom
    ? a.phantomTrimGoldMat
    : isF1
      ? a.f1WhiteMat
      : isValkyrie
        ? a.valkyrieGoldMat
        : a.soleMat;
  const shoeSoleMat = isPhantom || isF1
    ? a.phantomArmorMat
    : isValkyrie
      ? a.valkyrieSlateMat
      : a.soleMat;
  const kneePadMat = isPhantom
    ? a.phantomTrimGoldMat
    : isF1
      ? a.f1CarbonMat
      : isValkyrie
        ? a.valkyrieGoldMat
        : a.vestMat;
  const irisMat = isPlayer ? a.irisMats[0] : a.irisMats[variantIndex % a.irisMats.length];

  // Ground contact shadow
  const contactShadow = new THREE.Mesh(a.shadowGeo, a.shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Hips Pivot
  const hipsPivot = new THREE.Group();
  hipsPivot.position.y = 0.82;
  root.add(hipsPivot);

  const pelvis = new THREE.Mesh(a.pelvisGeo, pantsMat);
  pelvis.castShadow = isPlayer;
  const belt = new THREE.Mesh(
    a.beltGeo,
    isF1 ? a.f1CarbonMat : isValkyrie ? a.valkyrieGoldMat : a.beltMat,
  );
  belt.position.y = 0.085;
  const buckle = new THREE.Mesh(
    a.buckleGeo,
    isF1 ? a.f1SilverMat : isValkyrie ? a.valkyriePlasmaMat : a.buckleMat,
  );
  buckle.position.set(0, 0.085, 0.138);
  const hipPouch = new THREE.Mesh(a.pouchGeo, isValkyrie ? a.valkyriePearlMat : a.beltMat);
  hipPouch.position.set(0.185, 0.06, -0.02);
  const hipHolster = new THREE.Mesh(a.holsterGeo, isValkyrie ? a.valkyriePearlMat : a.beltMat);
  hipHolster.position.set(-0.182, 0.025, 0.02);
  hipsPivot.add(pelvis, belt, buckle, hipPouch, hipHolster);

  // --- ARTICULATED LEGS (Right = -X, Left = +X in +Z forward space) ---
  const buildLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.105, -0.02, 0);

    const thigh = new THREE.Mesh(a.thighGeo, pantsMat);
    thigh.castShadow = isPlayer;

    const pocket = new THREE.Mesh(
      a.cargoPocketGeo,
      isValkyrie ? a.valkyriePearlMat : pantsMat,
    );
    pocket.position.set(side * 0.09, -0.18, 0.01);

    if (isF1) {
      const thighStripe = new THREE.Mesh(a.f1LegStripeGeo, a.f1WhiteMat);
      thighStripe.position.set(side * 0.082, -0.17, 0.005);
      hipPivot.add(thighStripe);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.36, 0);

    const kneePad = new THREE.Mesh(a.kneePadGeo, kneePadMat);
    kneePad.position.set(0, 0.0, 0.068);
    const kneeStrap = new THREE.Mesh(a.kneeStrapGeo, a.beltMat);
    kneeStrap.position.set(0, 0.0, 0.002);

    const shin = new THREE.Mesh(a.shinGeo, pantsMat);
    shin.castShadow = isPlayer;

    if (isPhantom) {
      const greave = new THREE.Mesh(a.phantomShinGreaveGeo, a.phantomArmorMat);
      kneePivot.add(greave);
    } else if (isF1) {
      const shinStripe = new THREE.Mesh(a.f1LegStripeGeo, a.f1WhiteMat);
      shinStripe.position.set(side * 0.066, -0.17, 0.004);
      kneePivot.add(shinStripe);
    } else if (isValkyrie) {
      const greave = new THREE.Mesh(a.valkyrieGreaveGeo, a.valkyriePearlMat);
      kneePivot.add(greave);
    }

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.36, 0);

    const shoeUpper = new THREE.Mesh(a.shoeUpperGeo, shoeMat);
    const shoeTrim = new THREE.Mesh(a.shoeTrimGeo, shoeTrimMat);
    const shoeToe = new THREE.Mesh(a.shoeToeGeo, shoeSoleMat);
    const shoeSole = new THREE.Mesh(a.shoeSoleGeo, shoeSoleMat);
    shoeUpper.castShadow = isPlayer;
    anklePivot.add(shoeUpper, shoeTrim, shoeToe, shoeSole);

    kneePivot.add(kneePad, kneeStrap, shin, anklePivot);
    hipPivot.add(thigh, pocket, kneePivot);
    hipsPivot.add(hipPivot);
    return { hipPivot, kneePivot, anklePivot };
  };

  const rightLeg = buildLeg(-1);
  const leftLeg = buildLeg(1);

  // --- SPINE & UPPER BODY ---
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.1, 0);
  hipsPivot.add(spinePivot);

  const torso = new THREE.Mesh(a.torsoGeo, jacketMat);
  torso.castShadow = isPlayer;
  torso.receiveShadow = true;
  spinePivot.add(torso);

  if (isPhantom) {
    // Sculpted Carbon-Titanium Chest Armor + Gold Piping + Glowing Arc Core + High Collar + Gold-Trimmed Cape + Twin-Blade Jetpack
    const chestArmor = new THREE.Mesh(a.phantomChestArmorGeo, a.phantomArmorMat);
    chestArmor.position.set(0, 0.255, 0);
    chestArmor.castShadow = true;

    const chestTrim = new THREE.Mesh(a.phantomChestTrimGeo, a.phantomTrimGoldMat);
    chestTrim.position.set(0, 0.255, 0);

    const chestCore = new THREE.Mesh(a.phantomChestCoreGeo, a.phantomNeonCyanMat);
    chestCore.position.set(0, 0.285, 0.168);

    const stealthCollar = new THREE.Mesh(a.phantomCollarGeo, a.phantomArmorMat);
    stealthCollar.position.set(0, 0.46, 0.0);

    const cape = new THREE.Mesh(a.phantomCapeGeo, a.phantomCrimsonMat);
    cape.position.set(0.06, 0.42, -0.155);
    cape.castShadow = true;

    const capeTrim = new THREE.Mesh(a.phantomCapeTrimGeo, a.phantomTrimGoldMat);
    capeTrim.position.set(0.06, 0.42, -0.155);

    const jetpackGroup = new THREE.Group();
    jetpackGroup.position.set(0, 0.27, -0.2);
    const jetBody = new THREE.Mesh(a.phantomJetpackGeo, a.phantomArmorMat);
    jetBody.castShadow = true;
    const jetTrim = new THREE.Mesh(a.phantomJetTrimGeo, a.phantomTrimGoldMat);
    const jetGlow = new THREE.Mesh(a.phantomJetGlowGeo, a.phantomNeonCyanMat);
    jetpackGroup.add(jetBody, jetTrim, jetGlow);

    spinePivot.add(chestArmor, chestTrim, chestCore, stealthCollar, cape, capeTrim, jetpackGroup);
  } else if (isF1) {
    // Grand Prix Formula 1 Driver Suit + Flank Stripes + 6-Point Harness + Silver Cam-Lock + HANS + Aero Rain-Light Pod
    const chestStripes = new THREE.Mesh(a.f1ChestStripeGeo, a.f1WhiteMat);
    chestStripes.position.set(0, 0.23, 0);

    const harness = new THREE.Mesh(a.f1HarnessGeo, a.f1CarbonMat);
    harness.position.set(0, 0.23, 0);

    const camLock = new THREE.Mesh(a.f1HarnessBuckleGeo, a.f1SilverMat);
    camLock.position.set(0, 0.195, 0.168);

    const fiaBadge = new THREE.Mesh(a.phantomChestCoreGeo, a.phantomTrimGoldMat);
    fiaBadge.position.set(0, 0.305, 0.156);

    const hansCollar = new THREE.Mesh(a.f1CollarGeo, a.f1CarbonMat);
    hansCollar.position.set(0, 0.455, 0.01);

    const backPod = new THREE.Mesh(a.f1BackPodGeo, a.f1CarbonMat);
    backPod.position.set(0, 0.27, -0.175);
    backPod.castShadow = true;

    const rainLight = new THREE.Mesh(a.f1RainLightGeo, a.f1RainLightMat);
    rainLight.position.set(0, 0.19, -0.26);

    spinePivot.add(chestStripes, harness, camLock, fiaBadge, hansCollar, backPod, rainLight);
  } else if (isValkyrie) {
    // Solar Valkyrie Pearl Cuirass + Imperial Gold Filigree + Plasma Core + Deployable V-Wing Jetpack
    const cuirass = new THREE.Mesh(a.valkyrieCuirassGeo, a.valkyriePearlMat);
    cuirass.position.set(0, 0.255, 0);
    cuirass.castShadow = true;

    const filigree = new THREE.Mesh(a.valkyrieFiligreeGeo, a.valkyrieGoldMat);
    filigree.position.set(0, 0.255, 0);

    const core = new THREE.Mesh(a.valkyrieCoreGeo, a.valkyriePlasmaMat);
    core.position.set(0, 0.295, 0.168);

    const wingPack = new THREE.Group();
    wingPack.position.set(0, 0.28, -0.195);
    const wingBody = new THREE.Mesh(a.valkyrieWingPackGeo, a.valkyriePearlMat);
    wingBody.castShadow = true;
    const wingTrim = new THREE.Mesh(a.valkyrieWingPackTrimGeo, a.valkyrieGoldMat);
    const wingGlow = new THREE.Mesh(a.valkyrieWingGlowGeo, a.valkyriePlasmaMat);
    wingPack.add(wingBody, wingTrim, wingGlow);

    spinePivot.add(cuirass, filigree, core, wingPack);
  } else {
    // Solid volumetric jacket + front inner shirt insert + sculpted lapels & zipper + folded back hood
    const shirtPlacket = new THREE.Mesh(a.shirtPlacketGeo, shirtMat);
    const lapels = new THREE.Mesh(a.lapelGeo, jacketMat);
    const zipper = new THREE.Mesh(a.zipperGeo, a.buckleMat);
    zipper.position.set(0, 0.14, 0.142);

    const collar = new THREE.Mesh(a.collarGeo, jacketMat);
    collar.position.set(0, 0.455, -0.005);

    const hood = new THREE.Mesh(a.hoodGeo, jacketMat);
    hood.castShadow = isPlayer;

    // Backpack chest straps wrapping over shoulders
    const strapR = new THREE.Mesh(a.strapGeo, a.beltMat);
    strapR.position.set(-0.115, 0.28, 0.115);
    strapR.rotation.x = 0.24;
    const strapL = new THREE.Mesh(a.strapGeo, a.beltMat);
    strapL.position.set(0.115, 0.28, 0.115);
    strapL.rotation.x = 0.24;

    // Tactical Vest & Armored Chest Plate on player + 66% of bots
    if (isPlayer || variantIndex % 3 !== 2) {
      const vest = new THREE.Mesh(a.vestGeo, a.vestMat);
      vest.position.set(0, 0.245, 0.006);
      const plate = new THREE.Mesh(a.chestPlateGeo, a.vestMat);
      plate.position.set(0, 0.26, 0.155);
      spinePivot.add(vest, plate);
    }

    // Stylized Detailed Backpack / Back Bling (-Z back)
    const backpackGroup = new THREE.Group();
    backpackGroup.position.set(0, 0.26, -0.2);
    const backpack = new THREE.Mesh(a.packGeo, packMat);
    backpack.castShadow = isPlayer;
    const packRoll = new THREE.Mesh(a.packRollGeo, packAccentMat);
    const packCore = new THREE.Mesh(a.packCoreGeo, a.packCoreMat);
    packCore.position.set(0, 0.06, -0.116);
    backpackGroup.add(backpack, packRoll, packCore);

    spinePivot.add(shirtPlacket, lapels, zipper, collar, hood, strapR, strapL, backpackGroup);
  }

  // --- HEAD & EXPRESSIVE CARTOON FACE (OR CYBER / F1 / VALKYRIE HELMET) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.47, 0);
  spinePivot.add(headPivot);

  const neck = new THREE.Mesh(
    a.neckGeo,
    isPhantom
      ? a.phantomSuitMat
      : isF1
        ? a.f1CarbonMat
        : isValkyrie
          ? a.valkyrieSlateMat
          : skinMat,
  );
  neck.position.set(0, 0.05, 0);

  if (isPhantom) {
    const helmet = new THREE.Mesh(a.phantomHelmetGeo, a.phantomArmorMat);
    helmet.position.set(0, 0.21, 0.01);
    helmet.castShadow = true;

    const helmCrest = new THREE.Mesh(a.phantomHelmetCrestGeo, a.phantomTrimGoldMat);
    helmCrest.position.set(0, 0.21, 0.01);

    const helmVisor = new THREE.Mesh(a.phantomHelmVisorGeo, a.phantomNeonCyanMat);
    helmVisor.position.set(0, 0.222, 0.018);

    const jawMask = new THREE.Mesh(a.phantomMaskGeo, a.phantomArmorMat);
    jawMask.position.set(0, 0.135, 0.085);

    headPivot.add(neck, helmet, helmCrest, helmVisor, jawMask);
  } else if (isF1) {
    const helmet = new THREE.Mesh(a.f1HelmetGeo, a.f1SuitRedMat);
    helmet.position.set(0, 0.21, 0.01);
    helmet.castShadow = true;

    const helmAero = new THREE.Mesh(a.f1HelmetAeroGeo, a.f1WhiteMat);
    helmAero.position.set(0, 0.21, 0.01);

    const helmVisor = new THREE.Mesh(a.f1HelmetVisorGeo, a.f1GoldVisorMat);
    helmVisor.position.set(0, 0.214, 0.014);

    const visorBrow = new THREE.Mesh(a.f1VisorBrowGeo, a.f1CarbonMat);
    visorBrow.position.set(0, 0.256, 0.014);

    headPivot.add(neck, helmet, helmAero, helmVisor, visorBrow);
  } else if (isValkyrie) {
    const helmet = new THREE.Mesh(a.valkyrieHelmetGeo, a.valkyriePearlMat);
    helmet.position.set(0, 0.21, 0.01);
    helmet.castShadow = true;

    const wingCrest = new THREE.Mesh(a.valkyrieWingCrestGeo, a.valkyrieGoldMat);
    wingCrest.position.set(0, 0.21, 0.01);

    const helmVisor = new THREE.Mesh(a.valkyrieVisorGeo, a.valkyriePlasmaMat);
    helmVisor.position.set(0, 0.218, 0.016);

    headPivot.add(neck, helmet, wingCrest, helmVisor);
  } else {
    const head = new THREE.Mesh(a.headGeo, skinMat);
    head.position.set(0, 0.21, 0.01);
    head.castShadow = true;

    const rightEar = new THREE.Mesh(a.earGeo, skinMat);
    rightEar.position.set(-0.165, 0.2, 0.0);
    const leftEar = new THREE.Mesh(a.earGeo, skinMat);
    leftEar.position.set(0.165, 0.2, 0.0);
    const rightEarIn = new THREE.Mesh(a.earInnerGeo, a.cheekMat);
    rightEarIn.position.set(-0.17, 0.2, 0.008);
    const leftEarIn = new THREE.Mesh(a.earInnerGeo, a.cheekMat);
    leftEarIn.position.set(0.17, 0.2, 0.008);

    // Expressive Eyes (Sclera + Dark Limbal Ring + Iris + Pupil + Specular Catchlight + Tilted Upper Lash)
    const buildEye = (side: -1 | 1) => {
      const ex = side * 0.06;
      const ey = 0.226;
      const eye = new THREE.Mesh(a.eyeWhiteGeo, a.eyeWhiteMat);
      eye.position.set(ex, ey, 0.165);

      const limbal = new THREE.Mesh(a.eyeLimbalGeo, a.pupilMat);
      limbal.position.set(ex * 0.96, ey, 0.175);

      const iris = new THREE.Mesh(a.eyeIrisGeo, irisMat);
      iris.position.set(ex * 0.96, ey, 0.178);

      const pupil = new THREE.Mesh(a.eyePupilGeo, a.pupilMat);
      pupil.position.set(ex * 0.96, ey, 0.186);

      const catchlight = new THREE.Mesh(a.eyeCatchGeo, a.eyeWhiteMat);
      catchlight.position.set(ex * 0.96 - 0.008, ey + 0.009, 0.192);

      const lash = new THREE.Mesh(a.eyeLashGeo, a.pupilMat);
      lash.position.set(ex, ey + 0.009, 0.181);
      lash.rotation.x = 0.32;

      const cheek = new THREE.Mesh(a.cheekGeo, a.cheekMat);
      cheek.position.set(side * 0.095, 0.176, 0.145);

      headPivot.add(eye, limbal, iris, pupil, catchlight, lash, cheek);
    };
    buildEye(-1);
    buildEye(1);

    const browR = new THREE.Mesh(a.browGeo, hairMat);
    browR.position.set(-0.06, 0.275, 0.168);
    browR.rotation.z = -0.14;
    const browL = new THREE.Mesh(a.browGeo, hairMat);
    browL.position.set(0.06, 0.275, 0.168);
    browL.rotation.z = 0.14;

    const nose = new THREE.Mesh(a.noseGeo, skinMat);
    nose.position.set(0, 0.194, 0.186);

    const mouth = new THREE.Mesh(a.mouthGeo, a.mouthMat);
    mouth.position.set(0, 0.151, 0.159);
    mouth.rotation.z = 0.05;

    // Hairstyle / Helmet
    const hair = new THREE.Mesh(a.hairGeos[hairStyleIdx], hairMat);
    hair.position.set(0, 0.21, 0.01);
    hair.castShadow = isPlayer;

    // Style-specific eyewear & Tactical Comm Headset on Player and select bots
    if (hairStyleIdx === 3 || hairStyleIdx === 5 || hairStyleIdx === 7) {
      const visor = new THREE.Mesh(a.visorGeo, a.visorMat);
      visor.position.set(0, 0.228, 0.014);
      headPivot.add(visor);
    } else if (hairStyleIdx === 4) {
      const goggles = new THREE.Mesh(a.gogglesGeo, a.visorMat);
      goggles.position.set(0, 0.295, 0.168);
      goggles.rotation.x = -0.25;
      headPivot.add(goggles);
    }
    if (isPlayer || hairStyleIdx === 0 || hairStyleIdx === 6) {
      const headset = new THREE.Mesh(a.headsetGeo, a.vestMat);
      headset.position.set(-0.172, 0.205, 0.008);
      headPivot.add(headset);
    }

    headPivot.add(neck, head, rightEar, leftEar, rightEarIn, leftEarIn, browR, browL, nose, mouth, hair);
  }

  // --- ARTICULATED ARMS (True Anatomical Right = -X, Left = +X, 'YXZ' Euler for clean inward reach!) ---
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.rotation.order = 'YXZ';
    shoulderPivot.position.set(side * 0.258, 0.39, 0);

    const upperArm = new THREE.Mesh(a.upperArmGeo, jacketMat);
    upperArm.castShadow = isPlayer;

    if (isPhantom) {
      const pauldron = new THREE.Mesh(a.phantomPauldronGeo, a.phantomArmorMat);
      pauldron.position.set(side * 0.032, 0.018, 0);
      if (side === -1) pauldron.scale.x = -1;
      const pauldronTrim = new THREE.Mesh(a.phantomPauldronTrimGeo, a.phantomTrimGoldMat);
      pauldronTrim.position.set(side * 0.035, 0.072, 0);
      if (side === -1) pauldronTrim.scale.x = -1;
      const shoulderLight = new THREE.Mesh(a.shoulderEmblemGeo, a.phantomNeonCyanMat);
      shoulderLight.position.set(side * 0.088, -0.02, 0);
      shoulderPivot.add(pauldron, pauldronTrim, shoulderLight);
    } else if (isF1) {
      const pauldron = new THREE.Mesh(a.f1PauldronGeo, a.f1CarbonMat);
      pauldron.position.set(side * 0.025, 0.015, 0);
      if (side === -1) pauldron.scale.x = -1;
      const shoulderStripe = new THREE.Mesh(a.shoulderEmblemGeo, a.f1WhiteMat);
      shoulderStripe.position.set(side * 0.072, -0.085, 0);
      shoulderPivot.add(pauldron, shoulderStripe);
    } else if (isValkyrie) {
      const pauldron = new THREE.Mesh(a.valkyriePauldronGeo, a.valkyriePearlMat);
      pauldron.position.set(side * 0.034, 0.02, 0);
      if (side === -1) pauldron.scale.x = -1;
      const shoulderTrim = new THREE.Mesh(a.shoulderEmblemGeo, a.valkyrieGoldMat);
      shoulderTrim.position.set(side * 0.085, -0.04, 0);
      shoulderPivot.add(pauldron, shoulderTrim);
    } else {
      const shoulderPad = new THREE.Mesh(a.shoulderPadGeo, jacketMat);
      const shoulderEmblem = new THREE.Mesh(a.shoulderEmblemGeo, packAccentMat);
      shoulderEmblem.position.set(side * 0.072, -0.095, 0.0);
      shoulderPivot.add(shoulderPad, shoulderEmblem);
    }

    const cuff = new THREE.Mesh(
      a.cuffGeo,
      isPhantom
        ? a.phantomTrimGoldMat
        : isF1
          ? a.f1WhiteMat
          : isValkyrie
            ? a.valkyrieGoldMat
            : a.vestMat,
    );
    cuff.position.set(0, -0.265, 0);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.28, 0);

    const elbowPad = new THREE.Mesh(
      a.elbowPadGeo,
      isPhantom || isF1
        ? a.f1CarbonMat
        : isValkyrie
          ? a.valkyrieGoldMat
          : a.vestMat,
    );
    elbowPad.position.set(0, 0.0, -0.052);

    const forearm = new THREE.Mesh(
      a.forearmGeo,
      isPhantom
        ? a.phantomSuitMat
        : isF1
          ? a.f1SuitRedMat
          : isValkyrie
            ? a.valkyriePearlMat
            : skinMat,
    );
    forearm.castShadow = isPlayer;

    if (isPhantom) {
      const gauntlet = new THREE.Mesh(a.phantomGauntletGeo, a.phantomArmorMat);
      gauntlet.position.set(0, -0.145, 0);
      elbowPivot.add(gauntlet);
    } else if (isValkyrie) {
      const gauntlet = new THREE.Mesh(a.phantomGauntletGeo, a.valkyrieGoldMat);
      gauntlet.position.set(0, -0.145, 0);
      elbowPivot.add(gauntlet);
    }

    // Tactical wrist bracer + glowing Holo-Comm display on left arm
    if (side === 1) {
      const bracer = new THREE.Mesh(
        a.bracerGeo,
        isPhantom || isF1
          ? a.f1CarbonMat
          : isValkyrie
            ? a.valkyriePearlMat
            : a.vestMat,
      );
      bracer.position.set(0, -0.15, 0);
      const wristScreen = new THREE.Mesh(
        a.wristScreenGeo,
        isPhantom
          ? a.phantomNeonCyanMat
          : isF1
            ? a.phantomTrimGoldMat
            : isValkyrie
              ? a.valkyriePlasmaMat
              : a.packCoreMat,
      );
      wristScreen.position.set(0.044, -0.15, 0.014);
      elbowPivot.add(bracer, wristScreen);
    }

    const hand = new THREE.Mesh(
      side === -1 ? a.rightGloveGeo : a.leftGloveGeo,
      isPhantom
        ? a.phantomArmorMat
        : isF1
          ? a.f1CarbonMat
          : isValkyrie
            ? a.valkyrieSlateMat
            : a.gloveMat,
    );
    hand.position.set(0, -0.26, 0.012);

    elbowPivot.add(elbowPad, forearm, hand);
    shoulderPivot.add(upperArm, cuff, elbowPivot);
    spinePivot.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  };

  const rightArm = buildArm(-1); // Anatomical Right (-X, right-shoulder camera side!)
  const leftArm = buildArm(1);   // Anatomical Left (+X)

  // --- DETAILED WEAPON & 3D MUZZLE FLASH MOUNTED IN RIGHT GLOVE ---
  const weaponGroup = new THREE.Group();
  weaponGroup.rotation.order = 'YXZ';
  weaponGroup.position.set(0.012, -0.255, 0.032);

  const gunStockMesh = new THREE.Mesh(a.gunStockGeo, a.gunDarkMat);
  gunStockMesh.position.set(0, 0.025, -0.17);

  const gunReceiver = new THREE.Mesh(a.gunReceiverGeo, a.gunBodyMat);
  gunReceiver.position.set(0, 0.04, 0.07);

  const weaponBarrelMesh = new THREE.Mesh(a.gunBarrelGeo, a.weaponAccentMats.cyclone_ar);
  weaponBarrelMesh.position.set(0, 0.045, 0.36);

  const gunMag = new THREE.Mesh(a.gunMagGeo, a.gunMetalMat);
  gunMag.position.set(0, -0.055, 0.1);

  const gunScope = new THREE.Mesh(a.gunScopeGeo, a.gunDarkMat);
  gunScope.position.set(0, 0.105, 0.07);

  const weaponPumpMesh = new THREE.Mesh(a.gunPumpGeo, a.gunDarkMat);
  weaponPumpMesh.position.set(0, 0.025, 0.14);
  weaponPumpMesh.visible = false;

  const weaponSniperOpticMesh = new THREE.Mesh(a.gunSniperOpticGeo, a.gunMetalMat);
  weaponSniperOpticMesh.position.set(0, 0.105, 0.09);
  weaponSniperOpticMesh.visible = false;

  const muzzleFlashMesh = new THREE.Mesh(a.muzzleFlashGeo, a.muzzleFlashMat);
  muzzleFlashMesh.position.set(0, 0.048, 0.62);
  muzzleFlashMesh.visible = false;

  weaponGroup.add(
    gunStockMesh,
    gunReceiver,
    weaponBarrelMesh,
    gunMag,
    gunScope,
    weaponPumpMesh,
    weaponSniperOpticMesh,
    muzzleFlashMesh,
  );
  rightArm.elbowPivot.add(weaponGroup);

  return {
    root,
    hipsPivot,
    spinePivot,
    headPivot,
    leftHipPivot: leftLeg.hipPivot,
    leftKneePivot: leftLeg.kneePivot,
    leftAnklePivot: leftLeg.anklePivot,
    rightHipPivot: rightLeg.hipPivot,
    rightKneePivot: rightLeg.kneePivot,
    rightAnklePivot: rightLeg.anklePivot,
    leftShoulderPivot: leftArm.shoulderPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightShoulderPivot: rightArm.shoulderPivot,
    rightElbowPivot: rightArm.elbowPivot,
    weaponGroup,
    weaponBarrelMesh,
    weaponStockMesh: gunStockMesh,
    weaponPumpMesh,
    weaponSniperOpticMesh,
    muzzleFlashMesh,
    contactShadow,
    crouchBlend: 0,
    aimBlend: 0,
    airBlend: 0,
    runBlend: 0,
    landBounce: 0,
    wasGrounded: true,
    muzzleFlashTimer: 0,
    muzzleRoll: 0,
  };
}

export function triggerRigMuzzleFlash(rig: CharacterRig) {
  rig.muzzleFlashTimer = 0.065;
  rig.muzzleRoll = Math.random() * Math.PI * 2;
}

export function setRigWeaponVisual(rig: CharacterRig, weaponId: WeaponId) {
  const a = getSharedAssets();
  rig.weaponBarrelMesh.material = a.weaponAccentMats[weaponId];

  if (weaponId === 'pulse_pistol') {
    rig.weaponStockMesh.visible = false;
    rig.weaponPumpMesh.visible = false;
    rig.weaponSniperOpticMesh.visible = false;
    rig.weaponBarrelMesh.scale.set(0.95, 0.95, 0.42);
    rig.weaponBarrelMesh.position.z = 0.24;
    rig.muzzleFlashMesh.position.z = 0.38;
  } else if (weaponId === 'thunder_shotgun') {
    rig.weaponStockMesh.visible = true;
    rig.weaponPumpMesh.visible = true;
    rig.weaponSniperOpticMesh.visible = false;
    rig.weaponBarrelMesh.scale.set(1.38, 1.38, 0.94);
    rig.weaponBarrelMesh.position.z = 0.35;
    rig.muzzleFlashMesh.position.z = 0.6;
  } else if (weaponId === 'tactical_shotgun') {
    rig.weaponStockMesh.visible = true;
    rig.weaponPumpMesh.visible = true;
    rig.weaponSniperOpticMesh.visible = false;
    rig.weaponBarrelMesh.scale.set(1.26, 1.26, 0.88);
    rig.weaponBarrelMesh.position.z = 0.34;
    rig.muzzleFlashMesh.position.z = 0.58;
  } else if (weaponId === 'bolt_carbine') {
    rig.weaponStockMesh.visible = true;
    rig.weaponPumpMesh.visible = false;
    rig.weaponSniperOpticMesh.visible = true;
    rig.weaponBarrelMesh.scale.set(0.88, 0.88, 1.52);
    rig.weaponBarrelMesh.position.z = 0.49;
    rig.muzzleFlashMesh.position.z = 0.84;
  } else {
    rig.weaponStockMesh.visible = true;
    rig.weaponPumpMesh.visible = false;
    rig.weaponSniperOpticMesh.visible = false;
    rig.weaponBarrelMesh.scale.set(1.0, 1.0, 1.0);
    rig.weaponBarrelMesh.position.z = 0.36;
    rig.muzzleFlashMesh.position.z = 0.62;
  }
}

export function animateCharacterRig(
  rig: CharacterRig,
  state: CharacterAnimState,
  dt: number,
  elapsedTime: number,
  phaseOffset: number,
) {
  // Muzzle flash timer + flicker
  if (rig.muzzleFlashTimer > 0) {
    rig.muzzleFlashTimer = Math.max(0, rig.muzzleFlashTimer - dt);
    const active = rig.muzzleFlashTimer > 0;
    rig.muzzleFlashMesh.visible = active;
    if (active) {
      const f = rig.muzzleFlashTimer / 0.065;
      rig.muzzleFlashMesh.rotation.z = rig.muzzleRoll;
      rig.muzzleFlashMesh.scale.set(0.75 + f * 0.75, 0.75 + f * 0.75, 0.8 + f * 0.9);
    }
  } else if (rig.muzzleFlashMesh.visible) {
    rig.muzzleFlashMesh.visible = false;
  }

  // Landing compression bounce
  if (state.isGrounded && !rig.wasGrounded) {
    rig.landBounce = 0.14;
  }
  rig.wasGrounded = state.isGrounded;
  rig.landBounce = THREE.MathUtils.damp(rig.landBounce, 0, 12, dt);

  // Smooth animation blends
  rig.crouchBlend = THREE.MathUtils.damp(rig.crouchBlend, state.isCrouching ? 1 : 0, 15, dt);
  rig.aimBlend = THREE.MathUtils.damp(rig.aimBlend, state.isAiming ? 1 : 0, 18, dt);
  rig.airBlend = THREE.MathUtils.damp(rig.airBlend, state.isGrounded ? 0 : 1, 15, dt);
  const targetRun = state.horizSpeed > 0.25 ? Math.min(1, Math.max(0.45, state.horizSpeed / 6.8)) : 0;
  rig.runBlend = THREE.MathUtils.damp(rig.runBlend, targetRun, 16, dt);

  const crouch = rig.crouchBlend;
  const aim = rig.aimBlend;
  const air = rig.airBlend;
  const move = rig.runBlend;
  const idle = 1 - move;
  const sprintFactor = state.isSprinting && move > 0.35 ? 1 : 0;

  // Stride cycle speed
  const freq = state.isSprinting ? 13.5 : 9.8;
  const cycle = elapsedTime * freq + phaseOffset;
  const sinC = Math.sin(cycle);
  const cosC = Math.cos(cycle);

  // Subtle lively idle weight-shift & look-around when standing still
  const idleShift = Math.sin(elapsedTime * 1.45 + phaseOffset) * idle * (1 - aim);
  const idleBreath = Math.sin(elapsedTime * 2.6 + phaseOffset) * 0.015 * idle;

  // 1. HIPS (energetic bob + pelvic counter-twist + crouch)
  const runBob = Math.abs(sinC) * 0.085 * move * (1 - air);
  rig.hipsPivot.position.y =
    0.82 - crouch * 0.26 - rig.landBounce + runBob + idleBreath;
  rig.hipsPivot.rotation.y = sinC * 0.11 * move * (1 - aim * 0.65) + idleShift * 0.06;

  // 2. SPINE & HEAD (athletic lean + recoil punch + aim tracking + subtle idle look)
  const recoilKick = state.recoil;
  const targetSpinePitch =
    crouch * 0.34 + sprintFactor * 0.2 * move + aim * 0.08 - recoilKick * 0.08;
  rig.spinePivot.rotation.x = THREE.MathUtils.damp(rig.spinePivot.rotation.x, targetSpinePitch, 16, dt);
  rig.spinePivot.rotation.y = THREE.MathUtils.damp(
    rig.spinePivot.rotation.y,
    aim * 0.18 + sinC * -0.07 * move * (1 - aim),
    15,
    dt,
  );
  rig.headPivot.rotation.x = THREE.MathUtils.damp(
    rig.headPivot.rotation.x,
    -targetSpinePitch * 0.65 + state.aimPitch * aim * 0.45,
    15,
    dt,
  );
  rig.headPivot.rotation.y = THREE.MathUtils.damp(
    rig.headPivot.rotation.y,
    aim * -0.16 + Math.sin(elapsedTime * 0.85 + phaseOffset) * 0.14 * idle * (1 - aim),
    8,
    dt,
  );

  // 3. ARTICULATED LEGS (Bold Stride + Deep Knee Bend + Ankle Push-Off)
  const strideAmp = (0.78 + sprintFactor * 0.28) * move;
  const walkLeftHip = sinC * strideAmp;
  const walkRightHip = -sinC * strideAmp;

  const kneeAmp = (1.1 + sprintFactor * 0.32) * move;
  const walkLeftKnee = Math.max(0, -cosC) * kneeAmp;
  const walkRightKnee = Math.max(0, cosC) * kneeAmp;

  const ankleAmp = (0.36 + sprintFactor * 0.12) * move;
  const walkLeftAnkle = cosC * ankleAmp;
  const walkRightAnkle = -cosC * ankleAmp;

  const crouchHip = -0.68 * crouch;
  const crouchKnee = 1.24 * crouch;
  const crouchAnkle = -0.52 * crouch;

  const airLeftHip = -0.48 * air;
  const airLeftKnee = 0.88 * air;
  const airRightHip = 0.26 * air;
  const airRightKnee = 0.38 * air;

  rig.leftHipPivot.rotation.x = (walkLeftHip + crouchHip) * (1 - air) + airLeftHip;
  rig.leftKneePivot.rotation.x = (walkLeftKnee + crouchKnee) * (1 - air) + airLeftKnee;
  rig.leftAnklePivot.rotation.x = (walkLeftAnkle + crouchAnkle) * (1 - air) + 0.25 * air;

  rig.rightHipPivot.rotation.x = (walkRightHip + crouchHip) * (1 - air) + airRightHip;
  rig.rightKneePivot.rotation.x = (walkRightKnee + crouchKnee) * (1 - air) + airRightKnee;
  rig.rightAnklePivot.rotation.x = (walkRightAnkle + crouchAnkle) * (1 - air) - 0.15 * air;

  // 4. ARTICULATED ARMS ('YXZ' Euler -> ry swings raised arms cleanly inward toward weapon!)
  const muzzleLift = recoilKick * 0.24;
  const shoulderPunch = recoilKick * 0.18;

  // Right arm (x = -0.258): ry > 0 swings inward toward chest center!
  const idleRightShX = -0.58 - shoulderPunch * 0.6;
  const aimRightShX = -1.22 - state.aimPitch * aim * 0.45 - shoulderPunch;
  const rightAimFactor = Math.max(aim, 0.52);
  rig.rightShoulderPivot.rotation.x = THREE.MathUtils.lerp(idleRightShX, aimRightShX, rightAimFactor);
  rig.rightShoulderPivot.rotation.y = THREE.MathUtils.lerp(0.08, 0.22, aim);
  rig.rightShoulderPivot.rotation.z = 0.06;

  const idleRightElbX = -0.54;
  const aimRightElbX = -0.32 - recoilKick * 0.12;
  rig.rightElbowPivot.rotation.x = THREE.MathUtils.lerp(idleRightElbX, aimRightElbX, rightAimFactor);

  // Align gun barrel dead-ahead (+Z) & apply realistic recoil kickback
  rig.weaponGroup.position.set(
    0.012,
    -0.255 + recoilKick * 0.015,
    0.032 - recoilKick * 0.035,
  );
  rig.weaponGroup.rotation.x = THREE.MathUtils.lerp(1.18, 1.5, rightAimFactor) - muzzleLift;
  rig.weaponGroup.rotation.y = THREE.MathUtils.lerp(-0.08, -0.22, aim);

  // Left arm (x = +0.258): swings energetically when running, OR reaches across chest (ry < 0) to hold rifle forend!
  const swingLeftShX = sinC * -0.68 * move - 0.16 * idle - 0.45 * air;
  const swingLeftElbX = -0.52 - Math.abs(sinC) * 0.4 * move;

  const aimLeftShX = -1.16 - state.aimPitch * aim * 0.4 - shoulderPunch * 0.7;
  const aimLeftShY = -0.52; // Swings inward (-X) from +0.258 across to the rifle foregrip!
  const aimLeftElbX = -0.48 - recoilKick * 0.08;

  rig.leftShoulderPivot.rotation.x = THREE.MathUtils.lerp(swingLeftShX, aimLeftShX, aim);
  rig.leftShoulderPivot.rotation.y = THREE.MathUtils.lerp(-0.04, aimLeftShY, aim);
  rig.leftShoulderPivot.rotation.z = THREE.MathUtils.lerp(-0.1, 0.08, aim);
  rig.leftElbowPivot.rotation.x = THREE.MathUtils.lerp(swingLeftElbX, aimLeftElbX, aim);
}

export function disposeSharedCharacterAssets() {
  if (!cachedAssets) return;
  const a = cachedAssets;
  a.pelvisGeo.dispose();
  a.beltGeo.dispose();
  a.buckleGeo.dispose();
  a.pouchGeo.dispose();
  a.holsterGeo.dispose();
  a.torsoGeo.dispose();
  a.shirtPlacketGeo.dispose();
  a.lapelGeo.dispose();
  a.zipperGeo.dispose();
  a.collarGeo.dispose();
  a.hoodGeo.dispose();
  a.vestGeo.dispose();
  a.chestPlateGeo.dispose();
  a.strapGeo.dispose();
  a.packGeo.dispose();
  a.packRollGeo.dispose();
  a.packCoreGeo.dispose();
  a.neckGeo.dispose();
  a.headGeo.dispose();
  a.noseGeo.dispose();
  a.cheekGeo.dispose();
  a.eyeWhiteGeo.dispose();
  a.eyeLimbalGeo.dispose();
  a.eyeIrisGeo.dispose();
  a.eyePupilGeo.dispose();
  a.eyeCatchGeo.dispose();
  a.eyeLashGeo.dispose();
  a.browGeo.dispose();
  a.mouthGeo.dispose();
  a.earGeo.dispose();
  a.earInnerGeo.dispose();
  a.headsetGeo.dispose();
  a.hairGeos.forEach((g) => g.dispose());
  a.visorGeo.dispose();
  a.gogglesGeo.dispose();
  a.shoulderPadGeo.dispose();
  a.shoulderEmblemGeo.dispose();
  a.upperArmGeo.dispose();
  a.cuffGeo.dispose();
  a.elbowPadGeo.dispose();
  a.forearmGeo.dispose();
  a.bracerGeo.dispose();
  a.wristScreenGeo.dispose();
  a.rightGloveGeo.dispose();
  a.leftGloveGeo.dispose();
  a.thighGeo.dispose();
  a.cargoPocketGeo.dispose();
  a.kneePadGeo.dispose();
  a.kneeStrapGeo.dispose();
  a.shinGeo.dispose();
  a.shoeUpperGeo.dispose();
  a.shoeTrimGeo.dispose();
  a.shoeToeGeo.dispose();
  a.shoeSoleGeo.dispose();
  a.gunStockGeo.dispose();
  a.gunReceiverGeo.dispose();
  a.gunBarrelGeo.dispose();
  a.gunMagGeo.dispose();
  a.gunScopeGeo.dispose();
  a.gunPumpGeo.dispose();
  a.gunSniperOpticGeo.dispose();
  a.muzzleFlashGeo.dispose();
  a.shadowGeo.dispose();

  a.fabricTex.dispose();
  a.denimTex.dispose();

  a.skinMats.forEach((m) => m.dispose());
  a.cheekMat.dispose();
  a.hairMats.forEach((m) => m.dispose());
  a.shirtMats.forEach((m) => m.dispose());
  a.jacketMats.forEach((m) => m.dispose());
  a.pantsMats.forEach((m) => m.dispose());
  a.packMats.forEach((m) => m.dispose());
  a.packAccentMats.forEach((m) => m.dispose());
  a.shoeMats.forEach((m) => m.dispose());
  a.irisMats.forEach((m) => m.dispose());
  a.vestMat.dispose();
  a.gloveMat.dispose();
  a.visorMat.dispose();
  a.packCoreMat.dispose();
  a.soleMat.dispose();
  a.beltMat.dispose();
  a.buckleMat.dispose();
  a.eyeWhiteMat.dispose();
  a.pupilMat.dispose();
  a.mouthMat.dispose();
  a.gunBodyMat.dispose();
  a.gunDarkMat.dispose();
  a.gunMetalMat.dispose();
  a.muzzleFlashMat.dispose();
  a.shadowMat.dispose();
  a.playerJacketMat.dispose();
  a.playerShirtMat.dispose();
  a.playerPantsMat.dispose();
  a.playerHairMat.dispose();
  a.playerPackMat.dispose();
  a.phantomHelmetGeo.dispose();
  a.phantomHelmetCrestGeo.dispose();
  a.phantomHelmVisorGeo.dispose();
  a.phantomMaskGeo.dispose();
  a.phantomChestArmorGeo.dispose();
  a.phantomChestTrimGeo.dispose();
  a.phantomChestCoreGeo.dispose();
  a.phantomCollarGeo.dispose();
  a.phantomCapeGeo.dispose();
  a.phantomCapeTrimGeo.dispose();
  a.phantomJetpackGeo.dispose();
  a.phantomJetTrimGeo.dispose();
  a.phantomJetGlowGeo.dispose();
  a.phantomPauldronGeo.dispose();
  a.phantomPauldronTrimGeo.dispose();
  a.phantomGauntletGeo.dispose();
  a.phantomShinGreaveGeo.dispose();
  a.phantomArmorMat.dispose();
  a.phantomSuitMat.dispose();
  a.phantomTrimGoldMat.dispose();
  a.phantomNeonCyanMat.dispose();
  a.phantomCrimsonMat.dispose();
  a.f1HelmetGeo.dispose();
  a.f1HelmetVisorGeo.dispose();
  a.f1VisorBrowGeo.dispose();
  a.f1HelmetAeroGeo.dispose();
  a.f1CollarGeo.dispose();
  a.f1ChestStripeGeo.dispose();
  a.f1HarnessGeo.dispose();
  a.f1HarnessBuckleGeo.dispose();
  a.f1BackPodGeo.dispose();
  a.f1RainLightGeo.dispose();
  a.f1PauldronGeo.dispose();
  a.f1LegStripeGeo.dispose();
  a.f1SuitRedMat.dispose();
  a.f1CarbonMat.dispose();
  a.f1WhiteMat.dispose();
  a.f1GoldVisorMat.dispose();
  a.f1RainLightMat.dispose();
  a.f1SilverMat.dispose();
  a.valkyrieHelmetGeo.dispose();
  a.valkyrieWingCrestGeo.dispose();
  a.valkyrieVisorGeo.dispose();
  a.valkyrieCuirassGeo.dispose();
  a.valkyrieFiligreeGeo.dispose();
  a.valkyrieCoreGeo.dispose();
  a.valkyrieWingPackGeo.dispose();
  a.valkyrieWingPackTrimGeo.dispose();
  a.valkyrieWingGlowGeo.dispose();
  a.valkyriePauldronGeo.dispose();
  a.valkyrieGreaveGeo.dispose();
  a.valkyriePearlMat.dispose();
  a.valkyrieSlateMat.dispose();
  a.valkyrieGoldMat.dispose();
  a.valkyriePlasmaMat.dispose();
  Object.values(a.weaponAccentMats).forEach((m) => m.dispose());
  cachedAssets = null;
}
