import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload } from 'lucide-react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ProductScene, type ModelStateSnapshot } from './components/ProductScene';
import { ScrollSections } from './components/ScrollSections';
import { LoadingScreen } from './components/LoadingScreen';
import { StudioDock } from './components/StudioDock';
import { useScrollAnimation } from './hooks/useScrollAnimation';
import type { CameraPresetId } from './scene/cameraRig';
import type { LightingPresetId } from './scene/lightingPresets';

const INITIAL_MODEL_STATE: ModelStateSnapshot = {
  status: 'loading',
  progress: 0,
  errorMessage: null,
  sourceLabel: '/models/ice_cream_product.glb',
  partReport: null,
  selectedPart: null,
};

const SECTION_ID_BY_PRESET: Record<CameraPresetId, string> = {
  hero: 'section-hero',
  scoop: 'section-scoop',
  waffle: 'section-waffle',
  orbit: 'section-profile',
  finale: 'section-finale',
};

export default function App() {
  const { scrollProgressRef, activeSection, scrollToSection } = useScrollAnimation();

  const [modelState, setModelState] = useState<ModelStateSnapshot>(INITIAL_MODEL_STATE);
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>('studio');
  const [autoRotateEnabled, setAutoRotateEnabled] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [showDock, setShowDock] = useState<boolean>(true);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [activeNav, setActiveNav] = useState<'home' | 'story' | 'flavours' | 'contact'>('home');

  const [cameraPresetRequest, setCameraPresetRequest] = useState<{
    preset: CameraPresetId;
    nonce: number;
  } | null>(null);
  const [zoomRequest, setZoomRequest] = useState<{ delta: number; nonce: number } | null>(null);
  const [uploadedFileRequest, setUploadedFileRequest] = useState<{
    file: File;
    nonce: number;
  } | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nonceRef = useRef<number>(1);

  // Sync top navigation highlight and dock visibility authoritatively with scroll position
  useEffect(() => {
    const syncScrollBands = () => {
      const midY = window.innerHeight * 0.45;
      const contactEl = document.getElementById('section-contact');
      const flavoursEl = document.getElementById('section-flavours');
      const scoopEl = document.getElementById('section-scoop');

      const contactTop = contactEl?.getBoundingClientRect().top ?? Infinity;
      const flavoursTop = flavoursEl?.getBoundingClientRect().top ?? Infinity;
      const scoopTop = scoopEl?.getBoundingClientRect().top ?? Infinity;

      if (contactTop <= midY) {
        setActiveNav('contact');
        setShowDock(false);
      } else if (flavoursTop <= midY) {
        setActiveNav('flavours');
        setShowDock(false);
      } else if (scoopTop <= midY) {
        setActiveNav('story');
        setShowDock(true);
      } else {
        setActiveNav('home');
        setShowDock(true);
      }
    };

    syncScrollBands();
    window.addEventListener('scroll', syncScrollBands, { passive: true });
    window.addEventListener('resize', syncScrollBands);
    return () => {
      window.removeEventListener('scroll', syncScrollBands);
      window.removeEventListener('resize', syncScrollBands);
    };
  }, []);

  // Keyboard shortcut H to toggle studio dock
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'h' || event.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleModelStateChange = useCallback((snapshot: ModelStateSnapshot) => {
    setModelState(snapshot);
  }, []);

  const handlePartSelected = useCallback((partName: string | null) => {
    setModelState((prev) => ({ ...prev, selectedPart: partName }));
  }, []);

  const handleSelectCameraPreset = useCallback(
    (preset: CameraPresetId) => {
      nonceRef.current += 1;
      setCameraPresetRequest({ preset, nonce: nonceRef.current });
      scrollToSection(SECTION_ID_BY_PRESET[preset]);
    },
    [scrollToSection]
  );

  const handlePickModelFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    nonceRef.current += 1;
    setUploadedFileRequest({ file, nonce: nonceRef.current });
    event.target.value = '';
  }, []);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  }, [isDraggingFile]);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDraggingFile(false);
  }, []);

  const handleDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    nonceRef.current += 1;
    setUploadedFileRequest({ file, nonce: nonceRef.current });
  }, []);

  const handleZoomIn = useCallback(() => {
    nonceRef.current += 1;
    setZoomRequest({ delta: -0.65, nonce: nonceRef.current });
  }, []);

  const handleZoomOut = useCallback(() => {
    nonceRef.current += 1;
    setZoomRequest({ delta: 0.65, nonce: nonceRef.current });
  }, []);

  return (
    <div
      className="relative min-h-screen w-full bg-[#F6EFE4] text-[#2B1B14]"
      data-model-status={modelState.status}
      data-active-section={activeSection}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden file input for loading local ice_cream_product.glb */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        aria-label="Upload Blender GLB model"
        onChange={handleFileInputChange}
      />

      {/* Full-screen Loading Screen during initial model fetch/decode */}
      <LoadingScreen
        visible={modelState.status === 'loading'}
        progress={modelState.progress}
        sourceLabel={modelState.sourceLabel}
      />

      {/* Fixed full-bleed 3D Product Scene */}
      <ProductScene
        scrollProgressRef={scrollProgressRef}
        lightingPreset={lightingPreset}
        autoRotateEnabled={autoRotateEnabled}
        cameraPresetRequest={cameraPresetRequest}
        zoomRequest={zoomRequest}
        uploadedFileRequest={uploadedFileRequest}
        reloadNonce={reloadNonce}
        onModelStateChange={handleModelStateChange}
        onPartSelected={handlePartSelected}
      />

      {/* Editorial Top Bar */}
      <Navigation activeNav={activeNav} onNavigate={scrollToSection} />

      {/* Drag-and-drop overlay when dragging a GLB file onto the viewport */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#F6EFE4]/90 p-6 pointer-events-none">
          <div className="flex flex-col items-center border border-[#B57A42] bg-[#FBF7F0] px-10 py-12 text-center">
            <Upload size={28} strokeWidth={1.5} className="text-[#8F5C2D]" />
            <p className="font-display mt-4 text-3xl text-[#2B1B14]">
              Drop ice_cream_product.glb
            </p>
            <p className="mt-2 text-xs text-[#6B5347]">
              Draco-compressed GLB files are decoded locally in the studio viewer.
            </p>
          </div>
        </div>
      )}

      {/* Scroll choreography wrapper for GSAP ScrollTrigger (Sections 1–5) */}
      <main id="scoop-scroll-track" className="relative z-10 w-full pointer-events-none">
        <Hero
          modelState={modelState}
          onExplore={() => scrollToSection('section-scoop')}
          onPickModelFile={handlePickModelFile}
          onRetryLoad={() => setReloadNonce((n) => n + 1)}
        />

        <ScrollSections
          onFocusCamera={handleSelectCameraPreset}
          onScrollToTop={() => scrollToSection('section-hero')}
          onPickModelFile={handlePickModelFile}
        />
      </main>

      {/* Collapsible bottom 3D studio controls dock */}
      <StudioDock
        visible={showDock}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
        activeSection={activeSection}
        lightingPreset={lightingPreset}
        onLightingChange={setLightingPreset}
        autoRotateEnabled={autoRotateEnabled}
        onToggleAutoRotate={() => setAutoRotateEnabled((prev) => !prev)}
        onSelectCameraPreset={handleSelectCameraPreset}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onPickModelFile={handlePickModelFile}
        modelState={modelState}
      />
    </div>
  );
}
