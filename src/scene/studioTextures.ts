import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TravertineTextureSet {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates seamless procedural travertine textures for the architectural studio plinth.
 * Uses SRGBColorSpace for albedo and linear NoColorSpace for bump and roughness maps.
 */
export function createTravertineTextures(maxAnisotropy: number): TravertineTextureSet {
  const size = 512;
  const rng = mulberry32(4109);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#EAE0D2';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#8C8C8C';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#C9C9C9';
  rCtx.fillRect(0, 0, size, size);

  // Soft sedimentary bands
  for (let i = 0; i < 42; i++) {
    const y = rng() * size;
    const h = 4 + rng() * 18;
    const warmShift = Math.floor((rng() - 0.5) * 18);
    const r = 232 + warmShift;
    const g = 221 + warmShift;
    const b = 205 + warmShift;
    const alpha = 0.08 + rng() * 0.14;
    aCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    aCtx.fillRect(0, y, size, h);

    const gray = Math.floor(125 + warmShift * 1.4);
    bCtx.fillStyle = `rgba(${gray}, ${gray}, ${gray}, 0.22)`;
    bCtx.fillRect(0, y, size, h);

    const rGray = Math.floor(185 + (rng() - 0.5) * 38);
    rCtx.fillStyle = `rgba(${rGray}, ${rGray}, ${rGray}, 0.25)`;
    rCtx.fillRect(0, y, size, h);
  }

  // Travertine micro-pores
  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 2 + rng() * 14;
    const h = 1 + rng() * 2.4;
    const alpha = 0.08 + rng() * 0.16;

    aCtx.fillStyle = `rgba(176, 156, 132, ${alpha.toFixed(3)})`;
    aCtx.beginPath();
    aCtx.ellipse(x, y, w * 0.5, h * 0.5, (rng() - 0.5) * 0.12, 0, Math.PI * 2);
    aCtx.fill();

    bCtx.fillStyle = `rgba(55, 55, 55, ${(alpha * 1.5).toFixed(3)})`;
    bCtx.beginPath();
    bCtx.ellipse(x, y, w * 0.5, h * 0.5, (rng() - 0.5) * 0.12, 0, Math.PI * 2);
    bCtx.fill();

    rCtx.fillStyle = `rgba(242, 242, 242, ${(alpha * 1.3).toFixed(3)})`;
    rCtx.beginPath();
    rCtx.ellipse(x, y, w * 0.5, h * 0.5, (rng() - 0.5) * 0.12, 0, Math.PI * 2);
    rCtx.fill();
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.colorSpace = THREE.NoColorSpace;
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.anisotropy = maxAnisotropy;

  return {
    albedo,
    bump,
    roughness,
    dispose: () => {
      albedo.dispose();
      bump.dispose();
      roughness.dispose();
    },
  };
}

/**
 * Generates a soft radial contact shadow disc texture to ground objects with zero cost.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.49
  );
  grad.addColorStop(0.0, 'rgba(43, 27, 20, 0.42)');
  grad.addColorStop(0.38, 'rgba(43, 27, 20, 0.22)');
  grad.addColorStop(0.72, 'rgba(43, 27, 20, 0.06)');
  grad.addColorStop(1.0, 'rgba(43, 27, 20, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
