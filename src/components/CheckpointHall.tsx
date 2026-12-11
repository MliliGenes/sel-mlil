import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { gsap } from '../lib/motion';
import type { Checkpoint } from '../data/checkpoints';
import { cameraPoseAtProgress, galleryLayout, hasProgressChanged, stationCenter, type GalleryFrame } from '../lib/gallery-model';

const worldWallHeight = 3;
const frameWidth = 2.4;
const frameHeight = 1.4;
const eyeHeight = 1.5;
const frameTextureSize = { width: 2048, height: 1024 };
const maxDpr = 1.5;

// Keep these two visual experiments opt-in; they add no extra canvas/context.
const optionalEffects = {
  orderedDither: false,
  floorReflection: false,
} as const;

type GalleryColors = {
  bg: THREE.Color;
  fg: THREE.Color;
  mu: THREE.Color;
  ln: THREE.Color;
  inverse: THREE.Color;
  bgCss: string;
  fgCss: string;
  inverseCss: string;
};

type FrameAsset<T extends Checkpoint> = {
  frame: GalleryFrame<T>;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  panelMaterial: THREE.MeshBasicMaterial;
  reflectionMaterial?: THREE.ShaderMaterial;
};

type Props<T extends Checkpoint> = {
  stageRef: MutableRefObject<HTMLDivElement | null>;
  progress: MutableRefObject<number>;
  frames: readonly GalleryFrame<T>[];
  onFailure: () => void;
};

function readColors(): GalleryColors {
  const css = getComputedStyle(document.documentElement);
  const bgCss = css.getPropertyValue('--bg').trim();
  const fgCss = css.getPropertyValue('--fg').trim();
  const muCss = css.getPropertyValue('--mu').trim();
  const lnCss = css.getPropertyValue('--ln').trim();
  const inverseCss = css.getPropertyValue('--inverse').trim() || fgCss;
  return {
    bg: new THREE.Color(bgCss),
    fg: new THREE.Color(fgCss),
    mu: new THREE.Color(muCss),
    ln: new THREE.Color(lnCss),
    inverse: new THREE.Color(inverseCss),
    bgCss,
    fgCss,
    inverseCss,
  };
}

function drawFrame<T extends Checkpoint>(canvas: HTMLCanvasElement, frame: GalleryFrame<T>, colors: GalleryColors) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const mix = (amount: number) => colors.bg.clone().lerp(colors.fg, amount).getStyle();

  context.clearRect(0, 0, width, height);
  context.fillStyle = colors.bgCss;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = mix(0.74);
  context.lineWidth = 8;
  context.strokeRect(width * 0.06, height * 0.08, width * 0.88, height * 0.84);
  context.strokeStyle = mix(0.48);
  context.lineWidth = 3;
  context.strokeRect(width * 0.09, height * 0.14, width * 0.82, height * 0.72);

  context.fillStyle = mix(0.86);
  context.font = '500 82px "JetBrains Mono", monospace';
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillText(frame.number, width * 0.115, height * 0.18);

  context.fillStyle = mix(0.99);
  context.font = '800 590px Archivo, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(frame.year, width * 0.5, height * 0.53, width * 0.82);
}

function drawWallTexture(canvas: HTMLCanvasElement, colors: GalleryColors) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.fillStyle = colors.bgCss;
  context.fillRect(0, 0, width, height);

  context.fillStyle = colors.bg.clone().lerp(colors.mu, 0.3).getStyle();
  context.globalAlpha = 0.2;
  for (let x = 7; x < width; x += 13) context.fillRect(x, 0, x % 4 === 0 ? 2 : 1, height);
  context.globalAlpha = 0.28;
  context.fillRect(0, 16, width, 2);
  context.fillRect(0, height - 20, width, 3);
  context.fillStyle = colors.ln.getStyle();
  context.globalAlpha = 0.18;
  context.fillRect(0, height - 15, width, 1);
  context.globalAlpha = 1;
}

function createCanvasTexture(canvas: HTMLCanvasElement, anisotropy: number) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.max(8, anisotropy);
  texture.needsUpdate = true;
  return texture;
}

function makeDitherMaterial(background: THREE.Color, foreground: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uPixelSize: { value: 3 },
      uBackground: { value: background.clone() },
      uForeground: { value: foreground.clone() },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uResolution;
      uniform float uPixelSize;
      uniform vec3 uBackground;
      uniform vec3 uForeground;
      varying vec2 vUv;
      float threshold4(vec2 p) {
        float x = mod(p.x, 4.0);
        float y = mod(p.y, 4.0);
        if (y < 1.0) return x < 1.0 ? 0.0 : x < 2.0 ? 8.0 : x < 3.0 ? 2.0 : 10.0;
        if (y < 2.0) return x < 1.0 ? 12.0 : x < 2.0 ? 4.0 : x < 3.0 ? 14.0 : 6.0;
        if (y < 3.0) return x < 1.0 ? 3.0 : x < 2.0 ? 11.0 : x < 3.0 ? 1.0 : 9.0;
        return x < 1.0 ? 15.0 : x < 2.0 ? 7.0 : x < 3.0 ? 13.0 : 5.0;
      }
      void main() {
        vec2 pixel = floor(gl_FragCoord.xy / uPixelSize) * uPixelSize + vec2(uPixelSize * 0.5);
        vec3 source = texture2D(tDiffuse, pixel / uResolution).rgb;
        float luminance = dot(source, vec3(0.2126, 0.7152, 0.0722));
        float bgLuminance = dot(uBackground, vec3(0.2126, 0.7152, 0.0722));
        float fgLuminance = dot(uForeground, vec3(0.2126, 0.7152, 0.0722));
        float span = fgLuminance - bgLuminance;
        float value = abs(span) < 0.001 ? 0.0 : clamp((luminance - bgLuminance) / span, 0.0, 1.0);
        float dither = (threshold4(floor(gl_FragCoord.xy / uPixelSize)) + 0.5) / 16.0;
        float quantized = floor(value * 3.0 + dither) / 3.0;
        gl_FragColor = vec4(mix(uBackground, uForeground, clamp(quantized, 0.0, 1.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

function makeReflectionMaterial(texture: THREE.CanvasTexture) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: texture }, uOpacity: { value: 0.17 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec4 reflection = texture2D(map, vec2(vUv.y, 1.0 - vUv.x));
        float fade = 1.0 - vUv.x;
        gl_FragColor = vec4(reflection.rgb, reflection.a * uOpacity * fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function makeTerminalWallMaterial(uniforms: {
  uBackgroundColor: { value: THREE.Color };
  uLightColor: { value: THREE.Color };
  uReveal: { value: number };
}) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uBackgroundColor;
      uniform vec3 uLightColor;
      uniform float uReveal;
      varying vec2 vUv;
      void main() {
        vec2 centered = (vUv - 0.5) * vec2(1.0, 0.78);
        float radiusSquared = dot(centered, centered);
        float core = exp(-radiusSquared * 18.0);
        float halo = exp(-radiusSquared * 5.0) * 0.2;
        float radialLight = clamp(core + halo, 0.0, 1.0);
        float brightness = mix(0.82, 1.0, radialLight);
        vec3 wallColor = mix(uBackgroundColor, uLightColor, brightness);
        gl_FragColor = vec4(wallColor, uReveal);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function ditherIsPaused() {
  const ambient = document.querySelector<HTMLElement>('.ambient-layer');
  if (!ambient || !ambient.querySelector('canvas')) return true;
  return ambient.dataset.renderPaused === 'true';
}

export default function CheckpointHall<T extends Checkpoint>({ stageRef, progress, frames, onFailure }: Props<T>) {
  const mountRef = useRef<HTMLDivElement>(null);
  const failureRef = useRef(false);

  useEffect(() => {
    const mount = mountRef.current;
    const stage = stageRef.current;
    if (!mount || !stage) return;

    let visible = false;
    let dirty = true;
    let mouseYaw = 0;
    let targetMouseYaw = 0;
    let lastProgress = Number.NaN;
    let sceneCleanup: (() => void) | undefined;
    let startFrame = 0;
    let ditherObserver: MutationObserver | undefined;
    let pointerFrame = 0;
    let pointerX = 0;
    const stageBounds = { left: 0, width: 1 };
    const ambient = document.querySelector<HTMLElement>('.ambient-layer');

    const refreshStageBounds = () => {
      const rect = stage.getBoundingClientRect();
      stageBounds.left = rect.left;
      stageBounds.width = Math.max(1, rect.width);
    };
    const stageResizeObserver = new ResizeObserver(refreshStageBounds);
    stageResizeObserver.observe(stage);
    refreshStageBounds();

    const fail = () => {
      if (failureRef.current) return;
      failureRef.current = true;
      onFailure();
    };

    const stopScene = () => {
      sceneCleanup?.();
      sceneCleanup = undefined;
    };

    const startScene = () => {
      if (!visible || sceneCleanup || failureRef.current || !ditherIsPaused()) return;
      // Dither commits its paused prop and cancels its RAF before Three acquires a context.
      cancelAnimationFrame(startFrame);
      startFrame = requestAnimationFrame(() => {
        startFrame = requestAnimationFrame(() => {
          if (!visible || sceneCleanup || failureRef.current || !ditherIsPaused()) return;
          try {
            sceneCleanup = createHallScene({ mount, progress, frames, fail, onDirty: () => { dirty = true; } });
          } catch {
            stopScene();
            fail();
          }
        });
      });
    };

    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) startScene();
      else {
        cancelAnimationFrame(startFrame);
        stopScene();
      }
    });
    intersection.observe(mount);

    if (ambient) {
      ditherObserver = new MutationObserver(startScene);
      ditherObserver.observe(ambient, { attributes: true, attributeFilter: ['data-render-paused'] });
    }

    const applyPointer = () => {
      pointerFrame = 0;
      if (!visible || !sceneCleanup) return;
      targetMouseYaw = Math.max(-1, Math.min(1, (pointerX - stageBounds.left - stageBounds.width / 2) / Math.max(1, stageBounds.width / 2))) * Math.PI / 45;
      dirty = true;
      gsap.ticker.wake();
    };
    const pointer = (event: PointerEvent) => {
      if (!visible || !sceneCleanup) return;
      pointerX = event.clientX;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(applyPointer);
    };
    const leave = () => { targetMouseYaw = 0; dirty = true; };
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('blur', leave);

    return () => {
      cancelAnimationFrame(startFrame);
      cancelAnimationFrame(pointerFrame);
      stageResizeObserver.disconnect();
      intersection.disconnect();
      ditherObserver?.disconnect();
      window.removeEventListener('pointermove', pointer);
      window.removeEventListener('blur', leave);
      stopScene();
    };

    function createHallScene({
      mount: container,
      progress: progressRef,
      frames: orderedFrames,
      fail: onContextLost,
      onDirty,
    }: {
      mount: HTMLDivElement;
      progress: MutableRefObject<number>;
      frames: readonly GalleryFrame<T>[];
      fail: () => void;
      onDirty: () => void;
    }) {
      let renderer: THREE.WebGLRenderer | undefined;
      let animation: (() => void) | undefined;
      let resizeObserver: ResizeObserver | undefined;
      let themeObserver: MutationObserver | undefined;
      let textureListener: (() => void) | undefined;
      let wallTexture: THREE.CanvasTexture | undefined;
      const frameAssets: FrameAsset<T>[] = [];
      let postTarget: THREE.WebGLRenderTarget | undefined;
      let themeQuery: MediaQueryList | undefined;
      let updateThemeListener: (() => void) | undefined;
      let cleaned = false;
      let hasDrawnFrame = false;
      let supportsContextLoss = false;
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();

      try {
        renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true, powerPreference: 'high-performance' });
      } catch {
        onContextLost();
        return () => {};
      }

      const webgl = renderer;
      supportsContextLoss = !!webgl.domElement.getContext('webgl2')?.getExtension('WEBGL_lose_context');
      webgl.outputColorSpace = THREE.SRGBColorSpace;
      webgl.toneMapping = THREE.NoToneMapping;
      webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      webgl.domElement.className = 'checkpoint-three-canvas';
      webgl.domElement.setAttribute('aria-hidden', 'true');
      container.appendChild(webgl.domElement);
      const onLost = (event: Event) => {
        event.preventDefault();
        onContextLost();
      };
      webgl.domElement.addEventListener('webglcontextlost', onLost);

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (animation) gsap.ticker.remove(animation);
        resizeObserver?.disconnect();
        themeObserver?.disconnect();
        if (themeQuery && updateThemeListener) themeQuery.removeEventListener('change', updateThemeListener);
        if (textureListener) document.fonts.removeEventListener('loadingdone', textureListener);
        webgl.domElement.removeEventListener('webglcontextlost', onLost);
        geometries.forEach(geometry => geometry.dispose());
        materials.forEach(material => material.dispose());
        textures.forEach(texture => texture.dispose());
        postTarget?.dispose();
        webgl.dispose();
        if (supportsContextLoss) webgl.forceContextLoss();
        if (webgl.domElement.parentElement === container) container.removeChild(webgl.domElement);
      };

      try {
      let theme = readColors();
      const scene = new THREE.Scene();
      const sceneBackground = theme.bg.clone();
      scene.background = sceneBackground;
      const length = stationCenter(orderedFrames.length - 1) + galleryLayout.terminalWallDistance;
      scene.fog = new THREE.Fog(theme.bg, 12, length + 8);
      const camera = new THREE.PerspectiveCamera(50, 1, 0.05, length + 20);
      camera.position.set(galleryLayout.hallWidth / 2, eyeHeight, 1);
      camera.rotation.set(0, Math.PI, 0);

      const ambientLight = new THREE.AmbientLight(theme.fg, 0.18);
      scene.add(ambientLight);
      const wallBase = theme.bg.clone().lerp(theme.mu, 0.14);
      const wallTextureCanvas = document.createElement('canvas');
      wallTextureCanvas.width = 512;
      wallTextureCanvas.height = 512;
      drawWallTexture(wallTextureCanvas, theme);
      wallTexture = createCanvasTexture(wallTextureCanvas, webgl.capabilities.getMaxAnisotropy());
      textures.add(wallTexture);
      wallTexture.wrapS = THREE.RepeatWrapping;
      wallTexture.wrapT = THREE.RepeatWrapping;

      const wallMaterial = new THREE.MeshStandardMaterial({ map: wallTexture, roughness: 1, metalness: 0 });
      wallMaterial.emissive.copy(wallBase);
      wallMaterial.emissiveMap = wallTexture;
      wallMaterial.emissiveIntensity = 0.28;
      materials.add(wallMaterial);
      const floorMaterial = new THREE.MeshStandardMaterial({ map: wallTexture, roughness: 1, metalness: 0 });
      floorMaterial.emissive.copy(wallBase);
      floorMaterial.emissiveMap = wallTexture;
      floorMaterial.emissiveIntensity = 0.2;
      materials.add(floorMaterial);
      const ceilingMaterial = new THREE.MeshStandardMaterial({ map: wallTexture, roughness: 1, metalness: 0 });
      ceilingMaterial.emissive.copy(wallBase);
      ceilingMaterial.emissiveMap = wallTexture;
      ceilingMaterial.emissiveIntensity = 0.16;
      materials.add(ceilingMaterial);
      const trimColor = theme.bg.clone().lerp(theme.fg, 0.14);
      const trimMaterial = new THREE.MeshStandardMaterial({ color: trimColor, emissive: trimColor.clone(), emissiveIntensity: 0.08, roughness: 0.85 });
      materials.add(trimMaterial);
      const terminalWallUniforms = {
        uBackgroundColor: { value: theme.bg.clone() },
        uLightColor: { value: theme.inverse.clone() },
        uReveal: { value: 0 },
      };
      const terminalWallMaterial = makeTerminalWallMaterial(terminalWallUniforms);
      materials.add(terminalWallMaterial);

      const addMesh = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
        geometries.add(geometry);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        return mesh;
      };
      const midZ = length / 2;
      addMesh(new THREE.BoxGeometry(0.1, worldWallHeight, length), wallMaterial, -0.05, worldWallHeight / 2, midZ);
      addMesh(new THREE.BoxGeometry(0.1, worldWallHeight, length), wallMaterial, galleryLayout.hallWidth + 0.05, worldWallHeight / 2, midZ);
      const floor = addMesh(new THREE.PlaneGeometry(galleryLayout.hallWidth, length), floorMaterial, galleryLayout.hallWidth / 2, 0, midZ);
      floor.rotation.x = -Math.PI / 2;
      const ceiling = addMesh(new THREE.PlaneGeometry(galleryLayout.hallWidth, length), ceilingMaterial, galleryLayout.hallWidth / 2, worldWallHeight, midZ);
      ceiling.rotation.x = Math.PI / 2;

      const addWallTrim = (x: number, y: number, height: number) => {
        addMesh(new THREE.BoxGeometry(0.055, height, length), trimMaterial, x, y, midZ);
      };
      addWallTrim(0.012, 0.12, 0.12);
      addWallTrim(galleryLayout.hallWidth - 0.012, 0.12, 0.12);
      addWallTrim(0.012, worldWallHeight - 0.08, 0.06);
      addWallTrim(galleryLayout.hallWidth - 0.012, worldWallHeight - 0.08, 0.06);

      const terminalWall = addMesh(
        new THREE.PlaneGeometry(galleryLayout.hallWidth + 0.1, worldWallHeight + 0.1),
        terminalWallMaterial,
        galleryLayout.hallWidth / 2,
        worldWallHeight / 2,
        stationCenter(orderedFrames.length - 1) + galleryLayout.terminalWallDistance,
      );
      terminalWall.rotation.y = Math.PI;

      for (const frame of orderedFrames) {
        const canvas = document.createElement('canvas');
        canvas.width = frameTextureSize.width;
        canvas.height = frameTextureSize.height;
        drawFrame(canvas, frame, theme);
        const texture = createCanvasTexture(canvas, webgl.capabilities.getMaxAnisotropy());
        textures.add(texture);
        const panelMaterial = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide });
        materials.add(panelMaterial);
        const frameGroup = new THREE.Object3D();
        frameGroup.position.set(frame.side === 'left' ? 0.075 : galleryLayout.hallWidth - 0.075, eyeHeight, stationCenter(frame.id));
        frameGroup.rotation.y = frame.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
        scene.add(frameGroup);
        const panelGeometry = new THREE.PlaneGeometry(frameWidth, frameHeight);
        geometries.add(panelGeometry);
        frameGroup.add(new THREE.Mesh(panelGeometry, panelMaterial));

        const frameTrim = new THREE.MeshStandardMaterial({ color: trimColor, emissive: trimColor.clone(), emissiveIntensity: 0.1, roughness: 0.75 });
        materials.add(frameTrim);
        const topBottom = new THREE.BoxGeometry(frameWidth + 0.055, 0.035, 0.04);
        const sides = new THREE.BoxGeometry(0.035, frameHeight + 0.055, 0.04);
        geometries.add(topBottom);
        geometries.add(sides);
        for (const y of [-frameHeight / 2 - 0.01, frameHeight / 2 + 0.01]) {
          const rail = new THREE.Mesh(topBottom, frameTrim);
          rail.position.set(0, y, 0.025);
          frameGroup.add(rail);
        }
        for (const x of [-frameWidth / 2 - 0.01, frameWidth / 2 + 0.01]) {
          const rail = new THREE.Mesh(sides, frameTrim);
          rail.position.set(x, 0, 0.025);
          frameGroup.add(rail);
        }

        const target = new THREE.Object3D();
        target.position.set(frameGroup.position.x, eyeHeight, stationCenter(frame.id));
        const spot = new THREE.SpotLight(theme.fg, 5, 5.5, Math.PI / 5, 0.78, 2);
        spot.position.set(frame.side === 'left' ? 0.55 : galleryLayout.hallWidth - 0.55, 2.55, stationCenter(frame.id) - 0.85);
        spot.target = target;
        spot.castShadow = false;
        scene.add(target, spot);

        const asset: FrameAsset<T> = { frame, canvas, texture, panelMaterial };
        if (optionalEffects.floorReflection) {
          const reflectionMaterial = makeReflectionMaterial(texture);
          materials.add(reflectionMaterial);
          const reflectionGeometry = new THREE.PlaneGeometry(1.4, frameWidth);
          geometries.add(reflectionGeometry);
          const reflection = new THREE.Mesh(reflectionGeometry, reflectionMaterial);
          reflection.position.set(frame.side === 'left' ? 0.78 : galleryLayout.hallWidth - 0.78, 0.006, stationCenter(frame.id));
          reflection.rotation.x = -Math.PI / 2;
          reflection.scale.x = frame.side === 'right' ? -1 : 1;
          reflection.renderOrder = 1;
          scene.add(reflection);
          asset.reflectionMaterial = reflectionMaterial;
        }
        frameAssets.push(asset);
      }

      let postScene: THREE.Scene | undefined;
      let postCamera: THREE.OrthographicCamera | undefined;
      let postMaterial: THREE.ShaderMaterial | undefined;
      let postGeometry: THREE.BufferGeometry | undefined;
      if (optionalEffects.orderedDither) {
        const size = webgl.getDrawingBufferSize(new THREE.Vector2());
        postTarget = new THREE.WebGLRenderTarget(size.x, size.y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false });
        postScene = new THREE.Scene();
        postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        postMaterial = makeDitherMaterial(theme.bg, theme.fg);
        postMaterial.uniforms.tDiffuse.value = postTarget.texture;
        postGeometry = new THREE.PlaneGeometry(2, 2);
        postScene.add(new THREE.Mesh(postGeometry, postMaterial));
        geometries.add(postGeometry);
        materials.add(postMaterial);
      }

      const render = () => {
        if (!visible || document.hidden || !ditherIsPaused()) return;
        const clampedProgress = Math.max(0, Math.min(orderedFrames.length + galleryLayout.endRunUnits, progressRef.current));
        const pose = cameraPoseAtProgress(clampedProgress, orderedFrames);
        const angle = pose.yaw + mouseYaw;
        camera.position.set(pose.x, eyeHeight, pose.z);
        camera.rotation.set(0, Math.PI + angle, 0);
        const atmosphereLight = pose.endProgress * 0.72;
        sceneBackground.copy(theme.bg).lerp(theme.inverse, atmosphereLight);
        scene.fog?.color.copy(sceneBackground);
        terminalWallUniforms.uReveal.value = pose.endProgress;
        if (postTarget && postScene && postCamera && postMaterial) {
          webgl.setRenderTarget(postTarget);
          webgl.render(scene, camera);
          webgl.setRenderTarget(null);
          const size = webgl.getDrawingBufferSize(new THREE.Vector2());
          postMaterial.uniforms.uResolution.value = size;
          postMaterial.uniforms.uBackground.value = sceneBackground;
          postMaterial.uniforms.uForeground.value = theme.fg;
          webgl.render(postScene, postCamera);
        } else {
          webgl.render(scene, camera);
        }
        if (!hasDrawnFrame) {
          hasDrawnFrame = true;
          webgl.domElement.style.opacity = '1';
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            webgl.domElement.style.transition = 'none';
          } else {
            webgl.domElement.addEventListener('transitionend', event => {
              if (event.propertyName === 'opacity') webgl.domElement.style.transition = 'none';
            }, { once: true });
          }
        }
      };

      const resize = () => {
        const width = Math.max(1, container.clientWidth);
        const height = Math.max(1, container.clientHeight);
        webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
        webgl.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        if (postTarget) {
          const size = webgl.getDrawingBufferSize(new THREE.Vector2());
          postTarget.setSize(size.x, size.y);
          if (postMaterial) postMaterial.uniforms.uResolution.value = size;
        }
        dirty = true;
      };
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
      resize();

      let currentThemeKey = `${theme.bgCss}|${theme.fgCss}|${theme.mu.getStyle()}|${theme.ln.getStyle()}|${theme.inverseCss}`;
      const updateTheme = () => {
        const next = readColors();
        const nextKey = `${next.bgCss}|${next.fgCss}|${next.mu.getStyle()}|${next.ln.getStyle()}|${next.inverseCss}`;
        if (nextKey === currentThemeKey) return;
        currentThemeKey = nextKey;
        theme = next;
        sceneBackground.copy(next.bg);
        scene.fog?.color.copy(next.bg);
        ambientLight.color.copy(next.fg);
        wallTextureCanvas.width = 512;
        wallTextureCanvas.height = 512;
        drawWallTexture(wallTextureCanvas, next);
        if (wallTexture) wallTexture.needsUpdate = true;
        const nextWall = next.bg.clone().lerp(next.mu, 0.14);
        wallMaterial.emissive.copy(nextWall);
        floorMaterial.emissive.copy(nextWall);
        ceilingMaterial.emissive.copy(nextWall);
        const nextTrim = next.bg.clone().lerp(next.fg, 0.14);
        trimMaterial.color.copy(nextTrim);
        trimMaterial.emissive.copy(nextTrim);
        terminalWallUniforms.uBackgroundColor.value.copy(next.bg);
        terminalWallUniforms.uLightColor.value.copy(next.inverse);
        frameAssets.forEach(asset => {
          drawFrame(asset.canvas, asset.frame, next);
          asset.texture.needsUpdate = true;
          if (asset.reflectionMaterial) asset.reflectionMaterial.uniforms.map.value = asset.texture;
        });
        if (postMaterial) {
          postMaterial.uniforms.uBackground.value = sceneBackground;
          postMaterial.uniforms.uForeground.value = next.fg;
        }
        dirty = true;
      };
      themeObserver = new MutationObserver(updateTheme);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
      themeQuery = matchMedia('(prefers-color-scheme: light)');
      updateThemeListener = updateTheme;
      themeQuery.addEventListener('change', updateTheme);
      textureListener = () => {
        const current = readColors();
        frameAssets.forEach(asset => drawFrame(asset.canvas, asset.frame, current));
        frameAssets.forEach(asset => { asset.texture.needsUpdate = true; });
        dirty = true;
      };
      document.fonts.addEventListener('loadingdone', textureListener);
      void document.fonts.ready.then(() => { if (!cleaned) textureListener?.(); });

      animation = () => {
        const nextYaw = mouseYaw + (targetMouseYaw - mouseYaw) * 0.14;
        if (Math.abs(nextYaw - mouseYaw) > 0.0002) {
          mouseYaw = nextYaw;
          dirty = true;
        }
        if (hasProgressChanged(progressRef.current, lastProgress)) {
          lastProgress = progressRef.current;
          dirty = true;
        }
        if (dirty && visible && !document.hidden && ditherIsPaused()) {
          dirty = false;
          render();
        }
      };
      gsap.ticker.add(animation);
      onDirty();
      } catch (error) {
        cleanup();
        throw error;
      }
      return cleanup;
    }
  }, [frames, onFailure, progress, stageRef]);

  return <div ref={mountRef} className="checkpoint-three-hall" aria-hidden="true" />;
}
