import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// ============================================================================
// Configuration: Palettes & Sculptural 3D Flower Species
// ============================================================================
const THEMES = {
  crystal: {
    label: "Cristal Iridiscente",
    bg: 0x030712,
    fog: 0x040b18,
    petalBase: 0x0ea5e9,
    petalTip: 0xd8ffff,
    petalSheen: 0x67e8f9,
    petalEmissive: 0x0c4a6e,
    coreColor: 0xfff3a8,
    stamenTip: 0xffe478,
    stemColor: 0x0e5e6f,
    leafBase: 0x073b4c,
    leafTip: 0x2dd4bf,
    keyLight: 0x7dd3fc,
    rimLight: 0x22d3ee,
    fillLight: 0xa78bfa,
    coreLight: 0x67e8f9,
    particleColors: [0x67e8f9, 0xd8ffff, 0xfef08a],
    rippleColor: 0x38bdf8,
  },
  sakura: {
    label: "Sakura Vidrio",
    bg: 0x09030e,
    fog: 0x12061a,
    petalBase: 0xdb2777,
    petalTip: 0xffe4f3,
    petalSheen: 0xf9a8d4,
    petalEmissive: 0x5c1138,
    coreColor: 0xffe599,
    stamenTip: 0xffc875,
    stemColor: 0x581c4b,
    leafBase: 0x2d1638,
    leafTip: 0x9d4edd,
    keyLight: 0xf9a8d4,
    rimLight: 0xf472b6,
    fillLight: 0xc084fc,
    coreLight: 0xff85c8,
    particleColors: [0xf9a8d4, 0xffe4f3, 0xfde68a],
    rippleColor: 0xf472b6,
  },
  amethyst: {
    label: "Orquídea Amatista",
    bg: 0x050311,
    fog: 0x0b0622,
    petalBase: 0x6d28d9,
    petalTip: 0xefe2ff,
    petalSheen: 0x67e8f9,
    petalEmissive: 0x2e1065,
    coreColor: 0xa5f3fc,
    stamenTip: 0x67e8f9,
    stemColor: 0x3b1c7a,
    leafBase: 0x1e1348,
    leafTip: 0x38bdf8,
    keyLight: 0xd8b4fe,
    rimLight: 0x38bdf8,
    fillLight: 0xa855f7,
    coreLight: 0xc084fc,
    particleColors: [0xc084fc, 0x67e8f9, 0xf5f3ff],
    rippleColor: 0xa855f7,
  },
  gold: {
    label: "Loto Dorado",
    bg: 0x090603,
    fog: 0x140d06,
    petalBase: 0xd97706,
    petalTip: 0xfff8d6,
    petalSheen: 0xfde68a,
    petalEmissive: 0x451a03,
    coreColor: 0xffffff,
    stamenTip: 0xfef08a,
    stemColor: 0x5c3a14,
    leafBase: 0x2c2410,
    leafTip: 0xb48a28,
    keyLight: 0xfde68a,
    rimLight: 0xf59e0b,
    fillLight: 0xfb923c,
    coreLight: 0xfcd34d,
    particleColors: [0xfcd34d, 0xfffbeb, 0xfb923c],
    rippleColor: 0xf59e0b,
  },
};

const FLOWER_STYLES = {
  lotus: {
    title: "Loto Cristal",
    eyebrow: "Escultura Botánica · 3D",
  },
  lily: {
    title: "Lirio Estelar",
    eyebrow: "Arquitectura Floral · 3D",
  },
  rose: {
    title: "Rosa Escultural",
    eyebrow: "Geometría Áurea · 3D",
  },
};

// ============================================================================
// DOM References
// ============================================================================
const container = document.getElementById("webgl-container");
const loader = document.getElementById("loader");
const loaderText = loader?.querySelector(".loader__text");
const captionTitle = document.getElementById("caption-title");
const captionEyebrow = document.getElementById("caption-eyebrow");
const hintPill = document.getElementById("hint-pill");
const styleButtons = document.querySelectorAll("[data-style-btn]");
const themeButtons = document.querySelectorAll("[data-theme-btn]");
const orbitBtn = document.getElementById("btn-orbit");
const replayBtn = document.getElementById("btn-replay");
const zenBtn = document.getElementById("btn-zen");
const zenRestoreBtn = document.getElementById("btn-zen-restore");

let currentStyle = "lotus";
let currentThemeKey = "crystal";
let autoRotate = true;

// ============================================================================
// Scene, Camera, Renderer & Post-Processing
// ============================================================================
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
} catch (err) {
  if (loader && loaderText) {
    loader.classList.add("is-error");
    loaderText.textContent = "Tu navegador no pudo inicializar WebGL para la escena 3D.";
  }
  throw err;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(THEMES[currentThemeKey].bg);
scene.fog = new THREE.FogExp2(THEMES[currentThemeKey].fog, 0.052);

// Procedural Studio Reflection Map (gives modern glass/iridescent highlights)
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTexture;
scene.environmentIntensity = 0.62;
pmremGenerator.dispose();

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  80
);
camera.position.set(0.3, 3.0, 8.8);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.target.set(0, 1.35, 0);
controls.minDistance = 4.2;
controls.maxDistance = 15.5;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI * 0.51;
controls.autoRotate = autoRotate;
controls.autoRotateSpeed = 0.65;
controls.enablePan = false;

// Post-Processing Composer with Cinematic Bloom
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.52,
  0.68,
  0.62
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

// ============================================================================
// Studio Lighting Rig
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x050814, 0.55);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(THEMES.crystal.keyLight, 2.2);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(THEMES.crystal.rimLight, 2.6);
rimLight.position.set(-5.5, 5.5, -6.5);
scene.add(rimLight);

const fillLight = new THREE.PointLight(THEMES.crystal.fillLight, 3.8, 18, 1.5);
fillLight.position.set(-4.5, 2.2, 4.5);
scene.add(fillLight);

const coreLight = new THREE.PointLight(THEMES.crystal.coreLight, 5.5, 14, 1.4);
coreLight.position.set(0, 2.4, 0.3);
scene.add(coreLight);

// ============================================================================
// Procedural Textures (Soft Bokeh Glow & Floor Radial Fade)
// ============================================================================
function createGlowSpriteTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.22, "rgba(255, 255, 255, 0.78)");
  grad.addColorStop(0.55, "rgba(255, 255, 255, 0.16)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorAlphaTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, size * 0.05, half, half, half);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.58, "rgba(255, 255, 255, 0.65)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

const glowTexture = createGlowSpriteTexture();
const floorAlphaTexture = createFloorAlphaTexture();

// ============================================================================
// Obsidian Mirror Pond & Animated Ripples
// ============================================================================
const FLOOR_Y = -1.35;

const floorGeo = new THREE.CircleGeometry(11.5, 72);
floorGeo.rotateX(-Math.PI / 2);
const floorMat = new THREE.MeshPhysicalMaterial({
  color: 0x050914,
  roughness: 0.14,
  metalness: 0.78,
  clearcoat: 1.0,
  clearcoatRoughness: 0.1,
  transparent: true,
  alphaMap: floorAlphaTexture,
  opacity: 0.9,
});
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.position.y = FLOOR_Y;
scene.add(floorMesh);

// Subtle glowing pond aura right under the stems
const pondGlowGeo = new THREE.PlaneGeometry(6.8, 6.8);
pondGlowGeo.rotateX(-Math.PI / 2);
const pondGlowMat = new THREE.MeshBasicMaterial({
  map: glowTexture,
  color: THEMES.crystal.rippleColor,
  transparent: true,
  opacity: 0.28,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const pondGlow = new THREE.Mesh(pondGlowGeo, pondGlowMat);
pondGlow.position.y = FLOOR_Y + 0.015;
scene.add(pondGlow);

// Expanding ambient light rings on the mirror surface
const ripples = [];
const rippleRingGeo = new THREE.RingGeometry(0.95, 1.0, 64);
rippleRingGeo.rotateX(-Math.PI / 2);

function createRipple(phaseOffset, maxRadius = 4.2, speed = 0.22, isBurst = false) {
  const mat = new THREE.MeshBasicMaterial({
    color: THEMES[currentThemeKey].rippleColor,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(rippleRingGeo, mat);
  mesh.position.y = FLOOR_Y + 0.02;
  scene.add(mesh);
  const ripple = {
    mesh,
    mat,
    progress: phaseOffset,
    maxRadius,
    speed,
    isBurst,
  };
  ripples.push(ripple);
  return ripple;
}

createRipple(0.0, 4.4, 0.14, false);
createRipple(0.33, 4.4, 0.14, false);
createRipple(0.66, 4.4, 0.14, false);

// ============================================================================
// Parametric Sculpted 3D Petal & Leaf Geometry Builder
// ============================================================================
function createPetalGeometry({
  length = 1.4,
  width = 0.72,
  segU = 16,
  segV = 24,
  widthPower = 0.85,
  cup = 0.22,
  arch = 0.24,
  tipCurl = 0.18,
  waveAmp = 0.0,
  waveFreq = 2.5,
  veinDepth = 0.035,
  tipRoundness = 0.0,
  baseColorHex = 0x0ea5e9,
  tipColorHex = 0xd8ffff,
}) {
  const geo = new THREE.BufferGeometry();
  const baseColor = new THREE.Color(baseColorHex);
  const tipColor = new THREE.Color(tipColorHex);
  const tempColor = new THREE.Color();

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base, 1 = tip

    // Smooth botanical width envelope
    const sinProfile = Math.sin(Math.pow(v, widthPower) * Math.PI);
    const roundBoost = tipRoundness * Math.pow(v, 1.4) * Math.sin(v * Math.PI);
    const halfWidth = (width * 0.5) * Math.max(0.004, sinProfile + roundBoost);

    // Longitudinal curvature (grows along +Y; +Z = outward/reflex, -Z = inward/cup)
    const y = v * length;
    const archZ = arch * Math.sin(v * Math.PI) + tipCurl * Math.pow(v, 2.7);

    // Smooth color gradient along petal length
    tempColor.copy(baseColor).lerp(tipColor, Math.pow(v, 0.75));

    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * 2 - 1; // -1..1
      const x = u * halfWidth;

      // Cupping across width + subtle midrib vein + optional organic ruffled edge
      const cupZ = cup * (1 - u * u) * Math.sin(v * Math.PI);
      const veinZ = -veinDepth * Math.exp(-u * u * 22) * Math.sin(v * Math.PI);
      const ruffleZ =
        waveAmp *
        Math.sin(v * Math.PI * waveFreq) *
        Math.pow(Math.abs(u), 1.4) *
        Math.sin(v * Math.PI);

      const z = archZ + cupZ + veinZ + ruffleZ;

      positions.push(x, y, z);

      // Subtle brightening near petal edges for glass rim luminescence
      const edgeLift = 1 + 0.14 * u * u * v;
      colors.push(
        Math.min(1, tempColor.r * edgeLift),
        Math.min(1, tempColor.g * edgeLift),
        Math.min(1, tempColor.b * edgeLift)
      );

      uvs.push((u + 1) * 0.5, v);
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Tapered Curved Stem Builder
// ============================================================================
function createTaperedStemGeometry(curve, tubularSegments = 36, rBottom = 0.065, rTop = 0.032, radialSegments = 10) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const radius = rBottom + (rTop - rBottom) * Math.pow(t, 0.75);

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = p.x + radius * normal.x;
      vertex.y = p.y + radius * normal.y;
      vertex.z = p.z + radius * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Sculptural 3D Flower Bouquet Assembly
// ============================================================================
const bouquetGroup = new THREE.Group();
scene.add(bouquetGroup);

let animatedFlowers = [];
let clickableMeshes = [];
let sharedMaterials = {};
let disposableGeometries = [];
let disposableMaterials = [];

let bloomStartTime = 0;
const BLOOM_DURATION = 2.6;

function disposeBouquet() {
  while (bouquetGroup.children.length > 0) {
    bouquetGroup.remove(bouquetGroup.children[0]);
  }
  disposableGeometries.forEach((g) => g.dispose());
  disposableMaterials.forEach((m) => m.dispose());
  disposableGeometries = [];
  disposableMaterials = [];
  animatedFlowers = [];
  clickableMeshes = [];
}

function createSharedMaterials(theme) {
  const petalMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.08,
    iridescence: 1.0,
    iridescenceIOR: 1.48,
    iridescenceThicknessRange: [120, 520],
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    sheen: 0.85,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(theme.petalSheen),
    emissive: new THREE.Color(theme.petalEmissive),
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: theme.coreColor,
    emissive: new THREE.Color(theme.coreColor),
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.1,
  });

  const filamentMat = new THREE.MeshStandardMaterial({
    color: theme.petalTip,
    emissive: new THREE.Color(theme.petalSheen),
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const antherMat = new THREE.MeshStandardMaterial({
    color: theme.stamenTip,
    emissive: new THREE.Color(theme.stamenTip),
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });

  const stemMat = new THREE.MeshPhysicalMaterial({
    color: theme.stemColor,
    roughness: 0.32,
    metalness: 0.18,
    clearcoat: 0.7,
    clearcoatRoughness: 0.22,
    emissive: new THREE.Color(theme.stemColor),
    emissiveIntensity: 0.16,
  });

  const leafMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.14,
    iridescence: 0.65,
    iridescenceIOR: 1.35,
    clearcoat: 0.9,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(theme.leafBase),
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  disposableMaterials.push(petalMat, coreMat, filamentMat, antherMat, stemMat, leafMat);
  return { petalMat, coreMat, filamentMat, antherMat, stemMat, leafMat };
}

function buildFlowerHead(styleName, theme, materials, isBud = false) {
  const head = new THREE.Group();
  const petals = [];

  // Glowing pearl / crystal receptacle core
  const coreGeo = new THREE.SphereGeometry(isBud ? 0.12 : 0.21, 24, 24);
  coreGeo.scale(1, 0.75, 1);
  disposableGeometries.push(coreGeo);
  const coreMesh = new THREE.Mesh(coreGeo, materials.coreMat);
  coreMesh.position.y = 0.08;
  head.add(coreMesh);

  // Subtle calyx cup at the base
  const calyxGeo = new THREE.ConeGeometry(isBud ? 0.16 : 0.24, 0.36, 16);
  calyxGeo.rotateX(Math.PI);
  disposableGeometries.push(calyxGeo);
  const calyx = new THREE.Mesh(calyxGeo, materials.stemMat);
  calyx.position.y = -0.14;
  head.add(calyx);

  // Helper to attach one articulated petal
  function addPetal(geo, angleY, closedAngle, openAngle, radiusOffset, yOffset, delay) {
    const pivot = new THREE.Group();
    pivot.rotation.y = angleY;
    pivot.position.set(
      Math.sin(angleY) * radiusOffset,
      yOffset,
      Math.cos(angleY) * radiusOffset
    );

    const mesh = new THREE.Mesh(geo, materials.petalMat);
    mesh.userData.flowerHead = head;
    clickableMeshes.push(mesh);

    pivot.add(mesh);
    head.add(pivot);

    petals.push({
      pivot,
      closedAngle,
      openAngle: isBud ? closedAngle + (openAngle - closedAngle) * 0.22 : openAngle,
      delay,
      phase: angleY + Math.random() * 1.5,
    });
  }

  if (styleName === "lotus") {
    const tiers = [
      {
        count: 6,
        length: 1.05,
        width: 0.64,
        cup: 0.26,
        arch: 0.16,
        tipCurl: -0.14,
        closed: 0.14,
        open: 0.44,
        radius: 0.07,
        y: 0.06,
        delay: 0.35,
      },
      {
        count: 8,
        length: 1.38,
        width: 0.8,
        cup: 0.24,
        arch: 0.16,
        tipCurl: -0.04,
        closed: 0.22,
        open: 0.84,
        radius: 0.11,
        y: 0.02,
        delay: 0.18,
      },
      {
        count: 10,
        length: 1.62,
        width: 0.88,
        cup: 0.18,
        arch: 0.12,
        tipCurl: 0.14,
        closed: 0.28,
        open: 1.18,
        radius: 0.14,
        y: -0.02,
        delay: 0.0,
      },
    ];

    tiers.forEach((tier, tIdx) => {
      const geo = createPetalGeometry({
        length: tier.length,
        width: tier.width,
        widthPower: 0.82,
        cup: tier.cup,
        arch: tier.arch,
        tipCurl: tier.tipCurl,
        veinDepth: 0.036,
        baseColorHex: theme.petalBase,
        tipColorHex: theme.petalTip,
      });
      disposableGeometries.push(geo);

      for (let i = 0; i < tier.count; i++) {
        const angle = (i / tier.count) * Math.PI * 2 + tIdx * 0.38;
        addPetal(geo, angle, tier.closed, tier.open, tier.radius, tier.y, tier.delay + i * 0.02);
      }
    });

    // Delicate arched glowing stamens
    if (!isBud) {
      const antherGeo = new THREE.SphereGeometry(0.036, 12, 12);
      disposableGeometries.push(antherGeo);

      const stamenCount = 16;
      for (let i = 0; i < stamenCount; i++) {
        const angle = (i / stamenCount) * Math.PI * 2;
        const h = 0.58 + (i % 2) * 0.16;
        const spread = 0.22 + (i % 2) * 0.12;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.sin(angle) * 0.07, 0.08, Math.cos(angle) * 0.07),
          new THREE.Vector3(Math.sin(angle) * spread * 0.7, h * 0.65, Math.cos(angle) * spread * 0.7),
          new THREE.Vector3(Math.sin(angle) * spread, h, Math.cos(angle) * spread),
        ]);
        const filGeo = new THREE.TubeGeometry(curve, 12, 0.011, 6, false);
        disposableGeometries.push(filGeo);
        head.add(new THREE.Mesh(filGeo, materials.filamentMat));

        const anther = new THREE.Mesh(antherGeo, materials.antherMat);
        anther.position.copy(curve.getPoint(1));
        head.add(anther);
      }
    }
  } else if (styleName === "lily") {
    const innerGeo = createPetalGeometry({
      length: 1.88,
      width: 0.62,
      widthPower: 0.72,
      cup: 0.15,
      arch: -0.04,
      tipCurl: 0.52,
      waveAmp: 0.048,
      waveFreq: 3.2,
      veinDepth: 0.042,
      baseColorHex: theme.petalBase,
      tipColorHex: theme.petalTip,
    });
    const outerGeo = createPetalGeometry({
      length: 2.08,
      width: 0.68,
      widthPower: 0.7,
      cup: 0.12,
      arch: -0.06,
      tipCurl: 0.68,
      waveAmp: 0.056,
      waveFreq: 3.5,
      veinDepth: 0.045,
      baseColorHex: theme.petalBase,
      tipColorHex: theme.petalTip,
    });
    disposableGeometries.push(innerGeo, outerGeo);

    for (let i = 0; i < 6; i++) {
      const aInner = (i / 6) * Math.PI * 2;
      addPetal(innerGeo, aInner, 0.14, 0.96, 0.06, 0.05, 0.24 + i * 0.03);
      const aOuter = aInner + Math.PI / 6;
      addPetal(outerGeo, aOuter, 0.2, 1.24, 0.09, 0.0, 0.04 + i * 0.03);
    }

    // Sweeping dramatic lily stamens
    if (!isBud) {
      const antherGeo = new THREE.CapsuleGeometry(0.032, 0.09, 8, 12);
      disposableGeometries.push(antherGeo);

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + 0.26;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.08, 0),
          new THREE.Vector3(Math.sin(angle) * 0.26, 0.68, Math.cos(angle) * 0.26),
          new THREE.Vector3(Math.sin(angle) * 0.58, 1.12, Math.cos(angle) * 0.58),
        ]);
        const filGeo = new THREE.TubeGeometry(curve, 16, 0.013, 6, false);
        disposableGeometries.push(filGeo);
        head.add(new THREE.Mesh(filGeo, materials.filamentMat));

        const anther = new THREE.Mesh(antherGeo, materials.antherMat);
        anther.position.copy(curve.getPoint(1));
        anther.rotation.set(0.7, angle, 0.3);
        head.add(anther);
      }
    }
  } else {
    // Sculptural Golden-Angle Rose ("rose")
    const goldenAngle = 2.399963229728653; // 137.508 deg in radians
    const totalPetals = isBud ? 14 : 26;

    // 4 progressive sculpted petal geometries from inner bud to outer lush petals
    const sizeBuckets = [
      createPetalGeometry({
        length: 0.72,
        width: 0.64,
        widthPower: 0.62,
        cup: 0.34,
        arch: 0.18,
        tipCurl: -0.18,
        tipRoundness: 0.22,
        veinDepth: 0.018,
        baseColorHex: theme.petalBase,
        tipColorHex: theme.petalTip,
      }),
      createPetalGeometry({
        length: 0.96,
        width: 0.86,
        widthPower: 0.64,
        cup: 0.3,
        arch: 0.14,
        tipCurl: -0.04,
        tipRoundness: 0.26,
        waveAmp: 0.024,
        waveFreq: 2.0,
        veinDepth: 0.02,
        baseColorHex: theme.petalBase,
        tipColorHex: theme.petalTip,
      }),
      createPetalGeometry({
        length: 1.24,
        width: 1.06,
        widthPower: 0.66,
        cup: 0.24,
        arch: 0.1,
        tipCurl: 0.16,
        tipRoundness: 0.28,
        waveAmp: 0.032,
        waveFreq: 2.2,
        veinDepth: 0.022,
        baseColorHex: theme.petalBase,
        tipColorHex: theme.petalTip,
      }),
      createPetalGeometry({
        length: 1.48,
        width: 1.22,
        widthPower: 0.68,
        cup: 0.18,
        arch: 0.06,
        tipCurl: 0.34,
        tipRoundness: 0.28,
        waveAmp: 0.038,
        waveFreq: 2.4,
        veinDepth: 0.022,
        baseColorHex: theme.petalBase,
        tipColorHex: theme.petalTip,
      }),
    ];
    disposableGeometries.push(...sizeBuckets);

    for (let i = 0; i < totalPetals; i++) {
      const t = i / (totalPetals - 1);
      const bucketIdx = Math.min(3, Math.floor(t * 4));
      const angle = i * goldenAngle;
      const radius = 0.04 + t * 0.2;
      const yOffset = 0.12 - t * 0.14;
      const closedAngle = 0.06 + t * 0.2;
      const openAngle = 0.16 + Math.pow(t, 1.15) * 1.05;
      const delay = (1 - t) * 0.42;

      addPetal(sizeBuckets[bucketIdx], angle, closedAngle, openAngle, radius, yOffset, delay);
    }
  }

  return { head, petals };
}

function buildBouquet(styleName, themeKey) {
  disposeBouquet();
  const theme = THEMES[themeKey];
  sharedMaterials = createSharedMaterials(theme);

  // Leaf geometry shared across stems
  const leafGeo = createPetalGeometry({
    length: 1.55,
    width: 0.46,
    widthPower: 0.78,
    cup: 0.14,
    arch: -0.06,
    tipCurl: 0.48,
    veinDepth: 0.03,
    baseColorHex: theme.leafBase,
    tipColorHex: theme.leafTip,
  });
  disposableGeometries.push(leafGeo);

  const specimens = [
    {
      // Center Hero Flower
      points: [
        new THREE.Vector3(0.0, FLOOR_Y, 0.0),
        new THREE.Vector3(-0.18, -0.1, 0.14),
        new THREE.Vector3(0.14, 1.25, -0.06),
        new THREE.Vector3(0.0, 2.55, 0.04),
      ],
      scale: 1.06,
      tilt: new THREE.Euler(0.14, 0.2, -0.05),
      isBud: false,
      swayOffset: 0.0,
      leaves: [
        { t: 0.34, rotY: 0.7, rotX: 1.05, scale: 1.05 },
        { t: 0.56, rotY: 3.7, rotX: 0.95, scale: 0.92 },
      ],
    },
    {
      // Left Companion
      points: [
        new THREE.Vector3(-0.22, FLOOR_Y, 0.12),
        new THREE.Vector3(-0.85, -0.2, 0.28),
        new THREE.Vector3(-1.38, 0.85, 0.38),
        new THREE.Vector3(-1.68, 1.82, 0.34),
      ],
      scale: 0.82,
      tilt: new THREE.Euler(0.28, -0.5, 0.44),
      isBud: false,
      swayOffset: 1.7,
      leaves: [
        { t: 0.38, rotY: -1.6, rotX: 1.15, scale: 0.95 },
        { t: 0.62, rotY: 1.1, rotX: 1.0, scale: 0.78 },
      ],
    },
    {
      // Right Companion
      points: [
        new THREE.Vector3(0.2, FLOOR_Y, 0.15),
        new THREE.Vector3(0.82, -0.25, 0.36),
        new THREE.Vector3(1.36, 0.68, 0.56),
        new THREE.Vector3(1.62, 1.48, 0.62),
      ],
      scale: 0.76,
      tilt: new THREE.Euler(0.36, 0.65, -0.46),
      isBud: false,
      swayOffset: 3.2,
      leaves: [
        { t: 0.36, rotY: 1.8, rotX: 1.12, scale: 0.9 },
        { t: 0.64, rotY: -1.1, rotX: 1.05, scale: 0.74 },
      ],
    },
    {
      // Back-Left Emerging Bud
      points: [
        new THREE.Vector3(-0.1, FLOOR_Y, -0.2),
        new THREE.Vector3(-0.55, -0.35, -0.58),
        new THREE.Vector3(-0.98, 0.65, -0.82),
      ],
      scale: 0.52,
      tilt: new THREE.Euler(-0.34, 0.4, 0.3),
      isBud: true,
      swayOffset: 4.5,
      leaves: [{ t: 0.42, rotY: -2.4, rotX: 1.18, scale: 0.78 }],
    },
    {
      // Front-Right Emerging Bud
      points: [
        new THREE.Vector3(0.14, FLOOR_Y, -0.15),
        new THREE.Vector3(0.66, -0.45, -0.42),
        new THREE.Vector3(1.02, 0.42, -0.78),
      ],
      scale: 0.48,
      tilt: new THREE.Euler(-0.36, -0.6, -0.28),
      isBud: true,
      swayOffset: 5.4,
      leaves: [{ t: 0.46, rotY: 2.5, rotX: 1.15, scale: 0.72 }],
    },
  ];

  specimens.forEach((spec) => {
    const flowerUnit = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(spec.points);

    // Stem
    const stemGeo = createTaperedStemGeometry(
      curve,
      36,
      spec.isBud ? 0.042 : 0.062,
      spec.isBud ? 0.02 : 0.032
    );
    disposableGeometries.push(stemGeo);
    const stemMesh = new THREE.Mesh(stemGeo, sharedMaterials.stemMat);
    flowerUnit.add(stemMesh);

    // Sculpted 3D Leaves along stem
    spec.leaves.forEach((leafSpec) => {
      const leafPivot = new THREE.Group();
      leafPivot.position.copy(curve.getPointAt(leafSpec.t));
      leafPivot.rotation.set(leafSpec.rotX, leafSpec.rotY, 0);
      leafPivot.scale.setScalar(leafSpec.scale);
      const leafMesh = new THREE.Mesh(leafGeo, sharedMaterials.leafMat);
      leafPivot.add(leafMesh);
      flowerUnit.add(leafPivot);
    });

    // Flower head positioned at the top of the stem
    const { head, petals } = buildFlowerHead(styleName, theme, sharedMaterials, spec.isBud);
    head.position.copy(curve.getPointAt(1));
    head.rotation.copy(spec.tilt);
    head.scale.setScalar(spec.scale);
    flowerUnit.add(head);

    bouquetGroup.add(flowerUnit);

    animatedFlowers.push({
      unit: flowerUnit,
      head,
      baseScale: spec.scale,
      baseTilt: spec.tilt.clone(),
      petals,
      swayOffset: spec.swayOffset,
      pulse: 0,
    });
  });

  // Trigger fresh petal-unfolding bloom animation
  bloomStartTime = performance.now() * 0.001;
}

// ============================================================================
// Floating 3D Spores / Fireflies & Drifting Crystal Shards
// ============================================================================
const PARTICLE_COUNT = 260;
const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
const particleColors = new Float32Array(PARTICLE_COUNT * 3);
const particleMeta = [];

function initAmbientParticles() {
  const palette = THEMES[currentThemeKey].particleColors.map((hex) => new THREE.Color(hex));
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const r = 1.4 + Math.random() * 8.5;
    const angle = Math.random() * Math.PI * 2;
    const y = FLOOR_Y + 0.25 + Math.random() * 7.2;

    particlePositions[i * 3] = Math.cos(angle) * r;
    particlePositions[i * 3 + 1] = y;
    particlePositions[i * 3 + 2] = Math.sin(angle) * r;

    const c = palette[i % palette.length];
    particleColors[i * 3] = c.r;
    particleColors[i * 3 + 1] = c.g;
    particleColors[i * 3 + 2] = c.b;

    particleMeta.push({
      radius: r,
      angle,
      speed: (0.04 + Math.random() * 0.08) * (Math.random() > 0.5 ? 1 : -1),
      riseSpeed: 0.08 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

initAmbientParticles();

const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
particleGeo.setAttribute("color", new THREE.BufferAttribute(particleColors, 3));

const particleMat = new THREE.PointsMaterial({
  size: 0.24,
  map: glowTexture,
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  sizeAttenuation: true,
});

const ambientParticles = new THREE.Points(particleGeo, particleMat);
scene.add(ambientParticles);

// Drifting translucent crystal micro-petals orbiting gently
const floatingShards = [];
const shardGeo = createPetalGeometry({
  length: 0.34,
  width: 0.17,
  segU: 6,
  segV: 8,
  cup: 0.08,
  arch: 0.08,
  baseColorHex: THEMES.crystal.petalBase,
  tipColorHex: THEMES.crystal.petalTip,
});
const shardMat = new THREE.MeshPhysicalMaterial({
  color: THEMES.crystal.petalTip,
  roughness: 0.12,
  metalness: 0.1,
  iridescence: 1.0,
  clearcoat: 1.0,
  emissive: new THREE.Color(THEMES.crystal.petalSheen),
  emissiveIntensity: 0.35,
  transparent: true,
  opacity: 0.65,
  side: THREE.DoubleSide,
});

for (let i = 0; i < 16; i++) {
  const mesh = new THREE.Mesh(shardGeo, shardMat);
  const radius = 2.1 + Math.random() * 3.4;
  const angle = (i / 16) * Math.PI * 2;
  const y = 0.2 + Math.random() * 3.8;
  mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  mesh.scale.setScalar(0.6 + Math.random() * 0.7);
  scene.add(mesh);

  floatingShards.push({
    mesh,
    radius,
    angle,
    baseY: y,
    orbitSpeed: 0.08 + Math.random() * 0.1,
    spinX: 0.4 + Math.random() * 0.7,
    spinY: 0.5 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
  });
}

// ============================================================================
// Interactive 3D Click Spark Bursts
// ============================================================================
const burstSparks = [];

function spawn3DBurst(origin) {
  const palette = THEMES[currentThemeKey].particleColors;
  const count = 24;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const velocities = [];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;

    const c = new THREE.Color(palette[i % palette.length]);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 1.2 + Math.random() * 2.2;
    velocities.push(
      new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.abs(Math.cos(phi)) * speed * 1.15 + 0.5,
        Math.sin(phi) * Math.sin(theta) * speed
      )
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.34,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  burstSparks.push({ points, geo, mat, velocities, life: 1.0 });

  createRipple(0.0, 5.4, 0.65, true);
}

// Click vs drag detection for Raycasting flowers
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  downPos.x = e.clientX;
  downPos.y = e.clientY;
  if (hintPill) hintPill.classList.remove("is-visible");
});

renderer.domElement.addEventListener("pointerup", (e) => {
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  if (moved > 6) return; // User was orbiting the camera

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (hits.length > 0) {
    const hit = hits[0];
    const hitHead = hit.object.userData.flowerHead;
    const match = animatedFlowers.find((f) => f.head === hitHead);
    if (match) {
      match.pulse = 1.0;
    }
    spawn3DBurst(hit.point);
  } else {
    // Project onto focal plane facing camera at origin for sky clicks
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion), 0);
    const targetPt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(plane, targetPt)) {
      spawn3DBurst(targetPt);
    }
  }
});

// ============================================================================
// Theme & Style Switching
// ============================================================================
function applyTheme(themeKey) {
  if (!THEMES[themeKey]) return;
  currentThemeKey = themeKey;
  const theme = THEMES[themeKey];

  document.body.dataset.theme = themeKey;
  themeButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.themeBtn === themeKey);
  });

  scene.background.setHex(theme.bg);
  scene.fog.color.setHex(theme.fog);

  keyLight.color.setHex(theme.keyLight);
  rimLight.color.setHex(theme.rimLight);
  fillLight.color.setHex(theme.fillLight);
  coreLight.color.setHex(theme.coreLight);

  pondGlowMat.color.setHex(theme.rippleColor);
  ripples.forEach((r) => r.mat.color.setHex(theme.rippleColor));
  shardMat.color.setHex(theme.petalTip);
  shardMat.emissive.setHex(theme.petalSheen);

  // Recolor ambient 3D spores
  const palette = theme.particleColors.map((hex) => new THREE.Color(hex));
  const colorAttr = particleGeo.getAttribute("color");
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const c = palette[i % palette.length];
    colorAttr.setXYZ(i, c.r, c.g, c.b);
  }
  colorAttr.needsUpdate = true;

  // Rebuild bouquet with new vertex color gradients cleanly (preserving bloom state smoothly)
  const wasAlreadyBloomed = performance.now() * 0.001 - bloomStartTime > BLOOM_DURATION;
  const prevBloomStart = bloomStartTime;
  buildBouquet(currentStyle, currentThemeKey);
  if (wasAlreadyBloomed) {
    bloomStartTime = prevBloomStart;
  }
}

function applyStyle(styleName) {
  if (!FLOWER_STYLES[styleName]) return;
  currentStyle = styleName;

  styleButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.styleBtn === styleName);
  });

  if (captionTitle) captionTitle.textContent = FLOWER_STYLES[styleName].title;
  if (captionEyebrow) captionEyebrow.textContent = FLOWER_STYLES[styleName].eyebrow;

  buildBouquet(currentStyle, currentThemeKey);
}

// Wire up HUD buttons
styleButtons.forEach((btn) => {
  btn.addEventListener("click", () => applyStyle(btn.dataset.styleBtn));
});

themeButtons.forEach((btn) => {
  btn.addEventListener("click", () => applyTheme(btn.dataset.themeBtn));
});

if (orbitBtn) {
  orbitBtn.addEventListener("click", () => {
    autoRotate = !autoRotate;
    controls.autoRotate = autoRotate;
    orbitBtn.setAttribute("aria-pressed", String(autoRotate));
  });
}

if (replayBtn) {
  replayBtn.addEventListener("click", () => {
    bloomStartTime = performance.now() * 0.001;
    createRipple(0.0, 5.2, 0.55, true);
  });
}

function setZenMode(enabled) {
  document.body.classList.toggle("is-zen", enabled);
  if (hintPill) hintPill.classList.remove("is-visible");
}

if (zenBtn) zenBtn.addEventListener("click", () => setZenMode(true));
if (zenRestoreBtn) zenRestoreBtn.addEventListener("click", () => setZenMode(false));

window.addEventListener("keydown", (e) => {
  if (e.key === "h" || e.key === "H") {
    setZenMode(!document.body.classList.contains("is-zen"));
  }
});

// ============================================================================
// Resize Handler
// ============================================================================
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// ============================================================================
// Initialize Scene & Hide Loader
// ============================================================================
buildBouquet(currentStyle, currentThemeKey);

requestAnimationFrame(() => {
  if (loader) loader.classList.add("is-hidden");
  if (hintPill) {
    setTimeout(() => {
      if (!document.body.classList.contains("is-zen")) {
        hintPill.classList.add("is-visible");
      }
    }, 1800);
    setTimeout(() => {
      hintPill.classList.remove("is-visible");
    }, 8500);
  }
});

// ============================================================================
// Main 60fps Animation Loop
// ============================================================================
function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

let prevTime = performance.now() * 0.001;

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now() * 0.001;
  const dt = Math.min(0.05, now - prevTime);
  prevTime = now;

  controls.update();

  // 1. Animate 3D Flowers: Blooming, Organic Breathing & Click Pulse
  const elapsedBloom = now - bloomStartTime;
  let maxPulse = 0;

  for (let i = 0; i < animatedFlowers.length; i++) {
    const f = animatedFlowers[i];

    // Gentle organic sway
    const swayX = Math.sin(now * 0.85 + f.swayOffset) * 0.032;
    const swayZ = Math.cos(now * 0.72 + f.swayOffset) * 0.032;
    f.unit.rotation.x = swayX;
    f.unit.rotation.z = swayZ;

    // Elastic click pulse decay
    if (f.pulse > 0.001) {
      f.pulse = Math.max(0, f.pulse - dt * 1.85);
      maxPulse = Math.max(maxPulse, f.pulse);
    }

    const pulseScale = 1 + Math.sin(f.pulse * Math.PI) * 0.085;
    const growProgress = easeOutCubic(Math.min(1, Math.max(0, elapsedBloom / 1.15)));
    f.head.scale.setScalar(f.baseScale * (0.35 + 0.65 * growProgress) * pulseScale);

    // Individual articulated petal unfolding + subtle breathing
    for (let j = 0; j < f.petals.length; j++) {
      const p = f.petals[j];
      const localT = Math.min(1, Math.max(0, (elapsedBloom - p.delay) / (BLOOM_DURATION * 0.75)));
      const eased = easeOutCubic(localT);
      const breathe = Math.sin(now * 1.15 + p.phase) * 0.025;
      const pulseFlare = Math.sin(f.pulse * Math.PI) * 0.14;
      p.pivot.rotation.x = p.closedAngle + (p.openAngle - p.closedAngle) * eased + breathe + pulseFlare;
    }
  }

  // Pulsing flower core illumination
  coreLight.intensity = 5.2 + Math.sin(now * 1.6) * 0.7 + maxPulse * 5.0;

  // 2. Ambient 3D Spores / Fireflies
  const posAttr = particleGeo.getAttribute("position");
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const m = particleMeta[i];
    m.angle += m.speed * dt;
    let y = posAttr.getY(i) + m.riseSpeed * dt;
    if (y > FLOOR_Y + 7.5) y = FLOOR_Y + 0.2;

    const wobble = Math.sin(now * 0.9 + m.phase) * 0.18;
    const x = Math.cos(m.angle) * (m.radius + wobble);
    const z = Math.sin(m.angle) * (m.radius + wobble);
    posAttr.setXYZ(i, x, y, z);
  }
  posAttr.needsUpdate = true;

  // 3. Drifting Translucent Crystal Micro-Petals
  for (let i = 0; i < floatingShards.length; i++) {
    const s = floatingShards[i];
    s.angle += s.orbitSpeed * dt;
    s.mesh.position.x = Math.cos(s.angle) * s.radius;
    s.mesh.position.z = Math.sin(s.angle) * s.radius;
    s.mesh.position.y = s.baseY + Math.sin(now * 0.8 + s.phase) * 0.35;
    s.mesh.rotation.x += s.spinX * dt;
    s.mesh.rotation.y += s.spinY * dt;
  }

  // 4. Mirror Surface Ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.progress += r.speed * dt;
    if (r.progress >= 1) {
      if (r.isBurst) {
        scene.remove(r.mesh);
        r.mat.dispose();
        ripples.splice(i, 1);
        continue;
      } else {
        r.progress -= 1;
      }
    }
    const scale = 0.25 + r.progress * r.maxRadius;
    r.mesh.scale.set(scale, 1, scale);
    r.mat.opacity = Math.sin(r.progress * Math.PI) * (r.isBurst ? 0.55 : 0.22);
  }

  // 5. Click Spark Bursts
  for (let i = burstSparks.length - 1; i >= 0; i--) {
    const b = burstSparks[i];
    b.life -= dt * 0.95;
    if (b.life <= 0) {
      scene.remove(b.points);
      b.geo.dispose();
      b.mat.dispose();
      burstSparks.splice(i, 1);
      continue;
    }

    const attr = b.geo.getAttribute("position");
    for (let j = 0; j < b.velocities.length; j++) {
      const v = b.velocities[j];
      v.multiplyScalar(0.96);
      v.y += 0.25 * dt;
      attr.setXYZ(
        j,
        attr.getX(j) + v.x * dt,
        attr.getY(j) + v.y * dt,
        attr.getZ(j) + v.z * dt
      );
    }
    attr.needsUpdate = true;
    b.mat.opacity = Math.max(0, b.life);
  }

  composer.render();
}

animate();
