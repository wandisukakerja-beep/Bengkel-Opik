import React, { useState } from 'react';
import { Bookmark, ArrowUpRight } from 'lucide-react';
import { BikeGeneration, BikeModel } from '../data/bikes';
import {
  BodyColor,
  COLOR_FAMILIES,
  ClearFinishMode,
  ColorFamily,
  RIM_COLORS,
  RimColor,
} from '../data/colors';
import { useRenderedBike } from '../hooks/useRenderedBike';

interface GalleryGridProps {
  bike: BikeModel;
  generation: BikeGeneration;
  bodyColor: BodyColor;
  bodyFinish: ClearFinishMode;
  activeColorId: string;
  savedBuildIds: string[];
  onSelectColor: (color: RimColor) => void;
  onToggleSaveColor: (color: RimColor) => void;
}

const GalleryColorCard: React.FC<{
  bike: BikeModel;
  generation: BikeGeneration;
  bodyColor: BodyColor;
  bodyFinish: ClearFinishMode;
  color: RimColor;
  isSelected: boolean;
  isSaved: boolean;
  onSelect: () => void;
  onToggleSave: () => void;
}> = ({
  bike,
  generation,
  bodyColor,
  bodyFinish,
  color,
  isSelected,
  isSaved,
  onSelect,
  onToggleSave,
}) => {
  const { src } = useRenderedBike(
    generation,
    color,
    color.defaultFinish,
    bodyColor,
    bodyFinish
  );

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface)] transition-[border-color,transform] duration-200 ease-[var(--ease-atelier)] ${
        isSelected
          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
          : 'border-[var(--hairline)] hover:-translate-y-0.5 hover:border-[var(--hairline-strong)]'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="relative aspect-[3/2] w-full overflow-hidden bg-white text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--ink-primary)]"
      >
        <img
          src={src}
          alt={`Simulasi ${bike.name} ${generation.years} body ${bodyColor.shortName} velg ${color.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          style={{ transform: 'scale(1.015)' }}
          className="h-full w-full object-cover"
        />
      </button>

      <div className="flex flex-1 flex-col justify-between gap-4 border-t border-[var(--hairline)] p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span>
              {color.family} · {color.finishLabel}
            </span>
            <span
              className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/15"
              style={{ background: color.swatchGradient }}
              aria-hidden="true"
            />
          </div>

          <h3 className="mt-2 text-base font-medium text-[var(--ink-primary)]">
            {color.name}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {color.summary}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
          <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
            {color.estimatedCost}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSave}
              aria-label={
                isSaved
                  ? `Hapus ${color.name} dari catatan`
                  : `Simpan ${color.name} ke catatan`
              }
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors duration-150 sm:h-9 sm:w-9 ${
                isSaved
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[#FDFCFA]'
                  : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onSelect}
              className="inline-flex h-10 items-center gap-1 rounded-lg bg-[var(--bg-raised)] px-3.5 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:bg-[var(--ink-primary)] hover:text-[#FDFCFA] whitespace-nowrap sm:h-9 sm:px-3"
            >
              Preview
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export const GalleryGrid: React.FC<GalleryGridProps> = ({
  bike,
  generation,
  bodyColor,
  bodyFinish,
  activeColorId,
  savedBuildIds,
  onSelectColor,
  onToggleSaveColor,
}) => {
  const [familyFilter, setFamilyFilter] = useState<'Semua' | ColorFamily>('Semua');

  const filteredColors =
    familyFilter === 'Semua'
      ? RIM_COLORS
      : RIM_COLORS.filter((c) => c.family === familyFilter);

  return (
    <section id="galeri" className="scroll-mt-20 border-t border-[var(--hairline)] py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
              Katalog Warna Velg · {generation.label} ({generation.years}) · Body {bodyColor.shortName}
            </p>
            <h2 className="mt-2 text-2xl font-medium text-[var(--ink-primary)] tabular-nums sm:text-3xl [text-wrap:balance]">
              Semua {RIM_COLORS.length} warna velg pada {bike.shortName}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Tersedia 5 varian Silver, Gold Marchesini, Bronze Doff, Candy Red, Racing Blue, Tosca Mint, hingga Nardo Grey. Klik kartu untuk langsung menguji kombinasi di studio utama.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter kategori warna galeri"
            className="no-scrollbar flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[var(--bg-raised)] p-1 sm:inline-flex sm:flex-wrap"
          >
            {COLOR_FAMILIES.map((family) => (
              <button
                key={family}
                type="button"
                role="tab"
                aria-selected={familyFilter === family}
                onClick={() => setFamilyFilter(family)}
                className={`h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  familyFilter === family
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {family}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredColors.map((color) => {
            const buildId = `${bike.id}:${generation.id}__R:${color.id}:${color.defaultFinish}__B:${bodyColor.id}:${bodyFinish}`;
            return (
              <GalleryColorCard
                key={`${generation.id}-${bodyColor.id}-${color.id}`}
                bike={bike}
                generation={generation}
                bodyColor={bodyColor}
                bodyFinish={bodyFinish}
                color={color}
                isSelected={activeColorId === color.id}
                isSaved={savedBuildIds.includes(buildId)}
                onSelect={() => {
                  onSelectColor(color);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onToggleSave={() => onToggleSaveColor(color)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};
