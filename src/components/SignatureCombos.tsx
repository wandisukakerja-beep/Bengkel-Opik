import React, { useState } from 'react';
import { ArrowUpRight, Check, Shuffle } from 'lucide-react';
import { BikeGeneration, BikeModel } from '../data/bikes';
import {
  BODY_COLORS,
  BodyColor,
  ClearFinishMode,
  RIM_COLORS,
  RimColor,
} from '../data/colors';
import { useRenderedBike } from '../hooks/useRenderedBike';

export type ComboStyleTag = 'Semua' | 'Harian Clean' | 'Sporty' | 'Klasik';

export interface SignatureComboPreset {
  id: string;
  name: string;
  style: Exclude<ComboStyleTag, 'Semua'>;
  bodyColorId: string;
  bodyFinish: ClearFinishMode;
  rimColorId: string;
  rimFinish: ClearFinishMode;
  description: string;
}

export const SIGNATURE_COMBOS: SignatureComboPreset[] = [
  {
    id: 'oem-euro-silver',
    name: 'OEM+ Euro Silver',
    style: 'Harian Clean',
    bodyColorId: 'body-black-oem',
    bodyFinish: 'gloss',
    rimColorId: 'metallic-silver',
    rimFinish: 'gloss',
    description:
      'Kaki-kaki silver bersih ala skutik Eropa di atas body hitam gloss. Rapi, timeless, dan aman untuk harian.',
  },
  {
    id: 'sunmori-proper-gold',
    name: 'Sunmori Proper Gold',
    style: 'Sporty',
    bodyColorId: 'body-nardo-grey',
    bodyFinish: 'gloss',
    rimColorId: 'gold-marchesini',
    rimFinish: 'gloss',
    description:
      'Body Nardo Grey kalem dipadu velg Racing Gold Marchesini yang langsung mengangkat aura kaki-kaki.',
  },
  {
    id: 'stealth-dark-bronze',
    name: 'Stealth Dark Bronze',
    style: 'Sporty',
    bodyColorId: 'body-matte-black',
    bodyFinish: 'doff',
    rimColorId: 'bronze-matte',
    rimFinish: 'doff',
    description:
      'Kombinasi serba doff maskulin dengan velg Bronze Volk Rays. Samar terhadap debu rem dan berwibawa.',
  },
  {
    id: 'showbike-candy-red',
    name: 'Showbike Candy Red',
    style: 'Sporty',
    bodyColorId: 'body-pearl-white',
    bodyFinish: 'gloss',
    rimColorId: 'candy-red',
    rimFinish: 'gloss',
    description:
      'Putih mutiara bersih bertemu velg Candy Red anodize untuk kontras maksimal ala motor kontes.',
  },
  {
    id: 'classic-heritage-cream',
    name: 'Classic Heritage Cream',
    style: 'Klasik',
    bodyColorId: 'body-cream-classic',
    bodyFinish: 'gloss',
    rimColorId: 'champagne-gold',
    rimFinish: 'satin',
    description:
      'Tone hangat cream retro berpadu champagne gold semi-gloss yang elegan dan tidak lekang tren.',
  },
  {
    id: 'midnight-jdm-titanium',
    name: 'Midnight JDM Track',
    style: 'Harian Clean',
    bodyColorId: 'body-midnight-blue',
    bodyFinish: 'satin',
    rimColorId: 'gunmetal-silver',
    rimFinish: 'gloss',
    description:
      'Biru navy gelap dengan kaki-kaki titanium gunmetal yang dewasa, presisi, dan sporty.',
  },
];

const COMBO_FILTERS: ComboStyleTag[] = ['Semua', 'Harian Clean', 'Sporty', 'Klasik'];

const finishLabel = (m: ClearFinishMode) =>
  m === 'gloss' ? 'Gloss 2K' : m === 'satin' ? 'Semi-Gloss' : 'Satin Doff';

interface SignatureCombosProps {
  bike: BikeModel;
  generation: BikeGeneration;
  activeBodyColorId: string;
  activeRimColorId: string;
  onApplyCombo: (
    bodyColor: BodyColor,
    bodyFinish: ClearFinishMode,
    rimColor: RimColor,
    rimFinish: ClearFinishMode
  ) => void;
  onRandomize: () => void;
}

const ComboCard: React.FC<{
  preset: SignatureComboPreset;
  bike: BikeModel;
  generation: BikeGeneration;
  bodyColor: BodyColor;
  rimColor: RimColor;
  isActive: boolean;
  onApply: () => void;
}> = ({ preset, bike, generation, bodyColor, rimColor, isActive, onApply }) => {
  const { src } = useRenderedBike(
    generation,
    rimColor,
    preset.rimFinish,
    bodyColor,
    preset.bodyFinish
  );

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface)] transition-[border-color,transform] duration-200 ease-[var(--ease-atelier)] ${
        isActive
          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
          : 'border-[var(--hairline)] hover:-translate-y-0.5 hover:border-[var(--hairline-strong)]'
      }`}
    >
      <button
        type="button"
        onClick={onApply}
        className="relative aspect-[3/2] w-full overflow-hidden bg-white text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--ink-primary)]"
      >
        <img
          src={src}
          alt={`Racikan ${preset.name} untuk ${bike.name} ${generation.years}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          style={{ transform: 'scale(1.015)' }}
          className="h-full w-full object-cover"
        />
      </button>

      <div className="flex flex-1 flex-col justify-between gap-4 border-t border-[var(--hairline)] p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span className="truncate">
              {preset.style} · {finishLabel(preset.bodyFinish)} / {finishLabel(preset.rimFinish)}
            </span>
            <div className="flex shrink-0 items-center" aria-hidden="true">
              <span
                className="h-4 w-4 rounded-full ring-2 ring-[var(--bg-surface)]"
                style={{ background: bodyColor.swatchGradient }}
                title={`Body: ${bodyColor.name}`}
              />
              <span
                className="-ml-1.5 h-4 w-4 rounded-full ring-2 ring-[var(--bg-surface)]"
                style={{ background: rimColor.swatchGradient }}
                title={`Velg: ${rimColor.name}`}
              />
            </div>
          </div>

          <h3 className="mt-2 font-display text-base font-medium text-[var(--ink-primary)]">
            {preset.name}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {preset.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
          <div className="min-w-0 text-xs text-[var(--ink-secondary)]">
            <p className="truncate font-medium text-[var(--ink-primary)]">
              {bodyColor.shortName} + {rimColor.shortName}
            </p>
            <p className="truncate text-[11px] text-[var(--ink-muted)]">
              Body &amp; Velg
            </p>
          </div>

          <button
            type="button"
            onClick={onApply}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
              isActive
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-raised)] text-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[#FDFCFA]'
            }`}
          >
            {isActive ? (
              <>
                <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Aktif
              </>
            ) : (
              <>
                Pakai
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

export const SignatureCombos: React.FC<SignatureCombosProps> = ({
  bike,
  generation,
  activeBodyColorId,
  activeRimColorId,
  onApplyCombo,
  onRandomize,
}) => {
  const [styleFilter, setStyleFilter] = useState<ComboStyleTag>('Semua');

  const visibleCombos =
    styleFilter === 'Semua'
      ? SIGNATURE_COMBOS
      : SIGNATURE_COMBOS.filter((c) => c.style === styleFilter);

  return (
    <section
      id="racikan"
      className="scroll-mt-20 border-t border-[var(--hairline)] bg-[var(--bg-surface)] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
              Racikan Signature · {bike.shortName} ({generation.years})
            </p>
            <h2 className="mt-2 text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl [text-wrap:balance]">
              Inspirasi kombinasi body &amp; velg siap pakai
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Pilih paket racikan warna favorit bengkel untuk langsung diterapkan pada{' '}
              <span className="font-medium text-[var(--ink-primary)]">{generation.label}</span>,
              lalu sempurnakan kembali pernis atau warnanya di studio utama.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Filter gaya racikan"
              className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[var(--bg-raised)] p-1"
            >
              {COMBO_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={styleFilter === tag}
                  onClick={() => setStyleFilter(tag)}
                  className={`h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    styleFilter === tag
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-card)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRandomize}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-page)] px-4 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-raised)] whitespace-nowrap shrink-0 sm:h-[46px]"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} aria-hidden="true" />
              Acak Kombinasi
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleCombos.map((preset) => {
            const bodyColor =
              BODY_COLORS.find((c) => c.id === preset.bodyColorId) ?? BODY_COLORS[0];
            const rimColor =
              RIM_COLORS.find((c) => c.id === preset.rimColorId) ?? RIM_COLORS[0];
            const isActive =
              activeBodyColorId === bodyColor.id && activeRimColorId === rimColor.id;

            return (
              <ComboCard
                key={`${generation.id}-${preset.id}`}
                preset={preset}
                bike={bike}
                generation={generation}
                bodyColor={bodyColor}
                rimColor={rimColor}
                isActive={isActive}
                onApply={() => {
                  onApplyCombo(bodyColor, preset.bodyFinish, rimColor, preset.rimFinish);
                  document
                    .getElementById('simulasi')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};
