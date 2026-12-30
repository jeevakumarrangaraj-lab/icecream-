export type CameraPresetId = 'hero' | 'scoop' | 'waffle' | 'orbit' | 'finale';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CameraKeyframe {
  id: CameraPresetId;
  label: string;
  scrollProgress: number;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

export const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  {
    id: 'hero',
    label: 'Overview',
    scrollProgress: 0.0,
    position: { x: 2.35, y: 2.15, z: 5.15 },
    target: { x: -0.45, y: 1.48, z: 0 },
    fov: 35,
  },
  {
    id: 'scoop',
    label: 'Scoop',
    scrollProgress: 0.26,
    position: { x: -1.55, y: 2.72, z: 2.55 },
    target: { x: 0.18, y: 2.18, z: 0 },
    fov: 31,
  },
  {
    id: 'waffle',
    label: 'Waffle',
    scrollProgress: 0.52,
    position: { x: 2.1, y: 1.25, z: 2.65 },
    target: { x: -0.22, y: 1.15, z: 0 },
    fov: 32,
  },
  {
    id: 'orbit',
    label: 'Profile',
    scrollProgress: 0.78,
    position: { x: -3.85, y: 2.55, z: -2.55 },
    target: { x: 0.0, y: 1.5, z: 0 },
    fov: 36,
  },
  {
    id: 'finale',
    label: 'Finale',
    scrollProgress: 1.0,
    position: { x: 0.85, y: 2.05, z: 5.45 },
    target: { x: 0.0, y: 1.42, z: 0 },
    fov: 35,
  },
];

export type ViewportTier = 'desktop' | 'tablet' | 'mobile';

export function getViewportTier(width: number): ViewportTier {
  if (width < 768) return 'mobile';
  if (width < 1120) return 'tablet';
  return 'desktop';
}

export function getResponsivePoseAdjustment(
  pose: CameraKeyframe,
  tier: ViewportTier
): { position: Vec3Tuple; target: Vec3Tuple; fov: number } {
  if (tier === 'mobile') {
    return {
      position: {
        x: pose.position.x * 0.72,
        y: pose.position.y + 0.12,
        z: pose.position.z * 1.28 + (pose.position.z < 0 ? -0.9 : 0.9),
      },
      target: {
        x: pose.target.x * 0.25,
        y: pose.target.y - 0.18,
        z: pose.target.z,
      },
      fov: pose.fov + 4,
    };
  }

  if (tier === 'tablet') {
    return {
      position: {
        x: pose.position.x * 0.88,
        y: pose.position.y + 0.06,
        z: pose.position.z * 1.12,
      },
      target: {
        x: pose.target.x * 0.65,
        y: pose.target.y - 0.06,
        z: pose.target.z,
      },
      fov: pose.fov + 2,
    };
  }

  return {
    position: { ...pose.position },
    target: { ...pose.target },
    fov: pose.fov,
  };
}

export function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function lerpValue(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  const alpha = 1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt));
  return lerpValue(current, target, alpha);
}

export function sampleCameraRigAtScroll(
  progress: number,
  tier: ViewportTier = 'desktop'
): { position: Vec3Tuple; target: Vec3Tuple; fov: number; activeSectionIndex: number } {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));

  let fromFrame = CAMERA_KEYFRAMES[0];
  let toFrame = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];

  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    const current = CAMERA_KEYFRAMES[i];
    const next = CAMERA_KEYFRAMES[i + 1];
    if (clamped >= current.scrollProgress && clamped <= next.scrollProgress) {
      fromFrame = current;
      toFrame = next;
      break;
    }
  }

  const span = Math.max(0.0001, toFrame.scrollProgress - fromFrame.scrollProgress);
  const localT = smoothstep01((clamped - fromFrame.scrollProgress) / span);

  const a = getResponsivePoseAdjustment(fromFrame, tier);
  const b = getResponsivePoseAdjustment(toFrame, tier);

  let closestIndex = 0;
  let closestDist = Infinity;
  for (let i = 0; i < CAMERA_KEYFRAMES.length; i++) {
    const dist = Math.abs(clamped - CAMERA_KEYFRAMES[i].scrollProgress);
    if (dist < closestDist) {
      closestDist = dist;
      closestIndex = i;
    }
  }

  return {
    position: {
      x: lerpValue(a.position.x, b.position.x, localT),
      y: lerpValue(a.position.y, b.position.y, localT),
      z: lerpValue(a.position.z, b.position.z, localT),
    },
    target: {
      x: lerpValue(a.target.x, b.target.x, localT),
      y: lerpValue(a.target.y, b.target.y, localT),
      z: lerpValue(a.target.z, b.target.z, localT),
    },
    fov: lerpValue(a.fov, b.fov, localT),
    activeSectionIndex: closestIndex,
  };
}

export function getPresetPose(
  presetId: CameraPresetId,
  tier: ViewportTier = 'desktop'
): { position: Vec3Tuple; target: Vec3Tuple; fov: number } {
  const frame = CAMERA_KEYFRAMES.find((k) => k.id === presetId) ?? CAMERA_KEYFRAMES[0];
  return getResponsivePoseAdjustment(frame, tier);
}
