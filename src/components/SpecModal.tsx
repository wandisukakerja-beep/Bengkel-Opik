import React, { useState } from 'react';
import { X, Copy, Check, Trash2, ShoppingBag } from 'lucide-react';
import { BACKYARD_LOGO_SRC, BikeGeneration, BikeModel } from '../data/bikes';
import { BodyColor, ClearFinishMode, RimColor } from '../data/colors';

export interface SavedBuild {
  id: string;
  bike: BikeModel;
  generation: BikeGeneration;
  rimColor: RimColor;
  rimFinish: ClearFinishMode;
  bodyColor: BodyColor;
  bodyFinish: ClearFinishMode;
}

interface SpecModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBuild: SavedBuild;
  savedBuilds: SavedBuild[];
  onRemoveBuild: (id: string) => void;
  onLoadBuild: (build: SavedBuild) => void;
  onProceedToOrder: (build: SavedBuild) => void;
}

export const SpecModal: React.FC<SpecModalProps> = ({
  isOpen,
  onClose,
  currentBuild,
  savedBuilds,
  onRemoveBuild,
  onLoadBuild,
  onProceedToOrder,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const listToExport = savedBuilds.length > 0 ? savedBuilds : [currentBuild];

  const finishName = (m: ClearFinishMode) =>
    m === 'gloss' ? 'Gloss 2K' : m === 'satin' ? 'Semi-Gloss' : 'Satin Doff';

  const generateWorkshopNote = () => {
    const lines = [
      'BACKYARD GARAGE by Taufiq',
      '#BACKGROUNDPINKWORKS · MADE IN INDONESIA',
      'Rencana Repaint Body & Velg Motor',
      '--------------------------------------------------',
      ...listToExport.map(
        (b, idx) =>
          `${idx + 1}. ${b.bike.name} — ${b.generation.label} (${b.generation.years}, ${b.generation.rimSize})\n   - Body: ${b.bodyColor.name} (${finishName(b.bodyFinish)}) | Ref: ${b.bodyColor.codeRef}\n   - Velg: ${b.rimColor.name} (${finishName(b.rimFinish)}) | Ref: ${b.rimColor.colorCodeRef}\n   - Primer Velg: ${b.rimColor.primerBase}\n   - Pernis: ${b.rimColor.clearCoat}\n   - Estimasi Velg: ${b.rimColor.estimatedCost}${b.bodyColor.isOriginal ? '' : ` | Estimasi Body: ${b.bodyColor.estimatedCost}`}`
      ),
      '--------------------------------------------------',
    ];
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generateWorkshopNote());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1917]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spec-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--hairline)] bg-white">
              <img
                src={BACKYARD_LOGO_SRC}
                alt="Logo Backyard Garage"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.14] rounded-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 id="spec-modal-title" className="truncate text-sm font-medium text-[var(--ink-primary)] sm:text-base">
                Catatan Tersimpan · BACKYARD GARAGE
              </h3>
              <p className="truncate font-mono text-xs text-[var(--ink-muted)]">
                by Taufiq · #BACKGROUNDPINKWORKS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          <div className="divide-y divide-[var(--hairline)] rounded-xl border border-[var(--hairline)] bg-[var(--bg-page)]">
            {listToExport.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 p-4"
              >
                <div className="relative flex h-10 w-14 shrink-0 items-center">
                  <span
                    className="h-9 w-9 rounded-full ring-2 ring-[var(--bg-surface)]"
                    style={{ background: item.bodyColor.swatchGradient }}
                    title={`Body: ${item.bodyColor.name}`}
                    aria-hidden="true"
                  />
                  <span
                    className="-ml-3 h-9 w-9 rounded-full ring-2 ring-[var(--bg-surface)]"
                    style={{ background: item.rimColor.swatchGradient }}
                    title={`Velg: ${item.rimColor.name}`}
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadBuild(item);
                        onClose();
                      }}
                      className="truncate text-left text-sm font-medium text-[var(--ink-primary)] tabular-nums hover:underline"
                    >
                      {item.bike.name} · {item.generation.years}
                    </button>
                    {savedBuilds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onRemoveBuild(item.id)}
                        aria-label={`Hapus ${item.bike.shortName} dari catatan`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {item.generation.label} · Body{' '}
                    <span className="font-medium text-[var(--ink-primary)]">
                      {item.bodyColor.shortName}
                    </span>{' '}
                    ({finishName(item.bodyFinish)}) · Velg{' '}
                    <span className="font-medium text-[var(--ink-primary)]">
                      {item.rimColor.shortName}
                    </span>{' '}
                    ({finishName(item.rimFinish)})
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    {item.generation.rimSize} · Velg{' '}
                    <span className="font-mono text-[var(--ink-secondary)]">
                      {item.rimColor.estimatedCost}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <label
              htmlFor="workshop-note-preview"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Teks ringkasan resep cat
            </label>
            <textarea
              id="workshop-note-preview"
              readOnly
              rows={8}
              value={generateWorkshopNote()}
              className="mt-2 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-page)] p-3 font-mono text-xs leading-relaxed text-[var(--ink-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[var(--hairline)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--hairline-strong)] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#16A34A]" strokeWidth={1.5} aria-hidden="true" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Salin Teks
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 flex-1 rounded-lg px-4 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] whitespace-nowrap sm:flex-initial"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToOrder(currentBuild);
              }}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] whitespace-nowrap sm:flex-initial"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Order Sekarang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
