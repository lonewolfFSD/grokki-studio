import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  animate,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import grokkiLogo from '../assets/grokki_logo.png';
import grokkiWordmark from '../assets/qiro_wordmark.png';
import grokkiWordmarkLight from '../assets/qiro_wordmark_light.png';
import grokkiVoice from '../assets/grokki-intro.mp3';

interface PreloaderProps {
  onComplete: () => void;
  onReveal?: () => void;
  /** Fired once the entrance motion settles so the host can mount heavy UI silently behind the preloader. */
  onIntroSettled?: () => void;
  /** Active interface theme ('dark' | 'light'). */
  theme?: 'dark' | 'light';
  /** Minimum time (ms) the intro stays up, even if everything is already loaded. */
  duration?: number;
  /** Safety cap (ms): reveal anyway if some asset never finishes. */
  maxWait?: number;
  /** Extra image URLs to wait for before revealing the app. */
  assets?: string[];
}

const LOGO = grokkiLogo;
const WORDMARK_DARK = grokkiWordmark;
const WORDMARK_LIGHT = grokkiWordmarkLight;
const GROKKI_VOICE = grokkiVoice;
const EASE = [0.16, 1, 0.3, 1] as const;

const preloadImage = (src: string) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
    if (img.decode) img.decode().then(() => resolve(), () => resolve());
  });

const preloadAudio = (src: string) =>
  new Promise<void>((resolve) => {
    try {
      const audio = new Audio();
      audio.src = src;
      audio.preload = 'auto';
      const done = () => resolve();
      audio.addEventListener('canplaythrough', done, { once: true });
      audio.addEventListener('error', done, { once: true });
      setTimeout(done, 300);
    } catch {
      resolve();
    }
  });

const whenWindowLoaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === 'complete' || document.readyState === 'interactive') return resolve();
    const done = () => resolve();
    window.addEventListener('DOMContentLoaded', done, { once: true });
    window.addEventListener('load', done, { once: true });
    setTimeout(done, 250);
  });

const fontsReady = () =>
  new Promise<void>((resolve) => {
    if ((document as any).fonts?.ready) {
      (document as any).fonts.ready.then(() => resolve(), () => resolve());
      setTimeout(resolve, 300);
    } else {
      resolve();
    }
  });

/* ── Web Audio Synthesizers & Sound FX ────────── */

const playCuteGrokkiSound = (ctx: AudioContext) => {
  try {
    const now = ctx.currentTime;

    // Primary friendly vocalization chirp
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, now);

    osc1.type = 'sine';
    // Upward playful trill: D5 -> A5 -> E6 -> A6 with companion bounce
    osc1.frequency.setValueAtTime(587, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    osc1.frequency.exponentialRampToValueAtTime(1318, now + 0.16);
    osc1.frequency.exponentialRampToValueAtTime(1760, now + 0.25);

    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    // Warm companion harmonic tone
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(880, now);
    osc2.frequency.exponentialRampToValueAtTime(1318, now + 0.12);
    osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.24);

    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.linearRampToValueAtTime(0.05, now + 0.06);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc1.connect(gain1);
    gain1.connect(filter);
    osc2.connect(gain2);
    gain2.connect(filter);
    filter.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.35);
    osc2.start(now);
    osc2.stop(now + 0.32);
  } catch {
    // AudioContext might be blocked by browser policy
  }
};

const playTechBeepsSound = (ctx: AudioContext) => {
  try {
    const now = ctx.currentTime;
    const frequencies = [1600, 2200, 1850, 2400, 1950];
    const beepDuration = 0.024;
    const spacing = 0.055;

    frequencies.forEach((freq, idx) => {
      const start = now + idx * spacing;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.032, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, start + beepDuration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + beepDuration + 0.01);
    });
  } catch {
    // Ignore audio errors
  }
};

const createWhooshBuffer = (ctx: AudioContext): AudioBuffer | null => {
  try {
    const duration = 0.65;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2 + white * 0.5362) * 0.18;
    }
    return buffer;
  } catch {
    return null;
  }
};

const playWhooshSound = (ctx: AudioContext, prebuiltBuffer?: AudioBuffer | null) => {
  try {
    const now = ctx.currentTime;
    const duration = 0.65;
    const buffer = prebuiltBuffer || createWhooshBuffer(ctx);
    if (!buffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Resonant spatial bandpass sweep
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.8, now);
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(1200, now + 0.24);
    filter.frequency.exponentialRampToValueAtTime(90, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // Deep airy sub sweep
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(50, now + duration);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.07, now + 0.14);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    sub.connect(subGain);
    subGain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
    sub.start(now);
    sub.stop(now + duration);
  } catch {
    // Ignore audio errors
  }
};

export const Preloader: React.FC<PreloaderProps> = ({
  onComplete,
  onReveal,
  onIntroSettled,
  theme,
  duration = 2200,
  maxWait = 6000,
  assets = [],
}) => {
  const isDark = theme
    ? theme === 'dark'
    : typeof document !== 'undefined' &&
      (document.documentElement.classList.contains('dark') ||
        document.body.classList.contains('dark'));
  const activeWordmark = isDark ? WORDMARK_DARK : WORDMARK_LIGHT;
  const reduce = !!useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const exitedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;
  const onIntroSettledRef = useRef(onIntroSettled);
  onIntroSettledRef.current = onIntroSettled;

  const audioCtxRef = useRef<AudioContext | null>(null);
  const grokkiVoiceRef = useRef<HTMLAudioElement | null>(null);
  const grokkiBufferRef = useRef<AudioBuffer | null>(null);
  const whooshBufferRef = useRef<AudioBuffer | null>(null);
  const voicePlayedRef = useRef(false);
  const wordmarkStartedRef = useRef(false);

  const getAudioContext = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playGrokkiVoice = useCallback(() => {
    if (voicePlayedRef.current || reduce) return;
    voicePlayedRef.current = true;
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'running' && grokkiBufferRef.current) {
        const source = ctx.createBufferSource();
        source.buffer = grokkiBufferRef.current;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.95, ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);
        return;
      }

      if (!grokkiVoiceRef.current) {
        grokkiVoiceRef.current = new Audio(GROKKI_VOICE);
        grokkiVoiceRef.current.preload = 'auto';
      }
      grokkiVoiceRef.current.volume = 0.95;
      grokkiVoiceRef.current.currentTime = 0;
      grokkiVoiceRef.current.play().catch(() => {});
    } catch {
      // Ignore audio error
    }
  }, [reduce, getAudioContext]);

  const unlockAndPlay = useCallback(() => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (wordmarkStartedRef.current && !voicePlayedRef.current) {
            playGrokkiVoice();
          }
        })
        .catch(() => {});
    }
    if (wordmarkStartedRef.current && !voicePlayedRef.current) {
      playGrokkiVoice();
    }
  }, [getAudioContext, playGrokkiVoice]);

  // Pure GPU-composited exit (opacity + subtle scale — zero per-frame CPU mask repaint)
  const fade = useMotionValue(1);
  const overlayScale = useMotionValue(1);

  const startExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setExiting(true);
    onIntroSettledRef.current?.();
    onRevealRef.current?.();

    if (!reduce) {
      const ctx = getAudioContext();
      if (ctx) playWhooshSound(ctx, whooshBufferRef.current);
    }

    if (reduce) {
      animate(fade, 0, {
        duration: 0.25,
        onComplete: () => onCompleteRef.current(),
      });
      return;
    }

    animate(overlayScale, 1.05, {
      duration: 0.45,
      ease: EASE,
    });
    animate(fade, 0, {
      duration: 0.42,
      ease: EASE,
      onComplete: () => onCompleteRef.current(),
    });
  }, [reduce, fade, overlayScale, getAudioContext]);

  const assetsKey = assets.join('|');

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let cancelled = false;
    let minDone = false;
    let assetsDone = false;
    let cuteTimer: number | undefined;
    let beepsTimer: number | undefined;
    let voiceTimer: number | undefined;
    let settledTimer: number | undefined;

    const tryExit = () => {
      if (!cancelled && minDone && assetsDone) startExit();
    };

    // Pre-decode audio buffer & pre-build whoosh noise buffer asynchronously so exit frame 0 is never blocked
    const ctx = getAudioContext();
    if (ctx) {
      fetch(GROKKI_VOICE)
        .then((res) => res.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((decoded) => {
          grokkiBufferRef.current = decoded;
        })
        .catch(() => {});
      window.setTimeout(() => {
        if (!cancelled && !whooshBufferRef.current) {
          whooshBufferRef.current = createWhooshBuffer(ctx);
        }
      }, 950);
    }

    // Once the logo + wordmark entrance finishes (~1100ms), signal host to mount heavy app UI silently underneath
    settledTimer = window.setTimeout(() => {
      if (!cancelled) onIntroSettledRef.current?.();
    }, reduce ? 50 : 1100);

    if (!reduce) {
      // 1. Cute Qiro chirp sound when the logo zooms in (synced with delay 0.15s)
      cuteTimer = window.setTimeout(() => {
        if (!cancelled) {
          const aCtx = getAudioContext();
          if (aCtx) playCuteGrokkiSound(aCtx);
        }
      }, 150);

      // 2. Short technical data beeps as wordmark begins unfolding (synced with delay 0.55s)
      beepsTimer = window.setTimeout(() => {
        if (!cancelled) {
          const aCtx = getAudioContext();
          if (aCtx) playTechBeepsSound(aCtx);
        }
      }, 550);

      // 3. Play Qiro voice when the wordmark starts revealing (synced with delay 0.55s)
      voiceTimer = window.setTimeout(() => {
        if (!cancelled) {
          wordmarkStartedRef.current = true;
          playGrokkiVoice();
        }
      }, 550);
    }

    // Stays up at least `duration`...
    const minTimer = window.setTimeout(() => {
      minDone = true;
      tryExit();
    }, duration);

    // ...but never longer than `maxWait`.
    const maxTimer = window.setTimeout(() => {
      if (!cancelled) startExit();
    }, Math.max(maxWait, duration));

    // ...and waits for real assets if they're slow (only active wordmark, not both themes).
    Promise.all([
      whenWindowLoaded(),
      fontsReady(),
      preloadImage(LOGO),
      preloadImage(activeWordmark),
      preloadAudio(GROKKI_VOICE),
      ...assets.map(preloadImage),
    ])
      .catch(() => undefined)
      .then(() => {
        assetsDone = true;
        tryExit();
      });

    const onKey = (e: KeyboardEvent) => {
      unlockAndPlay();
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        startExit();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', unlockAndPlay, { passive: true });

    return () => {
      cancelled = true;
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
      window.clearTimeout(cuteTimer);
      window.clearTimeout(beepsTimer);
      window.clearTimeout(voiceTimer);
      window.clearTimeout(settledTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', unlockAndPlay);
      document.body.style.overflow = originalOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration, maxWait, assetsKey, startExit, reduce, getAudioContext, playGrokkiVoice, unlockAndPlay]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Loading Qiro Studio"
      style={{
        opacity: fade,
        scale: reduce ? 1 : overlayScale,
        willChange: 'transform, opacity',
      }}
      className={`fixed inset-0 z-[9999] flex select-none items-center justify-center ${
        isDark ? 'bg-[#07080b]' : 'bg-[#f3f4f8]'
      }`}
      onClick={unlockAndPlay}
    >
      {/* Logo + wordmark (pure GPU transforms — zero layout reflow) */}
      <motion.div
        initial={reduce ? false : { scale: 0.72, opacity: 0 }}
        animate={
          exiting && !reduce
            ? { scale: 0.94, opacity: 0 }
            : { scale: 1, opacity: 1 }
        }
        transition={
          exiting
            ? { duration: 0.28, ease: EASE }
            : { duration: 0.45, ease: EASE }
        }
        style={{ willChange: 'transform, opacity' }}
        className="flex h-16 items-center gap-3"
      >
        {/* Logo pops in first */}
        <motion.img
          src={LOGO}
          alt=""
          draggable={false}
          initial={reduce ? false : { scale: 0.3, opacity: 0, rotate: -18 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ duration: 0.48, delay: 0.12, ease: EASE }}
          style={{ willChange: 'transform, opacity' }}
          className="h-10 w-auto md:h-[52px] md:w-[52px] -mt-1 shrink-0 object-contain"
        />

        {/* Wordmark unfolds beside it via GPU clipPath + translateX (zero width reflow!) */}
        <motion.div
          initial={
            reduce
              ? false
              : { clipPath: 'inset(0 100% 0 0)', x: -16, opacity: 0 }
          }
          animate={{ clipPath: 'inset(0 0% 0 0)', x: 0, opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.52, ease: EASE }}
          style={{ willChange: 'clip-path, transform, opacity' }}
          className="overflow-hidden"
        >
          <img
            src={activeWordmark}
            alt="Qiro Studio"
            draggable={false}
            className="block h-16 md:h-22 -ml-12 w-auto max-w-none object-contain"
          />
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default Preloader;
