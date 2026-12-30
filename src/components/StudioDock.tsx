import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  Upload,
} from 'lucide-react';
import { CAMERA_KEYFRAMES, type CameraPresetId } from '../scene/cameraRig';
import { LIGHTING_PRESETS, type LightingPresetId } from '../scene/lightingPresets';
import { EXPECTED_MODEL_PARTS } from '../scene/modelCatalog';
import type { ModelStateSnapshot } from './ProductScene';

export interface StudioDockProps {
  visible?: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeSection: number;
  lightingPreset: LightingPresetId;
  onLightingChange: (preset: LightingPresetId) => void;
  autoRotateEnabled: boolean;
  onToggleAutoRotate: () => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPickModelFile: () => void;
  modelState: ModelStateSnapshot;
}

export function StudioDock({
  visible = true,
  collapsed,
  onToggleCollapsed,
  activeSection,
  lightingPreset,
  onLightingChange,
  autoRotateEnabled,
  onToggleAutoRotate,
  onSelectCameraPreset,
  onZoomIn,
  onZoomOut,
  onPickModelFile,
  modelState,
}: StudioDockProps) {
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const visiblePresets = CAMERA_KEYFRAMES.slice(0, 4);

  return (
    <div
      className={`fixed bottom-4 left-1/2 z-30 -translate-x-1/2 max-w-[94vw] flex flex-col items-center pointer-events-none transition-all duration-300 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      {/* Expandable Blender object checklist */}
      {!collapsed && inspectorOpen && (
        <div
          className="pointer-events-auto mb-2 w-[320px] sm:w-[420px] border border-[#2B1B14]/15 p-4 text-[#2B1B14]"
          style={{ backgroundColor: 'rgba(251, 247, 240, 0.96)' }}
        >
          <div className="flex items-center justify-between border-b border-[#2B1B14]/10 pb-2.5">
            <span className="text-xs font-semibold tracking-[0.04em]">
              Model Objects ({modelState.partReport?.matched.length ?? 0}/8)
            </span>
            <button
              type="button"
              onClick={onPickModelFile}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8F5C2D] hover:text-[#2B1B14] transition-colors cursor-pointer"
            >
              <Upload size={13} strokeWidth={1.7} />
              <span>Load GLB</span>
            </button>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {EXPECTED_MODEL_PARTS.map((part) => {
              const matched = modelState.partReport?.matched.includes(part.name) ?? false;
              const selected = modelState.selectedPart === part.name;
              return (
                <li key={part.name}>
                  <button
                    type="button"
                    onClick={() => onSelectCameraPreset(part.focusPreset)}
                    className={`flex w-full items-center justify-between text-left py-1 border-b border-[#2B1B14]/8 transition-colors cursor-pointer ${
                      selected
                        ? 'text-[#8F5C2D] font-semibold'
                        : matched
                        ? 'text-[#2B1B14]'
                        : 'text-[#6B5347]/80'
                    }`}
                  >
                    <span className="truncate">{part.name}</span>
                    <span className="ml-2 shrink-0 text-[10px]">
                      {matched ? 'Loaded' : 'Pending'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show studio controls' : 'Hide studio controls'}
        className="pointer-events-auto inline-flex items-center gap-1.5 border border-[#2B1B14]/15 border-b-0 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.04em] text-[#432D22] hover:text-[#2B1B14] transition-colors cursor-pointer"
        style={{ backgroundColor: 'rgba(251, 247, 240, 0.94)' }}
      >
        {collapsed ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
      </button>

      {/* Main horizontal dock bar (no backdrop-filter over WebGL) */}
      {!collapsed && (
        <div
          className="pointer-events-auto flex items-center justify-center gap-1 sm:gap-2 border border-[#2B1B14]/15 px-2 py-1.5 sm:px-2.5 sm:py-2 overflow-x-auto max-w-[94vw]"
          style={{ backgroundColor: 'rgba(251, 247, 240, 0.95)' }}
          role="toolbar"
          aria-label="3D Studio Controls"
        >
          {/* Camera angle buttons */}
          <div className="flex items-center gap-0.5 border-r border-[#2B1B14]/12 pr-1.5 sm:pr-2 shrink-0">
            {visiblePresets.map((preset, index) => {
              const isActive = activeSection === index;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectCameraPreset(preset.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#2B1B14] text-[#FBF7F0]'
                      : 'text-[#432D22] hover:bg-[#ECE2D3]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Lighting mood switcher */}
          <div className="hidden sm:flex items-center gap-0.5 border-r border-[#2B1B14]/12 pr-2">
            {LIGHTING_PRESETS.map((preset) => {
              const isActive = lightingPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onLightingChange(preset.id)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#ECE2D3] text-[#2B1B14]'
                      : 'text-[#6B5347] hover:text-[#2B1B14]'
                  }`}
                >
                  {preset.label.split(' ')[0]}
                </button>
              );
            })}
          </div>

          {/* Zoom + Auto-rotate + Inspector */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center text-[#2B1B14] hover:bg-[#ECE2D3] transition-colors cursor-pointer"
            >
              <Minus size={14} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center text-[#2B1B14] hover:bg-[#ECE2D3] transition-colors cursor-pointer"
            >
              <Plus size={14} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotateEnabled}
              aria-label={autoRotateEnabled ? 'Pause auto rotation' : 'Resume auto rotation'}
              className="inline-flex h-8 w-8 items-center justify-center text-[#2B1B14] hover:bg-[#ECE2D3] transition-colors cursor-pointer"
            >
              {autoRotateEnabled ? (
                <Pause size={13} strokeWidth={1.7} />
              ) : (
                <Play size={13} strokeWidth={1.7} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setInspectorOpen((prev) => !prev)}
              aria-expanded={inspectorOpen}
              aria-label="Toggle Blender object inspector"
              className={`inline-flex h-8 items-center gap-1.5 px-2 text-xs font-medium transition-colors cursor-pointer ${
                inspectorOpen
                  ? 'bg-[#2B1B14] text-[#FBF7F0]'
                  : 'text-[#2B1B14] hover:bg-[#ECE2D3]'
              }`}
            >
              <Layers size={13} strokeWidth={1.7} />
              <span className="hidden sm:inline">Objects</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
