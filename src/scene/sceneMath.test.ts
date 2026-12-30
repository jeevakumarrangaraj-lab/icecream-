import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPECTED_MODEL_PARTS,
  classifyModelPart,
  inspectModelParts,
  getMaterialCalibration,
  clampMaterialProperty,
} from './modelCatalog';
import {
  CAMERA_KEYFRAMES,
  dampValue,
  getPresetPose,
  getViewportTier,
  sampleCameraRigAtScroll,
} from './cameraRig';
import { LIGHTING_PRESETS, getLightingPreset } from './lightingPresets';

test('model catalog includes all 8 exact Blender object names', () => {
  const expected = [
    'Waffle_Cone',
    'Vanilla_Scoop',
    'Melt_Drip_A',
    'Melt_Drip_B',
    'Melt_Drip_C',
    'Melt_Drip_D',
    'Cone_Holder',
    'Display_Pedestal',
  ];
  const names = EXPECTED_MODEL_PARTS.map((p) => p.name);
  for (const name of expected) {
    assert.ok(names.includes(name), `Missing expected object: ${name}`);
  }
  assert.equal(names.length, 8);
});

test('inspectModelParts classifies matched, missing, and extra meshes accurately', () => {
  const report = inspectModelParts([
    'Waffle_Cone',
    'Vanilla_Scoop',
    'Melt_Drip_A',
    'Extra_Prop',
  ]);
  assert.equal(report.matched.length, 3);
  assert.equal(report.missing.length, 5);
  assert.deepEqual(report.extra, ['Extra_Prop']);
  assert.equal(report.completionRatio, 3 / 8);
});

test('material calibration keeps Vanilla_Scoop velvety and non-metallic', () => {
  assert.equal(classifyModelPart('Vanilla_Scoop'), 'scoop');
  const scoop = getMaterialCalibration('scoop');
  assert.equal(scoop.metalnessCap, 0);
  assert.ok(scoop.roughnessMin >= 0.7, 'Vanilla scoop should not be glossy plastic');

  const waffle = getMaterialCalibration('waffle');
  assert.equal(waffle.metalnessCap, 0);
  assert.ok(waffle.roughnessMin >= 0.7);

  assert.equal(clampMaterialProperty(0.1, scoop.roughnessMin, scoop.roughnessMax), scoop.roughnessMin);
  assert.equal(clampMaterialProperty(0.99, scoop.roughnessMin, scoop.roughnessMax), scoop.roughnessMax);
});

test('sampleCameraRigAtScroll interpolates cleanly across all 5 sections', () => {
  const hero = sampleCameraRigAtScroll(0, 'desktop');
  assert.equal(hero.activeSectionIndex, 0);
  assert.equal(hero.position.z, CAMERA_KEYFRAMES[0].position.z);

  const scoop = sampleCameraRigAtScroll(0.26, 'desktop');
  assert.equal(scoop.activeSectionIndex, 1);
  assert.ok(scoop.target.y > hero.target.y, 'Scoop close-up should aim higher than hero');

  const waffle = sampleCameraRigAtScroll(0.52, 'desktop');
  assert.equal(waffle.activeSectionIndex, 2);
  assert.ok(waffle.target.y < scoop.target.y, 'Waffle focus should aim lower than scoop');

  const finale = sampleCameraRigAtScroll(1, 'desktop');
  assert.equal(finale.activeSectionIndex, 4);
  assert.equal(finale.position.z, CAMERA_KEYFRAMES[4].position.z);

  const clampedHigh = sampleCameraRigAtScroll(5, 'desktop');
  assert.equal(clampedHigh.position.z, finale.position.z);
});

test('responsive camera adjustments pull camera back on mobile and tablet', () => {
  assert.equal(getViewportTier(1440), 'desktop');
  assert.equal(getViewportTier(900), 'tablet');
  assert.equal(getViewportTier(390), 'mobile');

  const desktopHero = getPresetPose('hero', 'desktop');
  const mobileHero = getPresetPose('hero', 'mobile');
  assert.ok(mobileHero.position.z > desktopHero.position.z);
  assert.ok(mobileHero.fov > desktopHero.fov);
});

test('dampValue converges monotonically without overshoot', () => {
  let current = 0;
  const target = 10;
  for (let i = 0; i < 60; i++) {
    const next = dampValue(current, target, 4, 1 / 60);
    assert.ok(next >= current && next <= target);
    current = next;
  }
  assert.ok(Math.abs(target - current) < 0.25);
});

test('lighting presets resolve cleanly with warm studio fallback', () => {
  assert.equal(LIGHTING_PRESETS.length, 3);
  const studio = getLightingPreset('studio');
  assert.equal(studio.id, 'studio');
  assert.equal(studio.backgroundHex, studio.fogHex);

  const golden = getLightingPreset('golden');
  assert.equal(golden.id, 'golden');
});
