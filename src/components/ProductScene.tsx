import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  DEFAULT_MODEL_URL,
  MissingModelError,
  loadIceCreamModelFromFile,
  loadIceCreamModelFromUrl,
  type LoadedIceCreamAsset,
  type ModelLoadStatus,
} from './IceCreamModel';
import {
  dampValue,
  getPresetPose,
  getViewportTier,
  sampleCameraRigAtScroll,
  type CameraPresetId,
} from '../scene/cameraRig';
import { getLightingPreset, type LightingPresetId } from '../scene/lightingPresets';
import { createContactShadowTexture, createTravertineTextures } from '../scene/studioTextures';
import type { ModelPartReport } from '../scene/modelCatalog';

export interface ModelStateSnapshot {
  status: ModelLoadStatus;
  progress: number;
  errorMessage: string | null;
  sourceLabel: string | null;
  partReport: ModelPartReport | null;
  selectedPart: string | null;
}

export interface ProductSceneProps {
  scrollProgressRef: MutableRefObject<number>;
  lightingPreset: LightingPresetId;
  autoRotateEnabled: boolean;
  cameraPresetRequest: { preset: CameraPresetId; nonce: number } | null;
  zoomRequest: { delta: number; nonce: number } | null;
  uploadedFileRequest: { file: File; nonce: number } | null;
  reloadNonce: number;
  onModelStateChange: (snapshot: ModelStateSnapshot) => void;
  onPartSelected: (partName: string | null) => void;
  onUserInteraction?: () => void;
}

// Pre-allocated scratch math helpers (zero allocations inside render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _partCenter = new THREE.Vector3();
const _partSize = new THREE.Vector3();
const _rayPointer = new THREE.Vector2();
const _colorScratch = new THREE.Color();

function detectSoftwareWebGl(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

/**
 * Multi-part architectural studio plinth shown when awaiting ice_cream_product.glb
 * (never substitutes a fake cone or sphere placeholder for the user's Blender model).
 */
function buildStudioGalleryPlinth(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): {
  group: THREE.Group;
  plinthMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'Studio_ArchitecturalPlinth';

  const travertine = createTravertineTextures(maxAnisotropy);
  const contactTex = createContactShadowTexture();

  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#E0D1BC',
    map: travertine.albedo,
    bumpMap: travertine.bump,
    bumpScale: 0.018,
    roughnessMap: travertine.roughness,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.36,
  });

  const lowerTierMat = new THREE.MeshStandardMaterial({
    color: '#C7B49B',
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.34,
  });

  const ringMat = new THREE.MeshPhysicalMaterial({
    color: '#9E6E3B',
    metalness: 0.88,
    roughness: 0.24,
    envMapIntensity: 0.92,
    clearcoat: 0.16,
    clearcoatRoughness: 0.28,
  });

  const hairlineMat = new THREE.MeshBasicMaterial({
    color: '#8C6C50',
    transparent: true,
    opacity: 0.34,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  // 1. Wide studio base shadow disc (flush just above floor y = 0)
  const floorShadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const floorShadow = new THREE.Mesh(floorShadowGeo, shadowMat);
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = 0.008;
  group.add(floorShadow);

  // 2. Sculpted stepped LatheGeometry plinth base (bottom centered at y = 0)
  const baseProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(1.52, 0.0),
    new THREE.Vector2(1.52, 0.12),
    new THREE.Vector2(1.48, 0.16),
    new THREE.Vector2(1.26, 0.16),
    new THREE.Vector2(1.26, 0.48),
    new THREE.Vector2(1.22, 0.52),
    new THREE.Vector2(0.01, 0.52),
  ];
  const baseGeo = new THREE.LatheGeometry(baseProfile, 64);
  const baseMesh = new THREE.Mesh(baseGeo, plinthMat);
  baseMesh.receiveShadow = !isSoftwareGl;
  baseMesh.castShadow = !isSoftwareGl;
  group.add(baseMesh);

  // 3. Lower recessed dark linen band
  const bandGeo = new THREE.CylinderGeometry(1.275, 1.275, 0.08, 64);
  const bandMesh = new THREE.Mesh(bandGeo, lowerTierMat);
  bandMesh.position.y = 0.2;
  bandMesh.receiveShadow = !isSoftwareGl;
  group.add(bandMesh);

  // 4. Brushed caramel brass top bevel collar
  const collarGeo = new THREE.TorusGeometry(1.23, 0.016, 16, 72);
  const collarMesh = new THREE.Mesh(collarGeo, ringMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.525;
  group.add(collarMesh);

  // 5. Recessed inner travertine riser cap
  const riserGeo = new THREE.CylinderGeometry(1.06, 1.09, 0.1, 64);
  const riserMesh = new THREE.Mesh(riserGeo, plinthMat);
  riserMesh.position.y = 0.57;
  riserMesh.receiveShadow = !isSoftwareGl;
  riserMesh.castShadow = !isSoftwareGl;
  group.add(riserMesh);

  // 6. Outer brushed brass fine hairline ring
  const innerRingGeo = new THREE.RingGeometry(0.92, 0.935, 64);
  const innerRing = new THREE.Mesh(innerRingGeo, hairlineMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.624;
  group.add(innerRing);

  // 7. Architectural center registration cross (subtle stage mark)
  const crossGeoA = new THREE.PlaneGeometry(0.28, 0.009);
  const crossA = new THREE.Mesh(crossGeoA, hairlineMat);
  crossA.rotation.x = -Math.PI / 2;
  crossA.position.y = 0.625;
  group.add(crossA);

  const crossGeoB = new THREE.PlaneGeometry(0.009, 0.28);
  const crossB = new THREE.Mesh(crossGeoB, hairlineMat);
  crossB.rotation.x = -Math.PI / 2;
  crossB.position.y = 0.625;
  group.add(crossB);

  const dispose = () => {
    floorShadowGeo.dispose();
    baseGeo.dispose();
    bandGeo.dispose();
    collarGeo.dispose();
    riserGeo.dispose();
    innerRingGeo.dispose();
    crossGeoA.dispose();
    crossGeoB.dispose();
    plinthMat.dispose();
    lowerTierMat.dispose();
    ringMat.dispose();
    hairlineMat.dispose();
    shadowMat.dispose();
    travertine.dispose();
    contactTex.dispose();
  };

  return { group, plinthMat, ringMat, dispose };
}

export function ProductScene({
  scrollProgressRef,
  lightingPreset,
  autoRotateEnabled,
  cameraPresetRequest,
  zoomRequest,
  uploadedFileRequest,
  reloadNonce,
  onModelStateChange,
  onPartSelected,
  onUserInteraction,
}: ProductSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Keep reactive props mirrored in refs so WebGLRenderer mounts exactly once
  const lightingPresetRef = useRef<LightingPresetId>(lightingPreset);
  const autoRotateRef = useRef<boolean>(autoRotateEnabled);
  const onModelStateChangeRef = useRef(onModelStateChange);
  const onPartSelectedRef = useRef(onPartSelected);
  const onUserInteractionRef = useRef(onUserInteraction);

  const apiRef = useRef<{
    applyLighting: (presetId: LightingPresetId) => void;
    jumpToPreset: (presetId: CameraPresetId) => void;
    applyZoomDelta: (delta: number) => void;
    loadUrlModel: (url: string) => void;
    loadFileModel: (file: File) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    lightingPresetRef.current = lightingPreset;
    apiRef.current?.applyLighting(lightingPreset);
  }, [lightingPreset]);

  useEffect(() => {
    autoRotateRef.current = autoRotateEnabled;
    apiRef.current?.requestRender();
  }, [autoRotateEnabled]);

  useEffect(() => {
    onModelStateChangeRef.current = onModelStateChange;
    onPartSelectedRef.current = onPartSelected;
    onUserInteractionRef.current = onUserInteraction;
  }, [onModelStateChange, onPartSelected, onUserInteraction]);

  useEffect(() => {
    if (cameraPresetRequest) {
      apiRef.current?.jumpToPreset(cameraPresetRequest.preset);
    }
  }, [cameraPresetRequest]);

  useEffect(() => {
    if (zoomRequest) {
      apiRef.current?.applyZoomDelta(zoomRequest.delta);
    }
  }, [zoomRequest]);

  useEffect(() => {
    if (uploadedFileRequest) {
      apiRef.current?.loadFileModel(uploadedFileRequest.file);
    }
  }, [uploadedFileRequest]);

  const initialReloadRef = useRef(true);
  useEffect(() => {
    if (initialReloadRef.current) {
      initialReloadRef.current = false;
      return;
    }
    apiRef.current?.loadUrlModel(DEFAULT_MODEL_URL);
  }, [reloadNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGl();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser. Enable hardware acceleration to inspect the 3D studio.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = getLightingPreset(lightingPresetRef.current).exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'pan-y pinch-zoom';
    canvas.setAttribute('aria-label', 'Interactive 3D Scoop Studio showcase');
    container.appendChild(canvas);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError('The 3D graphics context was interrupted. Attempting to restore studio view.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    const scene = new THREE.Scene();
    const initialLight = getLightingPreset(lightingPresetRef.current);
    scene.background = new THREE.Color(initialLight.backgroundHex);
    scene.fog = new THREE.Fog(initialLight.fogHex, initialLight.fogNear, initialLight.fogFar);

    // Mandatory studio environment map for realistic PBR reflections on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const initialTier = getViewportTier(container.clientWidth || window.innerWidth);
    const startPose = getPresetPose('hero', initialTier);
    const camera = new THREE.PerspectiveCamera(
      startPose.fov,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      60
    );
    camera.position.set(startPose.position.x, startPose.position.y - 0.15, startPose.position.z - 0.35);

    // OrbitControls configured for mouse/touch drag without hijacking vertical page scroll
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(startPose.target.x - 0.15, 0.58, startPose.target.z);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.enableZoom = false; // Keeps vertical page scroll smooth; zoom controlled via pinch/dock/Ctrl+wheel
    controls.minDistance = 1.9;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.autoRotate = false; // Managed manually so idle resume & scroll cooperate cleanly
    controls.rotateSpeed = 0.65;
    controls.update();

    // 3-point balanced studio lighting rig + optional RectAreaLight softboxes on hardware GPUs
    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSkyHex,
      initialLight.hemiGroundHex,
      initialLight.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initialLight.keyHex, initialLight.keyIntensity);
    keyLight.position.set(...initialLight.keyPosition);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(initialLight.fillHex, initialLight.fillIntensity);
    fillLight.position.set(...initialLight.fillPosition);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(initialLight.rimHex, initialLight.rimIntensity);
    rimLight.position.set(...initialLight.rimPosition);
    scene.add(rimLight);

    const softboxLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const leftBox = new THREE.RectAreaLight('#FFF8EC', 1.8, 3.6, 5.4);
      leftBox.position.set(-4.6, 3.2, 2.2);
      leftBox.lookAt(0, 1.5, 0);
      scene.add(leftBox);
      softboxLights.push(leftBox);

      const topBox = new THREE.RectAreaLight('#FFFFFF', 1.1, 4.2, 4.2);
      topBox.position.set(0.8, 6.2, 1.2);
      topBox.lookAt(0, 1.4, 0);
      scene.add(topBox);
      softboxLights.push(topBox);
    }

    // Large seamless studio ground cyclorama
    const floorGeo = new THREE.CircleGeometry(28, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#E6D8C4',
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.14,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Stage group holds the rotating subject (either architectural plinth or loaded Blender model)
    const stageGroup = new THREE.Group();
    stageGroup.name = 'Studio_StageGroup';
    scene.add(stageGroup);

    const galleryPlinth = buildStudioGalleryPlinth(maxAnisotropy, isSoftwareGl);
    stageGroup.add(galleryPlinth.group);

    // Subtle soft contact shadow placed directly under loaded models without embedded pedestal
    const modelContactTex = createContactShadowTexture();
    const modelContactGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const modelContactMat = new THREE.MeshBasicMaterial({
      map: modelContactTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const modelContactShadow = new THREE.Mesh(modelContactGeo, modelContactMat);
    modelContactShadow.rotation.x = -Math.PI / 2;
    modelContactShadow.position.y = 0.625;
    modelContactShadow.visible = false;
    stageGroup.add(modelContactShadow);

    // Active loaded GLB reference
    let activeModel: LoadedIceCreamAsset | null = null;
    let activeAbort: AbortController | null = null;

    // Interaction & camera transition tracking
    let userDragging = false;
    let lastUserInteractionAt = -10000;
    let lastObservedScroll = scrollProgressRef.current;
    let overridePreset: CameraPresetId | null = null;
    let customFocusTarget: { pos: THREE.Vector3; look: THREE.Vector3; fov: number } | null = null;
    let modelYawOffset = 0;

    // Raycaster strictly limited to layer 1 (loaded model meshes)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    const notifyModelState = (snapshot: ModelStateSnapshot) => {
      onModelStateChangeRef.current(snapshot);
    };

    const mountLoadedAsset = (asset: LoadedIceCreamAsset) => {
      if (activeModel) {
        stageGroup.remove(activeModel.root);
        activeModel.dispose();
        activeModel = null;
      }

      activeModel = asset;
      if (asset.hasEmbeddedPedestal) {
        // Hide studio plinth so Blender's own Display_Pedestal sits flush on studio floor
        galleryPlinth.group.visible = false;
        modelContactShadow.visible = false;
        asset.root.position.y = 0;
      } else {
        // Seat the Blender ice cream model cleanly atop the architectural travertine plinth
        galleryPlinth.group.visible = true;
        modelContactShadow.visible = true;
        asset.root.position.y = 0.62;
      }

      stageGroup.add(asset.root);
      modelYawOffset = 0;
      overridePreset = null;
      customFocusTarget = null;

      notifyModelState({
        status: 'loaded',
        progress: 100,
        errorMessage: null,
        sourceLabel: asset.sourceLabel,
        partReport: asset.partReport,
        selectedPart: null,
      });

      requestRender();
    };

    const loadUrlModel = (url: string) => {
      activeAbort?.abort();
      const controller = new AbortController();
      activeAbort = controller;

      notifyModelState({
        status: 'loading',
        progress: 4,
        errorMessage: null,
        sourceLabel: url,
        partReport: null,
        selectedPart: null,
      });

      loadIceCreamModelFromUrl(url, {
        maxAnisotropy,
        isSoftwareGl,
        signal: controller.signal,
        onProgress: (percent) => {
          if (controller.signal.aborted) return;
          notifyModelState({
            status: 'loading',
            progress: percent,
            errorMessage: null,
            sourceLabel: url,
            partReport: null,
            selectedPart: null,
          });
        },
      })
        .then((asset) => {
          if (controller.signal.aborted) {
            asset.dispose();
            return;
          }
          mountLoadedAsset(asset);
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          const isMissing = err instanceof MissingModelError;
          notifyModelState({
            status: isMissing ? 'missing' : 'error',
            progress: 0,
            errorMessage:
              err instanceof Error
                ? err.message
                : 'Could not load the Blender GLB model.',
            sourceLabel: url,
            partReport: null,
            selectedPart: null,
          });
          requestRender();
        });
    };

    const loadFileModel = (file: File) => {
      activeAbort?.abort();
      notifyModelState({
        status: 'loading',
        progress: 10,
        errorMessage: null,
        sourceLabel: file.name,
        partReport: null,
        selectedPart: null,
      });

      loadIceCreamModelFromFile(file, {
        maxAnisotropy,
        isSoftwareGl,
        onProgress: (percent) => {
          notifyModelState({
            status: 'loading',
            progress: percent,
            errorMessage: null,
            sourceLabel: file.name,
            partReport: null,
            selectedPart: null,
          });
        },
      })
        .then((asset) => {
          mountLoadedAsset(asset);
        })
        .catch((err) => {
          notifyModelState({
            status: 'error',
            progress: 0,
            errorMessage:
              err instanceof Error
                ? err.message
                : 'Failed to parse the selected GLB file.',
            sourceLabel: file.name,
            partReport: null,
            selectedPart: null,
          });
          requestRender();
        });
    };

    const applyLighting = (presetId: LightingPresetId) => {
      const p = getLightingPreset(presetId);
      renderer.toneMappingExposure = p.exposure;
      _colorScratch.set(p.backgroundHex);
      scene.background = _colorScratch.clone();
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.set(p.fogHex);
        scene.fog.near = p.fogNear;
        scene.fog.far = p.fogFar;
      }
      floorMat.color.set(p.plinthHex);
      hemiLight.color.set(p.hemiSkyHex);
      hemiLight.groundColor.set(p.hemiGroundHex);
      hemiLight.intensity = p.hemiIntensity;

      keyLight.color.set(p.keyHex);
      keyLight.intensity = p.keyIntensity;
      keyLight.position.set(...p.keyPosition);

      fillLight.color.set(p.fillHex);
      fillLight.intensity = p.fillIntensity;
      fillLight.position.set(...p.fillPosition);

      rimLight.color.set(p.rimHex);
      rimLight.intensity = p.rimIntensity;
      rimLight.position.set(...p.rimPosition);

      galleryPlinth.ringMat.color.set(p.ringHex);
      galleryPlinth.plinthMat.color.set(p.plinthHex);
      requestRender();
    };

    const jumpToPreset = (presetId: CameraPresetId) => {
      overridePreset = presetId;
      customFocusTarget = null;
      lastUserInteractionAt = performance.now() - 4000;
      requestRender();
    };

    const applyZoomDelta = (delta: number) => {
      const offset = _targetPos.copy(camera.position).sub(controls.target);
      const dist = THREE.MathUtils.clamp(offset.length() + delta, controls.minDistance, controls.maxDistance);
      offset.setLength(dist);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      lastUserInteractionAt = performance.now();
      overridePreset = null;
      customFocusTarget = null;
      requestRender();
    };

    // OrbitControls events
    controls.addEventListener('start', () => {
      userDragging = true;
      lastUserInteractionAt = performance.now();
      overridePreset = null;
      customFocusTarget = null;
      onUserInteractionRef.current?.();
      requestRender();
    });

    controls.addEventListener('end', () => {
      userDragging = false;
      lastUserInteractionAt = performance.now();
      requestRender();
    });

    controls.addEventListener('change', () => {
      if (userDragging) {
        requestRender();
      }
    });

    // Support Ctrl/Cmd + wheel zoom without intercepting normal page scrolling
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      applyZoomDelta(e.deltaY * 0.004);
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    // Click raycasting on loaded model parts to focus camera gently
    let pointerDownX = 0;
    let pointerDownY = 0;
    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };
    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6 || !activeModel) return;

      const rect = canvas.getBoundingClientRect();
      _rayPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayPointer, camera);

      const hits = raycaster.intersectObject(activeModel.root, true);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const name = hitObj.name || hitObj.parent?.name || null;
        if (name) {
          onPartSelectedRef.current(name);
          const partBox = activeModel.partBoxes.get(name);
          if (partBox) {
            partBox.getCenter(_partCenter);
            partBox.getSize(_partSize);
            const focusDist = Math.max(1.9, _partSize.length() * 1.9);
            customFocusTarget = {
              pos: new THREE.Vector3(
                _partCenter.x + focusDist * 0.55,
                _partCenter.y + focusDist * 0.25,
                _partCenter.z + focusDist * 0.85
              ),
              look: _partCenter.clone(),
              fov: 32,
            };
            lastUserInteractionAt = performance.now() - 4000;
            requestRender();
          }
        }
      } else {
        onPartSelectedRef.current(null);
      }
    };
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);

    // Pre-compile shaders once on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Frame pacing loop (strict software-WebGL fenceSync guard per Three.js skill)
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTimestamp = performance.now();
    const startClock = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function stepSimulation(now: number) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      const elapsed = (now - startClock) / 1000;

      const currentScroll = scrollProgressRef.current;
      if (Math.abs(currentScroll - lastObservedScroll) > 0.002) {
        lastObservedScroll = currentScroll;
        overridePreset = null;
        customFocusTarget = null;
      }

      const idleSeconds = (now - lastUserInteractionAt) / 1000;
      const shouldFollowScroll = !userDragging && idleSeconds > 2.4;

      if (shouldFollowScroll) {
        const tier = getViewportTier(container!.clientWidth || window.innerWidth);
        if (customFocusTarget) {
          _targetPos.copy(customFocusTarget.pos);
          _targetLook.copy(customFocusTarget.look);
          camera.fov = dampValue(camera.fov, customFocusTarget.fov, 3.5, dt);
          camera.updateProjectionMatrix();
        } else {
          const sampled = overridePreset
            ? getPresetPose(overridePreset, tier)
            : sampleCameraRigAtScroll(currentScroll, tier);

          _targetPos.set(sampled.position.x, sampled.position.y, sampled.position.z);
          if (!activeModel) {
            // Keep empty studio plinth comfortably framed until ice_cream_product.glb loads
            _targetPos.y = Math.max(1.35, sampled.position.y - 0.15);
            _targetLook.set(sampled.target.x * 0.85, 0.56 + (sampled.target.y - 1.48) * 0.25, sampled.target.z);
          } else {
            _targetLook.set(sampled.target.x, sampled.target.y, sampled.target.z);
          }
          camera.fov = dampValue(camera.fov, sampled.fov, 3.4, dt);
          camera.updateProjectionMatrix();
        }

        const camLambda = isSoftwareGl ? 10 : 3.4;
        camera.position.x = dampValue(camera.position.x, _targetPos.x, camLambda, dt);
        camera.position.y = dampValue(camera.position.y, _targetPos.y, camLambda, dt);
        camera.position.z = dampValue(camera.position.z, _targetPos.z, camLambda, dt);

        controls.target.x = dampValue(controls.target.x, _targetLook.x, camLambda, dt);
        controls.target.y = dampValue(controls.target.y, _targetLook.y, camLambda, dt);
        controls.target.z = dampValue(controls.target.z, _targetLook.z, camLambda, dt);
      }

      // Gentle slow automatic rotation resumes smoothly after interaction stops
      if (!isSoftwareGl && autoRotateRef.current && !userDragging && idleSeconds > 2.4) {
        modelYawOffset += dt * 0.22;
        stageGroup.rotation.y = modelYawOffset;
      }

      // Subtle floating animation on the loaded Blender model
      if (activeModel && !isSoftwareGl) {
        const baseOffset = activeModel.hasEmbeddedPedestal ? 0 : 0.62;
        const floatAmp = activeModel.hasEmbeddedPedestal ? 0.012 : 0.032;
        activeModel.root.position.y = baseOffset + Math.sin(elapsed * 1.15) * floatAmp;
      }

      controls.update();
    }

    function requestRender() {
      if (disposed) return;
      if (!isSoftwareGl) return; // Hardware GPU runs continuous rAF loop
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        stepSimulation(performance.now());
        renderer.render(scene, camera);
        afterDraw(() => {
          renderBusy = false;
          if (renderDirty && !disposed) {
            requestRender();
          }
        });
      });
    }

    function animate() {
      if (disposed) return;
      stepSimulation(performance.now());
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    }

    // Track scroll movement for on-demand software WebGL updates
    const handleScrollSync = () => {
      if (isSoftwareGl) {
        requestRender();
      }
    };
    window.addEventListener('scroll', handleScrollSync, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    apiRef.current = {
      applyLighting,
      jumpToPreset,
      applyZoomDelta,
      loadUrlModel,
      loadFileModel,
      requestRender,
    };

    // Start loop
    if (isSoftwareGl) {
      requestRender();
    } else {
      frameId = requestAnimationFrame(animate);
    }

    // Attempt loading the user's real Blender GLB model immediately
    loadUrlModel(DEFAULT_MODEL_URL);

    return () => {
      disposed = true;
      activeAbort?.abort();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScrollSync);
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      if (activeModel) {
        activeModel.dispose();
      }
      galleryPlinth.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      modelContactGeo.dispose();
      modelContactMat.dispose();
      modelContactTex.dispose();
      envTarget.dispose();
      softboxLights.forEach((light) => scene.remove(light));
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      apiRef.current = null;
    };
  }, [scrollProgressRef]);

  return (
    <div
      className="fixed inset-0 z-0 w-screen h-screen overflow-hidden"
      style={{ backgroundColor: '#EDE2D2' }}
      data-testid="product-scene-container"
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {webglError && (
        <div
          role="alert"
          className="fixed inset-0 z-20 flex items-center justify-center p-6 bg-[#F4ECE0]"
        >
          <div className="max-w-md border border-[#2B1B14]/15 bg-[#FBF7F0] p-8 text-center">
            <h2 className="font-display text-3xl text-[#2B1B14]">3D Studio Unavailable</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6B5347]">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
