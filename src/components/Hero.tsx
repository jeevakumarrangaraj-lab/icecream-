import { ArrowDown, RefreshCw, Upload } from 'lucide-react';
import type { ModelStateSnapshot } from './ProductScene';

export interface HeroProps {
  modelState: ModelStateSnapshot;
  onExplore: () => void;
  onPickModelFile: () => void;
  onRetryLoad: () => void;
}

export function Hero({
  modelState,
  onExplore,
  onPickModelFile,
  onRetryLoad,
}: HeroProps) {
  const showMissingNotice =
    modelState.status === 'missing' || modelState.status === 'error';

  return (
    <section
      id="section-hero"
      className="relative z-10 min-h-screen w-full pointer-events-none flex flex-col justify-between px-5 sm:px-8 lg:px-12 pt-[100px] sm:pt-[108px] pb-24 sm:pb-32"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between">
        {/* Left-anchored editorial hero copy so the central/right 3D stage breathes */}
        <div className="max-w-lg lg:max-w-[540px] pt-4 sm:pt-10 lg:pt-14 pointer-events-auto">
          <p className="text-xs font-medium tracking-[0.14em] text-[#8F5C2D]">
            Artisanal Creamery · Small Batch Study
          </p>

          <h1
            className="font-display text-balance mt-4 font-normal text-[#2B1B14] leading-[0.98] tracking-[-0.02em]"
            style={{ fontSize: 'clamp(2.9rem, 5.4vw, 5rem)' }}
          >
            A Little Scoop of Happiness.
          </h1>

          <p className="mt-6 max-w-md text-[15px] sm:text-base leading-[1.68] text-[#5B4438]">
            Every scoop tells a story. Discover the art of perfectly crafted ice cream.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex items-center justify-center bg-[#2B1B14] px-7 py-3.5 text-xs font-medium tracking-[0.08em] uppercase text-[#FBF7F0] hover:bg-[#432D22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore the Experience
            </button>

            <span className="text-xs text-[#6B5347] whitespace-nowrap">
              Drag stage to rotate
            </span>
          </div>
        </div>

        {/* Bottom row: Honest missing-asset notice OR quiet scroll cue */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-12">
          {showMissingNotice ? (
            <div
              role="status"
              data-testid="missing-model-notice"
              className="pointer-events-auto max-w-md border border-[#2B1B14]/14 px-5 py-4"
              style={{ backgroundColor: 'rgba(251, 247, 240, 0.94)' }}
            >
              <p className="text-xs font-semibold tracking-[0.04em] text-[#2B1B14]">
                {modelState.status === 'missing'
                  ? 'Awaiting Blender model: ice_cream_product.glb'
                  : 'Unable to load ice_cream_product.glb'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6B5347]">
                {modelState.status === 'missing'
                  ? 'Place your Draco-compressed export in public/models/ice_cream_product.glb, or select the file below to inspect it directly on the studio plinth.'
                  : modelState.errorMessage || 'Check the GLB file encoding and try again.'}
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onPickModelFile}
                  className="inline-flex items-center gap-2 bg-[#B57A42] px-4 py-2 text-xs font-medium text-[#FBF7F0] hover:bg-[#8F5C2D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload size={14} strokeWidth={1.7} />
                  <span>Load GLB File</span>
                </button>
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="inline-flex items-center gap-1.5 border border-[#2B1B14]/20 px-4 py-2 text-xs font-medium text-[#2B1B14] hover:border-[#2B1B14]/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw size={13} strokeWidth={1.7} />
                  <span>Retry Path</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto text-xs text-[#6B5347]">
              <span>{modelState.sourceLabel?.split('/').pop()}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="tabular-nums">
                {modelState.partReport?.matched.length ?? 0}/8 objects matched
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onExplore}
            aria-label="Scroll to story section"
            className="pointer-events-auto hidden sm:inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-[#432D22] hover:text-[#2B1B14] transition-colors cursor-pointer"
          >
            <span>Scroll</span>
            <ArrowDown size={14} strokeWidth={1.5} className="scroll-drift" />
          </button>
        </div>
      </div>
    </section>
  );
}
