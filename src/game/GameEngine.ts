import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { buildCustomCharacterRig, CharacterAnimState, CharacterRig, updateCharacterAnimation } from './characterModel';
import { getSkyPalette } from './envShaders';
import { LEVELS } from './levels';
import { createPhysicsState, PhysicsState, stepPhysics } from './physics';
import { createContactShadowTexture } from './textures';
import { GameScreenState, GameSettings, HudSnapshot, InputState, LevelDef } from './types';
import { buildWorldScene, WorldVisualRefs } from './worldBuilder';

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  colorHex: number;
}

const MAX_PARTICLES = 160;

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private isSoftwareGl: boolean;

  private sound: SoundEngine;
  private contactShadowTex: THREE.Texture;
  private rig: CharacterRig;
  private worldRefs: WorldVisualRefs | null = null;
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  private level: LevelDef = LEVELS[0];
  private physics: PhysicsState = createPhysicsState(LEVELS[0]);
  private screen: GameScreenState = 'title';
  private settings: GameSettings;

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private titleTourTime = 0;
  private hudSyncTimer = 0;
  private trauma = 0;
  private landSquash = 0;
  private jumpTakeoff = 0;
  private camX = 3;
  private camY = 3.2;

  private keysHeld = new Set<string>();
  private touchInput = { left: false, right: false, jump: false };
  private prevJumpHeld = false;

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onLevelVictory: (hud: HudSnapshot) => void;
  private onPauseToggle: () => void;
  private onStartKeyInTitle: () => void;

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: {
      onHudUpdate: (hud: HudSnapshot) => void;
      onLevelVictory: (hud: HudSnapshot) => void;
      onPauseToggle: () => void;
      onStartKeyInTitle: () => void;
    }
  ) {
    this.container = container;
    this.settings = initialSettings;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onLevelVictory = callbacks.onLevelVictory;
    this.onPauseToggle = callbacks.onPauseToggle;
    this.onStartKeyInTitle = callbacks.onStartKeyInTitle;

    this.isSoftwareGl = detectSoftwareGl();
    this.sound = new SoundEngine();
    this.sound.setVolumes(initialSettings.musicVolume, initialSettings.sfxVolume);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialSettings.quality !== 'low',
      powerPreference: 'high-performance',
      preserveDrawingBuffer: this.isSoftwareGl,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.applyQualitySettings(initialSettings);

    const rect = container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.2, 260);
    this.camera.position.set(3, 3.6, 13.5);

    // Studio environment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x3f6212, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    this.keyLight.position.set(10, 18, 12);
    this.keyLight.castShadow = !this.isSoftwareGl && initialSettings.quality !== 'low';
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 18;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 55;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    this.rimLight.position.set(-8, 8, -10);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.contactShadowTex = createContactShadowTexture();
    this.rig = buildCustomCharacterRig(maxAniso, this.contactShadowTex, () => {
      if (!this.disposed) {
        this.renderer.render(this.scene, this.camera);
      }
    });
    this.scene.add(this.rig.root);

    // Pre-allocate pooled particle InstancedMesh
    const pGeo = new THREE.SphereGeometry(0.14, 6, 6);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 1,
        colorHex: 0xffffff,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.scene.add(this.particleMesh);

    this.loadLevel(0);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event Listeners
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.clearInputs);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.lastTimeMs = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private applyQualitySettings(s: GameSettings) {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const maxDpr = s.quality === 'low' ? 1 : s.quality === 'medium' ? 1.5 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(maxDpr);
    this.renderer.shadowMap.enabled = s.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.keyLight) {
      this.keyLight.castShadow = s.quality !== 'low';
    }
  }

  public updateSettings(next: GameSettings) {
    this.settings = next;
    this.sound.setVolumes(next.musicVolume, next.sfxVolume);
    this.applyQualitySettings(next);
    this.handleResize();
  }

  public toggleMute(): boolean {
    const m = !this.sound.isMuted();
    this.sound.setMuted(m);
    return m;
  }

  public isMuted(): boolean {
    return this.sound.isMuted();
  }

  public loadLevel(index: number) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.level = LEVELS[safeIdx];
    this.physics = createPhysicsState(this.level);

    if (this.worldRefs) {
      this.scene.remove(this.worldRefs.group);
      this.worldRefs.disposables.geometries.forEach((g) => g.dispose());
      this.worldRefs.disposables.materials.forEach((m) => m.dispose());
      this.worldRefs.disposables.textures.forEach((t) => t.dispose());
      this.worldRefs = null;
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const fogDensity = this.level.theme === 'lava' ? 0.0065 : this.level.theme === 'forest' ? 0.0055 : 0.0042;
    const skyPal = getSkyPalette(this.level.theme);
    this.worldRefs = buildWorldScene(this.level, maxAniso, this.contactShadowTex, fogDensity);
    this.scene.add(this.worldRefs.group);

    // Sky & Fog color matched seamlessly to atmospheric horizon
    this.scene.background = skyPal.horizon.clone();
    this.scene.fog = new THREE.FogExp2(skyPal.horizon.getHex(), fogDensity);

    if (this.level.theme === 'lava') {
      this.hemiLight.color.setHex(0xfb923c);
      this.hemiLight.groundColor.setHex(0x450a0a);
      this.hemiLight.intensity = 0.85;
      this.keyLight.color.setHex(0xffd8b0);
      this.keyLight.intensity = 2.0;
      this.rimLight.color.setHex(0xf97316);
      this.rimLight.intensity = 0.9;
    } else if (this.level.theme === 'snow') {
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x475569);
      this.hemiLight.intensity = 0.82;
      this.keyLight.color.setHex(0xf8fafc);
      this.keyLight.intensity = 1.9;
      this.rimLight.color.setHex(0x7dd3fc);
      this.rimLight.intensity = 0.72;
    } else if (this.level.theme === 'desert') {
      this.hemiLight.color.setHex(0xfef3c7);
      this.hemiLight.groundColor.setHex(0x92400e);
      this.hemiLight.intensity = 0.8;
      this.keyLight.color.setHex(0xfff3d1);
      this.keyLight.intensity = 2.15;
      this.rimLight.color.setHex(0xfbbf24);
      this.rimLight.intensity = 0.65;
    } else if (this.level.theme === 'forest') {
      this.hemiLight.color.setHex(0xa7f3d0);
      this.hemiLight.groundColor.setHex(0x14532d);
      this.hemiLight.intensity = 0.78;
      this.keyLight.color.setHex(0xfff7d6);
      this.keyLight.intensity = 1.85;
      this.rimLight.color.setHex(0x5eead4);
      this.rimLight.intensity = 0.7;
    } else {
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x3f6212);
      this.hemiLight.intensity = 0.8;
      this.keyLight.color.setHex(0xfffbeb);
      this.keyLight.intensity = 1.95;
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 0.68;
    }

    this.camX = this.physics.x + 2.5;
    this.camY = this.physics.y + 3.0;
    this.worldRefs.skyDome.position.set(this.camX, 0, 0);
    this.rig.root.position.set(this.physics.x, this.physics.y, 0);
    this.sound.setTheme(this.level.theme);
    this.emitHud();
  }

  public setScreenState(next: GameScreenState, levelIdx?: number) {
    if (levelIdx !== undefined) {
      this.loadLevel(levelIdx);
    }
    this.screen = next;
    this.clearInputs();
    if (next === 'playing') {
      this.sound.unlock();
      this.sound.startMusic(this.level.theme);
    } else if (next === 'paused' || next === 'title') {
      this.sound.stopMusic();
    }
    this.emitHud();
  }

  public restartCurrentLevel() {
    this.loadLevel(this.level.index);
    this.setScreenState('playing');
  }

  public setTouchButton(btn: 'left' | 'right' | 'jump', pressed: boolean) {
    this.sound.unlock();
    this.touchInput[btn] = pressed;
  }

  private clearInputs = () => {
    this.keysHeld.clear();
    this.touchInput.left = false;
    this.touchInput.right = false;
    this.touchInput.jump = false;
    this.prevJumpHeld = false;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.sound.unlock();
    const code = e.code;

    if (this.screen === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.onStartKeyInTitle();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.screen === 'playing' || this.screen === 'paused') {
        e.preventDefault();
        this.onPauseToggle();
      }
      return;
    }

    if (code === 'KeyR' && (this.screen === 'playing' || this.screen === 'paused')) {
      e.preventDefault();
      this.restartCurrentLevel();
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW'].includes(code)) {
      if (this.screen === 'playing') {
        e.preventDefault();
      }
      this.keysHeld.add(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private handleResize() {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  private spawnParticles(x: number, y: number, count: number, colorHex: number, speed = 4.5) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const spd = speed * (0.4 + Math.random() * 0.7);
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = (Math.random() - 0.5) * 0.6;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.abs(Math.sin(angle)) * spd + 1.5;
      p.vz = (Math.random() - 0.5) * 1.5;
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.28;
      p.size = 0.65 + Math.random() * 0.6;
      p.colorHex = colorHex;
    }
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick() {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.screen === 'title') {
      this.updateTitleTour(dt);
    } else if (this.screen === 'playing') {
      this.updateGameplay(dt);
    }

    this.updateVisualProps(dt);
    this.updateParticles(dt);

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private updateTitleTour(dt: number) {
    this.titleTourTime += dt;
    // Gentle scenic camera tour of World 1 while title screen displays Image 1 character
    const tourX = 8 + Math.sin(this.titleTourTime * 0.18) * 6;
    const tourY = 3.8 + Math.cos(this.titleTourTime * 0.25) * 0.5;
    this.camera.position.set(tourX, tourY, 13.5);
    this.camera.lookAt(tourX + 1.2, 2.0, 0);
    this.keyLight.position.set(tourX + 10, 18, 12);
    this.keyLight.target.position.set(tourX, 0, 0);
    this.rig.root.position.set(this.level.spawnX, this.level.spawnY, 0);
    updateCharacterAnimation(this.rig, {
      state: 'idle',
      time: this.titleTourTime,
      distanceMoved: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      landSquash: 0,
      jumpTakeoff: 0,
      invulnTimer: 0,
      dt,
    });
  }

  private updateGameplay(dt: number) {
    const left = this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA') || this.touchInput.left;
    const right = this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD') || this.touchInput.right;
    const jumpHeld =
      this.keysHeld.has('Space') ||
      this.keysHeld.has('ArrowUp') ||
      this.keysHeld.has('KeyW') ||
      this.touchInput.jump;

    const input: InputState = {
      left,
      right,
      jumpHeld,
      jumpJustPressed: jumpHeld && !this.prevJumpHeld,
      jumpJustReleased: !jumpHeld && this.prevJumpHeld,
    };
    this.prevJumpHeld = jumpHeld;

    const events = stepPhysics(this.physics, input, dt);

    for (const ev of events) {
      if (ev.type === 'jump') {
        this.sound.playJump();
        this.jumpTakeoff = 1;
        this.spawnParticles(ev.x, ev.y + 0.1, 6, 0xe2e8f0, 3.0);
      } else if (ev.type === 'bounce') {
        this.sound.playBounce();
        this.jumpTakeoff = 1;
        this.spawnParticles(ev.x, ev.y + 0.1, 10, 0xfacc15, 4.5);
      } else if (ev.type === 'land') {
        this.sound.playLand();
        this.landSquash = 1;
        this.spawnParticles(ev.x, ev.y + 0.05, 5, 0xcbd5e1, 2.5);
      } else if (ev.type === 'coin') {
        this.sound.playCoin();
        this.spawnParticles(ev.x, ev.y, 8, 0xfacc15, 4.2);
      } else if (ev.type === 'gem') {
        this.sound.playGem();
        this.spawnParticles(ev.x, ev.y, 16, 0x38bdf8, 5.5);
      } else if (ev.type === 'block_bump') {
        this.sound.playBlockBump();
        if (ev.value && ev.value > 0) this.sound.playCoin();
        this.spawnParticles(ev.x, ev.y, 7, 0xfbbf24, 4.0);
      } else if (ev.type === 'heart') {
        this.sound.playHeart();
        this.spawnParticles(ev.x, ev.y, 12, 0xf43f5e, 4.8);
      } else if (ev.type === 'stomp') {
        this.sound.playStomp();
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.spawnParticles(ev.x, ev.y, 14, 0xa855f7, 5.2);
      } else if (ev.type === 'hurt') {
        this.sound.playHurt();
        this.trauma = Math.min(1, this.trauma + 0.65);
        this.spawnParticles(ev.x, ev.y + 0.8, 16, 0xef4444, 5.5);
      } else if (ev.type === 'checkpoint') {
        this.sound.playCheckpoint();
        this.spawnParticles(ev.x, ev.y, 16, 0x22c55e, 5.5);
      } else if (ev.type === 'victory') {
        this.sound.stopMusic();
        this.sound.playVictory();
        this.screen = 'victory';
        this.spawnParticles(ev.x, ev.y, 26, 0xfacc15, 7.0);
        this.emitHud();
        this.onLevelVictory(this.buildHudSnapshot());
      } else if (ev.type === 'gameover') {
        this.sound.stopMusic();
        this.sound.playGameOver();
        this.screen = 'gameover';
        this.emitHud();
      }
    }

    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt * 5.2);
    if (this.jumpTakeoff > 0) this.jumpTakeoff = Math.max(0, this.jumpTakeoff - dt * 6.5);
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 2.4);

    // Update character world transform & animation
    this.rig.root.position.set(this.physics.x, this.physics.y, 0);

    // Hide contact shadow if over abyss
    let floorUnder = -999;
    for (const p of this.physics.platforms) {
      if (
        this.physics.x >= p.x - p.def.width / 2 &&
        this.physics.x <= p.x + p.def.width / 2 &&
        this.physics.y >= p.y - 0.1
      ) {
        if (p.y > floorUnder) floorUnder = p.y;
      }
    }
    if (floorUnder > -20) {
      this.rig.shadowMesh.visible = true;
      const hAbove = Math.max(0, this.physics.y - floorUnder);
      this.rig.shadowMesh.position.y = -hAbove + 0.025;
      const shScale = Math.max(0.35, 1 - hAbove * 0.14);
      this.rig.shadowMesh.scale.set(shScale, shScale, 1);
    } else {
      this.rig.shadowMesh.visible = false;
    }

    let animState: CharacterAnimState = 'idle';
    if (this.physics.status === 'victory') animState = 'victory';
    else if (this.physics.invulnTimer > 1.0) animState = 'hurt';
    else if (!this.physics.grounded) animState = 'jump';
    else if (Math.abs(this.physics.vx) > 0.45) animState = 'run';

    updateCharacterAnimation(this.rig, {
      state: animState,
      time: this.physics.elapsedSec,
      distanceMoved: this.physics.distanceMoved,
      vx: this.physics.vx,
      vy: this.physics.vy,
      facing: this.physics.facing,
      grounded: this.physics.grounded,
      landSquash: this.landSquash,
      jumpTakeoff: this.jumpTakeoff,
      invulnTimer: this.physics.invulnTimer,
      dt,
    });

    // Smooth landscape-first side-follow camera with graceful narrow/portrait fallback
    const isNarrow = this.camera.aspect < 1.0;
    const lookAheadX = this.physics.facing * (isNarrow ? 0.9 : 2.1);
    const targetCamX = Math.max(isNarrow ? 2.2 : 1.5, this.physics.x + lookAheadX);
    const targetCamY = Math.max(3.0, this.physics.y + 3.05);
    this.camX = THREE.MathUtils.damp(this.camX, targetCamX, 6.5, dt);
    this.camY = THREE.MathUtils.damp(this.camY, targetCamY, 5.2, dt);

    const shakeAmt = this.trauma * this.trauma * 0.35;
    const shakeX = (Math.random() - 0.5) * shakeAmt;
    const shakeY = (Math.random() - 0.5) * shakeAmt;
    const camZ = isNarrow ? 15.8 : 13.4;

    this.camera.position.set(this.camX + shakeX, this.camY + shakeY, camZ);
    this.camera.lookAt(this.camX + (isNarrow ? 0.15 : 0.4), this.camY - 1.15, 0);

    // Move keyLight shadow frustum along with player so shadows stay crisp across whole level
    this.keyLight.position.set(this.camX + 10, 18, 12);
    this.keyLight.target.position.set(this.camX, 0, 0);

    // Throttled HUD update (<= 10Hz or immediately on discrete changes)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1 || events.length > 0) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateVisualProps(dt: number) {
    if (!this.worldRefs) return;
    const t = this.screen === 'title' ? this.titleTourTime : this.physics.elapsedSec;

    // Sync moving platforms
    for (const p of this.physics.platforms) {
      const obj = this.worldRefs.platformMeshes.get(p.def.id);
      if (obj) {
        obj.position.set(p.x, p.y, 0);
      }
    }

    // Sync blocks (bump offset & spent tint)
    for (const b of this.physics.blocks) {
      const ref = this.worldRefs.blockMeshes.get(b.def.id);
      if (ref) {
        ref.mesh.position.y = ref.baseY + b.bumpOffset;
        if (b.hit) {
          ref.mat.color.setHex(0x64748b);
        }
      }
    }

    // Spin & hide collected coins / gems
    for (const c of this.physics.coinsState) {
      const obj = this.worldRefs.coinMeshes.get(c.def.id);
      if (obj) {
        obj.visible = !c.collected;
        if (!c.collected) {
          obj.rotation.y += dt * (c.def.isGem ? 2.4 : 3.2);
          obj.position.y = c.def.y + Math.sin(t * 3 + c.def.x) * 0.12;
        }
      }
    }

    // Sync checkpoints
    for (const cp of this.physics.checkpoints) {
      const ref = this.worldRefs.checkpointMeshes.get(cp.def.id);
      if (ref) {
        if (cp.activated) {
          ref.flag.position.y = THREE.MathUtils.damp(ref.flag.position.y, 2.25, 10, dt);
          ref.orbMat.color.setHex(0x4ade80);
          ref.orbMat.emissive.setHex(0x22c55e);
          ref.orbMat.emissiveIntensity = 1.1;
        }
      }
    }

    // Sync enemies & KO topple
    for (const e of this.physics.enemies) {
      const ref = this.worldRefs.enemyMeshes.get(e.def.id);
      if (!ref) continue;
      if (!e.alive) {
        ref.group.visible = e.koTimer > 0;
        if (e.koTimer > 0) {
          ref.group.scale.y = Math.max(0.18, e.koTimer * 2.2);
          ref.group.position.set(e.x, e.y, 0);
        }
        continue;
      }
      ref.group.visible = true;
      ref.group.scale.set(1, 1, 1);
      ref.group.position.set(e.x, e.y, 0);
      ref.group.rotation.y = e.vx >= 0 ? Math.PI * 0.45 : -Math.PI * 0.45;

      // Limb flap / walk cycle
      if (e.def.kind === 'flyer' && ref.parts.length >= 2) {
        const flap = Math.sin(t * 14 + e.phase) * 0.55;
        ref.parts[0].rotation.z = flap;
        ref.parts[1].rotation.z = -flap;
      } else if (ref.parts.length >= 2) {
        const step = Math.sin(t * 10 + e.phase) * 0.08;
        ref.parts[0].position.y = 0.1 + Math.max(0, step);
        ref.parts[1].position.y = 0.1 + Math.max(0, -step);
      }

      if (ref.eyeMat && e.def.kind === 'charger') {
        ref.eyeMat.emissiveIntensity = 0.35 + e.telegraphTimer * 1.4;
      }
    }

    // Drift clouds, animate sky dome, basin waves/lava, weather particles, torches & goal flag
    this.worldRefs.skyDome.position.set(this.camera.position.x, 0, 0);
    this.worldRefs.skyUniforms.uTime.value = t;
    this.worldRefs.basinUniforms.uTime.value = t;
    this.worldRefs.atmosphericParticles.update(dt, t, this.camera.position.x);

    for (let i = 0; i < this.worldRefs.clouds.length; i++) {
      const c = this.worldRefs.clouds[i];
      c.position.x -= dt * 0.28;
      if (c.position.x < -14) c.position.x = this.level.length + 18;
    }
    for (let i = 0; i < this.worldRefs.torchFlames.length; i++) {
      const f = this.worldRefs.torchFlames[i];
      const flicker = 0.88 + Math.sin(t * 14 + i * 2.1) * 0.16;
      f.scale.set(1, flicker, 1);
    }
    this.worldRefs.goalFlag.rotation.y = Math.sin(t * 3.5) * 0.18;
  }

  private updateParticles(dt: number) {
    let anyChanged = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const frac = 1 - p.life / p.maxLife;
      const s = p.size * frac;
      _vec3.set(p.x, p.y, p.z);
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.colorHex));
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private buildHudSnapshot(): HudSnapshot {
    const totalCoins = this.level.coins.filter((c) => !c.isGem).length;
    const totalGems = this.level.coins.filter((c) => c.isGem).length;
    const progressRatio = Math.max(0, Math.min(1, this.physics.x / this.level.goalX));
    return {
      screen: this.screen,
      levelIndex: this.level.index,
      levelName: this.level.name,
      theme: this.level.theme,
      hp: this.physics.hp,
      maxHp: this.physics.maxHp,
      lives: this.physics.lives,
      coins: this.physics.coins,
      totalCoins,
      gems: this.physics.gems,
      totalGems,
      score: this.physics.score,
      elapsedSec: this.physics.elapsedSec,
      checkpointReached: this.physics.checkpointReached,
      combo: this.physics.combo,
      progressRatio,
      defeatReason: this.physics.defeatReason,
    };
  }

  private emitHud() {
    this.onHudUpdate(this.buildHudSnapshot());
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.clearInputs);
    document.removeEventListener('visibilitychange', this.handleVisibility);

    this.sound.dispose();
    if (this.worldRefs) {
      this.worldRefs.disposables.geometries.forEach((g) => g.dispose());
      this.worldRefs.disposables.materials.forEach((m) => m.dispose());
      this.worldRefs.disposables.textures.forEach((t) => t.dispose());
    }
    this.contactShadowTex.dispose();
    this.rig.idleTex.dispose();
    this.rig.runTex.dispose();
    this.rig.jumpTex.dispose();
    this.rig.spriteMat.dispose();
    this.rig.spriteMesh.geometry.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
