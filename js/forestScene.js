import * as THREE from "three";

const FOG_HEX = 0x070c09; // Corresponde ao FOG [7, 12, 9] de tools/make_assets.py

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createGlowTexture(innerRgba, midRgba) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.35, midRgba);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ForestScene {
  constructor(canvas, waypoints, callbacks = {}) {
    this.canvas = canvas;
    this.waypoints = waypoints;
    this.onReady = callbacks.onReady || (() => {});
    this.onProgress = callbacks.onProgress || (() => {});
    this.onWaypointClick = callbacks.onWaypointClick || (() => {});
    this.onError = callbacks.onError || (() => {});

    this.progress = 0;
    this.targetProgress = 0;
    this.lookOffset = new THREE.Vector2(0, 0);
    this.targetLook = new THREE.Vector2(0, 0);
    this.fireflyBoost = false;
    this.boostMix = 0;

    this.swayMeshes = [];
    this.rayMeshes = [];
    this.beaconMeshes = [];
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.init();
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(FOG_HEX);
    this.scene.fog = new THREE.FogExp2(FOG_HEX, 0.028);

    this.camera = new THREE.PerspectiveCamera(
      54,
      window.innerWidth / window.innerHeight,
      0.1,
      160
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.trailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 26),
      new THREE.Vector3(-1.4, 0, 10),
      new THREE.Vector3(1.8, 0, -8),
      new THREE.Vector3(-1.5, 0, -28),
      new THREE.Vector3(0.9, 0, -44),
      new THREE.Vector3(0, 0, -58)
    ]);

    this.setupLights();
    this.loadAssetsAndBuild();
    this.bindEvents();
    this.animate();
  }

  setupLights() {
    const hemi = new THREE.HemisphereLight(0x88c9a1, 0x0b140e, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xeef7c9, 1.35);
    sun.position.set(10, 26, -18);
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x4b8f7a, 0.55);
    fill.position.set(-14, 12, 16);
    this.scene.add(fill);

    // Luz suave na clareira final
    this.sanctuaryLight = new THREE.PointLight(0xf4c86a, 2.2, 26, 1.5);
    this.sanctuaryLight.position.set(0, 4.2, -56);
    this.scene.add(this.sanctuaryLight);
  }

  loadAssetsAndBuild() {
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_url, loaded, total) => {
      if (total > 0) this.onProgress(loaded / total);
    };
    manager.onLoad = () => {
      this.onReady();
    };
    manager.onError = (url) => {
      console.warn("Falha ao carregar textura:", url);
    };

    const loader = new THREE.TextureLoader(manager);
    const loadTex = (path, srgb = true, repeat = null) => {
      const tex = loader.load(path);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat[0], repeat[1]);
      }
      return tex;
    };

    const textures = {
      backdrop: loadTex("./assets/forest/backdrop.jpg"),
      moss: loadTex("./assets/forest/moss.jpg", true, [18, 28]),
      barks: [
        loadTex("./assets/forest/bark1.jpg", true, [1, 3]),
        loadTex("./assets/forest/bark2.jpg", true, [1, 3]),
        loadTex("./assets/forest/bark3.jpg", true, [1, 3])
      ],
      foliage: [
        loadTex("./assets/forest/foliage1.png"),
        loadTex("./assets/forest/foliage2.png"),
        loadTex("./assets/forest/foliage3.png")
      ],
      ferns: [
        loadTex("./assets/forest/fern1.png"),
        loadTex("./assets/forest/fern2.png"),
        loadTex("./assets/forest/fern3.png")
      ],
      ray: loadTex("./assets/forest/ray.png")
    };

    this.buildBackdrop(textures.backdrop);
    this.buildTerrain(textures.moss);
    this.buildGlowingTrail();
    this.buildTrees(textures.barks, textures.foliage);
    this.buildUndergrowth(textures.ferns);
    this.buildLightRays(textures.ray);
    this.buildFireflies();
    this.buildWaypoints();
    this.buildSanctuary();

    // Garantia de liberação do loader caso cache/erro impeça onLoad
    window.setTimeout(() => this.onReady(), 3000);
  }

  trailXAtZ(z) {
    // Aproxima o centro X da trilha para manter troncos e samambaias fora do caminho
    const t = THREE.MathUtils.clamp((26 - z) / 84, 0, 1);
    return this.trailCurve.getPointAt(t).x;
  }

  terrainHeight(x, z) {
    const cx = this.trailXAtZ(z);
    const distFromPath = Math.abs(x - cx);
    const bank = THREE.MathUtils.smoothstep(distFromPath, 1.4, 7.5) * 1.45;
    const undulation =
      Math.sin(x * 0.28 + z * 0.14) * 0.22 +
      Math.cos(z * 0.22 - x * 0.18) * 0.16;
    return bank + undulation * THREE.MathUtils.smoothstep(distFromPath, 0.8, 3.2);
  }

  buildBackdrop(backdropTex) {
    const geo = new THREE.PlaneGeometry(92, 54);
    const mat = new THREE.MeshBasicMaterial({
      map: backdropTex,
      fog: false,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 15.5, -76);
    this.scene.add(mesh);
  }

  buildTerrain(mossTex) {
    const geo = new THREE.PlaneGeometry(70, 110, 88, 120);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 18;
      pos.setZ(i, z);
      const y = this.terrainHeight(x, z);
      pos.setY(i, y);

      const dist = Math.abs(x - this.trailXAtZ(z));
      const pathGlow = 1 - THREE.MathUtils.smoothstep(dist, 0.4, 3.0);
      colors[i * 3] = 0.55 + pathGlow * 0.4;
      colors[i * 3 + 1] = 0.65 + pathGlow * 0.45;
      colors[i * 3 + 2] = 0.52 + pathGlow * 0.2;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: mossTex,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02
    });
    const terrain = new THREE.Mesh(geo, mat);
    this.scene.add(terrain);
  }

  buildGlowingTrail() {
    const points = this.trailCurve.getPoints(140);
    const leftVerts = [];
    const rightVerts = [];
    const width = 1.05;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const next = points[Math.min(i + 1, points.length - 1)];
      const dir = new THREE.Vector3().subVectors(next, p).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width);
      leftVerts.push(new THREE.Vector3(p.x + perp.x, 0.04, p.z + perp.z));
      rightVerts.push(new THREE.Vector3(p.x - perp.x, 0.04, p.z - perp.z));
    }

    const vertices = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i < points.length; i++) {
      const v = i / (points.length - 1);
      vertices.push(leftVerts[i].x, leftVerts[i].y, leftVerts[i].z);
      vertices.push(rightVerts[i].x, rightVerts[i].y, rightVerts[i].z);
      uvs.push(0, v, 1, v);
      if (i < points.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    trailGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    trailGeo.setIndex(indices);

    const trailTex = this.createTrailRibbonTexture();
    const trailMat = new THREE.MeshBasicMaterial({
      map: trailTex,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    this.scene.add(trailMesh);
  }

  createTrailRibbonTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, "rgba(120, 210, 140, 0)");
    grad.addColorStop(0.5, "rgba(218, 245, 168, 0.72)");
    grad.addColorStop(1, "rgba(120, 210, 140, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildTrees(barkTextures, foliageTextures) {
    const rng = createRng(4207);
    const trunkMats = barkTextures.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.92,
          metalness: 0.02
        })
    );
    const foliageMats = foliageTextures.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.35,
          side: THREE.DoubleSide,
          roughness: 0.85
        })
    );

    const totalTrees = 54;
    for (let i = 0; i < totalTrees; i++) {
      const z = 25 - (i / totalTrees) * 86 + (rng() - 0.5) * 2.2;
      const side = i % 2 === 0 ? -1 : 1;
      const pathCenter = this.trailXAtZ(z);
      const offset = 3.2 + rng() * 11.5;
      const x = pathCenter + side * offset;
      const yBase = this.terrainHeight(x, z) - 0.3;

      const height = 14 + rng() * 10;
      const radiusBottom = 0.42 + rng() * 0.58;
      const radiusTop = radiusBottom * (0.48 + rng() * 0.18);

      const trunkGeo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 9, 4);
      const trunk = new THREE.Mesh(
        trunkGeo,
        trunkMats[Math.floor(rng() * trunkMats.length)]
      );
      trunk.position.set(x, yBase + height / 2, z);
      trunk.rotation.z = side * (0.02 + rng() * 0.06) + (rng() - 0.5) * 0.04;
      trunk.rotation.y = rng() * Math.PI * 2;
      this.scene.add(trunk);

      // Galhos de folhagem pendentes em direção à clareira
      const branchCount = 2 + Math.floor(rng() * 2);
      for (let b = 0; b < branchCount; b++) {
        const cardW = 6.5 + rng() * 4.5;
        const cardH = cardW * 0.75;
        const cardGeo = new THREE.PlaneGeometry(cardW, cardH);
        const card = new THREE.Mesh(
          cardGeo,
          foliageMats[Math.floor(rng() * foliageMats.length)]
        );
        const by = yBase + height * (0.58 + b * 0.16);
        card.position.set(
          x - side * (cardW * 0.25),
          by,
          z + (rng() - 0.5) * 1.4
        );
        card.rotation.y = (side > 0 ? 0.25 : -0.25) + (rng() - 0.5) * 0.55;
        card.rotation.z = (rng() - 0.5) * 0.15;
        card.userData = {
          baseRotZ: card.rotation.z,
          phase: rng() * Math.PI * 2,
          speed: 0.6 + rng() * 0.5,
          amp: 0.022
        };
        this.scene.add(card);
        this.swayMeshes.push(card);
      }
    }
  }

  buildUndergrowth(fernTextures) {
    const rng = createRng(9183);
    const fernMats = fernTextures.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.28,
          side: THREE.DoubleSide,
          roughness: 0.88
        })
    );

    const clusterCount = 78;
    for (let i = 0; i < clusterCount; i++) {
      const z = 25 - (i / clusterCount) * 82 + (rng() - 0.5) * 2;
      const side = rng() > 0.5 ? 1 : -1;
      const dist = 1.65 + rng() * 7.5;
      const x = this.trailXAtZ(z) + side * dist;
      const y = this.terrainHeight(x, z);

      const width = 2.4 + rng() * 2.2;
      const height = width * 0.42;
      const geo = new THREE.PlaneGeometry(width, height);
      const mat = fernMats[Math.floor(rng() * fernMats.length)];

      const fern = new THREE.Mesh(geo, mat);
      fern.position.set(x, y + height * 0.42, z);
      fern.rotation.y = (rng() - 0.5) * 1.3;
      fern.userData = {
        baseRotZ: (rng() - 0.5) * 0.08,
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 0.6,
        amp: 0.032
      };
      this.scene.add(fern);
      this.swayMeshes.push(fern);
    }
  }

  buildLightRays(rayTex) {
    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const rayConfigs = [
      { z: 12, xOff: -1.2, rotZ: -0.22, scale: [5.5, 20] },
      { z: -4, xOff: 1.5, rotZ: -0.18, scale: [6.5, 22] },
      { z: -20, xOff: -0.8, rotZ: -0.25, scale: [7.5, 24] },
      { z: -36, xOff: 0.9, rotZ: -0.16, scale: [8.0, 25] },
      { z: -52, xOff: 0.0, rotZ: -0.12, scale: [10.0, 26] }
    ];

    rayConfigs.forEach((cfg, idx) => {
      const geo = new THREE.PlaneGeometry(cfg.scale[0], cfg.scale[1]);
      const mat = rayMat.clone();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(this.trailXAtZ(cfg.z) + cfg.xOff, 8.2, cfg.z);
      mesh.rotation.z = cfg.rotZ;
      mesh.rotation.y = (idx % 2 === 0 ? 0.18 : -0.18);
      mesh.userData = { baseOpacity: 0.22, phase: idx * 1.3 };
      this.scene.add(mesh);
      this.rayMeshes.push(mesh);
    });
  }

  buildFireflies() {
    const rng = createRng(1337);
    const count = 320;
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = rng();
      const pt = this.trailCurve.getPointAt(t);
      const x = pt.x + (rng() - 0.5) * 14;
      const z = pt.z + (rng() - 0.5) * 5;
      const y = this.terrainHeight(x, z) + 0.35 + rng() * 4.5;

      positions[i * 3] = basePositions[i * 3] = x;
      positions[i * 3 + 1] = basePositions[i * 3 + 1] = y;
      positions[i * 3 + 2] = basePositions[i * 3 + 2] = z;
      phases[i] = rng() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.fireflyBase = basePositions;
    this.fireflyPhases = phases;

    const sprite = createGlowTexture(
      "rgba(255, 245, 196, 1)",
      "rgba(244, 198, 92, 0.55)"
    );

    this.fireflyMat = new THREE.PointsMaterial({
      size: 0.42,
      map: sprite,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.fireflies = new THREE.Points(geo, this.fireflyMat);
    this.scene.add(this.fireflies);
  }

  buildWaypoints() {
    const haloTex = createGlowTexture(
      "rgba(255, 236, 175, 0.95)",
      "rgba(143, 209, 158, 0.35)"
    );

    this.waypoints.forEach((wp, index) => {
      const pt = this.trailCurve.getPointAt(wp.t);
      const side = index % 2 === 0 ? -1.45 : 1.45;
      const pos = new THREE.Vector3(pt.x + side, 1.35, pt.z);

      const orbGeo = new THREE.OctahedronGeometry(0.18, 1);
      const orbMat = new THREE.MeshBasicMaterial({
        color: 0xf4c86a,
        transparent: true,
        opacity: 0.92
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.copy(pos);
      orb.userData = { waypointIndex: index, baseY: pos.y };

      const spriteMat = new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const halo = new THREE.Sprite(spriteMat);
      halo.scale.set(1.3, 1.3, 1);
      orb.add(halo);

      this.scene.add(orb);
      this.beaconMeshes.push(orb);
    });
  }

  buildSanctuary() {
    const endPt = this.trailCurve.getPointAt(0.97);
    const ringGeo = new THREE.RingGeometry(2.2, 2.38, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4c86a,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.sanctuaryRing = new THREE.Mesh(ringGeo, ringMat);
    this.sanctuaryRing.position.set(endPt.x, 0.08, endPt.z);
    this.scene.add(this.sanctuaryRing);
  }

  setTargetProgress(value) {
    this.targetProgress = THREE.MathUtils.clamp(value, 0, 1);
  }

  setLookOffset(nx, ny) {
    this.targetLook.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    );
  }

  setFireflyBoost(enabled) {
    this.fireflyBoost = Boolean(enabled);
  }

  bindEvents() {
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.canvas.addEventListener("click", (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.beaconMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.waypointIndex;
        this.onWaypointClick(idx);
      }
    });
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const elapsed = this.clock.getElapsedTime();

    // Suaviza o deslocamento na trilha e o olhar
    this.progress = THREE.MathUtils.lerp(this.progress, this.targetProgress, 0.065);
    this.lookOffset.lerp(this.targetLook, 0.08);

    const camT = THREE.MathUtils.clamp(this.progress * 0.88, 0, 0.9);
    const lookT = THREE.MathUtils.clamp(camT + 0.09, 0.02, 1);

    const camPos = this.trailCurve.getPointAt(camT);
    const lookPos = this.trailCurve.getPointAt(lookT);

    this.camera.position.set(
      camPos.x + this.lookOffset.x * 0.55,
      1.75 + Math.sin(elapsed * 0.9) * 0.035 + this.lookOffset.y * 0.25,
      camPos.z
    );
    this.camera.lookAt(
      lookPos.x + this.lookOffset.x * 2.2,
      1.6 + this.lookOffset.y * 1.15,
      lookPos.z
    );

    // Balanço suave da folhagem e samambaias
    for (let i = 0; i < this.swayMeshes.length; i++) {
      const m = this.swayMeshes[i];
      const { baseRotZ, phase, speed, amp } = m.userData;
      m.rotation.z = baseRotZ + Math.sin(elapsed * speed + phase) * amp;
    }

    // Pulsação sutil nos feixes de luz
    for (let i = 0; i < this.rayMeshes.length; i++) {
      const r = this.rayMeshes[i];
      r.material.opacity =
        r.userData.baseOpacity + Math.sin(elapsed * 0.55 + r.userData.phase) * 0.05;
    }

    // Vaga-lumes 3D flutuando
    this.boostMix = THREE.MathUtils.lerp(this.boostMix, this.fireflyBoost ? 1 : 0, 0.06);
    if (this.fireflies) {
      const attr = this.fireflies.geometry.attributes.position;
      const arr = attr.array;
      const spread = 1 + this.boostMix * 0.45;
      for (let i = 0; i < this.fireflyPhases.length; i++) {
        const ph = this.fireflyPhases[i];
        const bx = this.fireflyBase[i * 3];
        const by = this.fireflyBase[i * 3 + 1];
        const bz = this.fireflyBase[i * 3 + 2];
        arr[i * 3] = bx + Math.sin(elapsed * 0.7 + ph) * 0.45 * spread;
        arr[i * 3 + 1] = by + Math.cos(elapsed * 0.95 + ph * 1.3) * 0.35 * spread;
        arr[i * 3 + 2] = bz + Math.sin(elapsed * 0.5 + ph * 0.7) * 0.4;
      }
      attr.needsUpdate = true;
      this.fireflyMat.size = 0.42 + this.boostMix * 0.28 + Math.sin(elapsed * 2.4) * 0.03;
    }

    // Flutuação dos marcos luminosos
    for (let i = 0; i < this.beaconMeshes.length; i++) {
      const orb = this.beaconMeshes[i];
      orb.position.y = orb.userData.baseY + Math.sin(elapsed * 1.8 + i) * 0.12;
      orb.rotation.y = elapsed * 0.8 + i;
    }

    if (this.sanctuaryRing) {
      const s = 1 + Math.sin(elapsed * 1.4) * 0.04;
      this.sanctuaryRing.scale.set(s, s, 1);
      this.sanctuaryLight.intensity = 2.0 + this.boostMix * 1.5 + Math.sin(elapsed * 1.7) * 0.25;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
