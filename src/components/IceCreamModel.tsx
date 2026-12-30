import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import {
  classifyModelPart,
  getMaterialCalibration,
  clampMaterialProperty,
  inspectModelParts,
  type ModelPartReport,
} from '../scene/modelCatalog';

export const DEFAULT_MODEL_URL = '/models/ice_cream_product.glb';
export const LOCAL_DRACO_DECODER_PATH = '/draco/gltf/';

export type ModelLoadStatus = 'idle' | 'loading' | 'loaded' | 'missing' | 'error';

export interface LoadedIceCreamAsset {
  root: THREE.Group;
  sourceLabel: string;
  objectNames: string[];
  partReport: ModelPartReport;
  hasEmbeddedPedestal: boolean;
  bounds: THREE.Box3;
  size: THREE.Vector3;
  center: THREE.Vector3;
  partBoxes: Map<string, THREE.Box3>;
  dispose: () => void;
}

const GLB_MAGIC_UINT32 = 0x46546c67; // "glTF" little-endian
const GLTF_JSON_START_BYTES = 0x7b; // "{"

function isValidGlbOrGltfBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  if (magic === GLB_MAGIC_UINT32) return true;

  const firstByte = view.getUint8(0);
  if (firstByte === GLTF_JSON_START_BYTES) {
    try {
      const sample = new TextDecoder('utf-8').decode(buffer.slice(0, Math.min(256, buffer.byteLength)));
      return sample.includes('"asset"');
    } catch {
      return false;
    }
  }
  return false;
}

function createConfiguredGltfLoader(): {
  gltfLoader: GLTFLoader;
  dracoLoader: DRACOLoader;
} {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(LOCAL_DRACO_DECODER_PATH);
  dracoLoader.setDecoderConfig({ type: 'wasm' });
  dracoLoader.preload();

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  return { gltfLoader, dracoLoader };
}

function calibrateSingleMaterial(
  mat: THREE.Material,
  role: ReturnType<typeof classifyModelPart>
): THREE.Material {
  if (
    !(mat instanceof THREE.MeshStandardMaterial) &&
    !(mat instanceof THREE.MeshPhysicalMaterial)
  ) {
    return mat;
  }

  const cal = getMaterialCalibration(role);

  // Preserve original textures, colors, and maps; only guard metalness/roughness ranges
  // so Vanilla_Scoop stays velvety and organic rather than metallic or plastic.
  const cloned = mat.clone();
  cloned.metalness = Math.min(cloned.metalness, cal.metalnessCap);
  cloned.roughness = clampMaterialProperty(
    cloned.roughness,
    cal.roughnessMin,
    cal.roughnessMax
  );
  cloned.envMapIntensity = cal.envMapIntensity;

  if (cloned instanceof THREE.MeshPhysicalMaterial) {
    if (role === 'scoop') {
      cloned.clearcoat = Math.min(cloned.clearcoat, cal.clearcoat);
      cloned.clearcoatRoughness = Math.max(cloned.clearcoatRoughness, cal.clearcoatRoughness);
      cloned.sheen = Math.max(cloned.sheen, 0.28);
      cloned.sheenRoughness = 0.78;
      if (cloned.sheenColor) {
        cloned.sheenColor.set('#FFF6E8');
      }
    } else if (role === 'drip') {
      cloned.clearcoat = Math.max(cloned.clearcoat, cal.clearcoat);
      cloned.clearcoatRoughness = clampMaterialProperty(
        cloned.clearcoatRoughness,
        0.2,
        cal.clearcoatRoughness
      );
    } else if (role === 'waffle') {
      cloned.clearcoat = 0;
    }
  }

  if (cloned.map) {
    cloned.map.colorSpace = THREE.SRGBColorSpace;
  }
  cloned.needsUpdate = true;
  return cloned;
}

function finalizeLoadedGltf(
  gltf: GLTF,
  sourceLabel: string,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): LoadedIceCreamAsset {
  const wrapper = new THREE.Group();
  wrapper.name = 'ScoopStudio_IceCreamRoot';

  const sceneRoot = gltf.scene;
  sceneRoot.updateMatrixWorld(true);

  const discoveredNames: string[] = [];
  const createdMaterials: THREE.Material[] = [];

  sceneRoot.traverse((node) => {
    if (node.name && node.name.trim().length > 0) {
      discoveredNames.push(node.name.trim());
    }

    if (node instanceof THREE.Mesh) {
      node.castShadow = !isSoftwareGl;
      node.receiveShadow = !isSoftwareGl;
      node.layers.enable(1); // Enable selective raycast inspection layer

      const effectiveName = node.name || node.parent?.name || '';
      const role = classifyModelPart(effectiveName);

      if (Array.isArray(node.material)) {
        const nextMats = node.material.map((m) => {
          const calibrated = calibrateSingleMaterial(m, role);
          if (calibrated !== m) createdMaterials.push(calibrated);
          if (
            (calibrated instanceof THREE.MeshStandardMaterial ||
              calibrated instanceof THREE.MeshPhysicalMaterial) &&
            calibrated.map
          ) {
            calibrated.map.anisotropy = maxAnisotropy;
          }
          return calibrated;
        });
        node.material = nextMats;
      } else if (node.material) {
        const calibrated = calibrateSingleMaterial(node.material, role);
        if (calibrated !== node.material) createdMaterials.push(calibrated);
        if (
          (calibrated instanceof THREE.MeshStandardMaterial ||
            calibrated instanceof THREE.MeshPhysicalMaterial) &&
          calibrated.map
        ) {
          calibrated.map.anisotropy = maxAnisotropy;
        }
        node.material = calibrated;
      }
    }
  });

  // Normalize scale and ground bottom-center flush at y = 0
  const rawBox = new THREE.Box3().setFromObject(sceneRoot);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const targetHeight = 2.85;
  const scaleFactor = targetHeight / maxDim;

  sceneRoot.scale.setScalar(scaleFactor);
  sceneRoot.position.set(
    -rawCenter.x * scaleFactor,
    -rawBox.min.y * scaleFactor,
    -rawCenter.z * scaleFactor
  );

  wrapper.add(sceneRoot);
  wrapper.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(wrapper);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());

  const partReport = inspectModelParts(discoveredNames);
  const partBoxes = new Map<string, THREE.Box3>();

  sceneRoot.traverse((node) => {
    if (!node.name) return;
    const lower = node.name.toLowerCase();
    if (
      partReport.matched.some((m) => m.toLowerCase() === lower) &&
      !partBoxes.has(node.name)
    ) {
      const box = new THREE.Box3().setFromObject(node);
      if (!box.isEmpty()) {
        partBoxes.set(node.name, box);
      }
    }
  });

  const hasEmbeddedPedestal = partReport.matched.includes('Display_Pedestal');

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>(createdMaterials);
    const textures = new Set<THREE.Texture>();

    wrapper.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.geometry) geometries.add(child.geometry);
        const list = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of list) {
          if (!m) continue;
          materials.add(m);
          for (const value of Object.values(m)) {
            if (value instanceof THREE.Texture) {
              textures.add(value);
            }
          }
        }
      }
    });

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    root: wrapper,
    sourceLabel,
    objectNames: Array.from(new Set(discoveredNames)),
    partReport,
    hasEmbeddedPedestal,
    bounds,
    size,
    center,
    partBoxes,
    dispose,
  };
}

export class MissingModelError extends Error {
  constructor(url: string) {
    super(`The Blender model was not found at ${url}.`);
    this.name = 'MissingModelError';
  }
}

export async function loadIceCreamModelFromUrl(
  url: string,
  options: {
    maxAnisotropy: number;
    isSoftwareGl: boolean;
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  }
): Promise<LoadedIceCreamAsset> {
  options.onProgress?.(8);

  const response = await fetch(url, { signal: options.signal });
  if (!response.ok) {
    if (response.status === 404) {
      throw new MissingModelError(url);
    }
    throw new Error(`Unable to fetch model (${response.status} ${response.statusText}).`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    // Vite SPA fallback returned index.html because the GLB file is missing
    throw new MissingModelError(url);
  }

  const contentLength = Number(response.headers.get('content-length') || '0');
  let buffer: ArrayBuffer;

  if (response.body && contentLength > 0) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        options.onProgress?.(Math.min(82, Math.round(12 + (received / contentLength) * 70)));
      }
    }

    const merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await response.arrayBuffer();
    options.onProgress?.(78);
  }

  if (!isValidGlbOrGltfBuffer(buffer)) {
    throw new MissingModelError(url);
  }

  const { gltfLoader, dracoLoader } = createConfiguredGltfLoader();
  try {
    options.onProgress?.(88);
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      gltfLoader.parse(
        buffer,
        url.substring(0, url.lastIndexOf('/') + 1),
        (parsed) => resolve(parsed),
        (error) => reject(error)
      );
    });
    options.onProgress?.(100);
    return finalizeLoadedGltf(gltf, url, options.maxAnisotropy, options.isSoftwareGl);
  } finally {
    dracoLoader.dispose();
  }
}

export async function loadIceCreamModelFromFile(
  file: File,
  options: {
    maxAnisotropy: number;
    isSoftwareGl: boolean;
    onProgress?: (percent: number) => void;
  }
): Promise<LoadedIceCreamAsset> {
  options.onProgress?.(18);
  const buffer = await file.arrayBuffer();
  options.onProgress?.(55);

  if (!isValidGlbOrGltfBuffer(buffer)) {
    throw new Error(`"${file.name}" is not a valid binary .glb or .gltf model file.`);
  }

  const { gltfLoader, dracoLoader } = createConfiguredGltfLoader();
  try {
    options.onProgress?.(80);
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      gltfLoader.parse(
        buffer,
        '',
        (parsed) => resolve(parsed),
        (error) => reject(error)
      );
    });
    options.onProgress?.(100);
    return finalizeLoadedGltf(gltf, file.name, options.maxAnisotropy, options.isSoftwareGl);
  } finally {
    dracoLoader.dispose();
  }
}
