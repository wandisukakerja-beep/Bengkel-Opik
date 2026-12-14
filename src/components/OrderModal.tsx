import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  CheckCircle2,
  Camera,
  ArrowLeft,
  ShoppingBag,
  User,
  MapPin,
  FileText,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import {
  BACKYARD_LOGO_SRC,
  BIKE_MODELS,
  BikeGeneration,
  BikeModel,
  TAUFIQ_PHOTO_SRC,
} from '../data/bikes';
import {
  BODY_COLORS,
  BodyColor,
  ClearFinishMode,
  RIM_COLORS,
  RimColor,
} from '../data/colors';
import { useRenderedBike } from '../hooks/useRenderedBike';

export type OrderPackageType = 'velg' | 'body' | 'full';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBike: BikeModel;
  initialGeneration: BikeGeneration;
  initialBodyColor: BodyColor;
  initialBodyFinish: ClearFinishMode;
  initialRimColor: RimColor;
  initialRimFinish: ClearFinishMode;
}

const TAUFIQ_NAME = 'Taufiq Muhammad';
const TAUFIQ_PHONE_DISPLAY = '082117144939';
const TAUFIQ_WA_NUMBER = '6282117144939';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M16.004 3.2c-7.058 0-12.8 5.742-12.8 12.8 0 2.257.59 4.46 1.71 6.398L3.2 28.8l6.58-1.682a12.74 12.74 0 0 0 6.224 1.622h.006c7.057 0 12.796-5.742 12.796-12.8 0-3.42-1.333-6.635-3.752-9.052A12.716 12.716 0 0 0 16.004 3.2Zm0 23.38h-.005a10.57 10.57 0 0 1-5.39-1.477l-.386-.23-3.904 1 1.042-3.806-.252-.4a10.556 10.556 0 0 1-1.62-5.667c0-5.84 4.753-10.59 10.6-10.59 2.83 0 5.49 1.103 7.49 3.105a10.528 10.528 0 0 1 3.1 7.493c-.002 5.84-4.756 10.572-10.675 10.572Zm5.808-7.93c-.318-.16-1.884-.93-2.176-1.036-.292-.106-.504-.16-.716.16-.212.318-.822 1.036-1.008 1.248-.186.212-.372.238-.69.08-.318-.16-1.344-.495-2.56-1.578-.946-.844-1.585-1.886-1.77-2.205-.186-.318-.02-.49.14-.648.143-.142.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.053-.398-.027-.558-.08-.16-.716-1.726-.982-2.364-.258-.62-.52-.536-.716-.546-.185-.01-.398-.012-.61-.012-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654 0 1.566 1.14 3.078 1.3 3.29.16.212 2.245 3.428 5.438 4.806.76.328 1.352.524 1.814.67.762.243 1.456.208 2.004.126.612-.092 1.884-.77 2.15-1.514.265-.744.265-1.38.186-1.514-.08-.132-.292-.212-.61-.372Z" />
  </svg>
);

const finishLabelOf = (m: ClearFinishMode) =>
  m === 'gloss' ? 'Gloss 2K' : m === 'satin' ? 'Semi-Gloss' : 'Satin Doff';

function generateOrderCode(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BG-${mm}${dd}-${rand}`;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  initialBike,
  initialGeneration,
  initialBodyColor,
  initialBodyFinish,
  initialRimColor,
  initialRimFinish,
}) => {
  const [step, setStep] = useState<'form' | 'confirmed'>('form');
  const [orderCode, setOrderCode] = useState<string>(() => generateOrderCode());

  const [bikeId, setBikeId] = useState<string>(initialBike.id);
  const [genId, setGenId] = useState<string>(initialGeneration.id);
  const [pkg, setPkg] = useState<OrderPackageType>(
    initialBodyColor.isOriginal ? 'velg' : 'full'
  );
  const [bodyColorId, setBodyColorId] = useState<string>(initialBodyColor.id);
  const [bodyFinish, setBodyFinish] = useState<ClearFinishMode>(initialBodyFinish);
  const [rimColorId, setRimColorId] = useState<string>(initialRimColor.id);
  const [rimFinish, setRimFinish] = useState<ClearFinishMode>(initialRimFinish);

  const [customerName, setCustomerName] = useState<string>('');
  const [customerCity, setCustomerCity] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [nameError, setNameError] = useState<boolean>(false);
  const [copiedTemplate, setCopiedTemplate] = useState<boolean>(false);

  // Sync modal defaults whenever opened with latest studio selections
  useEffect(() => {
    if (isOpen) {
      setStep('form');
      setOrderCode(generateOrderCode());
      setBikeId(initialBike.id);
      setGenId(initialGeneration.id);
      setPkg(initialBodyColor.isOriginal ? 'velg' : 'full');
      setBodyColorId(initialBodyColor.id);
      setBodyFinish(initialBodyFinish);
      setRimColorId(initialRimColor.id);
      setRimFinish(initialRimFinish);
      setNameError(false);
    }
  }, [
    isOpen,
    initialBike,
    initialGeneration,
    initialBodyColor,
    initialBodyFinish,
    initialRimColor,
    initialRimFinish,
  ]);

  const selectedBike = useMemo(
    () => BIKE_MODELS.find((b) => b.id === bikeId) ?? initialBike,
    [bikeId, initialBike]
  );

  const selectedGen = useMemo(
    () =>
      selectedBike.generations.find((g) => g.id === genId) ??
      selectedBike.generations[0],
    [selectedBike, genId]
  );

  const selectedBodyColor = useMemo(() => {
    if (bodyColorId === initialBodyColor.id) return initialBodyColor;
    return BODY_COLORS.find((c) => c.id === bodyColorId) ?? BODY_COLORS[0];
  }, [bodyColorId, initialBodyColor]);

  const selectedRimColor = useMemo(() => {
    if (rimColorId === initialRimColor.id) return initialRimColor;
    return RIM_COLORS.find((c) => c.id === rimColorId) ?? RIM_COLORS[0];
  }, [rimColorId, initialRimColor]);

  // Visual preview matches selected package
  const previewBodyColor =
    pkg === 'velg' ? BODY_COLORS[0] : selectedBodyColor;
  const previewBodyFinish = pkg === 'velg' ? 'gloss' : bodyFinish;
  const previewRimColor =
    pkg === 'body'
      ? RIM_COLORS.find((r) => r.id === 'black-oem') ?? selectedRimColor
      : selectedRimColor;
  const previewRimFinish = pkg === 'body' ? 'satin' : rimFinish;

  const { src: previewSrc } = useRenderedBike(
    selectedGen,
    previewRimColor,
    previewRimFinish,
    previewBodyColor,
    previewBodyFinish
  );

  if (!isOpen) return null;

  const packageLabel =
    pkg === 'velg'
      ? 'Repaint Velg Saja (Depan + Belakang)'
      : pkg === 'body'
      ? 'Repaint Full Body Halus Saja'
      : 'Paket Full Body Halus + 2 Velg';

  const estimatedPriceLabel =
    pkg === 'velg'
      ? selectedRimColor.estimatedCost
      : pkg === 'body'
      ? selectedBodyColor.isOriginal
        ? 'Rp 850.000 – Rp 1.150.000'
        : selectedBodyColor.estimatedCost
      : 'Rp 1.150.000 – Rp 1.750.000 (Paket Hemat)';

  const handleBikeChange = (newBikeId: string) => {
    setBikeId(newBikeId);
    const nextBike = BIKE_MODELS.find((b) => b.id === newBikeId);
    if (nextBike && nextBike.generations.length > 0) {
      setGenId(nextBike.generations[0].id);
    }
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    setOrderCode(generateOrderCode());
    setStep('confirmed');
  };

  const buildWhatsAppMessage = () => {
    const lines = [
      `Halo Mas Taufiq, saya mau order repaint di *BACKYARD GARAGE* (#BACKGROUNDPINKWORKS).`,
      ``,
      `*DETAIL ORDER CHECKOUT*`,
      `• No. Order: *${orderCode}*`,
      `• Nama Pemesan: *${customerName.trim() || '-'}*`,
      ...(customerCity.trim() ? [`• Domisili: ${customerCity.trim()}`] : []),
      `• Jenis Motor: *${selectedBike.name}* (${selectedBike.category})`,
      `• Tahun / Generasi: *${selectedGen.label} (${selectedGen.years})*`,
      `• Ukuran Velg: ${selectedGen.rimSize}`,
      `• Paket Layanan: *${packageLabel}*`,
      ...(pkg !== 'velg'
        ? [
            `• Warna Body: *${selectedBodyColor.name}* — Finishing *${finishLabelOf(bodyFinish)}*`,
            `  (Ref. Cat Body: ${selectedBodyColor.codeRef})`,
          ]
        : []),
      ...(pkg !== 'body'
        ? [
            `• Warna Velg: *${selectedRimColor.name}* — Finishing *${finishLabelOf(rimFinish)}*`,
            `  (Ref. Cat Velg: ${selectedRimColor.colorCodeRef})`,
          ]
        : []),
      `• Estimasi Biaya: *${estimatedPriceLabel}*`,
      ...(notes.trim() ? [`• Catatan Tambahan: ${notes.trim()}`] : []),
      ``,
      `Saya juga sudah screenshot bukti order & hasil simulasinya. Mohon info jadwal pengerjaan ya Mas Taufiq.`,
    ];
    return lines.join('\n');
  };

  const buildWhatsAppHref = () =>
    `https://api.whatsapp.com/send?phone=${TAUFIQ_WA_NUMBER}&text=${encodeURIComponent(
      buildWhatsAppMessage()
    )}`;

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppMessage());
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      setCopiedTemplate(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1917]/65 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#161513] px-4 py-3.5 text-[#EFE9DE] sm:px-6 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white sm:h-10 sm:w-10">
              <img
                src={BACKYARD_LOGO_SRC}
                alt="Logo Backyard Garage"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.14] rounded-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="order-modal-title"
                className="truncate font-display text-sm font-medium text-[#EFE9DE] sm:text-base"
              >
                {step === 'form'
                  ? 'Order Repaint · BACKYARD GARAGE'
                  : 'Order Dikonfirmasi · Screenshot Bukti Ini'}
              </h2>
              <p className="truncate font-mono text-[11px] text-[#AAA398] sm:text-xs">
                by Taufiq · #BACKGROUNDPINKWORKS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela order"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#AAA398] transition-colors duration-150 hover:bg-white/10 hover:text-[#EFE9DE]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* STEP 1: ORDER FORM */}
        {step === 'form' ? (
          <form
            onSubmit={handleConfirmOrder}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {/* Live Preview Summary */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--hairline)] bg-[var(--bg-page)] p-4 sm:grid-cols-[200px_1fr] sm:items-center">
                <div className="aspect-[3/2] w-full overflow-hidden rounded-lg border border-[var(--hairline)] bg-white">
                  <img
                    src={previewSrc}
                    alt={`Preview order ${selectedBike.name}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[var(--ink-muted)]">
                    Preview pesanan
                  </p>
                  <p className="mt-1 truncate text-base font-medium text-[var(--ink-primary)]">
                    {selectedBike.name}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] tabular-nums">
                    {selectedGen.label} ({selectedGen.years}) · {selectedGen.rimSize}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
                    {pkg !== 'velg' && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full ring-1 ring-black/15"
                          style={{ background: selectedBodyColor.swatchGradient }}
                        />
                        Body {selectedBodyColor.shortName}
                      </span>
                    )}
                    {pkg !== 'body' && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full ring-1 ring-black/15"
                          style={{ background: selectedRimColor.swatchGradient }}
                        />
                        Velg {selectedRimColor.shortName}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-mono text-xs font-medium tabular-nums text-[var(--ink-primary)]">
                    Estimasi: {estimatedPriceLabel}
                  </p>
                </div>
              </div>

              {/* Package Selector */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink-primary)]">
                  Paket repaint
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'velg',
                        title: 'Cat Velg Saja',
                        desc: 'Depan + Belakang (2 Velg)',
                      },
                      {
                        id: 'body',
                        title: 'Cat Body Saja',
                        desc: 'Full Body Halus Motor',
                      },
                      {
                        id: 'full',
                        title: 'Full Body + Velg',
                        desc: 'Paket Lengkap Hemat',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPkg(opt.id)}
                      aria-pressed={pkg === opt.id}
                      className={`rounded-lg border px-4 py-3 text-left transition-colors duration-150 ${
                        pkg === opt.id
                          ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[#FDFCFA]'
                          : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]'
                      }`}
                    >
                      <p className="text-xs font-medium">{opt.title}</p>
                      <p
                        className={`mt-1 text-xs ${
                          pkg === opt.id ? 'text-[#AAA398]' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {opt.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Motor & Generation Selector */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="order-bike"
                    className="block text-xs font-medium text-[var(--ink-primary)]"
                  >
                    Jenis motor
                  </label>
                  <select
                    id="order-bike"
                    value={selectedBike.id}
                    onChange={(e) => handleBikeChange(e.target.value)}
                    className="mt-2 h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-page)] px-3 text-base font-medium text-[var(--ink-primary)] transition-colors duration-150 focus:border-[var(--ink-primary)] focus:bg-[var(--bg-surface)] focus:outline-none sm:text-xs"
                  >
                    {BIKE_MODELS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="order-gen"
                    className="block text-xs font-medium text-[var(--ink-primary)]"
                  >
                    Tahun atau generasi
                  </label>
                  <select
                    id="order-gen"
                    value={selectedGen.id}
                    onChange={(e) => setGenId(e.target.value)}
                    className="mt-2 h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-page)] px-3 text-base font-medium text-[var(--ink-primary)] transition-colors duration-150 focus:border-[var(--ink-primary)] focus:bg-[var(--bg-surface)] focus:outline-none sm:text-xs"
                  >
                    {selectedBike.generations.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label} ({g.years})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Colors Selection */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {pkg !== 'velg' && (
                  <div className="space-y-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-page)] p-4">
                    <label
                      htmlFor="order-body-color"
                      className="block text-xs font-medium text-[var(--ink-primary)]"
                    >
                      Warna body motor
                    </label>
                    <select
                      id="order-body-color"
                      value={selectedBodyColor.id}
                      onChange={(e) => setBodyColorId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                    >
                      {initialBodyColor.id.startsWith('custom-body-') && (
                        <option value={initialBodyColor.id}>
                          {initialBodyColor.name}
                        </option>
                      )}
                      {BODY_COLORS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-1">
                      {(['gloss', 'satin', 'doff'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setBodyFinish(m)}
                          className={`h-8 flex-1 rounded-lg text-xs font-medium transition-colors duration-150 ${
                            bodyFinish === m
                              ? 'bg-[var(--ink-primary)] text-[#FDFCFA]'
                              : 'border border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {finishLabelOf(m)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {pkg !== 'body' && (
                  <div className="space-y-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-page)] p-4">
                    <label
                      htmlFor="order-rim-color"
                      className="block text-xs font-medium text-[var(--ink-primary)]"
                    >
                      Warna velg
                    </label>
                    <select
                      id="order-rim-color"
                      value={selectedRimColor.id}
                      onChange={(e) => setRimColorId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
                    >
                      {initialRimColor.id.startsWith('custom-rim-') && (
                        <option value={initialRimColor.id}>
                          {initialRimColor.name}
                        </option>
                      )}
                      {RIM_COLORS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-1">
                      {(['gloss', 'satin', 'doff'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setRimFinish(m)}
                          className={`h-8 flex-1 rounded-lg text-xs font-medium transition-colors duration-150 ${
                            rimFinish === m
                              ? 'bg-[var(--ink-primary)] text-[#FDFCFA]'
                              : 'border border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {finishLabelOf(m)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="order-customer-name"
                    className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <User className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.5} aria-hidden="true" />
                    <span>
                      Nama pemesan <span className="text-[#DC2626]">*</span>
                    </span>
                  </label>
                  <input
                    id="order-customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (nameError) setNameError(false);
                    }}
                    placeholder="Reza Pratama"
                    className={`mt-2 h-10 w-full rounded-lg border bg-[var(--bg-page)] px-3 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--bg-surface)] focus:outline-none sm:text-xs ${
                      nameError
                        ? 'border-[#DC2626] ring-1 ring-[#DC2626]'
                        : 'border-[var(--hairline)] focus:border-[var(--ink-primary)]'
                    }`}
                  />
                  {nameError && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      Isi nama pemesan terlebih dahulu
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="order-customer-city"
                    className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <MapPin className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.5} aria-hidden="true" />
                    <span>Kota / domisili (opsional)</span>
                  </label>
                  <input
                    id="order-customer-city"
                    type="text"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                    placeholder="Bandung atau Jakarta"
                    className="mt-2 h-10 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-page)] px-3 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:bg-[var(--bg-surface)] focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="order-notes"
                  className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]"
                >
                  <FileText className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Catatan tambahan (opsional)</span>
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Sekalian cat kaliper rem, rencana antar motor hari Sabtu"
                  className="mt-2 w-full rounded-lg border border-[var(--hairline)] bg-[var(--bg-page)] p-3 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:bg-[var(--bg-surface)] focus:outline-none sm:text-xs"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col gap-3 border-t border-[var(--hairline)] bg-[var(--bg-page)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
              <div className="flex items-baseline justify-between sm:block">
                <p className="text-xs text-[var(--ink-muted)]">Estimasi biaya</p>
                <p className="font-mono text-xs font-medium tabular-nums text-[var(--ink-primary)] sm:text-sm">
                  {estimatedPriceLabel}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-lg px-4 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] whitespace-nowrap"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] whitespace-nowrap sm:flex-initial"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Konfirmasi Order
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* STEP 2: CONFIRMED POP-UP WITH TAUFIQ MUHAMMAD CIRCULAR PHOTO & WHATSAPP LINK */
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {/* Screenshot Instruction Banner */}
              <div className="flex items-start gap-3 rounded-xl border border-[#16A34A]/25 bg-[#16A34A]/8 p-4 text-[var(--ink-primary)]">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
                  <Camera className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium sm:text-sm">
                    Hubungi WhatsApp Taufiq Muhammad dan screenshot kartu order ini
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Kirimkan screenshot bukti order di bawah ke WhatsApp Taufiq agar jadwal pengecatan dan kombinasi warna yang dipilih diproses sesuai simulasi.
                  </p>
                </div>
              </div>

              {/* Screenshot-Ready Order Summary Ticket */}
              <div className="overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)]">
                <div className="flex items-center justify-between border-b border-[var(--hairline)] bg-[var(--bg-page)] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 text-[#16A34A]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[var(--ink-primary)]">
                      Bukti order repaint
                    </span>
                  </div>
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--ink-primary)]">
                    {orderCode}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-[196px_1fr] sm:items-center">
                  <div className="aspect-[3/2] w-full overflow-hidden rounded-lg border border-[var(--hairline)] bg-white">
                    <img
                      src={previewSrc}
                      alt={`Hasil simulasi order ${selectedBike.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Pemesan</dt>
                      <dd className="text-right font-medium text-[var(--ink-primary)]">
                        {customerName.trim()}
                        {customerCity.trim() ? ` (${customerCity.trim()})` : ''}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Motor</dt>
                      <dd className="text-right font-medium text-[var(--ink-primary)]">
                        {selectedBike.name}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Tahun / Gen</dt>
                      <dd className="text-right tabular-nums text-[var(--ink-secondary)]">
                        {selectedGen.label} ({selectedGen.years})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Paket</dt>
                      <dd className="text-right text-[var(--ink-primary)]">
                        {packageLabel}
                      </dd>
                    </div>
                    {pkg !== 'velg' && (
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[var(--ink-muted)]">Warna Body</dt>
                        <dd className="inline-flex items-center gap-1.5 text-right font-medium text-[var(--ink-primary)]">
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-black/15"
                            style={{ background: selectedBodyColor.swatchGradient }}
                          />
                          {selectedBodyColor.shortName} ({finishLabelOf(bodyFinish)})
                        </dd>
                      </div>
                    )}
                    {pkg !== 'body' && (
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-[var(--ink-muted)]">Warna Velg</dt>
                        <dd className="inline-flex items-center gap-1.5 text-right font-medium text-[var(--ink-primary)]">
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-black/15"
                            style={{ background: selectedRimColor.swatchGradient }}
                          />
                          {selectedRimColor.shortName} ({finishLabelOf(rimFinish)})
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3 border-t border-[var(--hairline)] pt-2">
                      <dt className="text-[var(--ink-muted)]">Estimasi</dt>
                      <dd className="text-right font-mono font-medium tabular-nums text-[var(--ink-primary)]">
                        {estimatedPriceLabel}
                      </dd>
                    </div>
                    {notes.trim() && (
                      <div className="flex justify-between gap-3 pt-1">
                        <dt className="text-[var(--ink-muted)]">Catatan</dt>
                        <dd className="text-right text-[var(--ink-secondary)]">{notes.trim()}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>

              {/* Taufiq Muhammad Direct WhatsApp Card with Circular Face Photo */}
              <div className="flex flex-col items-center gap-4 rounded-xl border border-white/10 bg-[#161513] p-5 text-[#EFE9DE] sm:flex-row sm:justify-between">
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                  <div className="relative shrink-0">
                    <img
                      src={TAUFIQ_PHOTO_SRC}
                      alt="Taufiq Muhammad, Owner BACKYARD GARAGE"
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 rounded-full border border-white/25 object-cover object-top"
                    />
                    <span
                      className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#161513] bg-[#25D366] text-[#161513]"
                      aria-hidden="true"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-[#AAA398]">
                      Owner &amp; Painter · BACKYARD GARAGE
                    </p>
                    <p className="mt-0.5 font-display text-lg font-medium text-[#EFE9DE]">
                      {TAUFIQ_NAME}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#4CC38A]">
                      {TAUFIQ_PHONE_DISPLAY}
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#8A847A]">
                      #BACKGROUNDPINKWORKS
                    </p>
                  </div>
                </div>

                <div className="flex w-full flex-col items-center gap-2 sm:w-auto sm:items-end">
                  <a
                    href={buildWhatsAppHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 text-sm font-medium text-[#161513] transition-[background-color,transform] duration-150 ease-[var(--ease-atelier)] hover:bg-[#22C35E] active:scale-[0.98] sm:w-auto whitespace-nowrap shrink-0"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>Kirim Order via WhatsApp</span>
                    <ExternalLink className="h-4 w-4 opacity-75" strokeWidth={1.5} aria-hidden="true" />
                  </a>
                  <span className="text-xs text-[#8A847A]">
                    Template chat otomatis terisi sesuai form
                  </span>
                </div>
              </div>

              {/* Auto-Filled WhatsApp Message Preview */}
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-page)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Preview template pesan WhatsApp
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyTemplate}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)]"
                  >
                    {copiedTemplate ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#16A34A]" strokeWidth={1.5} aria-hidden="true" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                        Salin Template
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {buildWhatsAppMessage()}
                </pre>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--bg-page)] px-6 py-4">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--ink-primary)] whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Ubah Pesanan
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 text-xs font-medium text-[#FDFCFA] transition-colors duration-150 hover:bg-[#2C2A27] whitespace-nowrap"
              >
                <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
