import * as THREE from 'three';
import { AtmosphericParticles, createBasinSurface, createSkyDome } from './envShaders';
import {
  createBlockTexture,
  createGroundTextures,
  createStoneTextures,
  createWoodTextures,
} from './textures';
import { CheckpointDef, CoinDef, EnemyDef, HazardDef, LevelDef, PlatformDef, WorldTheme } from './types';

export interface WorldVisualRefs {
  group: THREE.Group;
  skyDome: THREE.Mesh;
  skyUniforms: { uTime: { value: number } };
  basinUniforms: { uTime: { value: number } };
  atmosphericParticles: AtmosphericParticles;
  platformMeshes: Map<string, THREE.Object3D>;
  blockMeshes: Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseY: number }>;
  coinMeshes: Map<string, THREE.Group>;
  enemyMeshes: Map<string, { group: THREE.Group; parts: THREE.Object3D[]; eyeMat?: THREE.MeshStandardMaterial }>;
  checkpointMeshes: Map<string, { flag: THREE.Mesh; orbMat: THREE.MeshStandardMaterial }>;
  clouds: THREE.Object3D[];
  torchFlames: THREE.Mesh[];
  goalFlag: THREE.Mesh;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

// Deterministic 3D pseudo-noise vertex displacement for organic rocks, foliage, and terrain crags
function displaceOrganic(geo: THREE.BufferGeometry, amp: number, freq: number, seed = 1) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * freq + seed * 1.7) * Math.cos(y * freq * 1.3 + seed) +
      Math.sin(z * freq * 1.7 - y * freq) * 0.55;
    const scale = 1 + n * amp;
    pos.setXYZ(i, x * scale, y * scale, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

// Scales BoxGeometry face UVs proportionally to world dimensions so PBR maps never stretch horizontally
function createWorldScaledBoxGeo(w: number, h: number, d: number, tileSize = 3.2): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (ny > 0.5) {
      // Top / Bottom face (X by Z)
      uv.setXY(i, (u * w) / tileSize, (v * d) / tileSize);
    } else if (nx > 0.5) {
      // Left / Right face (Z by Y)
      uv.setXY(i, (u * d) / tileSize, (v * h) / tileSize);
    } else {
      // Front / Back face (X by Y)
      uv.setXY(i, (u * w) / tileSize, (v * h) / tileSize);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function buildWorldScene(
  level: LevelDef,
  anisotropy: number,
  shadowTexture: THREE.Texture,
  fogDensity: number
): WorldVisualRefs {
  const group = new THREE.Group();
  const disposables = {
    geometries: [] as THREE.BufferGeometry[],
    materials: [] as THREE.Material[],
    textures: [] as THREE.Texture[],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.textures.push(t);
    return t;
  };

  // 1. Atmospheric Sky Dome
  const sky = createSkyDome(level.theme, trackGeo, trackMat);
  group.add(sky.mesh);

  // 2. Animated Basin Surface (Ocean / Lake / Sand Sea / Molten Lava)
  const basin = createBasinSurface(level.theme, level.length, level.fogColor, fogDensity, trackGeo, trackMat);
  group.add(basin.mesh);

  // 3. Ambient Weather / Atmospheric Particles
  const atmosphericParticles = new AtmosphericParticles(level.theme, trackGeo, trackMat);
  group.add(atmosphericParticles.mesh);

  // 4. Procedural PBR Texture Sets (Ground, Wood, Stone)
  const groundTex = createGroundTextures(level.theme, anisotropy);
  trackTex(groundTex.topMap);
  trackTex(groundTex.topNormalMap);
  trackTex(groundTex.topRoughnessMap);
  trackTex(groundTex.sideMap);
  trackTex(groundTex.sideNormalMap);
  if (groundTex.lavaEmissiveMap) trackTex(groundTex.lavaEmissiveMap);

  const woodTint: Record<WorldTheme, number> = {
    grass: 0x7c4a24,
    forest: 0x4f3628,
    desert: 0xa66e38,
    snow: 0x5c3a21,
    lava: 0x2c2424,
  };
  const woodTex = createWoodTextures(woodTint[level.theme], anisotropy, 1, 1);
  trackTex(woodTex.map);
  trackTex(woodTex.normalMap);
  trackTex(woodTex.roughnessMap);

  const stoneTint: Record<WorldTheme, number> = {
    grass: 0x7a8699,
    forest: 0x546270,
    desert: 0xc28344,
    snow: 0x9aa8ba,
    lava: 0x2b2d38,
  };
  const stoneTex = createStoneTextures(stoneTint[level.theme], anisotropy, 2, 1);
  trackTex(stoneTex.map);
  trackTex(stoneTex.normalMap);
  trackTex(stoneTex.roughnessMap);

  // Reset per-texture repeat to 1,1 since world-scaled BoxGeometry UVs handle exact physical scale!
  groundTex.topMap.repeat.set(1, 1);
  groundTex.topNormalMap.repeat.set(1, 1);
  groundTex.topRoughnessMap.repeat.set(1, 1);
  groundTex.sideMap.repeat.set(1, 1);
  groundTex.sideNormalMap.repeat.set(1, 1);
  if (groundTex.lavaEmissiveMap) groundTex.lavaEmissiveMap.repeat.set(1, 1);

  const groundTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: groundTex.topMap,
      normalMap: groundTex.topNormalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: groundTex.topRoughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      emissive: groundTex.lavaEmissiveMap ? 0xffffff : 0x000000,
      emissiveMap: groundTex.lavaEmissiveMap ?? null,
      emissiveIntensity: groundTex.lavaEmissiveMap ? 1.55 : 0,
    })
  );

  const groundSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: groundTex.sideMap,
      normalMap: groundTex.sideNormalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const platformMaterials = [
    groundSideMat,
    groundSideMat,
    groundTopMat,
    groundSideMat,
    groundSideMat,
    groundSideMat,
  ];

  const bridgeWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodTex.map,
      normalMap: woodTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: woodTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
    })
  );

  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex.map,
      normalMap: stoneTex.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: stoneTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.05,
    })
  );

  const metalTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: level.theme === 'lava' ? 0x3b4252 : 0x5c3416,
      roughness: 0.38,
      metalness: 0.72,
    })
  );

  const movingCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: level.theme === 'lava' ? 0xf97316 : level.theme === 'snow' ? 0x38bdf8 : 0xfbbf24,
      emissive: level.theme === 'lava' ? 0xea580c : level.theme === 'snow' ? 0x0284c7 : 0xd97706,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.55,
    })
  );

  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.18,
    })
  );

  const platformMeshes = new Map<string, THREE.Object3D>();
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cliffRockGeo = trackGeo(displaceOrganic(new THREE.IcosahedronGeometry(0.95, 2), 0.2, 2.4, 7));

  // 5. Build Sculpted Platforms & Architectural Bridges
  for (const p of level.platforms) {
    const pObj = buildPlatformMesh(
      p,
      level.theme,
      unitBoxGeo,
      cliffRockGeo,
      platformMaterials,
      groundTopMat,
      groundSideMat,
      stoneMat,
      bridgeWoodMat,
      metalTrimMat,
      movingCoreMat,
      lanternGlowMat,
      trackGeo,
      trackMat
    );
    pObj.position.set(p.x, p.y, 0);
    group.add(pObj);
    platformMeshes.set(p.id, pObj);
  }

  // 6. Composite Vegetation, Sculpted Rocks, Ground Grass Clumps, Ruins & Smooth Mountain Panorama
  buildSceneryAndVista(level, woodTex, stoneMat, group, trackGeo, trackMat);

  // 7. Soft Multi-Layer Lit Cloud Clusters
  const clouds = buildClouds(level, group, trackGeo, trackMat);

  // 8. Mystery & Brick Blocks with Normal Relief
  const mysteryTex = trackTex(createBlockTexture('mystery', anisotropy));
  const brickTex = trackTex(createBlockTexture('brick', anisotropy));
  const blockMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseY: number }>();
  const blockGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.96, 0.96));

  for (const b of level.blocks) {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: b.kind === 'mystery' ? mysteryTex : brickTex,
        normalMap: stoneTex.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: b.kind === 'mystery' ? 0.3 : 0.74,
        metalness: b.kind === 'mystery' ? 0.48 : 0.05,
      })
    );
    const mesh = new THREE.Mesh(blockGeo, mat);
    mesh.position.set(b.x, b.y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    blockMeshes.set(b.id, { mesh, mat, baseY: b.y });
  }

  // 9. Coins & Faceted Star Gems
  const coinMeshes = new Map<string, THREE.Group>();
  const coinGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.92,
    })
  );
  const coinInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.22,
      metalness: 0.88,
    })
  );
  const gemMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.06,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  const gemRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.9,
    })
  );

  const coinRimGeo = trackGeo(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 22));
  const coinInnerGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 16));
  const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));
  const gemHaloGeo = trackGeo(new THREE.TorusGeometry(0.54, 0.032, 8, 24));

  for (const c of level.coins) {
    const cg = buildCoinOrGem(
      c,
      coinRimGeo,
      coinInnerGeo,
      gemGeo,
      gemHaloGeo,
      coinGoldMat,
      coinInnerMat,
      gemMat,
      gemRingMat
    );
    cg.position.set(c.x, c.y, 0);
    group.add(cg);
    coinMeshes.set(c.id, cg);
  }

  // 10. Checkpoints
  const checkpointMeshes = new Map<string, { flag: THREE.Mesh; orbMat: THREE.MeshStandardMaterial }>();
  for (const cp of level.checkpoints) {
    const res = buildCheckpoint(cp, stoneMat, group, trackGeo, trackMat);
    checkpointMeshes.set(cp.id, res);
  }

  // 11. Hazards
  buildHazards(level.hazards, level.theme, stoneMat, group, trackGeo, trackMat);

  // 12. Enemies
  const enemyMeshes = new Map<string, { group: THREE.Group; parts: THREE.Object3D[]; eyeMat?: THREE.MeshStandardMaterial }>();
  for (const e of level.enemies) {
    const res = buildEnemyMesh(e, level.theme, shadowTexture, trackGeo, trackMat);
    res.group.position.set(e.x, e.y, 0);
    group.add(res.group);
    enemyMeshes.set(e.id, res);
  }

  // 13. Grand Carved Goal Archway & Brazier Torches
  const { goalFlag, torchFlames } = buildGoalGate(
    level.goalX,
    level.goalY,
    level.theme,
    stoneMat,
    group,
    trackGeo,
    trackMat
  );

  return {
    group,
    skyDome: sky.mesh,
    skyUniforms: sky.uniforms,
    basinUniforms: basin.uniforms,
    atmosphericParticles,
    platformMeshes,
    blockMeshes,
    coinMeshes,
    enemyMeshes,
    checkpointMeshes,
    clouds,
    torchFlames,
    goalFlag,
    disposables,
  };
}

function buildPlatformMesh(
  p: PlatformDef,
  theme: WorldTheme,
  unitBoxGeo: THREE.BoxGeometry,
  cliffRockGeo: THREE.BufferGeometry,
  platformMaterials: THREE.Material[],
  groundTopMat: THREE.Material,
  groundSideMat: THREE.Material,
  stoneMat: THREE.Material,
  bridgeWoodMat: THREE.Material,
  metalTrimMat: THREE.Material,
  movingCoreMat: THREE.Material,
  lanternGlowMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Object3D {
  const container = new THREE.Group();
  const depth = p.depth ?? 4.2;

  if (p.kind === 'bridge') {
    const plankCount = Math.max(5, Math.floor(p.width / 0.65));
    const plankW = p.width / plankCount - 0.05;
    const plankGeo = trackGeo(createWorldScaledBoxGeo(plankW, 0.2, depth * 0.86, 1.5));
    for (let i = 0; i < plankCount; i++) {
      const plank = new THREE.Mesh(plankGeo, bridgeWoodMat);
      const jitterY = ((i * 17) % 3 - 1) * 0.012;
      plank.position.set(-p.width / 2 + (i + 0.5) * (p.width / plankCount), -0.1 + jitterY, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      container.add(plank);
    }

    const beamGeo = trackGeo(createWorldScaledBoxGeo(p.width, 0.18, 0.18, 2.0));
    const railGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, p.width, 8));
    const postGeo = trackGeo(createWorldScaledBoxGeo(0.16, 0.92, 0.16, 1.0));
    const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.26, 6.2, 10));

    for (const sz of [-depth * 0.4, depth * 0.4]) {
      const beam = new THREE.Mesh(beamGeo, bridgeWoodMat);
      beam.position.set(0, -0.25, sz);
      container.add(beam);

      const rail = new THREE.Mesh(railGeo, metalTrimMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 0.56, sz);
      container.add(rail);

      for (const sx of [-p.width * 0.46, 0, p.width * 0.46]) {
        const post = new THREE.Mesh(postGeo, bridgeWoodMat);
        post.position.set(sx, 0.24, sz);
        post.castShadow = true;
        container.add(post);

        if (sx !== 0) {
          const piling = new THREE.Mesh(pilingGeo, stoneMat);
          piling.position.set(sx, -3.2, sz * 0.92);
          container.add(piling);
        }
      }

      if (sz < 0) {
        const capGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.12, 6));
        const bulbGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8));
        for (const sx of [-p.width * 0.46, p.width * 0.46]) {
          const bulb = new THREE.Mesh(bulbGeo, lanternGlowMat);
          bulb.position.set(sx, 0.82, sz);
          container.add(bulb);
          const cap = new THREE.Mesh(capGeo, metalTrimMat);
          cap.position.set(sx, 0.93, sz);
          container.add(cap);
        }
      }
    }
  } else if (p.kind === 'bouncy') {
    const flange = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.86, 0.16, 18)), stoneMat);
    flange.position.set(0, -0.34, 0);
    container.add(flange);

    const coil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 0.28, 14)), metalTrimMat);
    coil.position.set(0, -0.2, 0);
    container.add(coil);

    const capMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: theme === 'lava' ? 0xf97316 : 0xef4444,
        roughness: 0.24,
        metalness: 0.08,
        clearcoat: 0.65,
      })
    );
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.16, 0.94, 0.26, 20)), capMat);
    cap.position.set(0, -0.08, 0);
    cap.castShadow = true;
    container.add(cap);

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.5,
        roughness: 0.22,
        metalness: 0.6,
      })
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.72, 0.055, 8, 22)), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.05, 0);
    container.add(ring);
  } else if (p.kind === 'moving') {
    const bodyGeo = trackGeo(createWorldScaledBoxGeo(p.width, p.height * 0.85, depth * 0.84, 2.2));
    const body = new THREE.Mesh(bodyGeo, stoneMat);
    body.position.set(0, -p.height * 0.45, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    container.add(body);

    const topDeck = new THREE.Mesh(unitBoxGeo, metalTrimMat);
    topDeck.scale.set(p.width + 0.14, 0.18, depth * 0.88);
    topDeck.position.set(0, -0.09, 0);
    topDeck.receiveShadow = true;
    container.add(topDeck);

    const core = new THREE.Mesh(unitBoxGeo, movingCoreMat);
    core.scale.set(p.width * 0.72, 0.14, depth * 0.91);
    core.position.set(0, -p.height * 0.48, 0);
    container.add(core);

    const podGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.12, 0.35, 10));
    for (const sx of [-p.width * 0.32, p.width * 0.32]) {
      const pod = new THREE.Mesh(podGeo, movingCoreMat);
      pod.position.set(sx, -p.height - 0.05, 0);
      container.add(pod);
    }
  } else {
    // Ground or Floating island with world-scaled crisp UVs & sculpted rocky cliff formations
    const mainGeo = trackGeo(createWorldScaledBoxGeo(p.width, p.height, depth, 3.2));
    const mainMesh = new THREE.Mesh(mainGeo, platformMaterials);
    mainMesh.position.set(0, -p.height / 2, 0);
    mainMesh.castShadow = p.kind === 'floating';
    mainMesh.receiveShadow = true;
    container.add(mainMesh);

    const lipGeo = trackGeo(createWorldScaledBoxGeo(p.width + 0.24, 0.26, depth + 0.24, 3.2));
    const lip = new THREE.Mesh(lipGeo, groundTopMat);
    lip.position.set(0, -0.13, 0);
    lip.receiveShadow = true;
    container.add(lip);

    if (p.kind === 'floating') {
      const cragCount = Math.max(2, Math.round(p.width / 1.4));
      for (let i = 0; i < cragCount; i++) {
        const cx = -p.width * 0.35 + (cragCount === 1 ? 0 : (i / (cragCount - 1)) * (p.width * 0.7));
        const crag = new THREE.Mesh(cliffRockGeo, stoneMat);
        const s = 0.65 + ((i * 19) % 5) * 0.08;
        crag.scale.set(s * 1.1, s * 1.25, s * 0.9);
        crag.rotation.set(0.3, i * 1.1, 0.2);
        crag.position.set(cx, -p.height - 0.32 * s, ((i % 2) - 0.5) * 0.45);
        container.add(crag);
      }
    } else {
      // Grounded submerged rocky base buttresses at water/lava line (no giant boulders blocking foreground)
      const rockStep = 4.2;
      const count = Math.max(2, Math.floor(p.width / rockStep));
      for (let i = 0; i < count; i++) {
        const rx = -p.width * 0.44 + (i / Math.max(1, count - 1)) * (p.width * 0.88);
        const rock = new THREE.Mesh(cliffRockGeo, groundSideMat);
        rock.scale.set(1.25 + (i % 2) * 0.3, 1.15, 0.72);
        rock.rotation.set(0.15, i * 1.1, 0.1);
        rock.position.set(rx, -p.height + 0.55, depth * 0.46);
        rock.receiveShadow = true;
        container.add(rock);
      }
    }
  }

  return container;
}

function buildSceneryAndVista(
  level: LevelDef,
  woodTex: { map: THREE.CanvasTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture },
  stoneMat: THREE.Material,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodTex.map,
      normalMap: woodTex.normalMap,
      roughnessMap: woodTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
    })
  );

  // Richer realistic botanical & mineral palette (deeper natural tones, never neon/plastic)
  const foliageColors: Record<WorldTheme, [number, number, number]> = {
    grass: [0x2d7a36, 0x1e5c28, 0x4b9442],
    forest: [0x1c5933, 0x123d23, 0x2a6e44],
    desert: [0x517830, 0x3b5c22, 0xd49446],
    snow: [0x1b4234, 0x122e24, 0xe8f1f8],
    lava: [0x24232c, 0x17161c, 0xea580c],
  };

  const fc = foliageColors[level.theme];
  const leafMat1 = trackMat(new THREE.MeshStandardMaterial({ color: fc[0], roughness: 0.85, metalness: 0.02 }));
  const leafMat2 = trackMat(new THREE.MeshStandardMaterial({ color: fc[1], roughness: 0.8, metalness: 0.02 }));
  const accentMat = trackMat(
    level.theme === 'snow'
      ? new THREE.MeshPhysicalMaterial({
          color: fc[2],
          roughness: 0.42,
          metalness: 0.04,
          clearcoat: 0.25,
        })
      : new THREE.MeshStandardMaterial({
          color: fc[2],
          emissive: level.theme === 'lava' ? 0xc2410c : 0x000000,
          emissiveIntensity: level.theme === 'lava' ? 1.1 : 0,
          roughness: level.theme === 'lava' ? 0.42 : 0.78,
        })
  );

  const iceCrystalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.34, 2.35, 10));
  const rootGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.14, 0.8, 6));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.12, 1.1, 7));
  const organicCrownGeo = trackGeo(displaceOrganic(new THREE.SphereGeometry(1.0, 14, 12), 0.1, 2.8, 3));
  const spruceGeo = trackGeo(displaceOrganic(new THREE.ConeGeometry(1.22, 2.05, 14, 2), 0.1, 3.2, 5));
  const basaltGeo = trackGeo(displaceOrganic(new THREE.CylinderGeometry(0.34, 0.44, 2.5, 7, 2), 0.1, 2.6, 9));
  const boulderGeo = trackGeo(displaceOrganic(new THREE.IcosahedronGeometry(0.55, 2), 0.2, 2.4, 11));
  const magmaCrackGeo = trackGeo(displaceOrganic(new THREE.IcosahedronGeometry(0.36, 1), 0.22, 3.0, 13));

  // Composite 6-10 part trees, ruins, cacti, snow spruces, or volcanic basalt spires along ground back edges
  let propIdx = 0;
  for (const p of level.platforms) {
    if (p.kind !== 'ground') continue;
    const start = p.x - p.width / 2 + 2.0;
    const end = p.x + p.width / 2 - 2.0;
    for (let px = start; px <= end; px += 5.4) {
      propIdx++;
      if (Math.abs(px - level.spawnX) < 2.2 || Math.abs(px - level.goalX) < 3.6) continue;
      const prop = new THREE.Group();
      const s = 0.92 + ((propIdx * 37) % 30) / 100;

      if (level.theme === 'desert') {
        if (propIdx % 3 === 0) {
          // Weathered desert sandstone ruin pillar & broken lintel
          const base = new THREE.Mesh(trackGeo(createWorldScaledBoxGeo(1.0, 0.38, 1.0, 1.8)), stoneMat);
          base.position.y = 0.19;
          prop.add(base);
          const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.35, 2.6, 12)), stoneMat);
          col.position.y = 1.66;
          col.castShadow = true;
          prop.add(col);
          const cap = new THREE.Mesh(trackGeo(createWorldScaledBoxGeo(0.95, 0.3, 0.95, 1.8)), stoneMat);
          cap.position.y = 3.08;
          cap.rotation.z = 0.06;
          prop.add(cap);
        } else {
          // Ribbed natural Saguaro cactus with boulders at base
          const stem = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 1.9, 6, 12)), leafMat1);
          stem.position.y = 1.15;
          stem.castShadow = true;
          prop.add(stem);
          const armL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.15, 0.72, 5, 10)), leafMat2);
          armL.position.set(-0.38, 1.45, 0);
          armL.rotation.z = 0.58;
          prop.add(armL);
          const armR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.15, 0.82, 5, 10)), leafMat2);
          armR.position.set(0.38, 1.65, 0);
          armR.rotation.z = -0.54;
          prop.add(armR);
          const rockL = new THREE.Mesh(boulderGeo, stoneMat);
          rockL.scale.set(0.65, 0.45, 0.55);
          rockL.position.set(-0.32, 0.16, 0.18);
          prop.add(rockL);
        }
      } else if (level.theme === 'snow') {
        if (propIdx % 4 === 0) {
          // Faceted glacier ice spires
          for (let ci = 0; ci < 3; ci++) {
            const shard = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36 - ci * 0.06, 2.2 - ci * 0.45, 6)), iceCrystalMat);
            shard.position.set((ci - 1) * 0.36, 1.0 - ci * 0.15, (ci % 2) * 0.18);
            shard.rotation.z = (ci - 1) * 0.2;
            prop.add(shard);
          }
        } else {
          // Snow-laden organic alpine spruce (trunk + 4 organic displaced spruce tiers + snow caps)
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 1.05;
          trunk.castShadow = true;
          prop.add(trunk);

          for (let tier = 0; tier < 3; tier++) {
            const ts = 1.05 - tier * 0.22;
            const ty = 1.85 + tier * 0.9;
            const bough = new THREE.Mesh(spruceGeo, tier % 2 === 0 ? leafMat1 : leafMat2);
            bough.scale.set(ts, 0.85, ts);
            bough.position.y = ty;
            bough.rotation.y = tier * 0.8;
            bough.castShadow = true;
            prop.add(bough);

            const snowCap = new THREE.Mesh(spruceGeo, accentMat);
            snowCap.scale.set(ts * 0.86, 0.52, ts * 0.86);
            snowCap.position.y = ty + 0.3;
            snowCap.rotation.y = tier * 0.8;
            prop.add(snowCap);
          }
        }
      } else if (level.theme === 'lava') {
        // Craggy volcanic basalt pillars + jagged obsidian spire + glowing magma core fissure
        for (let bi = 0; bi < 4; bi++) {
          const col = new THREE.Mesh(basaltGeo, bi % 2 === 0 ? leafMat1 : leafMat2);
          const bh = 0.72 + ((bi * 17 + propIdx) % 5) * 0.3;
          col.scale.set(0.75, bh, 0.75);
          col.position.set((bi - 1.5) * 0.44, bh * 1.05, ((bi % 2) - 0.5) * 0.36);
          col.rotation.z = (bi - 1.5) * 0.06;
          col.castShadow = true;
          prop.add(col);
        }
        const emberRock = new THREE.Mesh(magmaCrackGeo, accentMat);
        emberRock.scale.set(0.65, 0.45, 0.55);
        emberRock.position.set(0.2, 0.2, 0.45);
        prop.add(emberRock);
      } else {
        // Realistic broad-canopy oak/forest tree with roots, limbs, and organically displaced multi-leaf crowns
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.15;
        trunk.castShadow = true;
        prop.add(trunk);

        for (let r = 0; r < 3; r++) {
          const ang = (r * Math.PI * 2) / 3 + propIdx;
          const root = new THREE.Mesh(rootGeo, trunkMat);
          root.position.set(Math.cos(ang) * 0.22, 0.26, Math.sin(ang) * 0.22);
          root.rotation.z = -Math.cos(ang) * 0.55;
          root.rotation.x = Math.sin(ang) * 0.55;
          prop.add(root);
        }

        const branchL = new THREE.Mesh(branchGeo, trunkMat);
        branchL.position.set(-0.34, 1.95, 0.05);
        branchL.rotation.z = 0.65;
        prop.add(branchL);

        const branchR = new THREE.Mesh(branchGeo, trunkMat);
        branchR.position.set(0.36, 2.05, -0.06);
        branchR.rotation.z = -0.62;
        prop.add(branchR);

        const clusters: [number, number, number, number, THREE.Material][] = [
          [0, 2.85, 0, 1.08, leafMat1],
          [-0.72, 2.55, 0.14, 0.82, leafMat2],
          [0.7, 2.6, -0.1, 0.84, leafMat2],
          [0.12, 3.38, 0.08, 0.74, accentMat],
          [-0.25, 3.15, -0.22, 0.68, leafMat1],
        ];
        for (let ci = 0; ci < clusters.length; ci++) {
          const [cx, cy, cz, cs, cMat] = clusters[ci];
          const leaf = new THREE.Mesh(organicCrownGeo, cMat);
          leaf.scale.set(cs * 1.15, cs * 0.88, cs);
          leaf.position.set(cx, cy, cz);
          leaf.rotation.set(ci * 0.7, propIdx + ci, 0);
          leaf.castShadow = true;
          prop.add(leaf);
        }
      }

      if (propIdx % 2 === 0) {
        const rock = new THREE.Mesh(boulderGeo, stoneMat);
        rock.scale.set(0.85, 0.55, 0.75);
        rock.position.set(1.05, 0.2, 0.32);
        rock.rotation.y = propIdx * 0.8;
        prop.add(rock);
      }

      prop.scale.setScalar(s);
      prop.position.set(px, p.y, -1.55);
      group.add(prop);
    }
  }

  // Instanced ground details (crossed grass blades for grass/forest/desert, natural displaced rocks/snowdrifts for snow/lava)
  const tuftPositions: { x: number; y: number; z: number; s: number; rotY: number; tint: number }[] = [];
  for (const p of level.platforms) {
    if (p.kind !== 'ground') continue;
    const start = p.x - p.width / 2 + 0.8;
    const end = p.x + p.width / 2 - 0.8;
    for (let tx = start; tx <= end; tx += 1.35) {
      const h = Math.abs(Math.sin(tx * 12.9898) * 43758.5453) % 1;
      const sideZ = h > 0.3 ? -1.05 - h * 0.7 : 1.4 + h * 0.35;
      tuftPositions.push({
        x: tx,
        y: p.y,
        z: sideZ,
        s: 0.75 + h * 0.55,
        rotY: h * Math.PI * 2,
        tint: h,
      });
    }
  }

  if (tuftPositions.length > 0) {
    let detailGeo: THREE.BufferGeometry;
    if (level.theme === 'snow' || level.theme === 'lava') {
      detailGeo = trackGeo(displaceOrganic(new THREE.IcosahedronGeometry(0.24, 1), 0.25, 3.0, 21));
      detailGeo.scale(1.3, 0.55, 1.1);
      detailGeo.translate(0, 0.08, 0);
    } else {
      // Multi-blade crossed grass / scrub tuft geometry
      detailGeo = trackGeo(createGrassTuftGeometry());
    }

    const detailMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: level.theme === 'snow' ? 0.38 : 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide,
        emissive: level.theme === 'lava' ? 0x7c2d12 : 0x000000,
        emissiveIntensity: level.theme === 'lava' ? 0.45 : 0,
      })
    );

    const inst = new THREE.InstancedMesh(detailGeo, detailMat, tuftPositions.length);
    const dummy = new THREE.Object3D();
    const cA = new THREE.Color(fc[0]);
    const cB = new THREE.Color(
      level.theme === 'desert' ? 0x859e42 : level.theme === 'lava' ? 0x3b2f2f : fc[2]
    );
    const mixCol = new THREE.Color();

    tuftPositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.set(0, tp.rotY, 0);
      dummy.scale.setScalar(tp.s);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      mixCol.copy(cA).lerp(cB, tp.tint);
      inst.setColorAt(idx, mixCol);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // Smooth, rich, atmospheric multi-ridge 3D Mountain Range Panorama
  buildMountainPanorama(level, group, trackGeo, trackMat);
}

// Creates a realistic 3-crossed-blade organic grass/scrub clump without any external textures
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const blades = 5;
  for (let i = 0; i < blades; i++) {
    const ang = (i / blades) * Math.PI * 2 + 0.3;
    const tilt = 0.14 + (i % 2) * 0.09;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const w = 0.055;
    const h = 0.34 + (i % 3) * 0.07;

    const x0 = -sin * w + cos * 0.04;
    const z0 = cos * w + sin * 0.04;
    const x1 = sin * w + cos * 0.04;
    const z1 = -cos * w + sin * 0.04;
    const xt = cos * (0.04 + tilt);
    const zt = sin * (0.04 + tilt);

    positions.push(x0, 0, z0, x1, 0, z1, xt, h, zt);
    normals.push(cos, 0.5, sin, cos, 0.5, sin, cos, 0.5, sin);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildMountainPanorama(
  level: LevelDef,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const layers: { z: number; baseY: number; height: number; freq: number; baseCol: number; peakCol: number }[] = [
    // Midground foothills / desert sandstone mesas / volcanic ridges
    {
      z: -28,
      baseY: -6.0,
      height: 11.8,
      freq: 0.095,
      baseCol:
        level.theme === 'desert'
          ? 0x854d0e
          : level.theme === 'lava'
            ? 0x161212
            : level.theme === 'snow'
              ? 0x334155
              : 0x14532d,
      peakCol:
        level.theme === 'desert'
          ? 0xd97706
          : level.theme === 'lava'
            ? 0x7c2d12
            : level.theme === 'snow'
              ? 0xcbd5e1
              : 0x2e7d47,
    },
    // Towering far alpine / desert / volcanic mountain skyline
    {
      z: -48,
      baseY: -7.2,
      height: 22.0,
      freq: 0.062,
      baseCol:
        level.theme === 'desert'
          ? 0x7c2d12
          : level.theme === 'lava'
            ? 0x120b0b
            : level.theme === 'snow'
              ? 0x334155
              : 0x1e3a4c,
      peakCol:
        level.theme === 'desert'
          ? 0xf59e0b
          : level.theme === 'lava'
            ? 0xc2410c
            : level.theme === 'snow'
              ? 0xf1f5f9
              : 0xa5d8c8,
    },
  ];

  const ridgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
      flatShading: false,
    })
  );

  for (let li = 0; li < layers.length; li++) {
    const lyr = layers[li];
    const span = level.length + 140;
    const segsX = 140;
    const segsZ = 14;
    const geo = trackGeo(new THREE.PlaneGeometry(span, 24, segsX, segsZ));
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(lyr.baseCol);
    const cHigh = new THREE.Color(lyr.peakCol);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const zMask = Math.pow(Math.max(0, 1 - Math.abs(vz) / 11.5), 0.75);
      const n1 = Math.sin(vx * lyr.freq + li * 2.1) * 0.5 + 0.5;
      const n2 = Math.sin(vx * lyr.freq * 2.17 + vz * 0.35 + 1.3) * 0.32 + 0.32;
      const n3 = Math.cos(vx * lyr.freq * 4.4 - vz * 0.5) * 0.14 + 0.14;
      const ridge = Math.pow(Math.min(1, (n1 * 0.65 + n2 * 0.45 + n3 * 0.3)), level.theme === 'desert' ? 0.85 : 1.28);
      const h = ridge * lyr.height * zMask;
      pos.setY(i, h);

      const elevRatio = Math.min(1, h / (lyr.height * 0.82));
      cTmp.copy(cLow).lerp(cHigh, Math.pow(elevRatio, 1.45));
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, ridgeMat);
    mesh.position.set(level.length * 0.5, lyr.baseY, lyr.z);
    group.add(mesh);
  }
}

function buildClouds(
  level: LevelDef,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Object3D[] {
  const clouds: THREE.Object3D[] = [];
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: level.theme === 'lava' ? 0x3b2f2c : 0xffffff,
      emissive: level.theme === 'lava' ? 0x7c2d12 : 0xdbeafe,
      emissiveIntensity: level.theme === 'lava' ? 0.22 : 0.1,
      roughness: 0.96,
      metalness: 0,
    })
  );
  const puffGeo = trackGeo(displaceOrganic(new THREE.SphereGeometry(1, 14, 10), 0.07, 2.4, 17));

  for (let cx = -10; cx < level.length + 28; cx += 14) {
    const cg = new THREE.Group();
    const puffs: [number, number, number, number, number, number][] = [
      [0, 0, 0, 1.85, 0.9, 0.95],
      [1.3, -0.15, 0.1, 1.25, 0.72, 0.8],
      [-1.25, -0.18, -0.1, 1.15, 0.68, 0.76],
      [0.48, 0.4, 0.12, 1.0, 0.62, 0.75],
      [-0.52, 0.32, -0.08, 0.9, 0.58, 0.7],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      cg.add(puff);
    }

    const alt = 9.0 + ((Math.abs(cx) * 3) % 5) * 0.75;
    const zDepth = -15 - ((Math.abs(cx) * 5) % 10);
    cg.position.set(cx, alt, zDepth);
    group.add(cg);
    clouds.push(cg);
  }
  return clouds;
}

function buildCoinOrGem(
  c: CoinDef,
  coinRimGeo: THREE.BufferGeometry,
  coinInnerGeo: THREE.BufferGeometry,
  gemGeo: THREE.BufferGeometry,
  gemHaloGeo: THREE.BufferGeometry,
  coinGoldMat: THREE.Material,
  coinInnerMat: THREE.Material,
  gemMat: THREE.Material,
  gemRingMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  if (c.isGem) {
    const crystal = new THREE.Mesh(gemGeo, gemMat);
    crystal.castShadow = true;
    g.add(crystal);
    const halo = new THREE.Mesh(gemHaloGeo, gemRingMat);
    halo.rotation.x = Math.PI * 0.35;
    g.add(halo);
  } else {
    const rim = new THREE.Mesh(coinRimGeo, coinGoldMat);
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = true;
    g.add(rim);
    const emboss = new THREE.Mesh(coinInnerGeo, coinInnerMat);
    emboss.rotation.x = Math.PI / 2;
    g.add(emboss);
  }
  return g;
}

function buildCheckpoint(
  cp: CheckpointDef,
  stoneMat: THREE.Material,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { flag: THREE.Mesh; orbMat: THREE.MeshStandardMaterial } {
  const cg = new THREE.Group();
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
  const flagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.52 }));
  const orbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x000000,
      roughness: 0.22,
      metalness: 0.6,
    })
  );

  const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.54, 0.24, 12)), stoneMat);
  plinth.position.y = 0.12;
  cg.add(plinth);

  const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.36, 0.22, 12)), stoneMat);
  collar.position.y = 0.34;
  cg.add(collar);

  const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.5, 12)), poleMat);
  pole.position.y = 1.5;
  pole.castShadow = true;
  cg.add(pole);

  const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.54, 0.05)), flagMat);
  flag.position.set(0.45, 1.55, 0);
  cg.add(flag);

  const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2, 1)), orbMat);
  orb.position.set(0, 2.82, 0);
  cg.add(orb);

  cg.position.set(cp.x, cp.y, -0.5);
  group.add(cg);
  return { flag, orbMat };
}

function buildHazards(
  hazards: HazardDef[],
  theme: WorldTheme,
  stoneMat: THREE.Material,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const spikeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme === 'lava' ? 0xf97316 : theme === 'snow' ? 0xbae6fd : 0x94a3b8,
      emissive: theme === 'lava' ? 0xea580c : 0x000000,
      emissiveIntensity: theme === 'lava' ? 0.95 : 0,
      roughness: 0.24,
      metalness: theme === 'lava' ? 0.15 : 0.78,
    })
  );
  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.72, 8));
  const baseGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.85));

  for (const h of hazards) {
    const hg = new THREE.Group();
    const count = Math.max(2, Math.round(h.width / 0.42));
    for (let i = 0; i < count; i++) {
      const sx = -h.width / 2 + (i + 0.5) * (h.width / count);
      const plate = new THREE.Mesh(baseGeo, stoneMat);
      plate.position.set(sx, 0.07, 0);
      hg.add(plate);

      const s = new THREE.Mesh(spikeGeo, spikeMat);
      s.position.set(sx, h.kind === 'lava_jet' ? 0.6 : 0.42, 0);
      if (h.kind === 'lava_jet') s.scale.set(1.2, 1.75, 1.2);
      s.castShadow = true;
      hg.add(s);
    }
    hg.position.set(h.x, h.y, 0);
    group.add(hg);
  }
}

function buildEnemyMesh(
  e: EnemyDef,
  theme: WorldTheme,
  shadowTexture: THREE.Texture,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { group: THREE.Group; parts: THREE.Object3D[]; eyeMat?: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const parts: THREE.Object3D[] = [];

  const bodyColors: Record<WorldTheme, number> = {
    grass: 0x9333ea,
    forest: 0x15803d,
    desert: 0xd97706,
    snow: 0x0284c7,
    lava: 0xdc2626,
  };
  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: e.kind === 'charger' ? 0xb91c1c : e.kind === 'flyer' ? 0x6366f1 : bodyColors[theme],
      roughness: 0.42,
      metalness: 0.18,
      clearcoat: 0.35,
    })
  );
  const footMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 }));
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: e.kind === 'charger' ? 0.42 : 0.08,
      roughness: 0.18,
    })
  );
  const pupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 }));

  if (e.kind === 'flyer') {
    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 16, 14)), bodyMat);
    core.position.y = 0.45;
    core.castShadow = true;
    g.add(core);

    const wingGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.07, 0.3));
    const wingL = new THREE.Mesh(wingGeo, eyeMat);
    wingL.position.set(-0.44, 0.56, 0);
    g.add(wingL);
    const wingR = new THREE.Mesh(wingGeo, eyeMat);
    wingR.position.set(0.44, 0.56, 0);
    g.add(wingR);
    parts.push(wingL, wingR);

    for (const sx of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), eyeMat);
      eye.position.set(sx, 0.48, 0.3);
      g.add(eye);
    }
  } else if (e.kind === 'charger') {
    const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.56, 0.74)), bodyMat);
    shell.position.y = 0.44;
    shell.castShadow = true;
    g.add(shell);

    const crest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.12, 0.8)), footMat);
    crest.position.y = 0.24;
    g.add(crest);

    const hornGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.38, 10));
    const hornL = new THREE.Mesh(hornGeo, eyeMat);
    hornL.position.set(-0.22, 0.72, 0.28);
    hornL.rotation.x = 0.6;
    g.add(hornL);
    const hornR = new THREE.Mesh(hornGeo, eyeMat);
    hornR.position.set(0.22, 0.72, 0.28);
    hornR.rotation.x = 0.6;
    g.add(hornR);

    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.14, 0.1)), eyeMat);
    visor.position.set(0, 0.48, 0.36);
    g.add(visor);

    for (const sx of [-0.26, 0.26]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.18, 0.32)), footMat);
      foot.position.set(sx, 0.09, 0);
      g.add(foot);
      parts.push(foot);
    }
  } else {
    const cap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      bodyMat
    );
    cap.position.y = 0.42;
    cap.castShadow = true;
    g.add(cap);

    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 0.34, 14)), eyeMat);
    stem.position.y = 0.32;
    g.add(stem);

    for (const sx of [-0.11, 0.11]) {
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), pupilMat);
      pupil.position.set(sx, 0.38, 0.28);
      g.add(pupil);
    }

    for (const sx of [-0.18, 0.18]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), footMat);
      foot.scale.set(1, 0.7, 1.3);
      foot.position.set(sx, 0.1, 0.04);
      g.add(foot);
      parts.push(foot);
    }
  }

  const shadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.44, 18)),
    trackMat(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.45, depthWrite: false }))
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  return { group: g, parts, eyeMat };
}

function buildGoalGate(
  goalX: number,
  goalY: number,
  theme: WorldTheme,
  stoneMat: THREE.Material,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { goalFlag: THREE.Mesh; torchFlames: THREE.Mesh[] } {
  const gg = new THREE.Group();
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.38,
      metalness: 0.88,
      roughness: 0.22,
    })
  );
  const flagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme === 'lava' ? 0x38bdf8 : 0x22c55e,
      emissive: theme === 'lava' ? 0x0284c7 : 0x16a34a,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    })
  );
  const flameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  const dais = new THREE.Mesh(trackGeo(createWorldScaledBoxGeo(2.6, 0.22, 3.8, 2.0)), stoneMat);
  dais.position.set(0, 0.11, 0);
  dais.receiveShadow = true;
  gg.add(dais);

  const torchFlames: THREE.Mesh[] = [];

  for (const sz of [-1.35, 1.35]) {
    const plinth = new THREE.Mesh(trackGeo(createWorldScaledBoxGeo(0.85, 0.45, 0.85, 1.6)), stoneMat);
    plinth.position.set(0, 0.42, sz);
    gg.add(plinth);

    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 4.1, 14)), stoneMat);
    pillar.position.set(0, 2.5, sz);
    pillar.castShadow = true;
    gg.add(pillar);

    const capital = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.3, 0.76)), goldMat);
    capital.position.set(0, 4.55, sz);
    gg.add(capital);

    const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 1)), goldMat);
    finial.position.set(0, 4.98, sz);
    gg.add(finial);

    const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.16, 0.32, 10)), stoneMat);
    bowl.position.set(-0.95, 0.82, sz);
    gg.add(bowl);

    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.48, 8)), flameMat);
    flame.position.set(-0.95, 1.15, sz);
    gg.add(flame);
    torchFlames.push(flame);
  }

  const arch = new THREE.Mesh(trackGeo(createWorldScaledBoxGeo(0.68, 0.56, 3.4, 2.0)), stoneMat);
  arch.position.set(0, 4.3, 0);
  arch.castShadow = true;
  gg.add(arch);

  const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.16, 3.46)), goldMat);
  trim.position.set(0, 4.62, 0);
  gg.add(trim);

  const goalFlag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.78, 0.08)), flagMat);
  goalFlag.position.set(0.6, 3.45, -1.35);
  gg.add(goalFlag);

  gg.position.set(goalX, goalY, 0);
  group.add(gg);
  return { goalFlag, torchFlames };
}
