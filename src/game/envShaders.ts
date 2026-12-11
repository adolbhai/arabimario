import * as THREE from 'three';
import { WorldTheme } from './types';

export interface SkyPalette {
  zenith: THREE.Color;
  midSky: THREE.Color;
  horizon: THREE.Color;
  sunColor: THREE.Color;
  sunDir: THREE.Vector3;
  cloudTint: THREE.Color;
  mode: number; // 0=day, 1=forest shafts, 2=desert heat, 3=snow aurora, 4=lava caldera
}

export function getSkyPalette(theme: WorldTheme): SkyPalette {
  switch (theme) {
    case 'grass':
      return {
        zenith: new THREE.Color(0x1d6fe8),
        midSky: new THREE.Color(0x52a8f7),
        horizon: new THREE.Color(0xdcf0ff),
        sunColor: new THREE.Color(0xfff5d6),
        sunDir: new THREE.Vector3(0.45, 0.52, -0.72).normalize(),
        cloudTint: new THREE.Color(0xffffff),
        mode: 0,
      };
    case 'forest':
      return {
        zenith: new THREE.Color(0x0c4a46),
        midSky: new THREE.Color(0x1d7c6e),
        horizon: new THREE.Color(0xb8eed8),
        sunColor: new THREE.Color(0xfff3c4),
        sunDir: new THREE.Vector3(0.38, 0.55, -0.74).normalize(),
        cloudTint: new THREE.Color(0xdcfce7),
        mode: 1,
      };
    case 'desert':
      return {
        zenith: new THREE.Color(0x0369a1),
        midSky: new THREE.Color(0x5ca7c7),
        horizon: new THREE.Color(0xfde2a6),
        sunColor: new THREE.Color(0xffe49e),
        sunDir: new THREE.Vector3(0.55, 0.44, -0.71).normalize(),
        cloudTint: new THREE.Color(0xfef3c7),
        mode: 2,
      };
    case 'snow':
      return {
        zenith: new THREE.Color(0x163268),
        midSky: new THREE.Color(0x4b80ba),
        horizon: new THREE.Color(0xdbeafe),
        sunColor: new THREE.Color(0xf8fafc),
        sunDir: new THREE.Vector3(-0.35, 0.48, -0.8).normalize(),
        cloudTint: new THREE.Color(0xeef6ff),
        mode: 3,
      };
    case 'lava':
      return {
        zenith: new THREE.Color(0x1a0808),
        midSky: new THREE.Color(0x52160c),
        horizon: new THREE.Color(0xd9480f),
        sunColor: new THREE.Color(0xff922b),
        sunDir: new THREE.Vector3(0.42, 0.28, -0.86).normalize(),
        cloudTint: new THREE.Color(0x44221a),
        mode: 4,
      };
  }
}

export function createSkyDome(
  theme: WorldTheme,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { mesh: THREE.Mesh; uniforms: { uTime: { value: number } } } {
  const pal = getSkyPalette(theme);
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: pal.zenith },
    uMidSky: { value: pal.midSky },
    uHorizon: { value: pal.horizon },
    uSunColor: { value: pal.sunColor },
    uSunDir: { value: pal.sunDir },
    uCloudTint: { value: pal.cloudTint },
    uMode: { value: pal.mode },
  };

  const mat = trackMat(
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform vec3 uCloudTint;
        uniform float uMode;
        varying vec3 vLocalPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vLocalPos);
          float y = clamp(dir.y, -0.2, 1.0);

          // Atmospheric gradient
          float lowMix = smoothstep(-0.08, 0.24, y);
          float highMix = smoothstep(0.18, 0.78, y);
          vec3 col = mix(uHorizon, uMidSky, lowMix);
          col = mix(col, uZenith, highMix);

          // Sun / Moon scattering disc + wide atmospheric glow
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 10.0) * 0.42;
          float corona = pow(sunDot, 72.0) * 0.68;
          float disc = smoothstep(0.9975, 0.9992, sunDot) * 1.4;
          col += uSunColor * (halo + corona + disc);

          // High-altitude wispy atmospheric clouds
          if (dir.y > 0.02) {
            vec2 skyUv = dir.xz / (dir.y + 0.22);
            float cNoise = fbm(skyUv * 1.15 + vec2(uTime * 0.012, uTime * 0.004));
            float cloudAlpha = smoothstep(0.50, 0.82, cNoise) * smoothstep(0.02, 0.25, dir.y);
            if (uMode > 3.5) {
              // Volcanic ash & glowing caldera underlit clouds
              float underGlow = pow(max(0.0, 1.0 - dir.y * 2.2), 2.0);
              vec3 ashCol = mix(uCloudTint, vec3(1.0, 0.35, 0.05), underGlow * 0.55);
              col = mix(col, ashCol, cloudAlpha * 0.58);
            } else {
              vec3 litCloud = mix(uCloudTint, uSunColor, pow(sunDot, 6.0) * 0.45);
              col = mix(col, litCloud, cloudAlpha * 0.45);
            }
          }

          // Subtle shimmering aurora ribbon in snow world
          if (uMode > 2.5 && uMode < 3.5 && dir.y > 0.12) {
            float ribbon = sin(dir.x * 5.0 + uTime * 0.3 + fbm(dir.xz * 2.5) * 3.5);
            float band = smoothstep(0.72, 1.0, ribbon) * smoothstep(0.12, 0.45, dir.y) * smoothstep(0.85, 0.45, dir.y);
            col += vec3(0.2, 0.85, 0.68) * band * 0.28;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );

  const geo = trackGeo(new THREE.SphereGeometry(155, 32, 20));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

export function createBasinSurface(
  theme: WorldTheme,
  length: number,
  _fogColorHex: string,
  fogDensity: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { mesh: THREE.Mesh; uniforms: { uTime: { value: number } } } {
  const pal = getSkyPalette(theme);
  const fogColor = pal.horizon.clone();

  let mode = 0; // 0=water, 1=desert sand sea, 2=molten lava
  let deepColor = new THREE.Color(0x0369a1);
  let shallowColor = new THREE.Color(0x0ea5e9);
  let foamColor = new THREE.Color(0xe0f2fe);

  if (theme === 'forest') {
    deepColor = new THREE.Color(0x064e3b);
    shallowColor = new THREE.Color(0x0d9488);
    foamColor = new THREE.Color(0xa7f3d0);
  } else if (theme === 'snow') {
    deepColor = new THREE.Color(0x0c4a6e);
    shallowColor = new THREE.Color(0x38bdf8);
    foamColor = new THREE.Color(0xf0f9ff);
  } else if (theme === 'desert') {
    mode = 1;
    deepColor = new THREE.Color(0xb45309);
    shallowColor = new THREE.Color(0xeab308);
    foamColor = new THREE.Color(0xfef3c7);
  } else if (theme === 'lava') {
    mode = 2;
    deepColor = new THREE.Color(0x27120b);
    shallowColor = new THREE.Color(0xea580c);
    foamColor = new THREE.Color(0xfef08a);
  }

  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: deepColor },
    uShallowColor: { value: shallowColor },
    uFoamColor: { value: foamColor },
    uSunColor: { value: pal.sunColor },
    uSunDir: { value: pal.sunDir },
    uSkyHorizon: { value: pal.horizon },
    uFogColor: { value: fogColor },
    uFogDensity: { value: fogDensity },
    uMode: { value: mode },
  };

  const mat = trackMat(
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform vec3 uSkyHorizon;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uMode;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec2 p = vWorldPos.xz;
          vec3 col = uDeepColor;

          if (uMode < 0.5) {
            // Smooth multi-directional ocean/lake waves with Fresnel sky reflection & sun glints
            float w1 = sin(p.x * 0.42 + p.y * 0.28 + uTime * 1.25);
            float w2 = cos(p.x * 0.27 - p.y * 0.51 + uTime * 0.95);
            float w3 = noise(p * 0.28 + vec2(uTime * 0.16, -uTime * 0.12));
            float w4 = noise(p * 0.65 - vec2(uTime * 0.2, uTime * 0.14));
            vec3 normal = normalize(vec3((w1 * 0.06 + (w3 - 0.5) * 0.14), 1.0, (w2 * 0.06 + (w4 - 0.5) * 0.14)));

            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

            float depthBand = exp(-max(0.0, -vWorldPos.z) * 0.045);
            vec3 waterBase = mix(uDeepColor, uShallowColor, depthBand * 0.68 + w3 * 0.22);
            col = mix(waterBase, uSkyHorizon * 0.96, clamp(fresnel * 0.72, 0.0, 0.8));

            // Crisp sun specular sparkle
            vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
            float spec = pow(max(dot(normal, halfVec), 0.0), 84.0);
            col += uSunColor * spec * 1.1;

            // Gentle organic wave crest shimmer
            float crest = smoothstep(0.66, 0.95, w3 * 0.55 + w4 * 0.45);
            col = mix(col, uFoamColor, crest * 0.22);
          } else if (uMode < 1.5) {
            // Smooth sunlit Sahara golden sand sea with soft rolling dunes
            float dune = sin(p.x * 0.14 + sin(p.y * 0.1) * 1.4) * 0.5 + 0.5;
            float softRipple = sin(p.x * 0.85 + p.y * 0.35 + noise(p * 0.18) * 1.8) * 0.5 + 0.5;
            vec3 sandShadow = vec3(0.78, 0.52, 0.22);
            vec3 sandLit = vec3(0.96, 0.82, 0.48);
            col = mix(sandShadow, sandLit, dune * 0.72 + softRipple * 0.28);
            float sparkle = smoothstep(0.9, 0.99, noise(p * 1.6 + vec2(uTime * 0.08, 0.0))) * 0.22;
            col += uFoamColor * sparkle;
          } else {
            // Molten volcanic magma sea with dark cooled basalt plates & glowing fissures
            float n1 = noise(p * 0.32 + vec2(uTime * 0.12, uTime * 0.07));
            float n2 = noise(p * 0.75 - vec2(uTime * 0.18, -uTime * 0.1));
            float ridge = 1.0 - abs(n1 * 2.0 - 1.0);
            float crack = pow(ridge, 3.2) + pow(1.0 - abs(n2 * 2.0 - 1.0), 4.0) * 0.75;
            float heat = clamp(crack * (0.85 + 0.2 * sin(uTime * 2.2 + p.x * 0.3)), 0.0, 1.35);

            col = mix(uDeepColor, uShallowColor, smoothstep(0.18, 0.72, heat));
            col = mix(col, uFoamColor, smoothstep(0.75, 1.28, heat));
          }

          // Match scene.fog (FogExp2) seamlessly
          float dist = length(vWorldPos - cameraPosition);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );

  const geo = trackGeo(new THREE.PlaneGeometry(length + 240, 220, 1, 1));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(length * 0.5, -5.8, -22);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

interface AmbientMote {
  xOffset: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  phase: number;
  scale: number;
}

const AMBIENT_COUNT = 96;
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();

export class AtmosphericParticles {
  public readonly mesh: THREE.InstancedMesh;
  private readonly theme: WorldTheme;
  private readonly motes: AmbientMote[] = [];

  constructor(
    theme: WorldTheme,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T
  ) {
    this.theme = theme;

    const colors: Record<WorldTheme, number> = {
      grass: 0xfef9c3, // sunlit pollen / dandelion petals
      forest: 0xa3e635, // glowing fireflies
      desert: 0xfde68a, // sunlit sand motes
      snow: 0xf8fafc, // falling snowflakes
      lava: 0xfb923c, // rising volcanic embers
    };

    const geo =
      theme === 'grass' || theme === 'desert'
        ? trackGeo(new THREE.PlaneGeometry(0.11, 0.07))
        : trackGeo(new THREE.OctahedronGeometry(0.065, 0));

    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: colors[theme],
        transparent: true,
        opacity: theme === 'desert' ? 0.55 : theme === 'forest' || theme === 'lava' ? 0.88 : 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    this.mesh = new THREE.InstancedMesh(geo, mat, AMBIENT_COUNT);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((i * 7919 + 12345) % 104729) / 104729;
      const r3 = ((i * 3571 + 29989) % 65537) / 65537;

      this.motes.push({
        xOffset: (r1 - 0.5) * 32,
        y: -2 + r2 * 13,
        z: -9 + r3 * 12,
        vx: theme === 'desert' ? -2.8 - r1 * 1.5 : theme === 'snow' ? -0.4 - r1 * 0.4 : (r1 - 0.5) * 0.9,
        vy: theme === 'snow' ? -1.4 - r2 * 0.9 : theme === 'lava' ? 1.5 + r2 * 1.4 : (r2 - 0.45) * 0.5,
        phase: r3 * Math.PI * 2,
        scale: 0.65 + r2 * 0.75,
      });
    }
  }

  public update(dt: number, time: number, camX: number) {
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const m = this.motes[i];
      m.xOffset += m.vx * dt;
      m.y += m.vy * dt + Math.sin(time * 2.2 + m.phase) * 0.18 * dt;

      if (m.xOffset < -16) m.xOffset += 32;
      if (m.xOffset > 16) m.xOffset -= 32;
      if (m.y < -3) m.y = 11;
      if (m.y > 11.5) m.y = -2.5;

      const worldX = camX + m.xOffset;
      const pulse =
        this.theme === 'forest' || this.theme === 'lava'
          ? 0.65 + 0.45 * Math.sin(time * 4.5 + m.phase)
          : 1;

      _vec3.set(worldX, m.y, m.z);
      _euler.set(time * 1.4 + m.phase, time * 1.1, m.phase);
      _quat.setFromEuler(_euler);
      _scale.setScalar(m.scale * pulse);
      _mat4.compose(_vec3, _quat, _scale);
      this.mesh.setMatrixAt(i, _mat4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
