export interface LoadingScreenProps {
  visible: boolean;
  progress: number;
  sourceLabel?: string | null;
}

export function LoadingScreen({ visible, progress, sourceLabel }: LoadingScreenProps) {
  if (!visible) return null;

  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F6EFE4] px-6 transition-opacity duration-500"
      role="status"
      aria-live="polite"
      aria-label="Loading 3D studio experience"
    >
      <div className="w-full max-w-sm text-center">
        <p className="font-display text-4xl tracking-[0.06em] text-[#2B1B14]">
          Scoop Studio
        </p>
        <p className="mt-3 text-sm text-[#6B5347]">
          Preparing studio lighting and geometry
        </p>

        <div className="relative mt-8 h-[1px] w-full overflow-hidden bg-[#2B1B14]/15">
          {clamped > 0 ? (
            <div
              className="h-full bg-[#B57A42] transition-transform duration-300 ease-out origin-left"
              style={{ transform: `scaleX(${Math.max(0.05, clamped / 100)})` }}
            />
          ) : (
            <div className="loading-sweep h-full w-1/2 bg-[#B57A42]" />
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#6B5347] tabular-nums">
          <span className="truncate max-w-[240px]">
            {sourceLabel ? sourceLabel.split('/').pop() : 'ice_cream_product.glb'}
          </span>
          <span>{clamped}%</span>
        </div>
      </div>
    </div>
  );
}
