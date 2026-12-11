import * as THREE from 'three';

export const IDLE_SPRITE_URL = '/assets/aistudio/file_00000000eaf08211bcbc4aa7d4403773_f0cd5d77.png';
export const RUN_SPRITE_URL = '/assets/aistudio/file_000000002ba08211b95f27c5cf2ea1b3_cafb42b0.png';
export const JUMP_SPRITE_URL = '/assets/aistudio/file_0000000098a08211a9d5fae92ce03f86_797df636.png';

export interface CharacterRig {
  root: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMat: THREE.MeshBasicMaterial;
  idleTex: THREE.Texture;
  runTex: THREE.Texture;
  jumpTex: THREE.Texture;
  shadowMesh: THREE.Mesh;
}

export type CharacterAnimState = 'idle' | 'run' | 'jump' | 'hurt' | 'victory';

export interface CharacterAnimParams {
  state: CharacterAnimState;
  time: number;
  distanceMoved: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  landSquash: number;
  jumpTakeoff: number;
  invulnTimer: number;
  dt: number;
}

/**
 * Builds a 2D sprite character inside the 3D world using the user's exact photographs:
 * - Standing / Idle: Image 1 (crossed arms)
 * - Running: Running reference photo (first attachment)
 * - Jumping: Crouching reference photo (second attachment)
 */
export function buildCustomCharacterRig(
  anisotropy: number,
  shadowTexture: THREE.Texture,
  onTextureReady?: () => void
): CharacterRig {
  const root = new THREE.Group();
  const loader = new THREE.TextureLoader();

  const loadSpriteTex = (url: string) => {
    const tex = loader.load(url, () => {
      onTextureReady?.();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  };

  const idleTex = loadSpriteTex(IDLE_SPRITE_URL);
  const runTex = loadSpriteTex(RUN_SPRITE_URL);
  const jumpTex = loadSpriteTex(JUMP_SPRITE_URL);

  // Bottom-center pivot plane so feet always sit flush on y = 0
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  planeGeo.translate(0, 0.5, 0);

  const spriteMat = new THREE.MeshBasicMaterial({
    map: idleTex,
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const spriteMesh = new THREE.Mesh(planeGeo, spriteMat);
  spriteMesh.position.set(0, 0, 0.08);
  spriteMesh.scale.set(1.46, 1.95, 1);
  root.add(spriteMesh);

  // Soft radial contact shadow disc grounded underneath the 2D character
  const shadowGeo = new THREE.CircleGeometry(0.48, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.02, 0.05);
  root.add(shadowMesh);

  return {
    root,
    spriteMesh,
    spriteMat,
    idleTex,
    runTex,
    jumpTex,
    shadowMesh,
  };
}

export function updateCharacterAnimation(rig: CharacterRig, params: CharacterAnimParams) {
  const { state, time, distanceMoved, vx, vy, facing, grounded, landSquash, jumpTakeoff, invulnTimer, dt } = params;

  let targetTex = rig.idleTex;
  let baseW = 1.46;
  let baseH = 1.95;
  let offsetY = 0;
  let tiltZ = 0;
  let squashX = 1;
  let squashY = 1;

  if (state === 'jump') {
    // Jumping uses the crouching photo (second attachment)
    targetTex = rig.jumpTex;
    baseW = 1.12;
    baseH = 1.48;
    tiltZ = facing * THREE.MathUtils.clamp(vy * 0.012, -0.12, 0.12);
    if (jumpTakeoff > 0.15) {
      squashX = 0.93;
      squashY = 1.07;
    }
  } else if (state === 'run') {
    // Running uses the side-running photo (first attachment)
    targetTex = rig.runTex;
    baseW = 1.44;
    baseH = 1.92;
    const speedNorm = Math.min(1, Math.abs(vx) / 8.4);
    const bounce = Math.abs(Math.sin(distanceMoved * 2.4));
    offsetY = bounce * 0.11 * speedNorm;
    tiltZ = -facing * (0.04 + Math.sin(distanceMoved * 4.8) * 0.025) * speedNorm;
  } else if (state === 'victory') {
    targetTex = rig.idleTex;
    offsetY = Math.abs(Math.sin(time * 7)) * 0.22;
  } else if (state === 'hurt') {
    targetTex = rig.jumpTex;
    baseW = 1.12;
    baseH = 1.48;
    tiltZ = facing * 0.18;
  } else {
    // Idle breathing subtlety
    targetTex = rig.idleTex;
    squashY = 1 + Math.sin(time * 2.5) * 0.012;
  }

  if (grounded && landSquash > 0.02) {
    squashX *= 1 + landSquash * 0.12;
    squashY *= 1 - landSquash * 0.12;
  }

  if (rig.spriteMat.map !== targetTex) {
    rig.spriteMat.map = targetTex;
    rig.spriteMat.needsUpdate = true;
  }

  // Flip horizontally to face left (-1) or right (+1)
  rig.spriteMesh.scale.set(facing * baseW * squashX, baseH * squashY, 1);
  rig.spriteMesh.position.y = offsetY;
  rig.spriteMesh.rotation.z = THREE.MathUtils.damp(rig.spriteMesh.rotation.z, tiltZ, 18, dt);

  // Hurt tint & invulnerability blink
  if (invulnTimer > 1.05) {
    rig.spriteMat.color.setHex(0xfca5a5);
  } else {
    rig.spriteMat.color.setHex(0xffffff);
  }

  if (invulnTimer > 0) {
    rig.spriteMesh.visible = Math.floor(invulnTimer * 14) % 2 === 0;
  } else {
    rig.spriteMesh.visible = true;
  }
}
