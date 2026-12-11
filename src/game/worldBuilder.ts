import * as THREE from 'three';
import { createBlockTexture, createGroundTextures } from './textures';
import { BlockDef, CheckpointDef, CoinDef, EnemyDef, HazardDef, LevelDef, PlatformDef, WorldTheme } from './types';

export interface WorldVisualRefs {
  group: THREE.Group;
  platformMeshes: Map<string, THREE.Object3D>;
  blockMeshes: Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseY: number }>;
  coinMeshes: Map<string, THREE.Group>;
  enemyMeshes: Map<string, { group: THREE.Group; parts: THREE.Object3D[]; eyeMat?: THREE.MeshStandardMaterial }>;
  checkpointMeshes: Map<string, { flag: THREE.Mesh; orbMat: THREE.MeshStandardMaterial }>;
  clouds: THREE.Object3D[];
  lavaMesh?: THREE.Mesh;
  goalFlag: THREE.Mesh;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

export function buildWorldScene(level: LevelDef, anisotropy: number, shadowTexture: THREE.Texture): WorldVisualRefs {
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

  const { topMap, sideMap, bumpMap } = createGroundTextures(level.theme, anisotropy);
  trackTex(topMap);
  trackTex(sideMap);
  trackTex(bumpMap);

  const groundTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: topMap,
      bumpMap,
      bumpScale: 0.04,
      roughness: level.theme === 'snow' ? 0.45 : 0.85,
      metalness: 0.02,
    })
  );
  const groundSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sideMap,
      bumpMap,
      bumpScale: 0.06,
      roughness: 0.88,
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

  const bridgeWoodColor: Record<WorldTheme, number> = {
    grass: 0x92400e,
    forest: 0x5c4033,
    desert: 0xd97706,
    snow: 0x78350f,
    lava: 0x334155,
  };

  const bridgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: bridgeWoodColor[level.theme],
      roughness: 0.78,
      metalness: level.theme === 'lava' ? 0.35 : 0.05,
    })
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: level.theme === 'lava' ? 0x64748b : 0xb45309,
      roughness: 0.65,
      metalness: 0.15,
    })
  );

  const movingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: level.theme === 'lava' ? 0xea580c : level.theme === 'snow' ? 0x38bdf8 : 0xf59e0b,
      roughness: 0.35,
      metalness: 0.3,
    })
  );

  const platformMeshes = new Map<string, THREE.Object3D>();
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));

  // Build Platforms
  for (const p of level.platforms) {
    const pObj = buildPlatformMesh(p, level.theme, unitBoxGeo, platformMaterials, bridgeMat, trimMat, movingMat, trackGeo, trackMat);
    pObj.position.set(p.x, p.y, 0);
    group.add(pObj);
    platformMeshes.set(p.id, pObj);
  }

  // Lower Basin / Ocean / Lava floor below the level so there's never an empty void
  const basinColors: Record<WorldTheme, { color: number; emissive: number; emissiveInt: number; rough: number }> = {
    grass: { color: 0x0ea5e9, emissive: 0x0284c7, emissiveInt: 0.15, rough: 0.15 },
    forest: { color: 0x0f766e, emissive: 0x115e59, emissiveInt: 0.12, rough: 0.2 },
    desert: { color: 0xd97706, emissive: 0x78350f, emissiveInt: 0.08, rough: 0.9 },
    snow: { color: 0x7dd3fc, emissive: 0x0369a1, emissiveInt: 0.2, rough: 0.18 },
    lava: { color: 0xf97316, emissive: 0xea580c, emissiveInt: 1.35, rough: 0.3 },
  };
  const bc = basinColors[level.theme];
  const basinGeo = trackGeo(new THREE.PlaneGeometry(level.length + 140, 120));
  const basinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: bc.color,
      emissive: bc.emissive,
      emissiveIntensity: bc.emissiveInt,
      roughness: bc.rough,
      metalness: 0.08,
    })
  );
  const basinMesh = new THREE.Mesh(basinGeo, basinMat);
  basinMesh.rotation.x = -Math.PI / 2;
  basinMesh.position.set(level.length * 0.45, -6.2, -10);
  basinMesh.receiveShadow = true;
  group.add(basinMesh);

  // Scenery props grounded on ground platforms + distant background hills/landmarks
  buildSceneryProps(level, group, trackGeo, trackMat);

  // Clouds
  const clouds = buildClouds(level, group, trackGeo, trackMat);

  // Mystery & Brick Blocks
  const mysteryTex = trackTex(createBlockTexture('mystery', anisotropy));
  const brickTex = trackTex(createBlockTexture('brick', anisotropy));
  const blockMeshes = new Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseY: number }>();
  const blockGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.96, 0.96));

  for (const b of level.blocks) {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: b.kind === 'mystery' ? mysteryTex : brickTex,
        roughness: 0.52,
        metalness: 0.08,
      })
    );
    const mesh = new THREE.Mesh(blockGeo, mat);
    mesh.position.set(b.x, b.y, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    blockMeshes.set(b.id, { mesh, mat, baseY: b.y });
  }

  // Coins & Star Gems
  const coinMeshes = new Map<string, THREE.Group>();
  const coinGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.85,
    })
  );
  const coinInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.3,
      metalness: 0.75,
    })
  );
  const gemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.65,
    })
  );
  const gemRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.8,
    })
  );

  const coinRimGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18));
  const coinInnerGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.24));
  const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));
  const gemHaloGeo = trackGeo(new THREE.TorusGeometry(0.54, 0.035, 8, 20));

  for (const c of level.coins) {
    const cg = buildCoinOrGem(c, coinRimGeo, coinInnerGeo, gemGeo, gemHaloGeo, coinGoldMat, coinInnerMat, gemMat, gemRingMat);
    cg.position.set(c.x, c.y, 0);
    group.add(cg);
    coinMeshes.set(c.id, cg);
  }

  // Checkpoints
  const checkpointMeshes = new Map<string, { flag: THREE.Mesh; orbMat: THREE.MeshStandardMaterial }>();
  for (const cp of level.checkpoints) {
    const res = buildCheckpoint(cp, group, trackGeo, trackMat);
    checkpointMeshes.set(cp.id, res);
  }

  // Hazards
  buildHazards(level.hazards, level.theme, group, trackGeo, trackMat);

  // Enemies
  const enemyMeshes = new Map<string, { group: THREE.Group; parts: THREE.Object3D[]; eyeMat?: THREE.MeshStandardMaterial }>();
  for (const e of level.enemies) {
    const res = buildEnemyMesh(e, level.theme, shadowTexture, trackGeo, trackMat);
    res.group.position.set(e.x, e.y, 0);
    group.add(res.group);
    enemyMeshes.set(e.id, res);
  }

  // Goal Gate & Flagpole
  const goalFlag = buildGoalGate(level.goalX, level.goalY, level.theme, group, trackGeo, trackMat);

  return {
    group,
    platformMeshes,
    blockMeshes,
    coinMeshes,
    enemyMeshes,
    checkpointMeshes,
    clouds,
    lavaMesh: level.theme === 'lava' ? basinMesh : undefined,
    goalFlag,
    disposables,
  };
}

function buildPlatformMesh(
  p: PlatformDef,
  theme: WorldTheme,
  unitBoxGeo: THREE.BoxGeometry,
  platformMaterials: THREE.Material[],
  bridgeMat: THREE.Material,
  trimMat: THREE.Material,
  movingMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Object3D {
  const container = new THREE.Group();
  const depth = p.depth ?? 3.6;

  if (p.kind === 'bridge') {
    const plankCount = Math.max(4, Math.floor(p.width / 0.72));
    const plankW = p.width / plankCount - 0.06;
    const plankGeo = trackGeo(new THREE.BoxGeometry(plankW, 0.22, depth * 0.85));
    for (let i = 0; i < plankCount; i++) {
      const plank = new THREE.Mesh(plankGeo, bridgeMat);
      plank.position.set(-p.width / 2 + (i + 0.5) * (p.width / plankCount), -0.11, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      container.add(plank);
    }
    // Side rails & support posts
    const beamGeo = trackGeo(new THREE.BoxGeometry(p.width, 0.16, 0.16));
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8));
    for (const sz of [-depth * 0.38, depth * 0.38]) {
      const beam = new THREE.Mesh(beamGeo, trimMat);
      beam.position.set(0, -0.25, sz);
      container.add(beam);
      const rail = new THREE.Mesh(beamGeo, trimMat);
      rail.position.set(0, 0.55, sz);
      container.add(rail);
      for (const sx of [-p.width * 0.45, 0, p.width * 0.45]) {
        const post = new THREE.Mesh(postGeo, trimMat);
        post.position.set(sx, 0.2, sz);
        container.add(post);
      }
    }
  } else if (p.kind === 'bouncy') {
    // Composite 4-part bouncy mushroom/spring pad
    const baseGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.7, 0.35, 14));
    const base = new THREE.Mesh(baseGeo, trimMat);
    base.position.set(0, -0.25, 0);
    container.add(base);

    const capGeo = trackGeo(new THREE.CylinderGeometry(1.15, 0.95, 0.28, 18));
    const capMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme === 'lava' ? 0xf97316 : 0xef4444,
        roughness: 0.32,
        metalness: 0.1,
      })
    );
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, -0.1, 0);
    cap.castShadow = true;
    container.add(cap);

    const ringGeo = trackGeo(new THREE.TorusGeometry(0.7, 0.06, 8, 18));
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.05, 0);
    container.add(ring);
  } else if (p.kind === 'moving') {
    const body = new THREE.Mesh(unitBoxGeo, movingMat);
    body.scale.set(p.width, p.height, depth * 0.85);
    body.position.set(0, -p.height / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    container.add(body);

    const trim = new THREE.Mesh(unitBoxGeo, trimMat);
    trim.scale.set(p.width + 0.16, 0.22, depth * 0.9);
    trim.position.set(0, -0.11, 0);
    container.add(trim);
  } else {
    // Ground or floating platform
    const mesh = new THREE.Mesh(unitBoxGeo, platformMaterials);
    mesh.scale.set(p.width, p.height, depth);
    mesh.position.set(0, -p.height / 2, 0);
    mesh.castShadow = p.kind === 'floating';
    mesh.receiveShadow = true;
    container.add(mesh);
  }

  return container;
}

function buildSceneryProps(
  level: LevelDef,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
  const foliageColors: Record<WorldTheme, number[]> = {
    grass: [0x22c55e, 0x16a34a, 0x4ade80],
    forest: [0x15803d, 0x14532d, 0x0d9488],
    desert: [0x65a30d, 0x4d7c0f, 0x84cc16],
    snow: [0xe0f2fe, 0xbae6fd, 0x1e3a8a],
    lava: [0x334155, 0x1e293b, 0xf97316],
  };

  const fc = foliageColors[level.theme];
  const leafMat1 = trackMat(new THREE.MeshStandardMaterial({ color: fc[0], roughness: 0.78 }));
  const leafMat2 = trackMat(new THREE.MeshStandardMaterial({ color: fc[1], roughness: 0.72 }));
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: fc[2],
      emissive: level.theme === 'lava' ? 0xea580c : 0x000000,
      emissiveIntensity: level.theme === 'lava' ? 0.9 : 0,
      roughness: 0.55,
    })
  );

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 2.2, 8));
  const crownGeo = trackGeo(new THREE.DodecahedronGeometry(1.05, 0));
  const coneGeo = trackGeo(new THREE.ConeGeometry(1.15, 2.2, 8));

  // Place composite 3-4 part trees/cacti/spires along back edge of ground platforms (z = -1.35)
  let propIdx = 0;
  for (const p of level.platforms) {
    if (p.kind !== 'ground') continue;
    const start = p.x - p.width / 2 + 2.2;
    const end = p.x + p.width / 2 - 2.2;
    for (let px = start; px <= end; px += 6.4) {
      propIdx++;
      if (Math.abs(px - level.spawnX) < 2.2 || Math.abs(px - level.goalX) < 3.5) continue;
      const prop = new THREE.Group();
      const s = 0.85 + ((propIdx * 37) % 30) / 100;

      if (level.theme === 'desert') {
        // Composite 4-part saguaro cactus
        const stem = new THREE.Mesh(trunkGeo, leafMat1);
        stem.position.y = 1.1;
        prop.add(stem);
        const armL = new THREE.Mesh(trunkGeo, leafMat2);
        armL.scale.set(0.65, 0.45, 0.65);
        armL.position.set(-0.45, 1.35, 0);
        armL.rotation.z = 0.7;
        prop.add(armL);
        const armR = new THREE.Mesh(trunkGeo, leafMat2);
        armR.scale.set(0.65, 0.45, 0.65);
        armR.position.set(0.45, 1.55, 0);
        armR.rotation.z = -0.7;
        prop.add(armR);
        const flower = new THREE.Mesh(crownGeo, accentMat);
        flower.scale.set(0.24, 0.24, 0.24);
        flower.position.y = 2.25;
        prop.add(flower);
      } else if (level.theme === 'snow') {
        // Composite snow-layered alpine pine
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.0;
        prop.add(trunk);
        const tier1 = new THREE.Mesh(coneGeo, leafMat2);
        tier1.position.y = 2.3;
        prop.add(tier1);
        const tier2 = new THREE.Mesh(coneGeo, leafMat1);
        tier2.scale.set(0.75, 0.75, 0.75);
        tier2.position.y = 3.25;
        prop.add(tier2);
      } else if (level.theme === 'lava') {
        // Obsidian spire with glowing magma veins
        const spire = new THREE.Mesh(coneGeo, leafMat1);
        spire.scale.set(0.8, 1.4, 0.8);
        spire.position.y = 1.5;
        prop.add(spire);
        const shard = new THREE.Mesh(coneGeo, leafMat2);
        shard.scale.set(0.5, 0.9, 0.5);
        shard.position.set(0.45, 0.9, 0.2);
        shard.rotation.z = -0.25;
        prop.add(shard);
        const emberCrystal = new THREE.Mesh(crownGeo, accentMat);
        emberCrystal.scale.set(0.32, 0.55, 0.32);
        emberCrystal.position.set(-0.35, 0.7, 0.3);
        prop.add(emberCrystal);
      } else {
        // Lush 4-part fantasy tree (grass & forest)
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.1;
        trunk.castShadow = true;
        prop.add(trunk);
        const crown1 = new THREE.Mesh(crownGeo, leafMat1);
        crown1.position.y = 2.55;
        crown1.castShadow = true;
        prop.add(crown1);
        const crown2 = new THREE.Mesh(crownGeo, leafMat2);
        crown2.scale.set(0.76, 0.76, 0.76);
        crown2.position.set(0.55, 2.3, 0.15);
        prop.add(crown2);
        const crown3 = new THREE.Mesh(crownGeo, accentMat);
        crown3.scale.set(0.68, 0.68, 0.68);
        crown3.position.set(-0.5, 2.75, -0.1);
        prop.add(crown3);
      }

      prop.scale.setScalar(s);
      prop.position.set(px, p.y, -1.45);
      group.add(prop);
    }
  }

  // Background distant mountain / hill / pyramid / volcano ridge (z = -16..-28)
  const bgColors: Record<WorldTheme, number> = {
    grass: 0x34d399,
    forest: 0x0f766e,
    desert: 0xf59e0b,
    snow: 0xcbd5e1,
    lava: 0x292524,
  };
  const bgMat = trackMat(new THREE.MeshStandardMaterial({ color: bgColors[level.theme], roughness: 0.92 }));
  const bgHillGeo =
    level.theme === 'desert'
      ? trackGeo(new THREE.ConeGeometry(8, 12, 4))
      : level.theme === 'snow' || level.theme === 'lava'
        ? trackGeo(new THREE.ConeGeometry(9, 15, 6))
        : trackGeo(new THREE.SphereGeometry(8, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2));

  for (let bx = -12; bx < level.length + 28; bx += 16) {
    const hill = new THREE.Mesh(bgHillGeo, bgMat);
    const scaleH = 0.8 + ((Math.abs(bx) * 13) % 7) * 0.15;
    hill.scale.set(1.2, scaleH, 0.9);
    hill.position.set(bx, -5.5, -18 - ((Math.abs(bx) * 7) % 10));
    group.add(hill);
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
      color: level.theme === 'lava' ? 0x57534e : 0xffffff,
      roughness: 0.9,
      metalness: 0,
    })
  );
  const puffGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));

  for (let cx = -6; cx < level.length + 20; cx += 14) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    p1.scale.set(1.5, 0.9, 0.9);
    cg.add(p1);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.scale.set(1.0, 0.75, 0.75);
    p2.position.set(1.1, -0.15, 0);
    cg.add(p2);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.scale.set(0.95, 0.7, 0.7);
    p3.position.set(-1.1, -0.18, 0);
    cg.add(p3);

    cg.position.set(cx, 8.2 + ((Math.abs(cx) * 3) % 4), -11 - ((Math.abs(cx) * 5) % 6));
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
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { flag: THREE.Mesh; orbMat: THREE.MeshStandardMaterial } {
  const cg = new THREE.Group();
  const baseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 }));
  const flagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
  const orbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x000000,
      roughness: 0.25,
      metalness: 0.5,
    })
  );

  const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.45, 0.35, 12)), baseMat);
  base.position.y = 0.175;
  cg.add(base);

  const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 10)), poleMat);
  pole.position.y = 1.35;
  pole.castShadow = true;
  cg.add(pole);

  const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.52, 0.06)), flagMat);
  flag.position.set(0.42, 1.5, 0);
  cg.add(flag);

  const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), orbMat);
  orb.position.set(0, 2.6, 0);
  cg.add(orb);

  cg.position.set(cp.x, cp.y, -0.5);
  group.add(cg);
  return { flag, orbMat };
}

function buildHazards(
  hazards: HazardDef[],
  theme: WorldTheme,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const spikeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme === 'lava' ? 0xf97316 : theme === 'snow' ? 0x7dd3fc : 0x64748b,
      emissive: theme === 'lava' ? 0xea580c : 0x000000,
      emissiveIntensity: theme === 'lava' ? 0.85 : 0,
      roughness: 0.3,
      metalness: theme === 'lava' ? 0.2 : 0.7,
    })
  );
  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.68, 6));

  for (const h of hazards) {
    const hg = new THREE.Group();
    const count = Math.max(2, Math.round(h.width / 0.45));
    for (let i = 0; i < count; i++) {
      const s = new THREE.Mesh(spikeGeo, spikeMat);
      s.position.set(-h.width / 2 + (i + 0.5) * (h.width / count), h.kind === 'lava_jet' ? 0.55 : 0.34, 0);
      if (h.kind === 'lava_jet') s.scale.set(1.2, 1.7, 1.2);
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
    new THREE.MeshStandardMaterial({
      color: e.kind === 'charger' ? 0xb91c1c : e.kind === 'flyer' ? 0x6366f1 : bodyColors[theme],
      roughness: 0.52,
      metalness: 0.12,
    })
  );
  const footMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: e.kind === 'charger' ? 0.35 : 0.05,
      roughness: 0.2,
    })
  );
  const pupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));

  if (e.kind === 'flyer') {
    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 14, 12)), bodyMat);
    core.position.y = 0.45;
    core.castShadow = true;
    g.add(core);

    const wingGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.28));
    const wingL = new THREE.Mesh(wingGeo, eyeMat);
    wingL.position.set(-0.42, 0.55, 0);
    g.add(wingL);
    const wingR = new THREE.Mesh(wingGeo, eyeMat);
    wingR.position.set(0.42, 0.55, 0);
    g.add(wingR);
    parts.push(wingL, wingR);

    for (const sx of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), eyeMat);
      eye.position.set(sx, 0.48, 0.3);
      g.add(eye);
    }
  } else if (e.kind === 'charger') {
    // Horned armored charger
    const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.56, 0.72)), bodyMat);
    shell.position.y = 0.44;
    shell.castShadow = true;
    g.add(shell);

    const hornGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.34, 8));
    const hornL = new THREE.Mesh(hornGeo, eyeMat);
    hornL.position.set(-0.22, 0.72, 0.28);
    hornL.rotation.x = 0.6;
    g.add(hornL);
    const hornR = new THREE.Mesh(hornGeo, eyeMat);
    hornR.position.set(0.22, 0.72, 0.28);
    hornR.rotation.x = 0.6;
    g.add(hornR);

    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.14, 0.1)), eyeMat);
    visor.position.set(0, 0.48, 0.35);
    g.add(visor);

    for (const sx of [-0.26, 0.26]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.18, 0.3)), footMat);
      foot.position.set(sx, 0.09, 0);
      g.add(foot);
      parts.push(foot);
    }
  } else {
    // Patrol or Hopper (composite mushroom/beetle silhouette)
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)), bodyMat);
    cap.position.y = 0.42;
    cap.castShadow = true;
    g.add(cap);

    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 0.34, 12)), eyeMat);
    stem.position.y = 0.32;
    g.add(stem);

    for (const sx of [-0.11, 0.11]) {
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), pupilMat);
      pupil.position.set(sx, 0.38, 0.28);
      g.add(pupil);
    }

    for (const sx of [-0.18, 0.18]) {
      const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 8)), footMat);
      foot.scale.set(1, 0.7, 1.3);
      foot.position.set(sx, 0.1, 0.04);
      g.add(foot);
      parts.push(foot);
    }
  }

  const shadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.42, 16)),
    trackMat(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.42, depthWrite: false }))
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
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Mesh {
  const gg = new THREE.Group();
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }));
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      metalness: 0.8,
      roughness: 0.25,
    })
  );
  const flagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme === 'lava' ? 0x38bdf8 : 0x22c55e,
      emissive: theme === 'lava' ? 0x0284c7 : 0x16a34a,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    })
  );

  // Twin pillars
  for (const sz of [-1.25, 1.25]) {
    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 4.2, 12)), stoneMat);
    pillar.position.set(0, 2.1, sz);
    pillar.castShadow = true;
    gg.add(pillar);

    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), goldMat);
    finial.position.set(0, 4.35, sz);
    gg.add(finial);
  }

  // Arch lintel
  const arch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.5, 3.0)), goldMat);
  arch.position.set(0, 4.15, 0);
  arch.castShadow = true;
  gg.add(arch);

  // Victory flag
  const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.72, 0.08)), flagMat);
  flag.position.set(0.55, 3.3, -1.25);
  gg.add(flag);

  gg.position.set(goalX, goalY, 0);
  group.add(gg);
  return flag;
}
