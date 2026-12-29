import {
  ACESFilmicToneMapping,
  Color,
  DataTexture,
  DirectionalLight,
  FrontSide,
  Group,
  IcosahedronGeometry,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RGBAFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

const readToken = (token) => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;color:var(${token})`;
  document.body.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved || "#02d2e3";
};

const DEG = Math.PI / 180;
const CAP_60 = 1000 / 60 - 2;
const STATIC_POSE = { x: 0.3, y: 0.1 };
const OUTLINE_MAX_WAVES = 8;
const BACKDROP_Z = -3;

export const CAMERA_FOV = 35;
export const CAMERA_Y = 0.1;

const swing = (v, ampDeg, curve) => {
  const amp = ampDeg * DEG;
  if (curve < 1e-3) return amp * v;
  return (amp * Math.tanh(curve * v)) / Math.tanh(curve);
};

const isEnergySaver = () => {
  const nav = navigator;
  return Boolean(nav.connection?.saveData) || (nav.deviceMemory ?? 8) <= 2;
};

export const getSceneTier = () => {
  const coarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  const width = window.innerWidth;
  const name =
    width < 768 || (coarse && width < 1024)
      ? "mobile"
      : coarse || width < 1280
        ? "tablet"
        : "desktop";

  const mobile = name === "mobile";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saver = isEnergySaver();

  return {
    name,
    mobile,
    coarsePointer: coarse,
    reducedMotion,
    maxDpr: mobile ? 1 : name === "tablet" ? 1.25 : 1.5,
    frameInterval: name === "desktop" ? 0 : CAP_60,
    pointerEnabled: !reducedMotion,
    antialias: name === "desktop",
    trailSamples: mobile ? 28 : name === "tablet" ? 44 : 72,
    outline: !reducedMotion,
    reveal: !reducedMotion,
    freeze: reducedMotion,
  };
};

export const DEFAULT_PARAMS = {
  cameraZ: 6.5,
  subjectScale: 1.08,
  subjectX: 0,
  subjectY: 0.08,
  subjectParallax: 0.05,
  riseDistance: 200,
  riseDuration: 2,
  ballAmpX: 6.0,
  ballCurveX: 0,
  ballAmpY: 8.0,
  ballCurveY: 0,
  trailRadius: 0.46,
  trailIdleScale: 0.28,
  trailTaper: 1.9,
  trailTaperIdle: 1.6,
  trailTaperFast: 1.25,
  trailLength: 0.64,
  revealThreshold: 0.08,
  revealEdge: 0.005,
  revealWarp: 1.29,
  revealWarpScale: 2.9,
  revealSpeed: 1.25,
  pointerLerp: 0.17,
  pacePeak: 0.029,
  paceAttack: 0.09,
  paceRelease: 0.205,
  paceThreshold: 0.06,
  paceRamp: 0.15,
  outlinePeriod: 3.1,
  sweepWarp: 0.86,
  sweepLength: 0.67,
  sweepRadius: 0.33,
  outlineStagger: 1.2,
  outlineOpacity: 0.09,
  outlineWidth: 0.15,
  outlineBase: 0,
  outlineLightness: 0.5,
  bgLineScale: 3.8,
  bgLineCount: 2.5,
  bgLineThickness: 1.4,
  bgLineOpacity: 0.85,
  bgWaveAmount: 0.37,
  bgWaveSpeed: 1.66,
  bgRevealLightness: 0.62,
  bgRevealLightnessAlt: 0.44,
  bgRevealOpacity: 1,
  introDuration: 3.6,
  burnStart: 0.14,
  burnSoftness: 0.025,
  burnGlow: 4,
  autoSweepAmount: 0,
  autoSweepPeriod: 5,
  autoSweepStroke: 0.45,
  autoSweepHold: 0,
};

// 12 Pentagon centers (icosahedron vertices) & 20 Hexagon centers (dodecahedron vertices)
const PHI = (1 + Math.sqrt(5)) / 2;
const PENTAGON_CENTERS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => new Vector3(x, y, z).normalize());

const INV_PHI = 1 / PHI;
const HEXAGON_CENTERS = [
  [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1],
  [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1],
  [0, INV_PHI, PHI], [0, -INV_PHI, PHI], [0, INV_PHI, -PHI], [0, -INV_PHI, -PHI],
  [INV_PHI, PHI, 0], [-INV_PHI, PHI, 0], [INV_PHI, -PHI, 0], [-INV_PHI, -PHI, 0],
  [PHI, 0, INV_PHI], [PHI, 0, -INV_PHI], [-PHI, 0, INV_PHI], [-PHI, 0, -INV_PHI],
].map(([x, y, z]) => new Vector3(x, y, z).normalize());

const revealTrailFunction = (
  name,
  trail,
  boundsMin,
  boundsMax,
  pace,
  warp,
  length,
  radius,
  samples
) => /* glsl */ `
  float ${name}(vec2 ndc) {
    float gate = smoothstep(uGateStart, uGateStart + uGateWidth, ${pace});
    if (gate <= 0.0) return 0.0;

    vec2 bounded = vec2(ndc.x * uAspect, ndc.y);
    if (any(lessThan(bounded, ${boundsMin})) || any(greaterThan(bounded, ${boundsMax}))) {
      return 0.0;
    }

    vec2 point = bounded;
    if (${warp} > 0.001) {
      vec2 noiseUv = ndc * 0.5 + 0.5;
      float nx = texture2D(uNoiseTex, noiseUv * uWarpScale + vec2(uTime * 0.07, uTime * 0.05)).r;
      float ny = texture2D(uNoiseTex, noiseUv * uWarpScale * 1.4 - vec2(uTime * 0.06, uTime * 0.09)).r;
      point += (vec2(nx, ny) - 0.5) * ${warp} * 0.22;
    }

    float rad = ${radius} * mix(uIdleScale, 1.0, ${pace});
    float taper = uTaper * mix(uTaperIdle, uTaperFast, ${pace});

    float span = max(${length} * float(${samples} - 1), 1.0);
    float ceiling = uThreshold + uEdge;
    float tr = 0.0;
    for (int i = 0; i < ${samples} - 1; i++) {
      if (float(i) >= span) break;
      float weight = pow(1.0 - float(i) / span, taper);
      if (weight <= tr) break;

      vec2 a = vec2(${trail}[i].x * uAspect, ${trail}[i].y);
      vec2 b = vec2(${trail}[i + 1].x * uAspect, ${trail}[i + 1].y);
      float r = rad * weight;
      tr = max(tr, weight * smoothstep(r, r * 0.35, revealSegment(point, a, b)));
      if (tr >= ceiling) break;
    }

    return smoothstep(uThreshold - uEdge, uThreshold + uEdge, tr) * gate;
  }
`;

const buildRevealDeclarations = (samples) => /* glsl */ `
  uniform vec2 uTrail[${samples}];
  uniform vec2 uTrailMin;
  uniform vec2 uTrailMax;
  uniform float uPace;
  uniform vec2 uSweep[${samples}];
  uniform vec2 uSweepMin;
  uniform vec2 uSweepMax;
  uniform float uSweepPace;
  uniform float uSweepWarp;
  uniform float uSweepLength;
  uniform float uSweepRadius;
  uniform float uAspect;
  uniform float uRadius;
  uniform float uIdleScale;
  uniform float uTaper;
  uniform float uTaperIdle;
  uniform float uTaperFast;
  uniform float uLength;
  uniform float uGateStart;
  uniform float uGateWidth;
  uniform float uWarpScale;
  uniform float uTime;
  uniform float uEdge;
  uniform float uThreshold;
  uniform float uWarp;
  uniform float uRevealMix;
  uniform sampler2D uNoiseTex;

  float revealSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
  }

  ${revealTrailFunction("revealCursorTrail", "uTrail", "uTrailMin", "uTrailMax", "uPace", "uWarp", "uLength", "uRadius", samples)}
  ${revealTrailFunction("revealSweepTrail", "uSweep", "uSweepMin", "uSweepMax", "uSweepPace", "uSweepWarp", "uSweepLength", "uSweepRadius", samples)}

  float revealTrail(vec2 ndc) {
    float cursor = revealCursorTrail(ndc);
    if (cursor >= 1.0) return 1.0;
    return max(cursor, revealSweepTrail(ndc));
  }
`;

const outlineVertex = /* glsl */ `
  varying float vHeight;
  uniform float uMinY;
  uniform float uRangeY;
  void main() {
    vHeight = (position.y - uMinY) / max(uRangeY, 0.0001);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const outlineFragment = /* glsl */ `
  varying float vHeight;
  uniform float uTime;
  uniform float uPeriod;
  uniform float uStagger;
  uniform float uOpacity;
  uniform float uBase;
  uniform float uWidth;
  uniform float uLightness;
  uniform float uRevealMix;
  uniform vec3 uColor;

  void main() {
    float width = max(uWidth, 0.0001);
    float period = max(uPeriod, 0.0001);
    float stagger = max(uStagger, 0.0001);
    float start = 1.0 + width * 3.0;
    float travel = 1.0 + width * 6.0;

    float wave = 0.0;
    for (int i = 0; i < ${OUTLINE_MAX_WAVES}; i++) {
      float age = mod(uTime, stagger) + float(i) * stagger;
      if (age > period) break;
      float centre = start - (age / period) * travel;
      float d = (vHeight - centre) / width;
      wave = max(wave, exp(-d * d));
    }

    vec3 stroke = mix(uColor, vec3(1.0), uLightness);
    gl_FragColor = vec4(stroke, (uBase + wave * uOpacity) * uRevealMix);
  }
`;

const backdropVertex = /* glsl */ `
  varying vec4 vBackdropClip;
  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vBackdropClip = clip;
    gl_Position = clip;
  }
`;

const buildBackdropFragment = (samples) => /* glsl */ `
  varying vec4 vBackdropClip;
  uniform vec3 uBackground;
  uniform vec3 uLineColor;
  uniform vec3 uRevealColor;
  uniform vec3 uRevealColorAlt;
  uniform float uLineScale;
  uniform float uLineCount;
  uniform float uLineThickness;
  uniform float uLineOpacity;
  uniform float uWaveAmount;
  uniform float uWaveSpeed;
  uniform float uRevealOpacity;
  ${buildRevealDeclarations(samples)}

  float backdropField(vec2 p, float t) {
    float f = sin(p.x * 1.00 + t * 0.60) * 0.50;
    f += sin(p.y * 0.85 - t * 0.45) * 0.45;
    f += sin((p.x + p.y) * 0.65 + t * 0.35) * 0.35;
    f += sin((p.x - p.y) * 0.95 - t * 0.55) * 0.25;
    return f * 0.5 + 0.5;
  }

  void main() {
    vec2 ndc = vBackdropClip.xy / vBackdropClip.w;
    vec2 p = vec2(ndc.x * uAspect, ndc.y) * uLineScale;

    float t = uTime * uWaveSpeed;
    vec2 q = p;
    q.x += sin(p.y * 0.8 + t * 0.7) * uWaveAmount;
    q.y += cos(p.x * 0.7 - t * 0.6) * uWaveAmount;

    float scaled = backdropField(q, t) * uLineCount;
    float w = max(fwidth(scaled) * uLineThickness, 1e-5);
    float line = 1.0 - smoothstep(0.0, w, abs(fract(scaled) - 0.5));

    vec3 color = mix(uBackground, uLineColor, line * uLineOpacity * uRevealMix);

    float parity = mod(floor(scaled + 0.5), 2.0);
    vec3 revealShade = mix(uRevealColor, uRevealColorAlt, parity);

    if (uRevealOpacity > 0.001) {
      color = mix(
        color,
        revealShade,
        revealTrail(ndc) * uRevealMix * uRevealOpacity
      );
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function createNoiseTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n =
        Math.sin(x * 0.14 + y * 0.09) * 0.35 +
        Math.cos(x * 0.23 - y * 0.19) * 0.35 +
        Math.sin((x + y) * 0.31) * 0.3;
      const val = Math.floor((n * 0.5 + 0.5) * 255);
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = 255;
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export class HeroScene {
  constructor(canvas) {
    this._tier = getSceneTier();
    this.samples = this._tier.trailSamples;
    this.trail = Array.from(
      { length: this.samples },
      () => new Vector2(STATIC_POSE.x, -STATIC_POSE.y)
    );
    this.sweepTrail = Array.from(
      { length: this.samples },
      () => new Vector2(-0.85, 0.62)
    );

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 50);
    this.camera.position.set(0, CAMERA_Y, DEFAULT_PARAMS.cameraZ);

    this.renderer = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: this._tier.antialias,
      stencil: false,
      powerPreference: this._tier.mobile ? "default" : "high-performance",
    });
    this.renderer.setClearColor(new Color(readToken("--background")));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._tier.maxDpr));
    this.renderer.toneMapping = ACESFilmicToneMapping;

    this.params = { ...DEFAULT_PARAMS };
    this.pointer = { x: 0, y: 0 };
    this.smoothed = { x: 0, y: 0 };
    this.lastSmoothed = { x: 0, y: 0 };
    this.pointerSeen = false;
    this.tilt = 0;
    this.yaw = 0;
    this.pace = 0;
    this.sweepPace = 0;
    this.ready = false;
    this.readyAt = null;
    this.intro = 0;
    this.viewportHeight = 1;
    this.viewportWidth = 1;
    this.riseStarted = false;
    this.riseAt = null;
    this.aspect = 1;
    this.reveal = 0;
    this.settled = false;
    this.disposed = false;
    this.startTime = null;
    this.onReady = null;

    this.subjectGroup = new Group();
    this.ballPivot = new Group();
    this.subjectGroup.add(this.ballPivot);
    this.scene.add(this.subjectGroup);

    if (this._tier.coarsePointer) {
      this.parkPointer();
    }

    void this.initScene();
  }

  get tier() {
    return this._tier;
  }

  async initScene() {
    // Procedural studio lighting via PMREM
    const envScene = new Scene();
    envScene.background = new Color(0x1b1d24);
    const l1 = new DirectionalLight(0xffffff, 3.8);
    l1.position.set(5, 8, 6);
    envScene.add(l1);
    const l2 = new DirectionalLight(0x02d2e3, 1.8);
    l2.position.set(-5, -3, 4);
    envScene.add(l2);

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(envScene).texture;
    pmrem.dispose();

    const keyLight = new DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(4, 6, 6);
    this.scene.add(keyLight);

    const fillLight = new DirectionalLight(0xffffff, 1.1);
    fillLight.position.set(-5, 2, 4);
    this.scene.add(fillLight);

    const rimLight = new DirectionalLight(0x02d2e3, 1.6);
    rimLight.position.set(-4, -3, 2);
    this.scene.add(rimLight);

    const noise = createNoiseTexture();
    this.noiseTex = noise;

    this.revealUniforms = {
      uTrail: { value: this.trail },
      uTrailMin: { value: new Vector2(-1e3, -1e3) },
      uTrailMax: { value: new Vector2(1e3, 1e3) },
      uSweep: { value: this.sweepTrail },
      uSweepMin: { value: new Vector2(-1e3, -1e3) },
      uSweepMax: { value: new Vector2(1e3, 1e3) },
      uSweepPace: { value: 0 },
      uSweepWarp: { value: DEFAULT_PARAMS.sweepWarp },
      uSweepLength: { value: DEFAULT_PARAMS.sweepLength },
      uSweepRadius: { value: DEFAULT_PARAMS.sweepRadius },
      uAspect: { value: this.aspect },
      uRadius: { value: DEFAULT_PARAMS.trailRadius },
      uIdleScale: { value: DEFAULT_PARAMS.trailIdleScale },
      uTaper: { value: DEFAULT_PARAMS.trailTaper },
      uTaperIdle: { value: DEFAULT_PARAMS.trailTaperIdle },
      uTaperFast: { value: DEFAULT_PARAMS.trailTaperFast },
      uLength: { value: DEFAULT_PARAMS.trailLength },
      uPace: { value: 0 },
      uGateStart: { value: DEFAULT_PARAMS.paceThreshold },
      uGateWidth: { value: DEFAULT_PARAMS.paceRamp },
      uWarpScale: { value: DEFAULT_PARAMS.revealWarpScale },
      uTime: { value: 0 },
      uThreshold: { value: DEFAULT_PARAMS.revealThreshold },
      uEdge: { value: DEFAULT_PARAMS.revealEdge },
      uWarp: { value: DEFAULT_PARAMS.revealWarp },
      uRevealMix: { value: 0 },
      uNoiseTex: { value: noise },
      uIntro: { value: 0 },
      uBurnStart: { value: DEFAULT_PARAMS.burnStart },
      uBurnSoft: { value: DEFAULT_PARAMS.burnSoftness },
      uBurnGlow: { value: DEFAULT_PARAMS.burnGlow },
      uBurnColor: { value: new Color(readToken("--accent")) },
    };

    // ─── Classic 32-Panel Truncated-Icosahedron Football ─────────────────────
    // Smooth high-res sphere with exact 12 black pentagons + 20 ice-white hexagons,
    // recessed seam grooves, and subtle cyan micro-stitching.
    const footballGeo = new SphereGeometry(1.26, 96, 64);
    const footballMat = new MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.12,
      roughness: 0.42,
      envMapIntensity: 1.15,
    });

    footballMat.onBeforeCompile = (shader) => {
      shader.uniforms.uPentagons = { value: PENTAGON_CENTERS };
      shader.uniforms.uHexagons = { value: HEXAGON_CENTERS };
      shader.uniforms.uSeamAccent = { value: new Color(readToken("--accent")) };

      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vBallDir;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvBallDir = normalize(position);"
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vBallDir;
           uniform vec3 uPentagons[12];
           uniform vec3 uHexagons[20];
           uniform vec3 uSeamAccent;`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
           vec3 dir = normalize(vBallDir);
           float d1 = 10.0;
           float d2 = 10.0;
           bool isPentagon = false;

           for (int i = 0; i < 12; i++) {
             float d = acos(clamp(dot(dir, uPentagons[i]), -1.0, 1.0));
             if (d < d1) {
               d2 = d1;
               d1 = d;
               isPentagon = true;
             } else if (d < d2) {
               d2 = d;
             }
           }

           // Offset hexagon angular distance by 0.0747 rad so pentagon/hexagon
           // edges match a true truncated icosahedron.
           for (int i = 0; i < 20; i++) {
             float d = acos(clamp(dot(dir, uHexagons[i]), -1.0, 1.0)) - 0.0747;
             if (d < d1) {
               d2 = d1;
               d1 = d;
               isPentagon = false;
             } else if (d < d2) {
               d2 = d;
             }
           }

           float gap = d2 - d1;
           float panelMask = smoothstep(0.012, 0.026, gap);
           float pillow = smoothstep(0.0, 0.08, gap);

           // Classic obsidian-black pentagons (#090a0b) & ice-white hexagons (#f4f7f9)
           vec3 pentColor = vec3(0.035, 0.039, 0.045);
           vec3 hexColor = vec3(0.93, 0.95, 0.96);
           vec3 panelColor = isPentagon ? pentColor : hexColor;

           // Subtle panel shading near seams for 3D pillowed leather depth
           panelColor *= mix(0.62, 1.0, pillow);

           // Recessed dark seam with subtle cyan technical accent
           vec3 seamColor = mix(vec3(0.02, 0.02, 0.025), uSeamAccent, 0.22);
           diffuseColor.rgb = mix(seamColor, panelColor, panelMask);`
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
           roughnessFactor = isPentagon ? 0.32 : 0.45;`
        );
    };

    const footballMesh = new Mesh(footballGeo, footballMat);
    footballMesh.renderOrder = 0;
    this.ballPivot.add(footballMesh);

    // Outer dark-themed 32-panel stealth Football shell (dissolves with burn + cursor trail)
    const shellGeo = new SphereGeometry(1.31, 96, 64);
    const shellMat = new MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.35,
      roughness: 0.34,
      side: FrontSide,
      transparent: true,
      depthWrite: false,
      envMapIntensity: 1.35,
    });

    shellMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.revealUniforms);
      shader.uniforms.uPentagons = { value: PENTAGON_CENTERS };
      shader.uniforms.uHexagons = { value: HEXAGON_CENTERS };
      shader.uniforms.uSeamAccent = { value: new Color(readToken("--accent")) };

      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vRevealClip;\nvarying vec3 vShellDir;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShellDir = normalize(position);")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvRevealClip = gl_Position;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec4 vRevealClip;
           varying vec3 vShellDir;
           uniform vec3 uPentagons[12];
           uniform vec3 uHexagons[20];
           uniform vec3 uSeamAccent;
           uniform float uIntro;
           uniform float uBurnStart;
           uniform float uBurnSoft;
           uniform float uBurnGlow;
           uniform vec3 uBurnColor;
           ${buildRevealDeclarations(this.samples)}`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
           vec3 sDir = normalize(vShellDir);
           float sd1 = 10.0;
           float sd2 = 10.0;
           bool sIsPentagon = false;

           for (int i = 0; i < 12; i++) {
             float d = acos(clamp(dot(sDir, uPentagons[i]), -1.0, 1.0));
             if (d < sd1) {
               sd2 = sd1;
               sd1 = d;
               sIsPentagon = true;
             } else if (d < sd2) {
               sd2 = d;
             }
           }

           for (int i = 0; i < 20; i++) {
             float d = acos(clamp(dot(sDir, uHexagons[i]), -1.0, 1.0)) - 0.0747;
             if (d < sd1) {
               sd2 = sd1;
               sd1 = d;
               sIsPentagon = false;
             } else if (d < sd2) {
               sd2 = d;
             }
           }

           float sGap = sd2 - sd1;
           float sPanelMask = smoothstep(0.012, 0.026, sGap);
           float sPillow = smoothstep(0.0, 0.08, sGap);

           // Darker-themed stealth football: obsidian pentagons + dark charcoal-slate hexagons + cyan-tinted seams
           vec3 sPentColor = vec3(0.022, 0.025, 0.032);
           vec3 sHexColor = vec3(0.15, 0.175, 0.21);
           vec3 sPanelColor = (sIsPentagon ? sPentColor : sHexColor) * mix(0.55, 1.0, sPillow);
           vec3 sSeamColor = mix(vec3(0.01, 0.015, 0.02), uSeamAccent, 0.52);
           diffuseColor.rgb = mix(sSeamColor, sPanelColor, sPanelMask);`
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
           roughnessFactor = sIsPentagon ? 0.24 : 0.38;`
        )
        .replace(
          "#include <alphamap_fragment>",
          `#include <alphamap_fragment>
           vec2 revealNdc = vRevealClip.xy / vRevealClip.w;
           float burnFront = smoothstep(uBurnStart, 1.0, uIntro);
           float burnNoise = texture2D(uNoiseTex, revealNdc * 0.5 + 0.5).r;
           float burnHeight = 1.0 - (revealNdc.y * 0.5 + 0.5);
           float burnAt = mix(burnHeight, burnNoise, 0.45);
           float intact = smoothstep(burnFront - uBurnSoft, burnFront + uBurnSoft, burnAt);
           float mask = max(revealTrail(revealNdc), intact);
           diffuseColor.a *= mask * uRevealMix;
           float burnEdge = 4.0 * intact * (1.0 - intact);
           diffuseColor.rgb += uBurnColor * burnEdge * uBurnGlow * uRevealMix;`
        );
    };

    const shellMesh = new Mesh(shellGeo, shellMat);
    shellMesh.renderOrder = 1;
    this.shellMaterial = shellMat;
    this.ballPivot.add(shellMesh);

    // Subtle scanning wireframe wave over the football
    const outlineGeo = new IcosahedronGeometry(1.29, 2);
    outlineGeo.computeBoundingBox();
    const minY = outlineGeo.boundingBox?.min.y ?? -1.29;
    const rangeY = outlineGeo.boundingBox ? outlineGeo.boundingBox.max.y - minY : 2.58;

    this.outlineMaterial = new ShaderMaterial({
      vertexShader: outlineVertex,
      fragmentShader: outlineFragment,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPeriod: { value: DEFAULT_PARAMS.outlinePeriod },
        uStagger: { value: DEFAULT_PARAMS.outlineStagger },
        uOpacity: { value: DEFAULT_PARAMS.outlineOpacity },
        uWidth: { value: DEFAULT_PARAMS.outlineWidth },
        uLightness: { value: DEFAULT_PARAMS.outlineLightness },
        uBase: { value: DEFAULT_PARAMS.outlineBase },
        uRevealMix: { value: 0 },
        uColor: { value: new Color(readToken("--foreground")) },
        uMinY: { value: minY },
        uRangeY: { value: rangeY },
      },
    });
    const outlineMesh = new Mesh(outlineGeo, this.outlineMaterial);
    outlineMesh.renderOrder = 3;
    outlineMesh.visible = this._tier.outline;
    this.outlineMesh = outlineMesh;
    this.ballPivot.add(outlineMesh);

    // Animated Contour Backdrop
    this.backdropMaterial = new ShaderMaterial({
      vertexShader: backdropVertex,
      fragmentShader: buildBackdropFragment(this.samples),
      depthWrite: false,
      uniforms: {
        ...this.revealUniforms,
        uNoiseTex: { value: noise },
        uBackground: { value: new Color(readToken("--background")) },
        uLineColor: { value: new Color(readToken("--surface-soft")) },
        uRevealColor: { value: new Color().setScalar(DEFAULT_PARAMS.bgRevealLightness) },
        uRevealColorAlt: { value: new Color().setScalar(DEFAULT_PARAMS.bgRevealLightnessAlt) },
        uLineScale: { value: DEFAULT_PARAMS.bgLineScale },
        uLineCount: { value: DEFAULT_PARAMS.bgLineCount },
        uLineThickness: { value: DEFAULT_PARAMS.bgLineThickness },
        uLineOpacity: { value: DEFAULT_PARAMS.bgLineOpacity },
        uWaveAmount: { value: DEFAULT_PARAMS.bgWaveAmount },
        uWaveSpeed: { value: DEFAULT_PARAMS.bgWaveSpeed },
        uRevealOpacity: { value: DEFAULT_PARAMS.bgRevealOpacity },
      },
    });
    this.backdropMesh = new Mesh(new PlaneGeometry(1, 1), this.backdropMaterial);
    this.backdropMesh.position.z = BACKDROP_Z;
    this.backdropMesh.renderOrder = -1;
    this.scene.add(this.backdropMesh);

    this.reveal = 1;
    this.renderer.initTexture(noise);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);

    this.ready = true;
    this.onReady?.();
  }

  retune() {
    const fresh = getSceneTier();
    const previous = this._tier;
    const tier = {
      ...fresh,
      antialias: previous.antialias,
      trailSamples: previous.trailSamples,
    };
    this._tier = tier;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.maxDpr));
    if (this.outlineMesh) this.outlineMesh.visible = tier.outline;
    if (!tier.pointerEnabled) this.parkPointer();
    else if (!previous.pointerEnabled) this.pointerSeen = false;
    if (!tier.freeze) this.settled = false;
    return tier;
  }

  parkPointer() {
    this.pointer = { ...STATIC_POSE };
    this.smoothed = { ...STATIC_POSE };
    this.lastSmoothed = { ...STATIC_POSE };
    this.tilt = swing(STATIC_POSE.y, this.params.ballAmpX, this.params.ballCurveX);
    this.yaw = swing(STATIC_POSE.x, this.params.ballAmpY, this.params.ballCurveY);
    this.pointerSeen = false;
  }

  beginRise() {
    this.riseStarted = true;
  }

  setPointer(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    if (!this.pointerSeen) {
      this.pointerSeen = true;
      this.smoothed.x = x;
      this.smoothed.y = y;
      this.lastSmoothed.x = x;
      this.lastSmoothed.y = y;
      this.tilt = swing(y, this.params.ballAmpX, this.params.ballCurveX);
      this.yaw = swing(x, this.params.ballAmpY, this.params.ballCurveY);
    }
  }

  setParams(partial) {
    Object.assign(this.params, partial);
    this.settled = false;
  }

  resize(width, height) {
    this.renderer.setSize(width, height, false);
    this.viewportHeight = Math.max(height, 1);
    this.viewportWidth = Math.max(width, 1);
    this.aspect = width / Math.max(height, 1);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    if (this.revealUniforms) this.revealUniforms.uAspect.value = this.aspect;
  }

  update(time) {
    if (this.disposed || this.settled) return;
    if (this.startTime === null) this.startTime = time;
    const t = (time - this.startTime) / 1000;
    const p = this.params;

    if (this._tier.freeze && this.reveal > 0.995 && this.intro >= 1) {
      this.settled = true;
    }

    this.smoothed.x += (this.pointer.x - this.smoothed.x) * p.pointerLerp;
    this.smoothed.y += (this.pointer.y - this.smoothed.y) * p.pointerLerp;

    if (this.ready) {
      if (this.readyAt === null) this.readyAt = t;
      this.intro = Math.min(1, (t - this.readyAt) / Math.max(p.introDuration, 0.001));
      if (this._tier.freeze) this.intro = 1;
    }

    this.camera.position.z = p.cameraZ;
    this.subjectGroup.scale.setScalar(p.subjectScale);
    this.subjectGroup.position.x = p.subjectX + this.smoothed.x * p.subjectParallax;
    this.subjectGroup.position.y = p.subjectY - this.smoothed.y * p.subjectParallax - this.riseOffset(t, p);

    this.tilt += (swing(this.smoothed.y, p.ballAmpX, p.ballCurveX) - this.tilt) * p.pointerLerp;
    this.yaw += (swing(this.smoothed.x, p.ballAmpY, p.ballCurveY) - this.yaw) * p.pointerLerp;
    this.ballPivot.rotation.x = this.tilt + Math.sin(t * 0.4) * 0.06;
    this.ballPivot.rotation.y = this.yaw + t * 0.18;

    const step = Math.hypot(
      this.smoothed.x - this.lastSmoothed.x,
      this.smoothed.y - this.lastSmoothed.y
    );
    if (this._tier.pointerEnabled) {
      const target = Math.min(1, step / Math.max(p.pacePeak, 1e-5));
      this.pace += (target - this.pace) * (target > this.pace ? p.paceAttack : p.paceRelease);
    } else if (this.intro >= 1 && this._tier.reveal) {
      this.pace = 1;
    }
    this.lastSmoothed.x = this.smoothed.x;
    this.lastSmoothed.y = this.smoothed.y;

    const oldest = this.trail.pop();
    if (oldest) {
      oldest.set(this.smoothed.x, -this.smoothed.y);
      this.trail.unshift(oldest);
    }

    const autoEnabled =
      p.autoSweepAmount > 0 && !this._tier.freeze && this.intro >= 1;
    if (autoEnabled) {
      const cycle = t % Math.max(p.autoSweepPeriod, 0.001);
      const stroke = Math.max(p.autoSweepStroke, 0.05);
      const leg = Math.floor(cycle / stroke) % 3;
      const local = Math.min(1, (cycle % stroke) / stroke);
      const eased = 1 - (1 - local) * (1 - local);
      const pts = [
        { x: -0.75, y: -0.5 },
        { x: 0.72, y: -0.1 },
        { x: -0.65, y: 0.25 },
        { x: 0.75, y: 0.55 },
      ];
      const from = pts[leg];
      const to = pts[leg + 1];
      const sx = (from.x + (to.x - from.x) * eased) * p.autoSweepAmount;
      const sy = (from.y + (to.y - from.y) * eased) * p.autoSweepAmount;
      this.sweepPace = Math.min(1, Math.hypot(sx - this.sweepTrail[0].x, -sy - this.sweepTrail[0].y) / 0.03);
      const oldSweep = this.sweepTrail.pop();
      if (oldSweep) {
        oldSweep.set(sx, -sy);
        this.sweepTrail.unshift(oldSweep);
      }
    } else {
      this.sweepPace *= 0.9;
    }

    if (this.revealUniforms) {
      this.revealUniforms.uAspect.value = this.aspect;
      this.revealUniforms.uPace.value = this.pace;
      this.revealUniforms.uTime.value = t * p.revealSpeed;
      this.revealUniforms.uRevealMix.value = this.reveal;
      this.revealUniforms.uIntro.value = this.intro;
      this.revealUniforms.uSweepPace.value = this.sweepPace;
      this.writeTrailBounds(
        this.trail,
        p.trailLength,
        p.revealWarp,
        p.trailRadius,
        this.revealUniforms.uTrailMin.value,
        this.revealUniforms.uTrailMax.value
      );
      this.writeTrailBounds(
        this.sweepTrail,
        p.sweepLength,
        p.sweepWarp,
        p.sweepRadius,
        this.revealUniforms.uSweepMin.value,
        this.revealUniforms.uSweepMax.value
      );
    }

    if (this.backdropMesh && this.backdropMaterial) {
      const distance = this.camera.position.z - BACKDROP_Z;
      const height = 2 * distance * Math.tan((this.camera.fov * Math.PI) / 360) * 1.06;
      this.backdropMesh.scale.set(height * this.aspect, height, 1);
    }

    if (this.outlineMaterial) {
      const outline = this.outlineMaterial.uniforms;
      outline.uTime.value = t;
      outline.uRevealMix.value = this.reveal * this.burnProgress(p);
    }

    this.renderer.render(this.scene, this.camera);
  }

  riseOffset(t, p) {
    if (this._tier.freeze || p.riseDistance === 0) return 0;
    let remaining = 1;
    if (this.riseStarted) {
      if (this.riseAt === null) this.riseAt = t;
      const u = Math.min(1, (t - this.riseAt) / Math.max(p.riseDuration, 0.001));
      remaining = 1 - (1 - (1 - u) * (1 - u));
    }
    if (remaining <= 0) return 0;
    const visible = 2 * p.cameraZ * Math.tan((this.camera.fov * Math.PI) / 360);
    return remaining * p.riseDistance * (visible / this.viewportHeight);
  }

  burnProgress(p) {
    const span = Math.max(1 - p.burnStart, 1e-4);
    const x = Math.min(1, Math.max(0, (this.intro - p.burnStart) / span));
    return x * x * (3 - 2 * x);
  }

  writeTrailBounds(trail, length, warp, radius, min, max) {
    const active = Math.min(trail.length, Math.ceil(length * (this.samples - 1)) + 1);
    const margin = radius + warp * 0.22 + 0.05;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < active; i++) {
      const s = trail[i];
      const x = s.x * this.aspect;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    min.set(minX - margin, minY - margin);
    max.set(maxX + margin, maxY + margin);
  }

  dispose() {
    this.disposed = true;
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        for (const v of Object.values(m)) {
          if (v instanceof Texture) v.dispose();
        }
        m.dispose();
      }
    });
    this.renderer.dispose();
  }
}
