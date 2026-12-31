import * as THREE from 'three';
import { AI_CONFIG } from '../config/aiConfig.js';
import { MAPS, THEMES, MODES, TRUCK_COLORS } from '../config/gameConfig.js';
import { AudioEngine } from './audioEngine.js';
import { createLotusPanelTexture, createAsphaltMaps, createCargoTextures } from './textures.js';

export class HighwayCargoEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks; // { onHudUpdate, onCountdown, onBanner, onFinish, onFail }
    this.audio = new AudioEngine();
    this.disposed = false;

    this.config = {
      modeId: 'race',
      mapId: 'mumbai_port',
      themeId: 'sunset',
      level: 1,
      truckColorId: 'classic_blue'
    };

    this.input = { gas: false, brake: false, left: false, right: false };
    this.state = {
      inMenu: true, menuOrbit: 0.45,
      started: false, paused: false, finished: false, failed: false,
      countdownActive: false, countdownTimer: 0, countdownStep: 0,
      s: 15, lap: 1, totalLaps: 3, totalDist: 15, lateral: 3.0,
      x: 0, y: 0, z: 0, heading: 0, pitch: 0,
      speed: 0, steer: 0, wheelSpin: 0,
      nitro: 100, isNitro: false, nitroBurst: false,
      stability: 100, cargoTilt: 0,
      hitCooldown: 0, shake: 0, position: 6,
      skidTimer: 0, flipped: false, flipAngle: 0,
      timeLeft: 110, distanceKm: 0
    };

    this._initRenderer();
    this._initLightsAndSky();
    this._initTextures();
    this._initWorldGroup();
    this._initTrucks();
    this._initRainAndParticles();
    this.applyWorldConfig(this.config);
    this._bindResize();

    this.clock = new THREE.Clock();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.camInit = false;
    this._hudAccum = 0;

    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd4844a, 0.00145);
    this.camera = new THREE.PerspectiveCamera(58, this.container.clientWidth / Math.max(1, this.container.clientHeight), 0.2, 1800);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);
  }

  _initLightsAndSky() {
    this.skyUniforms = {
      sunDir: { value: new THREE.Vector3(-0.36, 0.16, -0.92).normalize() },
      topCol: { value: new THREE.Vector3(0.32, 0.45, 0.66) },
      midCol: { value: new THREE.Vector3(0.95, 0.56, 0.30) }
    };
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1250, 28, 18),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 sunDir; uniform vec3 topCol; uniform vec3 midCol; varying vec3 vD;
          void main(){
            float h = vD.y;
            vec3 col = h >= 0.0 ? mix(midCol, topCol, pow(h, 0.55)) : mix(midCol, vec3(0.18,0.14,0.12), pow(-h, 0.5));
            float s = max(dot(normalize(vD), normalize(sunDir)), 0.0);
            col += vec3(1.0, 0.94, 0.78) * pow(s, 180.0) * 2.8;
            col += midCol * pow(s, 8.0) * 0.42;
            gl_FragColor = vec4(col, 1.0);
          }`
      })
    );
    this.scene.add(this.skyDome);

    this.hemiLight = new THREE.HemisphereLight(0xffc994, 0x261a14, 0.52);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffa952, 2.35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -80; this.sunLight.shadow.camera.right = 80;
    this.sunLight.shadow.camera.top = 80; this.sunLight.shadow.camera.bottom = -80;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight, this.sunLight.target);
  }

  _initTextures() {
    this.lotus3Tex = createLotusPanelTexture(3);
    this.lotus5Tex = createLotusPanelTexture(5);
    this.asphaltMaps = createAsphaltMaps();
    this.cargoTex = createCargoTextures();
    this.ropeMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.92 });
    this.nitroOuterMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.nitroCoreMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  }

  _initWorldGroup() {
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.fallingItems = [];
    this.particles = [];
  }

  _buildRoadAndScenery(mapCfg, themeCfg) {
    // Dispose previous world meshes
    while (this.worldGroup.children.length) {
      const ch = this.worldGroup.children[0];
      this.worldGroup.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
    }

    this.roadWidth = mapCfg.roadWidth;
    const loopPts = [];
    const N = 40;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const radX = 330 + Math.sin(a * 3) * mapCfg.curveAmp;
      const radZ = 310 + Math.cos(a * 2) * (mapCfg.curveAmp * 0.72);
      const y = Math.sin(a * 2 + 0.5) * mapCfg.hillAmp + Math.cos(a * 4) * (mapCfg.hillAmp * 0.35);
      loopPts.push(new THREE.Vector3(Math.cos(a) * radX, y, Math.sin(a) * radZ));
    }
    this.roadCurve = new THREE.CatmullRomCurve3(loopPts, true, 'catmullrom', 0.5);
    this.loopLen = this.roadCurve.getLength();

    const buildStrip = (lOff, rOff, lY, rY, mat, segs) => {
      const pos = [], uvs = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const s = (i / segs) * this.loopLen;
        const r = this.sampleRoad(s);
        const a = r.pos.clone().addScaledVector(r.right, lOff); a.y += lY;
        const b = r.pos.clone().addScaledVector(r.right, rOff); b.y += rY;
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        uvs.push(0, i / segs, 1, i / segs);
        if (i < segs) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
      this.worldGroup.add(m);
    };

    const roadMat = new THREE.MeshStandardMaterial({
      map: this.asphaltMaps.map,
      bumpMap: this.asphaltMaps.bumpMap,
      bumpScale: 0.04,
      roughnessMap: this.asphaltMaps.roughnessMap,
      roughness: themeCfg.rain || mapCfg.id === 'snow_pass' ? 0.32 : 0.72,
      metalness: themeCfg.rain || mapCfg.id === 'snow_pass' ? 0.35 : 0.08
    });
    buildStrip(-this.roadWidth / 2, this.roadWidth / 2, 0, 0, roadMat, 380);

    const cliffMat = new THREE.MeshStandardMaterial({ color: mapCfg.cliffColor, roughness: 0.94 });
    const groundMat = new THREE.MeshStandardMaterial({ color: mapCfg.groundColor, roughness: 0.92 });
    buildStrip(this.roadWidth / 2, this.roadWidth / 2 + 42, 0, mapCfg.hillAmp > 10 ? 28 : 4, cliffMat, 200);
    buildStrip(-this.roadWidth / 2 - 48, -this.roadWidth / 2, mapCfg.hillAmp > 10 ? -24 : -2, 0, groundMat, 200);

    // Guardrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.3 });
    buildStrip(-this.roadWidth / 2 - 0.15, -this.roadWidth / 2 + 0.15, 0.95, 0.95, railMat, 180);
    buildStrip(this.roadWidth / 2 - 0.15, this.roadWidth / 2 + 0.15, 0.95, 0.95, railMat, 180);

    // Yellow Chevron Signs
    const signGeo = new THREE.BoxGeometry(1.1, 1.1, 0.12);
    const signMat = new THREE.MeshStandardMaterial({ map: this.cargoTex.chevron, roughness: 0.45 });
    for (let s = 35; s < this.loopLen; s += 62) {
      const r = this.sampleRoad(s);
      const sign = new THREE.Mesh(signGeo, signMat);
      sign.position.copy(r.pos).addScaledVector(r.right, this.roadWidth / 2 + 0.8);
      sign.position.y += 1.65;
      sign.rotation.y = Math.atan2(r.tan.x, r.tan.z);
      this.worldGroup.add(sign);
    }

    // Starting Grid Markings (6 boxes, 2 per row)
    this.gridSlots = [
      { s: 38.0, lat: -3.0 }, { s: 38.0, lat: 3.0 },
      { s: 26.5, lat: -3.0 }, { s: 26.5, lat: 3.0 },
      { s: 15.0, lat: -3.0 }, { s: 15.0, lat: 3.0 }
    ];
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const rLine = this.sampleRoad(43.5);
    const startLine = new THREE.Mesh(new THREE.PlaneGeometry(this.roadWidth - 1.2, 1.3), lineMat);
    startLine.position.copy(rLine.pos).add(new THREE.Vector3(0, 0.08, 0));
    startLine.rotation.order = 'YXZ';
    startLine.rotation.y = Math.atan2(rLine.tan.x, rLine.tan.z);
    startLine.rotation.x = -Math.PI / 2 - rLine.pitch;
    this.worldGroup.add(startLine);

    const boxMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    this.gridSlots.forEach(slot => {
      const rg = this.sampleRoad(slot.s);
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.35), boxMat);
      bar.position.copy(rg.pos).addScaledVector(rg.right, slot.lat).addScaledVector(rg.tan, 4.3).add(new THREE.Vector3(0, 0.07, 0));
      bar.rotation.order = 'YXZ';
      bar.rotation.y = Math.atan2(rg.tan.x, rg.tan.z);
      bar.rotation.x = -Math.PI / 2 - rg.pitch;
      this.worldGroup.add(bar);
    });

    // Map-Specific Scenery Props
    const propMat = new THREE.MeshStandardMaterial({
      color: mapCfg.accent === 'port' ? 0xea580c : mapCfg.accent === 'desert' ? 0xd97706 : mapCfg.accent === 'snow' ? 0xe2e8f0 : 0x166534,
      roughness: 0.85
    });
    const propGeo = mapCfg.accent === 'port'
      ? new THREE.BoxGeometry(8, 4.5, 14)
      : mapCfg.accent === 'desert'
      ? new THREE.ConeGeometry(12, 9, 6)
      : new THREE.ConeGeometry(3.2, 11, 7);

    for (let i = 0; i < 65; i++) {
      const r = this.sampleRoad((i / 65) * this.loopLen);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = this.roadWidth / 2 + 12 + (i % 5) * 6;
      const p = new THREE.Mesh(propGeo, propMat);
      p.position.copy(r.pos).addScaledVector(r.right, side * dist);
      p.position.y += mapCfg.accent === 'port' ? 2.2 : 4.5;
      this.worldGroup.add(p);
    }
  }

  sampleRoad(s) {
    const wrapped = ((s % this.loopLen) + this.loopLen) % this.loopLen;
    const t = wrapped / this.loopLen;
    const pos = this.roadCurve.getPointAt(t);
    const tan = this.roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
    const pitch = Math.asin(THREE.MathUtils.clamp(tan.y, -0.35, 0.35));
    return { t, pos, tan, right, pitch };
  }

  findNearestRoadS(x, z, hintS) {
    let bestS = hintS, bestD2 = Infinity;
    for (let off = -30; off <= 30; off += 2.0) {
      const cand = hintS + off;
      const p = this.sampleRoad(cand).pos;
      const dx = x - p.x, dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestS = cand; }
    }
    for (let off = -2.0; off <= 2.0; off += 0.25) {
      const cand = bestS + off;
      const p = this.sampleRoad(cand).pos;
      const dx = x - p.x, dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestS = cand; }
    }
    const r = this.sampleRoad(bestS);
    const along = (x - r.pos.x) * r.tan.x + (z - r.pos.z) * r.tan.z;
    const finalS = bestS + along;
    const rf = this.sampleRoad(finalS);
    const lat = (x - rf.pos.x) * rf.right.x + (z - rf.pos.z) * rf.right.z;
    return {
      s: ((finalS % this.loopLen) + this.loopLen) % this.loopLen,
      rawDelta: finalS - hintS,
      lat,
      road: rf
    };
  }

  _createIndianTruck(isPlayer, cabinHex) {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const chassisM = new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.6, roughness: 0.55 });
    const redBodyM = new THREE.MeshStandardMaterial({ color: 0xd9381e, roughness: 0.45, metalness: 0.2 });
    const cabinM = new THREE.MeshStandardMaterial({ color: cabinHex, metalness: 0.42, roughness: 0.34 });
    const chromeM = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.14 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 });
    const lotusSideM = new THREE.MeshStandardMaterial({ map: this.lotus5Tex, roughness: 0.42 });
    const lotusBackM = new THREE.MeshStandardMaterial({ map: this.lotus3Tex, roughness: 0.42 });
    const tailGlowM = new THREE.MeshBasicMaterial({ color: 0xff2200 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 7.6), chassisM);
    chassis.position.set(0, 0.78, -0.4); chassis.castShadow = true; body.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.05, 2.15), cabinM);
    cab.position.set(0, 2.02, 2.38); cab.castShadow = true; body.add(cab);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 0.9), cabinM);
    nose.position.set(0, 1.56, 3.65); body.add(nose);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.78, 0.1), glassM);
    ws.position.set(0, 2.35, 3.45); body.add(ws);

    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 5.5), redBodyM);
    bedFloor.position.set(0, 1.12, -1.55); body.add(bedFloor);

    const sideGeo = new THREE.BoxGeometry(0.14, 1.28, 5.45);
    [-1.22, 1.22].forEach(x => {
      const sp = new THREE.Mesh(sideGeo, lotusSideM);
      sp.position.set(x, 1.84, -1.55); sp.castShadow = true; body.add(sp);
    });
    const backGate = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.28, 0.14), lotusBackM);
    backGate.position.set(0, 1.84, -4.25); backGate.castShadow = true; body.add(backGate);

    [-0.96, -0.76, 0.76, 0.96].forEach(x => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.08), tailGlowM);
      tl.position.set(x, 1.02, -4.34); body.add(tl);
    });

    // Dual Exhaust Pipes & Blue Nitro Cones
    const flames = [];
    [-0.46, 0.46].forEach(x => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.75, 12), chromeM);
      pipe.rotation.x = Math.PI / 2; pipe.position.set(x, 0.72, -4.46); body.add(pipe);
      if (isPlayer) {
        const fg = new THREE.Group(); fg.position.set(x, 0.72, -4.85);
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.2, 14), this.nitroOuterMat);
        outer.rotation.x = -Math.PI / 2; outer.position.z = -1.5; fg.add(outer);
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.15, 2.2, 12), this.nitroCoreMat);
        core.rotation.x = -Math.PI / 2; core.position.z = -1.0; fg.add(core);
        body.add(fg); flames.push(fg);
      }
    });

    // Headlights (active in Night / Monsoon themes)
    let headlights = null;
    if (isPlayer) {
      headlights = new THREE.SpotLight(0xfff6d6, 0, 75, Math.PI / 4, 0.45, 1.2);
      headlights.position.set(0, 1.5, 4.1);
      headlights.target.position.set(0, 0.2, 26);
      body.add(headlights, headlights.target);
    }

    // 10 Wheels
    const tireM = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.9 });
    const rimM = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.35 });
    const makeWheel = (isDual) => {
      const g = new THREE.Group();
      const offsets = isDual ? [-0.21, 0.21] : [0];
      offsets.forEach(ox => {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.34, 16), tireM);
        t.rotation.z = Math.PI / 2; t.position.x = ox; t.castShadow = true; g.add(t);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.36, 10), rimM);
        rim.rotation.z = Math.PI / 2; rim.position.x = ox; g.add(rim);
      });
      return g;
    };
    const steerPivots = [], spinWheels = [];
    [-1.12, 1.12].forEach(x => {
      const p = new THREE.Group(); p.position.set(x, 0.54, 2.75);
      const w = makeWheel(false); p.add(w); body.add(p); steerPivots.push(p); spinWheels.push(w);
    });
    [-1.85, -3.2].forEach(z => [-1.06, 1.06].forEach(x => {
      const w = makeWheel(true); w.position.set(x, 0.54, z); body.add(w); spinWheels.push(w);
    }));

    // Stacked Cargo
    const cargoGroup = new THREE.Group(); cargoGroup.position.set(0, 1.24, -1.6); body.add(cargoGroup);
    const items = [];
    const blueDrumM = new THREE.MeshStandardMaterial({ map: this.cargoTex.blueDrum, metalness: 0.55, roughness: 0.28 });
    const sackM = new THREE.MeshStandardMaterial({ map: this.cargoTex.jute, roughness: 0.95 });
    const crateM = new THREE.MeshStandardMaterial({ map: this.cargoTex.crate, roughness: 0.78 });

    [-0.76, 0, 0.76].forEach(x => {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.15, 14), blueDrumM);
      d.position.set(x, 1.2, -2.35); d.castShadow = true; cargoGroup.add(d); items.push(d);
    });
    [1.25, 1.8].forEach(y => [-0.62, 0, 0.62].forEach(x => {
      const sk = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), sackM);
      sk.scale.set(1.1, 0.68, 1.45); sk.position.set(x, y, -1.15); sk.castShadow = true; cargoGroup.add(sk); items.push(sk);
    }));
    [0.55, 1.45, 2.35].forEach(y => [-0.65, 0.65].forEach(x => {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.86, 1.65), crateM);
      cr.position.set(x, y, 0.65); cr.castShadow = true; cargoGroup.add(cr); items.push(cr);
    }));
    [-2.35, -1.15, 0.2, 1.2].forEach(z => {
      const rp = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.06, 0.06), this.ropeMat);
      rp.position.set(0, z > -0.5 ? 2.82 : 2.15, z); cargoGroup.add(rp);
    });

    return { root, body, cabinM, cargoGroup, items, steerPivots, spinWheels, flames, headlights };
  }

  _initTrucks() {
    this.player = this._createIndianTruck(true, 0x0b63b8);
    this.nitroLight = new THREE.PointLight(0x38bdf8, 0, 14);
    this.nitroLight.position.set(0, 0.85, -5.8);
    this.player.body.add(this.nitroLight);
    this.scene.add(this.player.root);

    this.rivals = [];
    const rivalColors = [0x15803d, 0x9333ea, 0xb91c1c, 0x0f766e, 0xd97706];
    for (let i = 0; i < 5; i++) {
      const tr = this._createIndianTruck(false, rivalColors[i]);
      this.scene.add(tr.root);
      this.rivals.push({
        mesh: tr, s: 15, totalDist: 15, lat: 0, targetLat: 0, latVel: 0, steer: 0,
        baseSpeed: AI_CONFIG.baseSpeeds[i], accel: AI_CONFIG.baseAccels[i], speed: 0,
        laneCooldown: 0, skidTimer: 0, out: false, flipAngle: 0, slideVel: 0
      });
    }
  }

  _initRainAndParticles() {
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.25, transparent: true, opacity: 0.65 });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  _spawnCrashFX(worldPos) {
    const smokeM = new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.78 });
    const sparkM = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 10; i++) {
      const isSpark = i < 5;
      const m = new THREE.Mesh(new THREE.SphereGeometry(isSpark ? 0.14 : 0.45, 6, 6), isSpark ? sparkM : smokeM);
      m.position.copy(worldPos).add(new THREE.Vector3((Math.random() - 0.5) * 2, 1.0, (Math.random() - 0.5) * 2));
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 9, 3 + Math.random() * 5, (Math.random() - 0.5) * 9),
        life: isSpark ? 0.6 : 1.4
      });
    }
  }

  _scatterCargo(truck) {
    truck.items.slice(0, 5).forEach(item => {
      if (!item.visible) return;
      const wp = new THREE.Vector3();
      item.getWorldPosition(wp);
      const cl = item.clone();
      cl.position.copy(wp);
      this.scene.add(cl);
      item.visible = false;
      this.fallingItems.push({
        mesh: cl,
        vel: new THREE.Vector3((Math.random() - 0.5) * 8, 5 + Math.random() * 4, (Math.random() - 0.5) * 8)
      });
    });
  }

  applySettings(settings) {
    this.audio.applySettings(settings);
    if (!settings) return;
    const q = settings.quality || 'high';
    this.renderer.setPixelRatio(q === 'low' ? 1 : q === 'medium' ? 1.4 : Math.min(window.devicePixelRatio || 1, 2));
    this.sunLight.castShadow = q !== 'low';
    this.renderer.shadowMap.enabled = q !== 'low';
  }

  setTruckColor(colorId) {
    this.config.truckColorId = colorId;
    const c = TRUCK_COLORS.find(t => t.id === colorId) || TRUCK_COLORS[0];
    this.player.cabinM.color.setHex(c.cabinHex);
  }

  applyWorldConfig(cfg) {
    this.config = { ...this.config, ...cfg };
    const mapCfg = MAPS.find(m => m.id === this.config.mapId) || MAPS[0];
    const themeCfg = THEMES.find(t => t.id === this.config.themeId) || THEMES[1];
    const modeCfg = MODES.find(m => m.id === this.config.modeId) || MODES[0];

    this.currentMap = mapCfg;
    this.currentTheme = themeCfg;
    this.currentMode = modeCfg;

    this.skyUniforms.topCol.value.set(...themeCfg.skyTop);
    this.skyUniforms.midCol.value.set(...themeCfg.skyMid);
    this.scene.fog.color.setHex(themeCfg.fogHex);
    this.scene.fog.density = themeCfg.fogDensity;
    this.sunLight.color.setHex(themeCfg.sunHex);
    this.sunLight.intensity = themeCfg.sunIntensity;
    this.hemiLight.color.setHex(themeCfg.hemiSky);
    this.hemiLight.groundColor.setHex(themeCfg.hemiGround);
    this.hemiLight.intensity = themeCfg.hemiIntensity;
    this.renderer.toneMappingExposure = themeCfg.exposure;
    this.rainPoints.visible = !!themeCfg.rain;
    if (this.player.headlights) this.player.headlights.intensity = themeCfg.headlights ? 6.5 : 0;

    this.setTruckColor(this.config.truckColorId);
    this._buildRoadAndScenery(mapCfg, themeCfg);
    this.resetRace(false);
  }

  startRace(cfg) {
    this.audio.init();
    this.applyWorldConfig(cfg || this.config);
    this.state.inMenu = false;
    this.state.started = true;
    this.state.paused = false;
    this.camInit = false;
    this.resetRace(true);
  }

  returnToMenu() {
    this.state.inMenu = true;
    this.state.started = false;
    this.state.paused = false;
    this.state.countdownActive = false;
    this.audio.stopHorn();
    this.resetRace(false);
  }

  setPaused(val) {
    this.state.paused = val;
    if (val) this.audio.stopHorn();
  }

  stopAll() {
    this.state.inMenu = true;
    this.state.started = false;
    this.state.paused = true;
    this.audio.stopAll();
  }

  triggerNitroBurst() {
    const st = this.state;
    if (!st.started || st.paused || st.finished || st.failed || st.countdownActive) return;
    if (!st.nitroBurst && st.nitro >= 99.5) {
      st.nitroBurst = true;
      this.callbacks.onBanner?.('FULL NITRO BOOST!');
      this.audio.playTone([280, 440, 620], 0.25, 0.08);
    }
  }

  resetRace(withCountdown = false) {
    this.fallingItems.forEach(f => this.scene.remove(f.mesh));
    this.fallingItems = [];
    this.particles.forEach(p => this.scene.remove(p.mesh));
    this.particles = [];

    const pSlot = this.gridSlots[5];
    const modeCfg = this.currentMode || MODES[0];
    const st = this.state;
    Object.assign(st, {
      s: pSlot.s, lap: 1, totalLaps: modeCfg.laps, totalDist: pSlot.s, lateral: pSlot.lat,
      speed: 0, steer: 0, nitro: 100, isNitro: false, nitroBurst: false,
      stability: 100, cargoTilt: 0, finished: false, failed: false, paused: false,
      hitCooldown: 0, shake: 0, position: modeCfg.id === 'race' ? 6 : 1,
      skidTimer: 0, flipped: false, flipAngle: 0,
      timeLeft: modeCfg.timeLimit || 110, distanceKm: 0,
      countdownActive: false, countdownTimer: 0, countdownStep: 0
    });

    this.player.items.forEach(it => { it.visible = true; });
    this.player.body.rotation.set(0, 0, 0);

    const r0 = this.sampleRoad(st.s);
    const p0 = r0.pos.clone().addScaledVector(r0.right, st.lateral);
    st.x = p0.x; st.y = p0.y; st.z = p0.z;
    st.heading = Math.atan2(r0.tan.x, r0.tan.z);
    st.pitch = r0.pitch;

    const showRivals = modeCfg.id === 'race';
    this.rivals.forEach((rv, i) => {
      const slot = this.gridSlots[i];
      rv.mesh.root.visible = showRivals;
      rv.mesh.items.forEach(it => { it.visible = true; });
      rv.mesh.body.rotation.set(0, 0, 0);
      Object.assign(rv, {
        s: slot.s, totalDist: slot.s, lat: slot.lat, targetLat: slot.lat,
        latVel: 0, steer: 0, speed: 0, laneCooldown: 0.6 + i * 0.25,
        skidTimer: 0, out: false, flipAngle: 0, slideVel: 0,
        baseSpeed: AI_CONFIG.baseSpeeds[i], accel: AI_CONFIG.baseAccels[i]
      });
    });

    this._syncPlayer();
    this._syncRivalsVisuals();

    if (withCountdown) {
      st.countdownActive = true;
      st.countdownTimer = 3.0;
      st.countdownStep = 3;
      this.callbacks.onCountdown?.('3', false);
      this.audio.playTone([330], 0.16, 0.08);
    } else {
      this.callbacks.onCountdown?.('', false);
    }
  }

  _syncPlayer() {
    const st = this.state;
    this.player.root.position.set(st.x, st.y, st.z);
    this.player.root.rotation.set(0, st.heading, 0);
    this.player.body.rotation.x = -st.pitch;
    this.player.body.rotation.z = st.flipped
      ? st.flipAngle
      : THREE.MathUtils.clamp(st.steer * (st.speed * 0.0055), -0.09, 0.09);
    this.player.cargoGroup.rotation.z = st.cargoTilt * 0.28;
  }

  _syncRivalsVisuals() {
    this.rivals.forEach(rv => {
      if (!rv.mesh.root.visible) return;
      const rr = this.sampleRoad(rv.s);
      const roadYaw = Math.atan2(rr.tan.x, rr.tan.z);
      rv.mesh.root.position.copy(rr.pos.clone().addScaledVector(rr.right, rv.lat));
      rv.mesh.root.rotation.set(0, roadYaw + rv.steer * 0.32, 0);
      rv.mesh.body.rotation.x = -rr.pitch;
      rv.mesh.body.rotation.z = rv.out ? rv.flipAngle : THREE.MathUtils.clamp(rv.steer * 0.18, -0.07, 0.07);
    });
  }

  _triggerFail(reason) {
    if (this.state.failed || this.state.finished) return;
    this.state.failed = true;
    this.audio.stopHorn();
    this._scatterCargo(this.player);
    this._spawnCrashFX(this.player.root.position);
    this.audio.playTone([115, 60], 0.45, 0.14);
    this.callbacks.onFail?.({ reason, distanceKm: this.state.distanceKm });
  }

  _triggerWin() {
    if (this.state.finished || this.state.failed) return;
    this.state.finished = true;
    this.state.speed = 0;
    this.audio.stopHorn();

    const won = this.currentMode.id === 'race' ? this.state.position <= 3 : true;
    const stars = !won ? 0 : (this.state.position === 1 && this.state.stability > 70 ? 3 : this.state.position <= 2 ? 2 : 1);
    this.audio.playTone(won ? [440, 554, 659] : [220, 185], 0.45, 0.1);
    this.callbacks.onFinish?.({
      won,
      position: this.state.position,
      stars,
      level: this.config.level,
      modeId: this.currentMode.id,
      distanceKm: this.state.distanceKm
    });
  }

  _signedLoopDelta(a, b) {
    let d = (b - a) % this.loopLen;
    if (d > this.loopLen * 0.5) d -= this.loopLen;
    if (d < -this.loopLen * 0.5) d += this.loopLen;
    return d;
  }

  _step(dt) {
    // Animate scattered cargo & crash particles even after fail
    this.fallingItems.forEach(f => {
      f.vel.y -= 15 * dt;
      f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.rotation.x += 4 * dt; f.mesh.rotation.z += 3 * dt;
    });
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 6 * dt;
      if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
    }

    const st = this.state;
    if (st.flipped && st.flipAngle < Math.PI * 0.48) {
      st.flipAngle = Math.min(Math.PI * 0.48, st.flipAngle + dt * 3.8);
      this._syncPlayer();
    }

    if (!st.started || st.paused || st.finished || st.failed) return;

    // 3, 2, 1, GO! Countdown Gate
    if (st.countdownActive) {
      st.speed = 0;
      const tSteerIdle = (this.input.left ? 1 : 0) * 0.42 - (this.input.right ? 1 : 0) * 0.42;
      st.steer = THREE.MathUtils.lerp(st.steer, tSteerIdle, Math.min(1, dt * 8));
      this.player.steerPivots.forEach(p => { p.rotation.y = st.steer; });
      st.countdownTimer -= dt;
      const nextStep = Math.ceil(st.countdownTimer);
      if (nextStep > 0 && nextStep < st.countdownStep) {
        st.countdownStep = nextStep;
        this.callbacks.onCountdown?.(String(nextStep), false);
        this.audio.playTone([330], 0.16, 0.08);
      }
      if (st.countdownTimer <= 0) {
        st.countdownActive = false;
        this.callbacks.onCountdown?.('GO!', true);
        this.audio.playTone([523, 659], 0.32, 0.11);
      }
      this._syncPlayer();
      this._syncRivalsVisuals();
      return;
    }

    // Time Trial countdown
    if (this.currentMode.id === 'time_trial') {
      st.timeLeft = Math.max(0, st.timeLeft - dt);
      if (st.timeLeft <= 0) { this._triggerFail('Time expired before finishing the sprint!'); return; }
    }

    // One-Tap Full-Tank Nitro
    if (st.nitroBurst) {
      st.nitro = Math.max(0, st.nitro - dt * 24);
      if (st.nitro <= 0.1) { st.nitro = 0; st.nitroBurst = false; }
    } else {
      st.nitro = Math.min(100, st.nitro + dt * 7.5);
    }
    const canNitro = st.nitroBurst;
    st.isNitro = canNitro;

    const grip = (this.currentMap?.grip || 1.0) * (this.currentTheme?.rain ? 0.86 : 1.0);
    const maxSpd = canNitro ? 52 : 38;
    let accel = -Math.sin(st.pitch) * 6;
    if (canNitro) accel += 22;
    else if (this.input.gas) accel += 11.5 * (1 - st.speed / (maxSpd * 1.15));
    else if (this.input.brake) accel += st.speed > 0.5 ? -22 * grip : -6.5;
    else accel += -Math.sign(st.speed) * Math.min(Math.abs(st.speed) * 0.45 + 0.5, Math.abs(st.speed) / dt);

    st.speed = THREE.MathUtils.clamp(st.speed + accel * dt, -9, maxSpd);
    if (Math.abs(st.speed) < 0.05 && !this.input.gas && !this.input.brake && !canNitro) st.speed = 0;

    // 100% Manual Steering (adjusted by grip & medium-hit skid recovery)
    st.skidTimer = Math.max(0, st.skidTimer - dt);
    const tSteer = (this.input.left ? 1 : 0) * 0.52 - (this.input.right ? 1 : 0) * 0.52;
    const skidWobble = st.skidTimer > 0 ? Math.sin(st.skidTimer * 18) * 0.18 : 0;
    st.steer = THREE.MathUtils.lerp(st.steer, tSteer + skidWobble, Math.min(1, dt * (7.5 * grip + 1.5)));

    const speedFactor = THREE.MathUtils.clamp(Math.abs(st.speed) / 5.5, 0, 1);
    const highSpeedDamp = 1 / (1 + Math.abs(st.speed) * 0.014);
    const dirSign = st.speed >= 0 ? 1 : -1;
    st.heading += st.steer * 2.55 * grip * speedFactor * highSpeedDamp * dirSign * dt;

    const fx = Math.sin(st.heading), fz = Math.cos(st.heading);
    st.x += fx * st.speed * dt;
    st.z += fz * st.speed * dt;

    const prevS = st.s;
    const proj = this.findNearestRoadS(st.x, st.z, prevS);
    st.s = proj.s;
    st.lateral = proj.lat;
    const bumpY = this.currentMap.bumps > 0 ? Math.sin(st.s * 0.45) * this.currentMap.bumps * 0.22 : 0;
    st.y = proj.road.pos.y + bumpY;
    st.pitch = proj.road.pitch * (fx * proj.road.tan.x + fz * proj.road.tan.z);

    st.totalDist = Math.max(0, st.totalDist + proj.rawDelta);
    st.distanceKm = st.totalDist / 1000;

    if (prevS > this.loopLen * 0.8 && st.s < this.loopLen * 0.2 && proj.rawDelta > 0) {
      st.lap++;
      if (this.currentMode.id !== 'endless' && st.lap > st.totalLaps) { this._triggerWin(); return; }
      this.callbacks.onBanner?.(`LAP ${st.lap}/${st.totalLaps}`);
    }

    // Cargo Stability + Sharp-Turn High-Speed Rollover Check
    const stress = Math.abs(st.steer) * (Math.abs(st.speed) / 26) + (canNitro ? 0.30 : 0);
    st.cargoTilt = THREE.MathUtils.lerp(st.cargoTilt, THREE.MathUtils.clamp(st.steer * (st.speed / 24), -1, 1), dt * 6);
    if (stress > AI_CONFIG.impacts.sharpTurnFlipStress && Math.abs(st.speed) > 34) {
      st.flipped = true;
      this._triggerFail('Sharp turn at extreme speed rolled the loaded truck!');
      return;
    }
    if (stress > 0.72) st.stability = Math.max(0, st.stability - (stress - 0.62) * 32 * dt);
    else st.stability = Math.min(100, st.stability + dt * 15);
    this.ropeMat.color.setHex(st.stability > 55 ? 0xd4a373 : st.stability > 28 ? 0xf59e0b : 0xef4444);

    // Guardrail Collisions (Light / Medium / Hard Impact Rules)
    st.hitCooldown = Math.max(0, st.hitCooldown - dt);
    const maxLat = this.roadWidth / 2 - 1.35;
    if (Math.abs(st.lateral) > maxLat) {
      const side = Math.sign(st.lateral);
      st.lateral = side * maxLat;
      const clampedPos = proj.road.pos.clone().addScaledVector(proj.road.right, st.lateral);
      st.x = clampedPos.x; st.z = clampedPos.z;
      const intoWall = (fx * proj.road.right.x + fz * proj.road.right.z) * side;
      if (intoWall > 0.05 && Math.abs(st.speed) > 1.5) {
        const roadYaw = Math.atan2(proj.road.tan.x, proj.road.tan.z);
        let dW = roadYaw - st.heading;
        while (dW > Math.PI) dW -= Math.PI * 2; while (dW < -Math.PI) dW += Math.PI * 2;
        st.heading += dW * Math.min(1, dt * 3.5);
      }
      if (st.hitCooldown <= 0 && Math.abs(st.speed) > AI_CONFIG.impacts.lightSpeed) {
        const impactSpd = Math.abs(st.speed) * Math.max(0.35, Math.abs(intoWall));
        if (this.currentMode.id === 'safe_delivery') {
          this._triggerFail('Safe Delivery failed — zero damage allowed!');
          return;
        }
        st.hitCooldown = 0.65;
        if (impactSpd >= AI_CONFIG.impacts.hardSpeed) {
          st.flipped = true;
          this._triggerFail('Hard barrier impact flipped your truck!');
          return;
        } else if (impactSpd >= AI_CONFIG.impacts.mediumSpeed) {
          st.skidTimer = AI_CONFIG.impacts.mediumRecoverySec;
          st.speed *= 0.5; st.stability -= 32; st.shake = 0.42;
          this._spawnCrashFX(this.player.root.position);
          this.audio.playTone([110, 55], 0.3, 0.12);
        } else {
          st.speed *= 0.84; st.stability -= 14; st.shake = 0.22;
          this.audio.playTone([140, 80], 0.18, 0.08);
        }
      }
    }

    // Adaptive Rival AI + Rival Collision & Rollover Physics
    if (this.currentMode.id === 'race') {
      const lvlIdx = Math.max(0, (this.config.level || 1) - 1);
      const lvlBonus = lvlIdx * AI_CONFIG.levelScaling.speedPerLevel;
      const aggression = 1 + lvlIdx * AI_CONFIG.levelScaling.aggressionPerLevel;
      const maxLatAI = this.roadWidth / 2 - 1.75;
      let aheadCount = 0;

      this.rivals.forEach((rv, idx) => {
        if (rv.out) {
          // Flipped rival slides to a stop and stays on road as a wreck obstacle
          if (rv.slideVel > 0.1) {
            rv.s = (rv.s + rv.slideVel * dt) % this.loopLen;
            rv.slideVel = Math.max(0, rv.slideVel - 12 * dt);
          }
          rv.flipAngle = Math.min(Math.PI * 0.48, rv.flipAngle + dt * 3.5);
          return;
        }

        rv.laneCooldown = Math.max(0, rv.laneCooldown - dt);
        rv.skidTimer = Math.max(0, rv.skidTimer - dt);

        let targetSpeed = rv.baseSpeed + lvlBonus;
        const gap = rv.totalDist - st.totalDist;
        if (gap < -AI_CONFIG.adaptive.behindGapStart) {
          const t = THREE.MathUtils.clamp((-gap - AI_CONFIG.adaptive.behindGapStart) / 90, 0, 1);
          targetSpeed *= THREE.MathUtils.lerp(1.0, AI_CONFIG.adaptive.maxBoostFactor, t);
        } else if (gap > AI_CONFIG.adaptive.aheadGapStart) {
          const t = THREE.MathUtils.clamp((gap - AI_CONFIG.adaptive.aheadGapStart) / 110, 0, 1);
          targetSpeed *= THREE.MathUtils.lerp(1.0, AI_CONFIG.adaptive.minEaseFactor, t);
        }

        const rNow = this.sampleRoad(rv.s);
        const rAhead = this.sampleRoad(rv.s + AI_CONFIG.cornering.lookAheadDist);
        let curveDiff = Math.atan2(rAhead.tan.x, rAhead.tan.z) - Math.atan2(rNow.tan.x, rNow.tan.z);
        while (curveDiff > Math.PI) curveDiff -= Math.PI * 2; while (curveDiff < -Math.PI) curveDiff += Math.PI * 2;
        if (Math.abs(curveDiff) > AI_CONFIG.cornering.curveBrakeThreshold) {
          const cT = THREE.MathUtils.clamp((Math.abs(curveDiff) - AI_CONFIG.cornering.curveBrakeThreshold) / 0.45, 0, 1);
          targetSpeed *= THREE.MathUtils.lerp(1.0, AI_CONFIG.cornering.minCornerSpeedFactor, cT);
        }

        if (rv.skidTimer > 0) targetSpeed *= 0.55;

        const obstacles = [{ s: st.s, lat: st.lateral, speed: st.speed }];
        this.rivals.forEach((o, j) => { if (j !== idx) obstacles.push({ s: o.s, lat: o.lat, speed: o.out ? 0 : o.speed }); });

        let blocked = false, blockSpd = targetSpeed;
        obstacles.forEach(ob => {
          const dsAhead = this._signedLoopDelta(rv.s, ob.s);
          const dLat = Math.abs(ob.lat - rv.lat);
          if (dsAhead > 1.5 && dsAhead < AI_CONFIG.overtaking.detectAheadDist && dLat < 2.65) {
            blocked = true;
            blockSpd = Math.min(blockSpd, Math.max(6, ob.speed - 0.5));
            if (rv.laneCooldown <= 0) {
              let bestLane = rv.targetLat, bestClear = -1;
              AI_CONFIG.overtaking.lanes.forEach(lane => {
                let minC = 999;
                obstacles.forEach(o2 => {
                  const dS2 = this._signedLoopDelta(rv.s, o2.s);
                  if (dS2 > -9 && dS2 < 32) minC = Math.min(minC, Math.abs(lane - o2.lat));
                });
                if (minC > bestClear) { bestClear = minC; bestLane = lane; }
              });
              if (bestClear >= AI_CONFIG.overtaking.safeMargin * 0.78) {
                rv.targetLat = THREE.MathUtils.clamp(bestLane, -maxLatAI, maxLatAI);
                rv.laneCooldown = 1.15 / aggression;
              }
            }
          }
        });
        if (blocked) targetSpeed = Math.min(targetSpeed, blockSpd + 2.5 * aggression);
        targetSpeed = THREE.MathUtils.clamp(targetSpeed, 10, AI_CONFIG.adaptive.maxAbsoluteSpeed);

        rv.speed = rv.speed < targetSpeed
          ? Math.min(targetSpeed, rv.speed + rv.accel * aggression * dt)
          : Math.max(targetSpeed, rv.speed - AI_CONFIG.cornering.brakeDecel * dt);

        const stepDist = rv.speed * dt;
        rv.s = (rv.s + stepDist) % this.loopLen;
        rv.totalDist += stepDist;

        const maxLatSpd = AI_CONFIG.overtaking.laneChangeSpeed * aggression;
        rv.latVel = THREE.MathUtils.lerp(rv.latVel, THREE.MathUtils.clamp((rv.targetLat - rv.lat) * 2.8, -maxLatSpd, maxLatSpd), Math.min(1, dt * 6));
        rv.lat = THREE.MathUtils.clamp(rv.lat + rv.latVel * dt, -maxLatAI, maxLatAI);
        rv.steer = THREE.MathUtils.clamp(-rv.latVel * 0.11, -0.4, 0.4);
        rv.mesh.steerPivots.forEach(p => { p.rotation.y = rv.steer; });
        rv.mesh.spinWheels.forEach(w => { w.rotation.x += stepDist / 0.54; });

        if (rv.totalDist > st.totalDist) aheadCount++;

        // Player <-> Rival Collision
        const dS = Math.abs(this._signedLoopDelta(rv.s, st.s));
        if (st.hitCooldown <= 0 && dS < 6.4 && Math.abs(rv.lat - st.lateral) < 2.35) {
          if (this.currentMode.id === 'safe_delivery') {
            this._triggerFail('Safe Delivery failed — collided with traffic!');
            return;
          }
          const relSpeed = Math.abs(st.speed - rv.speed) + Math.abs(st.steer) * 14;
          st.hitCooldown = 0.7;
          st.shake = 0.45;
          this._spawnCrashFX(rv.mesh.root.position);
          this.audio.playTone([110, 50], 0.34, 0.14);

          if (relSpeed >= AI_CONFIG.impacts.hardSpeed) {
            // Hard hit rolls the rival truck over & knocks it out of the race!
            rv.out = true;
            rv.slideVel = Math.max(8, rv.speed * 0.55);
            rv.speed = 0;
            this._scatterCargo(rv.mesh);
            st.stability -= 32; st.speed *= 0.65;
            this.callbacks.onBanner?.('RIVAL ROLLOVER! OUT OF RACE!');
          } else if (relSpeed >= AI_CONFIG.impacts.mediumSpeed) {
            rv.skidTimer = AI_CONFIG.impacts.mediumRecoverySec;
            rv.speed *= 0.5;
            st.skidTimer = 1.6; st.speed *= 0.62; st.stability -= 28;
          } else {
            rv.speed *= 0.85; st.speed *= 0.82; st.stability -= 14;
          }
        }
      });

      st.position = aheadCount + 1;
      this._syncRivalsVisuals();
    }

    if (st.stability <= 0.5) {
      this._triggerFail('The cargo ropes loosened and a blue drum fell off!');
      return;
    }

    st.wheelSpin += (st.speed * dt) / 0.54;
    this.player.steerPivots.forEach(p => { p.rotation.y = st.steer; });
    this.player.spinWheels.forEach(w => { w.rotation.x = st.wheelSpin; });

    this.nitroOuterMat.opacity = canNitro ? 0.88 : 0;
    this.nitroCoreMat.opacity = canNitro ? 0.98 : 0;
    this.nitroLight.intensity = canNitro ? 4.5 + Math.random() * 1.5 : 0;
    this.player.flames.forEach(f => { f.scale.y = 0.85 + Math.random() * 0.45; });

    this._syncPlayer();
  }

  _render(dt) {
    const st = this.state;
    this.skyDome.position.copy(this.player.root.position);
    this.sunLight.position.set(this.player.root.position.x - 100, this.player.root.position.y + 70, this.player.root.position.z - 140);
    this.sunLight.target.position.copy(this.player.root.position);

    if (this.rainPoints.visible) {
      this.rainPoints.position.set(this.player.root.position.x, this.player.root.position.y, this.player.root.position.z);
      const posAttr = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - 34 * dt;
        if (y < 0) y = 40;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    if (st.inMenu) {
      st.menuOrbit += dt * 0.22;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 50, dt * 5);
      this.camera.updateProjectionMatrix();
      const ang = st.heading + Math.PI + Math.sin(st.menuOrbit) * 0.65 - 0.35;
      const mPos = new THREE.Vector3(
        this.player.root.position.x + Math.sin(ang) * 12.2,
        this.player.root.position.y + 3.4,
        this.player.root.position.z + Math.cos(ang) * 12.2
      );
      const hqM = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.heading);
      const mLook = new THREE.Vector3(1.8, 2.1, 0.4).applyQuaternion(hqM).add(this.player.root.position);
      this.camera.position.lerp(mPos, Math.min(1, dt * 5));
      this.camera.lookAt(mLook);
      this.audio.updateEngine(false, 0, false, false);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const targetFov = st.isNitro ? 77 : (58 + Math.min(9, Math.abs(st.speed) * 0.2));
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
    this.camera.updateProjectionMatrix();

    const hq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.heading);
    const dPos = new THREE.Vector3(1.9, 3.85, -10.8).applyQuaternion(hq).add(this.player.root.position);
    const dLook = new THREE.Vector3(-0.7, 2.2, 11.0).applyQuaternion(hq).add(this.player.root.position);
    if (!this.camInit) { this.camPos.copy(dPos); this.camLook.copy(dLook); this.camInit = true; }
    this.camPos.lerp(dPos, Math.min(1, dt * 7));
    this.camLook.lerp(dLook, Math.min(1, dt * 8));
    this.camera.position.copy(this.camPos);

    if (st.shake > 0 || st.isNitro) {
      st.shake = Math.max(0, st.shake - dt);
      const a = st.shake > 0 ? 0.28 : 0.06;
      this.camera.position.x += (Math.random() - 0.5) * a;
      this.camera.position.y += (Math.random() - 0.5) * a;
    }
    this.camera.lookAt(this.camLook);

    this.audio.updateEngine(st.started && !st.paused && !st.failed && !st.finished, st.speed, this.input.gas, st.isNitro);

    this._hudAccum += dt;
    if (this._hudAccum >= 0.05) {
      this._hudAccum = 0;
      const activeRivals = this.rivals.filter(r => !r.out).length;
      this.callbacks.onHudUpdate?.({
        kmh: Math.round(Math.abs(st.speed) * 3.6),
        position: st.position,
        totalRacers: this.currentMode.id === 'race' ? activeRivals + 1 : 1,
        lap: Math.min(st.lap, st.totalLaps),
        totalLaps: st.totalLaps,
        nitro: st.nitro,
        nitroBurst: st.nitroBurst,
        stability: st.stability,
        timeLeft: st.timeLeft,
        distanceKm: st.distanceKm,
        modeId: this.currentMode.id
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  _loop() {
    if (this.disposed) return;
    this._raf = requestAnimationFrame(this._loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this._step(dt);
    this._render(dt);
  }

  _bindResize() {
    this._onResize = () => {
      if (!this.container) return;
      const w = this.container.clientWidth, h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._onResize);
    this.audio.stopAll();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
