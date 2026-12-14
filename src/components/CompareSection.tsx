import React, { useState } from 'react';
import { ZoomIn, ArrowLeftRight } from 'lucide-react';
import { BikeGeneration, BikeModel } from '../data/bikes';
import { BodyColor, ClearFinishMode, RIM_COLORS, RimColor } from '../data/colors';
import { useRenderedBike } from '../hooks/useRenderedBike';

interface CompareSectionProps {
  bike: BikeModel;
  generation: BikeGeneration;
  bodyColor: BodyColor;
  bodyFinish: ClearFinishMode;
  onSelectColor: (color: RimColor) => void;
}

const CompareCard: React.FC<{
  label: string;
  bike: BikeModel;
  generation: BikeGeneration;
  bodyColor: BodyColor;
  bodyFinish: ClearFinishMode;
  color: RimColor;
  zoomWheel: boolean;
  onChangeColorId: (id: string) => void;
  onOpenInStudio: (color: RimColor) => void;
}> = ({
  label,
  bike,
  generation,
  bodyColor,
  bodyFinish,
  color,
  zoomWheel,
  onChangeColorId,
  onOpenInStudio,
}) => {
  const { src } = useRenderedBike(
    generation,
    color,
    color.defaultFinish,
    bodyColor,
    bodyFinish
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2.5 border-b border-[var(--hairline)] px-4 py-3 sm:gap-4 sm:px-5">
        <div className="flex shrink-0 items-center gap-2">
          <span
            className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/15"
            style={{ background: color.swatchGradient }}
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-[var(--ink-muted)] whitespace-nowrap">
            {label}
          </span>
        </div>
        <select
          aria-label={`Pilih warna velg untuk ${label}`}
          value={color.id}
          onChange={(e) => onChangeColorId(e.target.value)}
          className="h-10 min-w-0 flex-1 max-w-[220px] rounded-lg border border-[var(--hairline)] bg-[var(--bg-raised)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 focus:border-[var(--ink-primary)] focus:bg-[var(--bg-surface)] focus:outline-none sm:h-9 sm:max-w-[240px]"
        >
          {RIM_COLORS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="relative aspect-[3/2] w-full overflow-hidden bg-white">
        <img
          src={src}
          alt={`Perbandingan ${bike.name} ${generation.years} velg ${color.name}`}
          referrerPolicy="no-referrer"
          style={
            zoomWheel
              ? {
                  transform: 'scale(2.15)',
                  transformOrigin: generation.visual.zoomFrontOrigin,
                }
              : { transform: 'scale(1.015)', transformOrigin: '50% 50%' }
          }
          className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-atelier)]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 border-t border-[var(--hairline)] p-5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-medium text-[var(--ink-primary)]">{color.name}</h3>
            <span className="text-xs text-[var(--ink-muted)] whitespace-nowrap">
              {color.finishLabel}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {color.characterOnBlack}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--hairline)] pt-4 text-xs">
          <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
            {color.estimatedCost}
          </span>
          <button
            type="button"
            onClick={() => onOpenInStudio(color)}
            className="font-medium text-[var(--ink-primary)] underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors duration-150 hover:decoration-[var(--ink-primary)] whitespace-nowrap"
          >
            Buka di Simulasi Utama
          </button>
        </div>
      </div>
    </div>
  );
};

export const CompareSection: React.FC<CompareSectionProps> = ({
  bike,
  generation,
  bodyColor,
  bodyFinish,
  onSelectColor,
}) => {
  const [leftId, setLeftId] = useState<string>('metallic-silver');
  const [rightId, setRightId] = useState<string>('gold-marchesini');
  const [zoomWheel, setZoomWheel] = useState<boolean>(false);

  const leftColor = RIM_COLORS.find((c) => c.id === leftId) ?? RIM_COLORS[0];
  const rightColor = RIM_COLORS.find((c) => c.id === rightId) ?? RIM_COLORS[5];

  const handleSwap = () => {
    setLeftId(rightColor.id);
    setRightId(leftColor.id);
  };

  const handleOpenInStudio = (color: RimColor) => {
    onSelectColor(color);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section id="bandingkan" className="scroll-mt-20 border-t border-[var(--hairline)] py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
              Perbandingan · {bike.shortName} ({generation.years}) · Body {bodyColor.shortName}
            </p>
            <h2 className="mt-2 text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl [text-wrap:balance]">
              Adu dua warna velg secara langsung
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Bandingkan dua karakter cat velg dengan warna body{' '}
              <span className="font-medium text-[var(--ink-primary)]">{bodyColor.name}</span>{' '}
              pada{' '}
              <span className="font-medium text-[var(--ink-primary)] tabular-nums">
                {generation.label} ({generation.years})
              </span>
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto shrink-0">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)] whitespace-nowrap shrink-0 sm:h-10 sm:flex-initial sm:px-4"
            >
              <ArrowLeftRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              Tukar Posisi
            </button>
            <button
              type="button"
              onClick={() => setZoomWheel((z) => !z)}
              aria-pressed={zoomWheel}
              className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 sm:h-10 sm:flex-initial sm:px-4 ${
                zoomWheel
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[#FDFCFA]'
                  : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <ZoomIn className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
              {zoomWheel ? 'Motor Penuh' : 'Zoom Velg'}
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CompareCard
            label="Pilihan A"
            bike={bike}
            generation={generation}
            bodyColor={bodyColor}
            bodyFinish={bodyFinish}
            color={leftColor}
            zoomWheel={zoomWheel}
            onChangeColorId={setLeftId}
            onOpenInStudio={handleOpenInStudio}
          />
          <CompareCard
            label="Pilihan B"
            bike={bike}
            generation={generation}
            bodyColor={bodyColor}
            bodyFinish={bodyFinish}
            color={rightColor}
            zoomWheel={zoomWheel}
            onChangeColorId={setRightId}
            onOpenInStudio={handleOpenInStudio}
          />
        </div>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--bg-raised)]/55 text-xs text-[var(--ink-muted)]">
                <th className="w-1/4 px-5 py-3 font-medium">Aspek Spesifikasi</th>
                <th className="w-[37.5%] px-5 py-3 font-medium text-[var(--ink-primary)]">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                      style={{ background: leftColor.swatchGradient }}
                      aria-hidden="true"
                    />
                    {leftColor.name}
                  </span>
                </th>
                <th className="w-[37.5%] px-5 py-3 font-medium text-[var(--ink-primary)]">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                      style={{ background: rightColor.swatchGradient }}
                      aria-hidden="true"
                    />
                    {rightColor.name}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] text-xs sm:text-sm">
              <tr>
                <td className="px-5 py-3 text-[var(--ink-muted)]">Kontras Visual</td>
                <td className="px-5 py-3 font-medium text-[var(--ink-primary)]">
                  {leftColor.contrastLevel}
                </td>
                <td className="px-5 py-3 font-medium text-[var(--ink-primary)]">
                  {rightColor.contrastLevel}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-[var(--ink-muted)]">Ketahanan Debu Rem</td>
                <td className="px-5 py-3 text-[var(--ink-secondary)]">
                  {leftColor.brakeDustResistance}
                </td>
                <td className="px-5 py-3 text-[var(--ink-secondary)]">
                  {rightColor.brakeDustResistance}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-[var(--ink-muted)]">Rekomendasi Clear Coat</td>
                <td className="px-5 py-3 text-[var(--ink-secondary)]">{leftColor.clearCoat}</td>
                <td className="px-5 py-3 text-[var(--ink-secondary)]">{rightColor.clearCoat}</td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-[var(--ink-muted)]">Gaya Modifikasi</td>
                <td className="px-5 py-3 text-[var(--ink-secondary)]">{leftColor.matchingStyle}</td>
                <td className="px-5 py-3 text-[var(--ink-secondary)]">{rightColor.matchingStyle}</td>
              </tr>
              <tr>
                <td className="px-5 py-3 text-[var(--ink-muted)]">Estimasi Repaint 2 Velg</td>
                <td className="px-5 py-3 font-mono tabular-nums font-medium text-[var(--ink-primary)]">
                  {leftColor.estimatedCost}
                </td>
                <td className="px-5 py-3 font-mono tabular-nums font-medium text-[var(--ink-primary)]">
                  {rightColor.estimatedCost}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
