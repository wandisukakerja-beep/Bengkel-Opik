import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  SlidersHorizontal,
  ZoomIn,
  Eye,
  RotateCcw,
  Maximize2,
  Download,
  X,
} from 'lucide-react';
import { BikeGeneration, BikeModel } from '../data/bikes';
import {
  BODY_COLORS,
  BodyColor,
  ClearFinishMode,
  RIM_COLORS,
  RimColor,
} from '../data/colors';
import { useRenderedBike } from '../hooks/useRenderedBike';
import { downloadSimulationHD } from '../utils/rimRenderer';

export type ViewerMode = 'single' | 'split' | 'zoom-front' | 'zoom-rear';

interface StudioViewerProps {
  bike: BikeModel;
  generation: BikeGeneration;
  activeRimColor: RimColor;
  rimFinish: ClearFinishMode;
  activeBodyColor: BodyColor;
  bodyFinish: ClearFinishMode;
  mode: ViewerMode;
  onModeChange: (mode: ViewerMode) => void;
}

const BLACK_OEM_RIM =
  RIM_COLORS.find((c) => c.id === 'black-oem') ?? RIM_COLORS[RIM_COLORS.length - 1];
const ORIGINAL_BODY = BODY_COLORS[0];

export const StudioViewer: React.FC<StudioViewerProps> = ({
  bike,
  generation,
  activeRimColor,
  rimFinish,
  activeBodyColor,
  bodyFinish,
  mode,
  onModeChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [splitPos, setSplitPos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const { src: afterSrc, isRendering } = useRenderedBike(
    generation,
    activeRimColor,
    rimFinish,
    activeBodyColor,
    bodyFinish
  );
  const { src: beforeSrc } = useRenderedBike(
    generation,
    BLACK_OEM_RIM,
    'satin',
    ORIGINAL_BODY,
    'gloss'
  );

  const rimFinishLabel =
    rimFinish === 'gloss'
      ? 'Gloss 2K'
      : rimFinish === 'satin'
      ? 'Semi-Gloss'
      : 'Satin Doff';

  const bikeFullLabel = `${bike.name} · ${generation.label} (${generation.years})`;

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'split') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || mode !== 'split') return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDragging(false);
  };

  const getZoomTransform = () => {
    if (mode === 'zoom-front') {
      return {
        transform: 'scale(2.15)',
        transformOrigin: generation.visual.zoomFrontOrigin,
      };
    }
    if (mode === 'zoom-rear') {
      return {
        transform: 'scale(2.35)',
        transformOrigin: generation.visual.zoomRearOrigin,
      };
    }
    return {
      transform: 'scale(1.015)',
      transformOrigin: '50% 50%',
    };
  };

  const zoomStyle = getZoomTransform();

  const handleDownload = () => {
    downloadSimulationHD(
      afterSrc,
      `${bike.shortName} (${generation.years})`,
      activeBodyColor.shortName,
      activeRimColor.name,
      rimFinishLabel,
      generation.visual
    );
  };

  const renderFallback = (label: string) => (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-raised)] text-[var(--ink-muted)]">
      <div className="h-10 w-10 rounded-full border-2 border-[var(--hairline-strong)]" />
      <p className="mt-3 text-sm font-medium text-[var(--ink-secondary)]">{label}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Studio Viewport */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-[var(--hairline)] bg-white select-none shadow-[var(--shadow-card)] ${
          mode === 'split' ? 'cursor-ew-resize touch-none' : ''
        }`}
      >
        {/* Base Layer: Active Customized Bike */}
        {imgError[afterSrc] ? (
          renderFallback(`${bike.name} · ${activeRimColor.name}`)
        ) : (
          <img
            src={afterSrc}
            alt={`${bikeFullLabel} body ${activeBodyColor.name} dengan velg ${activeRimColor.name}`}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgError((prev) => ({ ...prev, [afterSrc]: true }))}
            style={zoomStyle}
            className={`h-full w-full object-cover transition-[transform,opacity] duration-300 ease-[var(--ease-atelier)] will-change-transform ${
              isRendering ? 'opacity-85' : 'opacity-100'
            }`}
          />
        )}

        {/* Split Overlay Layer: Before (Standar Ori) */}
        {mode === 'split' && (
          <>
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
            >
              {imgError[beforeSrc] ? (
                renderFallback(`${bike.name} Standar`)
              ) : (
                <img
                  src={beforeSrc}
                  alt={`${bikeFullLabel} warna standar`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() =>
                    setImgError((prev) => ({ ...prev, [beforeSrc]: true }))
                  }
                  style={{ transform: 'scale(1.015)', transformOrigin: '50% 50%' }}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div
              className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[var(--ink-primary)]/80"
              style={{ left: `${splitPos}%` }}
            >
              <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-float)]">
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </div>
            </div>

            <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 max-w-[42%] truncate rounded-lg bg-[var(--ink-primary)]/90 px-2 py-1 text-[10px] font-medium text-[#FDFCFA] sm:top-4 sm:left-4 sm:max-w-none sm:px-2.5 sm:text-xs">
              Before · Standar Ori
            </div>
            <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 max-w-[46%] truncate rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)]/95 px-2 py-1 text-[10px] font-medium text-[var(--ink-primary)] sm:top-4 sm:right-4 sm:max-w-none sm:px-2.5 sm:text-xs">
              After · {activeBodyColor.shortName} · {activeRimColor.shortName}
            </div>
          </>
        )}

        {/* HD Lightbox & Download Buttons */}
        <div
          className={`absolute right-2.5 z-20 flex items-center gap-1.5 sm:right-4 sm:gap-2 ${
            mode === 'split' ? 'bottom-2.5 sm:bottom-4' : 'top-2.5 sm:top-4'
          }`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Perbesar tampilan Super HD"
            title="Perbesar Layar Penuh HD"
            className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)]/95 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:bg-[var(--ink-primary)] hover:text-[#FDFCFA] whitespace-nowrap sm:w-auto sm:px-3"
          >
            <Maximize2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            <span className="hidden sm:inline">Layar Penuh</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Unduh gambar simulasi HD"
            title="Unduh Gambar HD"
            className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)]/95 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:bg-[var(--ink-primary)] hover:text-[#FDFCFA] whitespace-nowrap sm:w-auto sm:px-3"
          >
            <Download className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            <span className="hidden sm:inline">Unduh HD</span>
          </button>
        </div>

        {/* Bottom Caption */}
        {mode !== 'split' && (
          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-[11px] text-[var(--ink-secondary)] sm:right-auto sm:bottom-4 sm:left-4 sm:text-xs">
            <span className="font-medium text-[var(--ink-primary)] tabular-nums">
              {bike.shortName} ({generation.years})
            </span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                style={{ background: activeBodyColor.swatchGradient }}
                aria-hidden="true"
              />
              Body {activeBodyColor.shortName}
            </span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                style={{ background: activeRimColor.swatchGradient }}
                aria-hidden="true"
              />
              Velg {activeRimColor.shortName}
            </span>
          </div>
        )}
      </div>

      {/* Studio Mode Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Mode tampilan simulasi"
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-[var(--hairline)] bg-[var(--bg-raised)] p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:items-center"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'single'}
            onClick={() => onModeChange('single')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] sm:h-9 ${
              mode === 'single'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] ring-1 ring-[var(--hairline)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Eye
              className={`h-4 w-4 ${mode === 'single' ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'}`}
              strokeWidth={1.7}
              aria-hidden="true"
            />
            Penuh
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'split'}
            onClick={() => onModeChange('split')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] sm:h-9 ${
              mode === 'split'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] ring-1 ring-[var(--hairline)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <SlidersHorizontal
              className={`h-4 w-4 ${mode === 'split' ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'}`}
              strokeWidth={1.7}
              aria-hidden="true"
            />
            Before / After
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'zoom-front'}
            onClick={() => onModeChange('zoom-front')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] sm:h-9 ${
              mode === 'zoom-front'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] ring-1 ring-[var(--hairline)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <ZoomIn
              className={`h-4 w-4 ${mode === 'zoom-front' ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'}`}
              strokeWidth={1.7}
              aria-hidden="true"
            />
            Zoom Depan
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'zoom-rear'}
            onClick={() => onModeChange('zoom-rear')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] sm:h-9 ${
              mode === 'zoom-rear'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)] ring-1 ring-[var(--hairline)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <ZoomIn
              className={`h-4 w-4 ${mode === 'zoom-rear' ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'}`}
              strokeWidth={1.7}
              aria-hidden="true"
            />
            Zoom Belakang
          </button>
        </div>

        {mode === 'split' ? (
          <div className="flex items-center gap-3 text-xs text-[var(--ink-secondary)]">
            <span className="shrink-0 text-[var(--ink-muted)]">Geser</span>
            <input
              type="range"
              min={5}
              max={95}
              value={Math.round(splitPos)}
              aria-label="Posisi pemisah Before dan After"
              onChange={(e) => setSplitPos(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[var(--accent)] sm:w-28 sm:flex-initial"
            />
            <span className="w-9 text-right font-mono tabular-nums text-[var(--ink-muted)]">
              {Math.round(splitPos)}%
            </span>
          </div>
        ) : mode !== 'single' ? (
          <button
            type="button"
            onClick={() => onModeChange('single')}
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Reset Zoom
          </button>
        ) : (
          <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
            {generation.label} ({generation.years}) · {generation.rimSize}
          </p>
        )}
      </div>

      {/* Fullscreen Super HD Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1917]/80 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Tampilan Super HD Layar Penuh"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-6xl overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--hairline)] px-6 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--ink-primary)] tabular-nums">
                  {bikeFullLabel} · Body {activeBodyColor.name} · Velg {activeRimColor.name}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  BACKYARD GARAGE by Taufiq · #BACKGROUNDPINKWORKS · Made in Indonesia
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 text-xs font-medium text-[#FDFCFA] transition-colors duration-150 hover:bg-[#2C2A27] whitespace-nowrap"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Unduh PNG HD
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Tutup layar penuh"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="aspect-[3/2] max-h-[75dvh] w-full overflow-hidden bg-white">
              <img
                src={afterSrc}
                alt={`Preview HD ${bikeFullLabel}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
