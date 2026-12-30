export type LightingPresetId = 'studio' | 'golden' | 'gallery';

export interface LightingPreset {
  id: LightingPresetId;
  label: string;
  backgroundHex: string;
  fogHex: string;
  fogNear: number;
  fogFar: number;
  exposure: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  keyHex: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  fillHex: string;
  fillIntensity: number;
  fillPosition: [number, number, number];
  rimHex: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  plinthHex: string;
  ringHex: string;
}

export const LIGHTING_PRESETS: LightingPreset[] = [
  {
    id: 'studio',
    label: 'Warm Studio',
    backgroundHex: '#EDE2D2',
    fogHex: '#EDE2D2',
    fogNear: 9,
    fogFar: 24,
    exposure: 0.94,
    hemiSkyHex: '#F3EAE0',
    hemiGroundHex: '#B39374',
    hemiIntensity: 0.62,
    keyHex: '#FFE8CA',
    keyIntensity: 1.95,
    keyPosition: [4.2, 5.8, 4.2],
    fillHex: '#CFDCEB',
    fillIntensity: 0.52,
    fillPosition: [-4.8, 3.0, 3.2],
    rimHex: '#FFDAA8',
    rimIntensity: 1.15,
    rimPosition: [-2.4, 3.8, -4.8],
    plinthHex: '#D8C5AD',
    ringHex: '#9E6E3B',
  },
  {
    id: 'golden',
    label: 'Golden Hour',
    backgroundHex: '#E6D5BE',
    fogHex: '#E6D5BE',
    fogNear: 9,
    fogFar: 22,
    exposure: 0.96,
    hemiSkyHex: '#F7E5C8',
    hemiGroundHex: '#8F633E',
    hemiIntensity: 0.58,
    keyHex: '#FFD094',
    keyIntensity: 2.25,
    keyPosition: [5.8, 3.5, 3.4],
    fillHex: '#C2D0E0',
    fillIntensity: 0.44,
    fillPosition: [-5.0, 2.6, 2.5],
    rimHex: '#FFC884',
    rimIntensity: 1.4,
    rimPosition: [-3.5, 3.2, -4.5],
    plinthHex: '#D4BFA2',
    ringHex: '#8E5828',
  },
  {
    id: 'gallery',
    label: 'Gallery Cool',
    backgroundHex: '#E4E0D8',
    fogHex: '#E4E0D8',
    fogNear: 10,
    fogFar: 26,
    exposure: 0.94,
    hemiSkyHex: '#EAEEF2',
    hemiGroundHex: '#A69D91',
    hemiIntensity: 0.68,
    keyHex: '#FFF5EA',
    keyIntensity: 1.75,
    keyPosition: [3.6, 6.4, 4.0],
    fillHex: '#C8D6E6',
    fillIntensity: 0.62,
    fillPosition: [-4.6, 3.6, 3.6],
    rimHex: '#DDE6F2',
    rimIntensity: 0.95,
    rimPosition: [-1.8, 4.4, -4.6],
    plinthHex: '#CFC8BD',
    ringHex: '#7D6A58',
  },
];

export function getLightingPreset(id: LightingPresetId): LightingPreset {
  return LIGHTING_PRESETS.find((preset) => preset.id === id) ?? LIGHTING_PRESETS[0];
}
