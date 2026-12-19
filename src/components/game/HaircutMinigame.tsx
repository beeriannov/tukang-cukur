'use client';

import { useEffect, useRef, useState } from 'react';
import { Scissors, Sparkles, Droplets, Wind, Brush } from 'lucide-react';
import { CustomerNPC } from '@/types/game';
import { getAudioContext } from '@/lib/audio';

interface Props {
  customer: CustomerNPC;
  hasProClipper: boolean;
  soundEnabled: boolean;
  onToolChange?: (toolIdx: number) => void;
  onCutBurst?: (stageIdx: number, score: number) => void;
  onComplete: (score: number) => void;
  onCancel: () => void;
}

interface StepDef {
  name: string;
  desc: string;
  action: string;
}

function getServiceSteps(slug: string): StepDef[] {
  if (slug === 'hair-wash') {
    return [
      { name: 'Siram Air', desc: 'Basahi rambut secara merata.', action: 'SIRAM' },
      { name: 'Shampoo & Pijat', desc: 'Usap busa shampoo & pijat kulit kepala.', action: 'PIJAT' },
      { name: 'Bilas & Hair Dryer', desc: 'Bilas bersih lalu keringkan.', action: 'KERINGKAN' },
    ];
  }
  if (slug === 'hair-coloring') {
    return [
      { name: 'Aplikasikan Cat', desc: 'Oleskan pewarna dari akar ke ujung.', action: 'WARNAI' },
      { name: 'Ratakan Warna', desc: 'Sisir merata agar tidak belang.', action: 'RATAKAN' },
      { name: 'Bilas & Styling', desc: 'Kunci warna & rapikan.', action: 'SELESAIKAN' },
    ];
  }
  if (slug === 'hair-styling') {
    return [
      { name: 'Semprot Tonic', desc: 'Lembapkan rambut dengan tonic.', action: 'SEMPROT' },
      { name: 'Sisir & Pomade', desc: 'Bentuk volume sesuai gaya.', action: 'BENTUK' },
      { name: 'Blow Dry', desc: 'Keringkan agar tahan lama.', action: 'DRYER' },
    ];
  }
  if (slug === 'buzz-cut') {
    return [
      { name: 'Guard #2 Samping', desc: 'Pangkas tipis sisi kiri & kanan.', action: 'PANGKAS' },
      { name: 'Guard #1 Rata', desc: 'Ratakan seluruh bagian belakang.', action: 'RATAKAN' },
      { name: 'Garis Hairline', desc: 'Rapikan tepi dahi & pelipis.', action: 'RAPIKAN' },
    ];
  }
  if (slug === 'comma-hair') {
    return [
      { name: 'Taper Samping', desc: 'Rapikan samping agar tetap natural.', action: 'RAPIKAN' },
      { name: 'Layer Poni', desc: 'Potong poni depan untuk lengkungan koma.', action: 'POTONG' },
      { name: 'Blow & Wax', desc: 'Bentuk belahan koma ke dalam.', action: 'BENTUK' },
    ];
  }
  if (slug === 'textured-crop' || slug === 'french-crop') {
    return [
      { name: 'Fade Samping', desc: 'Buat gradasi samping bersih & tajam.', action: 'POTONG' },
      { name: 'Texturize Atas', desc: 'Gunting cacah untuk tekstur berlapis.', action: 'TEXTURIZE' },
      { name: 'Matte Clay', desc: 'Rapikan poni depan lurus bertekstur.', action: 'STYLING' },
    ];
  }
  if (slug === 'slick-back' || slug === 'pompadour') {
    return [
      { name: 'Undercut Samping', desc: 'Pangkas tipis kiri, kanan & belakang.', action: 'POTONG' },
      { name: 'Blend Mahkota', desc: 'Hubungkan panjang atas ke samping.', action: 'GRADASI' },
      { name: 'Pomade & Sisir', desc: 'Sisir ke belakang dengan volume tinggi.', action: 'STYLING' },
    ];
  }
  if (slug === 'beard-trim') {
    return [
      { name: 'Ratakan Janggut', desc: 'Sesuaikan panjang janggut & kumis.', action: 'TRIM' },
      { name: 'Bentuk Garis Pipi', desc: 'Rapikan kontur rahang & pipi.', action: 'GARIS' },
      { name: 'Beard Oil', desc: 'Oleskan minyak untuk hasil rapi.', action: 'SELESAIKAN' },
    ];
  }
  return [
    { name: 'Clipper Dasar', desc: 'Ratakan samping & bentuk base fade.', action: 'POTONG' },
    { name: 'Trimmer Fade', desc: 'Haluskan gradasi belakang & tengkuk.', action: 'POTONG' },
    { name: 'Gunting Styling', desc: 'Pangkas panjang atas & rapikan.', action: 'POTONG' },
  ];
}

function playActionSound(slug: string, round: number, isPerfect: boolean) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (slug === 'hair-wash' || slug === 'hair-styling') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.18);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = round === 3 ? 'lowpass' : 'bandpass';
      filter.frequency.value = round === 3 ? 650 : 1400;
      const gain = ctx.createGain();
      gain.gain.value = 0.12;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = round === 3 ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(round === 3 ? 1200 : isPerfect ? 280 : 165, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(round === 3 ? 380 : 105, ctx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {}
}

export default function HaircutMinigame({
  customer,
  hasProClipper,
  soundEnabled,
  onToolChange,
  onCutBurst,
  onComplete,
  onCancel,
}: Props) {
  const [cursor, setCursor] = useState(0);
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState<number[]>([]);
  const [hitLabel, setHitLabel] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  const cursorRef = useRef(0);
  const directionRef = useRef(1);
  const speedRef = useRef(1.8);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const steps = getServiceSteps(customer.serviceSlug);
  const baseZoneWidth = Math.max(12, 26 - customer.difficulty * 3) + (hasProClipper ? 8 : 0);
  const targetStart = 50 - baseZoneWidth / 2;
  const targetEnd = 50 + baseZoneWidth / 2;
  const perfectWidth = baseZoneWidth * 0.4;
  const perfectStart = 50 - perfectWidth / 2;
  speedRef.current = 1.45 + customer.difficulty * 0.35 + (round - 1) * 0.25;

  useEffect(() => {
    onToolChange?.(round - 1);
  }, [round, onToolChange]);

  // Delta-time cursor loop (refresh-rate independent: 60Hz == 144Hz)
  useEffect(() => {
    if (isFinishing) return;
    lastTimeRef.current = null;
    const animate = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      let next = cursorRef.current + directionRef.current * (speedRef.current * 60) * dt;
      if (next >= 100) {
        next = 100;
        directionRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        directionRef.current = 1;
      }
      cursorRef.current = next;
      setCursor(next);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTimeRef.current = null;
    };
  }, [isFinishing]);

  const handleAction = () => {
    if (doneRef.current || isFinishing) return;
    const center = 50;
    const distance = Math.abs(cursorRef.current - center);
    const halfZone = baseZoneWidth / 2;
    const roundScore =
      distance <= halfZone * 0.4
        ? 100
        : Math.max(0, Math.round(100 - (distance - halfZone * 0.4) * 2.5));

    setHitLabel(roundScore >= 90 ? 'SEMPURNA!' : roundScore >= 70 ? 'BAGUS!' : 'KURANG RAPI');
    onCutBurst?.(round - 1, roundScore);

    if (soundEnabled) {
      playActionSound(customer.serviceSlug, round, roundScore >= 85);
    }

    const updated = [...scores, roundScore];
    setScores(updated);

    if (round >= 3) {
      doneRef.current = true;
      setIsFinishing(true);
      const finalAvg = Math.round(updated.reduce((a, b) => a + b, 0) / updated.length);
      finishTimerRef.current = setTimeout(() => {
        finishTimerRef.current = null;
        onComplete(finalAvg);
      }, 360);
    } else {
      setRound((r) => r + 1);
    }
  };

  const handleCancel = () => {
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    doneRef.current = true;
    setIsFinishing(true);
    onCancel();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAction();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, []);

  const tool = steps[round - 1];
  const Icon =
    customer.serviceSlug === 'hair-wash'
      ? round === 3
        ? Wind
        : Droplets
      : customer.serviceSlug === 'hair-coloring'
      ? Brush
      : Scissors;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:p-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-xl rounded-2xl bg-slate-900/95 backdrop-blur-md border border-amber-500/40 p-4 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <Icon className="text-amber-400 shrink-0" size={18} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold truncate">
                  {customer.serviceName} · {customer.name}
                </h3>
                {customer.personalityLabel && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
                    {customer.personalityLabel}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-amber-200/90 flex items-center gap-1">
                <Sparkles size={12} /> {tool.name}: {tool.desc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hitLabel && (
              <span
                className={`text-[11px] font-black px-2 py-0.5 rounded ${
                  hitLabel === 'KURANG RAPI'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {hitLabel}
              </span>
            )}
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-semibold">
              {round}/3
            </span>
          </div>
        </div>

        {customer.quote && (
          <p className="text-[11px] italic text-slate-300 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5 mb-2.5">
            &ldquo;{customer.quote}&rdquo;
          </p>
        )}

        <div className="relative h-9 w-full rounded-full bg-slate-950 overflow-hidden mb-3 border border-slate-700">
          {/* Good target zone */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/35 border-x-2 border-emerald-400"
            style={{ left: `${targetStart}%`, width: `${targetEnd - targetStart}%` }}
          />
          {/* Perfect center zone (40% of target zone) */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-400/55 border-x border-emerald-200/80"
            style={{ left: `${perfectStart}%`, width: `${perfectWidth}%` }}
          />
          <div className="absolute top-0 bottom-0 w-0.5 bg-white/70" style={{ left: '50%' }} />
          <div
            className="absolute top-1 bottom-1 w-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.95)]"
            style={{ left: `calc(${cursor}% - 5px)` }}
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleAction}
            disabled={isFinishing}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 active:scale-95 text-slate-950 font-black text-sm tracking-wide transition"
          >
            {isFinishing ? 'MENYELESAIKAN...' : `${tool.action} (${tool.name.toUpperCase()})`}
          </button>
          <button
            onClick={handleCancel}
            disabled={isFinishing}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 text-xs font-semibold"
          >
            Batal
          </button>
        </div>
        <p className="hidden sm:block text-[10px] text-slate-500 text-center mt-1.5">
          Pintasan keyboard: <strong className="text-slate-300">Space</strong> eksekusi ·{' '}
          <strong className="text-slate-300">Esc</strong> batal
        </p>
      </div>
    </div>
  );
}
