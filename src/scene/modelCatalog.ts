export type ModelPartRole = 'scoop' | 'drip' | 'waffle' | 'holder' | 'pedestal' | 'other';

export interface ExpectedPartSpec {
  name: string;
  label: string;
  role: ModelPartRole;
  description: string;
  focusPreset: 'scoop' | 'waffle' | 'hero' | 'orbit';
}

/** Exact object names from the Blender asset ice_cream_product.glb */
export const EXPECTED_MODEL_PARTS: ExpectedPartSpec[] = [
  {
    name: 'Vanilla_Scoop',
    label: 'Vanilla Scoop',
    role: 'scoop',
    description: 'Whipped cream-matte silhouette with organic frozen micro-relief.',
    focusPreset: 'scoop',
  },
  {
    name: 'Melt_Drip_A',
    label: 'Melt Drip A',
    role: 'drip',
    description: 'Primary cascade ribbon softened with a gentle satin sheen.',
    focusPreset: 'scoop',
  },
  {
    name: 'Melt_Drip_B',
    label: 'Melt Drip B',
    role: 'drip',
    description: 'Secondary melt contour catching warm key-light rim highlights.',
    focusPreset: 'scoop',
  },
  {
    name: 'Melt_Drip_C',
    label: 'Melt Drip C',
    role: 'drip',
    description: 'Resting droplet hugging the upper rim of the waffle.',
    focusPreset: 'scoop',
  },
  {
    name: 'Melt_Drip_D',
    label: 'Melt Drip D',
    role: 'drip',
    description: 'Fine tapering bead tracing the golden collar edge.',
    focusPreset: 'scoop',
  },
  {
    name: 'Waffle_Cone',
    label: 'Waffle Cone',
    role: 'waffle',
    description: 'Crisp baked lattice cone calibrated for warm dry surface response.',
    focusPreset: 'waffle',
  },
  {
    name: 'Cone_Holder',
    label: 'Cone Holder',
    role: 'holder',
    description: 'Tailored sculptural sleeve separating warm waffle from touch.',
    focusPreset: 'waffle',
  },
  {
    name: 'Display_Pedestal',
    label: 'Display Pedestal',
    role: 'pedestal',
    description: 'Grounded studio plinth anchoring contact shadows and scale.',
    focusPreset: 'orbit',
  },
];

export interface ModelPartReport {
  matched: string[];
  missing: string[];
  extra: string[];
  totalExpected: number;
  completionRatio: number;
}

export function classifyModelPart(objectName: string): ModelPartRole {
  const normalized = objectName.trim();
  const exact = EXPECTED_MODEL_PARTS.find(
    (part) => part.name.toLowerCase() === normalized.toLowerCase()
  );
  if (exact) return exact.role;

  const lower = normalized.toLowerCase();
  if (lower.includes('scoop') || lower.includes('vanilla')) return 'scoop';
  if (lower.includes('drip') || lower.includes('melt')) return 'drip';
  if (lower.includes('waffle') || lower.includes('cone')) return 'waffle';
  if (lower.includes('holder') || lower.includes('sleeve') || lower.includes('cup')) return 'holder';
  if (lower.includes('pedestal') || lower.includes('plinth') || lower.includes('stand')) return 'pedestal';
  return 'other';
}

export function inspectModelParts(objectNames: string[]): ModelPartReport {
  const uniqueNames = Array.from(new Set(objectNames.filter((n) => n.trim().length > 0)));
  const expectedSet = new Map(EXPECTED_MODEL_PARTS.map((p) => [p.name.toLowerCase(), p.name]));

  const matched: string[] = [];
  const extra: string[] = [];

  for (const name of uniqueNames) {
    const canonical = expectedSet.get(name.toLowerCase());
    if (canonical) {
      if (!matched.includes(canonical)) {
        matched.push(canonical);
      }
    } else {
      extra.push(name);
    }
  }

  const missing = EXPECTED_MODEL_PARTS.map((p) => p.name).filter(
    (expectedName) => !matched.includes(expectedName)
  );

  return {
    matched,
    missing,
    extra,
    totalExpected: EXPECTED_MODEL_PARTS.length,
    completionRatio: EXPECTED_MODEL_PARTS.length === 0 ? 1 : matched.length / EXPECTED_MODEL_PARTS.length,
  };
}

export interface MaterialCalibration {
  metalnessCap: number;
  roughnessMin: number;
  roughnessMax: number;
  envMapIntensity: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

/**
 * Calibrates loaded Blender PBR materials without replacing textures or colors.
 * Prevents the vanilla scoop from ever reading as metallic or glossy plastic.
 */
export function getMaterialCalibration(role: ModelPartRole): MaterialCalibration {
  switch (role) {
    case 'scoop':
      return {
        metalnessCap: 0.0,
        roughnessMin: 0.72,
        roughnessMax: 0.92,
        envMapIntensity: 0.42,
        clearcoat: 0.04,
        clearcoatRoughness: 0.65,
      };
    case 'drip':
      return {
        metalnessCap: 0.0,
        roughnessMin: 0.34,
        roughnessMax: 0.56,
        envMapIntensity: 0.62,
        clearcoat: 0.18,
        clearcoatRoughness: 0.28,
      };
    case 'waffle':
      return {
        metalnessCap: 0.0,
        roughnessMin: 0.74,
        roughnessMax: 0.92,
        envMapIntensity: 0.38,
        clearcoat: 0.0,
        clearcoatRoughness: 1.0,
      };
    case 'holder':
      return {
        metalnessCap: 0.35,
        roughnessMin: 0.36,
        roughnessMax: 0.72,
        envMapIntensity: 0.65,
        clearcoat: 0.0,
        clearcoatRoughness: 1.0,
      };
    case 'pedestal':
      return {
        metalnessCap: 0.15,
        roughnessMin: 0.58,
        roughnessMax: 0.88,
        envMapIntensity: 0.45,
        clearcoat: 0.0,
        clearcoatRoughness: 1.0,
      };
    default:
      return {
        metalnessCap: 0.85,
        roughnessMin: 0.22,
        roughnessMax: 0.9,
        envMapIntensity: 0.65,
        clearcoat: 0.0,
        clearcoatRoughness: 1.0,
      };
  }
}

export function clampMaterialProperty(
  value: number,
  min: number,
  max: number
): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}
