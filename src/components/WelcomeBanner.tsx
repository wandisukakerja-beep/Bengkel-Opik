import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  BACKYARD_LOGO_SRC,
  GOOGLE_MAPS_URL,
  INSTAGRAM_URL,
  TAUFIQ_BANNER_SRC,
  TIKTOK_URL,
} from '../data/bikes';
import { MadeInIndonesiaLogo } from './MadeInIndonesiaLogo';
import { GoogleMapsIcon, InstagramIcon, TikTokIcon } from './SocialIcons';

interface WelcomeBannerProps {
  isOpen: boolean;
  onDismiss: () => void;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({
  isOpen,
  onDismiss,
}) => {
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => {
      onDismiss();
      setIsClosing(false);
    }, 200);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isClosing]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-banner-title"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#12110F]/80 p-4 sm:p-6 transition-opacity duration-200 ease-[var(--ease-atelier)] ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#161513] text-[#EFE9DE] shadow-[var(--shadow-float)] transition-[transform,opacity] duration-200 ease-[var(--ease-atelier)] md:grid md:grid-cols-12 ${
          isClosing ? 'scale-[0.98] opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        {/* Left / Top Editorial Action Photography of Taufiq */}
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#1C1A18] md:col-span-6 md:aspect-auto md:min-h-[460px]">
          <img
            src={TAUFIQ_BANNER_SRC}
            alt="Taufiq Muhammad, Founder BACKYARD GARAGE"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          {/* Quiet edge fade into surface */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#161513] via-[#161513]/25 to-transparent md:bg-gradient-to-r md:from-transparent md:via-[#161513]/15 md:to-[#161513]"
          />

          {/* Top-left circular emblem pair */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-white/20">
              <img
                src={BACKYARD_LOGO_SRC}
                alt="Logo BACKYARD GARAGE"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.14] rounded-full object-cover"
              />
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-white/20">
              <MadeInIndonesiaLogo className="h-10 w-10" />
            </div>
          </div>

          {/* Photo signature caption */}
          <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-2 md:bottom-5 md:left-5">
            <div>
              <p className="text-xs text-[#AAA398]">
                Founder &amp; Custom Painter
              </p>
              <p className="font-display text-base font-medium text-[#EFE9DE]">
                Taufiq Muhammad
              </p>
            </div>
          </div>
        </div>

        {/* Right / Bottom Story Copy & OK Action */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6 sm:p-8 md:col-span-6">
          <div>
            <p className="font-mono text-xs text-[#8A847A]">
              BACKYARD GARAGE · #BACKGROUNDPINKWORKS
            </p>

            <h1
              id="welcome-banner-title"
              className="mt-3 font-display text-2xl font-medium leading-tight text-[#EFE9DE] sm:text-3xl [text-wrap:balance]"
            >
              Dibuat dengan Seni dan Keterampilan yang Mendalam
            </h1>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#AAA398]">
              <p>
                Setiap lapisan warna bukan sekadar cat, melainkan karakter,
                presisi, dan jiwa di balik kendaraan yang kamu banggakan setiap
                hari. Mulai dari racikan warna hingga sentuhan pernis terakhir,
                semuanya digarap dengan ketelitian bengkel rumahan.
              </p>
              <p className="text-[#EFE9DE]">
                Eksplorasi kombinasi warna body dan velg impianmu di studio
                simulasi kami, lalu wujudkan hasilnya bersama bengkel kami
                dengan standar pernis pabrikan.
              </p>
            </div>
          </div>

          {/* Bottom CTA + Social Redirects */}
          <div className="mt-8 space-y-4 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#EFE9DE] px-5 text-sm font-medium text-[#161513] transition-[background-color,transform] duration-150 ease-[var(--ease-atelier)] hover:bg-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EFE9DE]"
            >
              <span>OK, Masuk Studio</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>

            <div className="flex items-center justify-between gap-3 text-xs text-[#8A847A]">
              <span>Ikuti karya terbaru kami</span>
              <div className="flex items-center gap-2">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram BACKYARD GARAGE"
                  title="Instagram @backyardgarage31"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#23211E] transition-colors duration-150 hover:border-white/25 hover:bg-[#2B2926]"
                >
                  <InstagramIcon className="h-5 w-5" />
                </a>
                <a
                  href={TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok BACKYARD GARAGE"
                  title="TikTok @backyardgarage_31"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#23211E] transition-colors duration-150 hover:border-white/25 hover:bg-[#2B2926]"
                >
                  <TikTokIcon className="h-5 w-5" variant="dark" />
                </a>
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Lokasi Google Maps BACKYARD GARAGE"
                  title="Lokasi Bengkel di Google Maps"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#23211E] transition-colors duration-150 hover:border-white/25 hover:bg-[#2B2926]"
                >
                  <GoogleMapsIcon className="h-5 w-5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
