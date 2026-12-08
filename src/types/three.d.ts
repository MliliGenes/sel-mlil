declare module 'three' {
  export type ColorRepresentation = string | number | Color;

  export class Color {
    constructor(value?: ColorRepresentation);
    r: number;
    g: number;
    b: number;
    set(value: ColorRepresentation): this;
    clone(): Color;
    copy(color: Color): this;
    lerp(color: Color, alpha: number): this;
    getStyle(target?: string): string;
  }

  export class Vector2 {
    constructor(x?: number, y?: number);
    x: number;
    y: number;
    set(x: number, y: number): this;
  }

  export class Vector3 {
    constructor(x?: number, y?: number, z?: number);
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): this;
  }

  export class Euler {
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): this;
  }

  export class Object3D {
    position: Vector3;
    rotation: Euler;
    scale: Vector3;
    scale: Vector3;
    visible: boolean;
    renderOrder: number;
    add(...objects: Object3D[]): this;
    traverse(callback: (object: Object3D) => void): void;
  }

  export class Scene extends Object3D {
    background: Color | null;
    fog: Fog | null;
  }

  export class Fog {
    constructor(color: ColorRepresentation, near: number, far: number);
    color: Color;
    near: number;
    far: number;
  }

  export class Camera extends Object3D {
    near: number;
    far: number;
    updateProjectionMatrix(): void;
    lookAt(x: number, y: number, z: number): void;
  }

  export class PerspectiveCamera extends Camera {
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    fov: number;
    aspect: number;
  }

  export class OrthographicCamera extends Camera {
    constructor(left: number, right: number, top: number, bottom: number, near?: number, far?: number);
  }

  export class BufferGeometry {
    dispose(): void;
  }

  export class BoxGeometry extends BufferGeometry {
    constructor(width?: number, height?: number, depth?: number);
  }

  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number);
  }

  export class Material {
    needsUpdate: boolean;
    dispose(): void;
  }

  export class MeshBasicMaterial extends Material {
    constructor(parameters?: Record<string, unknown>);
    color: Color;
    map: Texture | null;
    opacity: number;
    transparent: boolean;
    depthWrite: boolean;
    side: number;
  }

  export class MeshStandardMaterial extends Material {
    constructor(parameters?: Record<string, unknown>);
    color: Color;
    emissive: Color;
    emissiveMap: Texture | null;
    emissiveIntensity: number;
    map: Texture | null;
    roughness: number;
    metalness: number;
    side: number;
  }

  export class ShaderMaterial extends Material {
    constructor(parameters?: Record<string, unknown>);
    uniforms: Record<string, { value: unknown }>;
  }

  export class Mesh extends Object3D {
    constructor(geometry?: BufferGeometry, material?: Material | Material[]);
    geometry: BufferGeometry;
    material: Material | Material[];
  }

  export class AmbientLight extends Object3D {
    constructor(color?: ColorRepresentation, intensity?: number);
    color: Color;
    intensity: number;
  }

  export class SpotLight extends Object3D {
    constructor(color?: ColorRepresentation, intensity?: number, distance?: number, angle?: number, penumbra?: number, decay?: number);
    color: Color;
    intensity: number;
    distance: number;
    angle: number;
    penumbra: number;
    decay: number;
    castShadow: boolean;
    target: Object3D;
  }

  export class Texture {
    constructor(image?: CanvasImageSource);
    image: CanvasImageSource;
    colorSpace: string;
    wrapS: number;
    wrapT: number;
    minFilter: number;
    magFilter: number;
    anisotropy: number;
    generateMipmaps: boolean;
    needsUpdate: boolean;
    dispose(): void;
    clone(): Texture;
  }

  export class CanvasTexture extends Texture {
    constructor(canvas: HTMLCanvasElement);
  }

  export class WebGLRenderTarget {
    constructor(width: number, height: number, options?: Record<string, unknown>);
    texture: Texture;
    setSize(width: number, height: number): void;
    dispose(): void;
  }

  export class WebGLRenderer {
    constructor(parameters?: {
      alpha?: boolean;
      antialias?: boolean;
      canvas?: HTMLCanvasElement;
      powerPreference?: string;
    });
    domElement: HTMLCanvasElement;
    outputColorSpace: string;
    toneMapping: number;
    capabilities: { getMaxAnisotropy(): number };
    info: { render: { calls: number; frame: number; triangles: number } };
    setPixelRatio(value: number): void;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    getDrawingBufferSize(target: Vector2): Vector2;
    setRenderTarget(target: WebGLRenderTarget | null): void;
    render(scene: Scene, camera: Camera): void;
    dispose(): void;
    forceContextLoss(): void;
  }

  export const SRGBColorSpace: string;
  export const NoColorSpace: string;
  export const FrontSide: number;
  export const DoubleSide: number;
  export const LinearFilter: number;
  export const LinearMipmapLinearFilter: number;
  export const NearestFilter: number;
  export const ClampToEdgeWrapping: number;
  export const RepeatWrapping: number;
  export const NoToneMapping: number;
  export const RGBAFormat: number;
}
