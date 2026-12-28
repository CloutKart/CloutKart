import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { siteMediaUrl } from '../lib/media';
import { useNavigate } from 'react-router-dom';

interface Props {
  onSignupOpen: () => void;
}

// ref art is 3344×1882; the fingertip gap is a transparent column at x≈1693,
// so the halves are 1693px (human) and 1651px (robot) wide.
const HUMAN_PCT = (1693 / 3344) * 100;
const ROBOT_PCT = (1651 / 3344) * 100;

export default function Hero({ onSignupOpen }: Props) {
  const heroRef = useRef<HTMLElement>(null);
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();


  // Scroll parallax → --hero-p (inertially smoothed so a fast scroll GLIDES instead of
  // snapping). On DESKTOP the climax is also scroll-driven, so --hero-a tracks the same
  // eased scroll value; on MOBILE the climax autoplays (below). No React re-render.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    let target = 0, current = 0, raf = 0;
    const measure = () => {
      const rect = hero.getBoundingClientRect();
      target = Math.min(Math.max(-rect.top / (hero.offsetHeight || 1), 0), 1);
    };
    const tick = () => {
      current += (target - current) * 0.12;               // inertial ease toward scroll
      if (Math.abs(target - current) < 0.0006) { current = target; raf = 0; }
      else raf = requestAnimationFrame(tick);
      const v = current.toFixed(4);
      hero.style.setProperty('--hero-p', v);
      if (!isMobile) hero.style.setProperty('--hero-a', v); // desktop: climax follows scroll
    };
    const onScroll = () => {
      if (reduced.matches) { hero.style.setProperty('--hero-p', '0'); return; }
      measure();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    measure(); current = target;
    if (!reduced.matches) {
      hero.style.setProperty('--hero-p', current.toFixed(4));
      if (!isMobile) hero.style.setProperty('--hero-a', current.toFixed(4));
    } else {
      hero.style.setProperty('--hero-p', '0');
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Climax → --hero-a. MOBILE autoplays it (0→1 once over ~2s on view) so the full
  // approach + vine-bloom + glow always plays; DESKTOP drives it from scroll (above).
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hero.style.setProperty('--hero-a', '1');             // show the resolved state
      return;
    }
    if (!window.matchMedia('(max-width: 640px)').matches) return; // desktop → scroll-driven
    hero.style.setProperty('--hero-a', '0');
    let raf = 0, started = false;
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const play = () => {
      const dur = 2000;
      let start: number | null = null;
      const step = (ts: number) => {
        if (start === null) start = ts;
        const t = Math.min((ts - start) / dur, 1);
        hero.style.setProperty('--hero-a', ease(t).toFixed(4));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !started) {
            started = true;
            window.setTimeout(play, 350);                   // let the page settle first
            io.disconnect();
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(hero);
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);

  // Vine physics — a damped spring driven by the HAND's velocity. The hand's x is read from
  // the live --hero-a (scroll on desktop, autoplay on mobile); its velocity leans a spring that
  // overshoots + settles, written to --vine-sway (unitless deg). The vine layer picks it up as a
  // subtle sway pivoted at the wrist, so the botanicals move with momentum while the hand stays
  // rigid. Runs only while the hero is on screen; disabled under reduced-motion.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // --vine-sway stays 0

    const APPROACH = 52;                 // px — matches the CSS approach range
    const GAIN = 0.018;                  // deg of lean per (px/s) of hand velocity
    const MAX = 2.5;                     // deg cap on the lean target
    const STIFF = 160, DAMP = 11;        // underdamped → a natural overshoot + settle

    let sway = 0, swayVel = 0, prevX = NaN, last = 0, raf = 0, running = false;
    const handX = () => {
      const a = parseFloat(hero.style.getPropertyValue('--hero-a')) || 0;
      return -APPROACH + Math.min(Math.max(a * 2.85, 0), 1) * APPROACH;
    };
    const frame = (ts: number) => {
      let dt = (ts - last) / 1000; last = ts;
      if (!(dt > 0)) dt = 0.016;
      dt = Math.min(dt, 1 / 30);
      const x = handX();
      if (Number.isNaN(prevX)) prevX = x;
      const vel = (x - prevX) / dt; prevX = x;
      const targetLean = Math.max(-MAX, Math.min(MAX, vel * GAIN));
      swayVel += (STIFF * (targetLean - sway) - DAMP * swayVel) * dt;
      sway += swayVel * dt;
      hero.style.setProperty('--vine-sway', sway.toFixed(3));
      if (running) raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!running) { running = true; last = performance.now(); prevX = NaN; raf = requestAnimationFrame(frame); } };
    const stop = () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0 });
    io.observe(hero);
    return () => { io.disconnect(); stop(); };
  }, []);

  // Reveal the headline lines once the hero is in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll('.reveal, .reveal-clip').forEach((el, i) => {
              setTimeout(() => el.classList.add('visible'), i * 90);
            });
          }
        });
      },
      { threshold: 0.1 }
    );
    if (heroRef.current) observer.observe(heroRef.current);
    return () => observer.disconnect();
  }, []);

  const handlePrimary = () => {
    if (isLoggedIn) navigate('/dashboard');
    else onSignupOpen();
  };

  return (
    <section ref={heroRef} id="hero" className="hero-static relative overflow-hidden">

      {/* z-0 — headline sits BEHIND the hands (3D depth): the reaching hands cross
          the two lines. "Reimagined." is the accent payoff.

          The forearm used to swallow the "Re" entirely. The fix is composition, not
          effects: the block is pushed up hard so line 2 clears most of the arm, and
          the type is larger so what still gets crossed stays readable. Note the two
          pull against each other — a bigger face makes line 1 taller, which pushes
          line 2 back down into the arm — so the size increase is deliberately modest
          and the upward push does most of the work.

          The desktop padding has a rem floor via max(): pure vh would collide with
          the navbar on short viewports. Mobile keeps its own larger padding, because
          down there the hands sit below the headline and there is nothing to clear. */}
      <div className="absolute inset-0 z-0 flex items-start justify-center px-4 pt-[15vh] sm:pt-[max(4.8rem,8.5vh)] pointer-events-none">
        <h1
          className="hero-headline font-gasdrifo font-normal text-center leading-[0.96] tracking-[-0.005em]"
          style={{ color: 'var(--ink)', fontSize: 'clamp(3.9rem, 11.6vw, 9.6rem)' }}
        >
          <span className="reveal-clip block overflow-hidden" style={{ transitionDelay: '0ms' }}>Creation,</span>
          <span className="reveal-clip block overflow-hidden" style={{ transitionDelay: '120ms', color: 'var(--accent-ink)' }}>Reimagined.</span>
        </h1>
      </div>

      {/* z-10 — the hands (transparent PNGs) in front of the headline. Two halves
          recompose the reference art full-width; on scroll they APPROACH. The human
          hand is a STATIC grayscale etching; a colored vines/flowers layer fades in
          on approach (only the botanicals bloom) AND gently sways (the vines come
          alive) while the hand itself stays still. Light mode adds a dark backing.

          On `top`: the wrap is centred (translate-y-1/2), so the art's TOP edge sits at
          (top − half its height), and its height is width-driven — 100vw × 1882/3344 ≈
          56.28vw, hence the 28.14vw half. A bare 55% therefore lets the artwork ride UP
          as the window gets shorter: at 1440×700 the forearm climbed back over the
          headline and "Reimagined." read as "nagined" again. The max() floors the art's
          top edge near 90px from the viewport top — exactly where it lands at 1440×900 —
          so the headline/artwork relationship no longer depends on window height. It is
          neutral at 1440×900 and only bites when 55% would push the art too high. */}
      <div className="absolute inset-0 z-10 pointer-events-none" aria-hidden="true">
        <div
          className="hero-hands-wrap absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ top: 'max(55%, calc(28.14vw + 90px))', width: '100vw', aspectRatio: '3344 / 1882' }}
        >
          {/* small soft accent halo at the fingertip touch point */}
          <div className="hero-glow absolute" aria-hidden="true" />
          {/* one-shot purple-white shimmer at the gap when a theme transition ends */}
          <div className="hero-fingertip-shimmer absolute" aria-hidden="true" />
          {/* human group carries the approach; base is static, vines colorize + sway */}
          <div className="hero-human-group absolute inset-0">
            <img className="hero-hand hero-hand-base absolute left-0 top-0 h-full" style={{ width: `${HUMAN_PCT}%` }} src={siteMediaUrl('public/hero-human-uncolored.webp')} alt="" />
            {/* dark-mode only: blurred copy behind the vines → a colour-matched glow */}
            <img className="hero-vines-glow absolute left-0 top-0 h-full" style={{ width: `${HUMAN_PCT}%` }} src={siteMediaUrl('public/hero-vines.webp')} alt="" aria-hidden="true" />
            <img className="hero-vines absolute left-0 top-0 h-full" style={{ width: `${HUMAN_PCT}%` }} src={siteMediaUrl('public/hero-vines.webp')} alt="" />
          </div>
          <img className="hero-hand hero-hand-robot absolute right-0 top-0 h-full" style={{ width: `${ROBOT_PCT}%` }} src={siteMediaUrl('public/hero-robot.webp')} alt="CloutKart AI" />
        </div>
      </div>



      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center text-center px-4 pb-12 sm:pb-16 pointer-events-none">
        {/* The measured span of the process, stated as a dimension. One sanctioned
            number, above the fold, in the drawing's own language. */}
        <div className="bp-dim w-full max-w-[19rem] sm:max-w-lg mb-5 sm:mb-7 animate-fade-up delay-100" aria-hidden="true">
          <span className="bp-dim-end">Brief</span>
          <span className="bp-dim-rule bp-dim-rule--start" />
          <span className="bp-dim-value">Total cycle 48h</span>
          <span className="bp-dim-rule bp-dim-rule--end" />
          <span className="bp-dim-end">Live</span>
        </div>

        <p className="hero-frost text-sm sm:text-lg leading-relaxed max-w-2xl mb-5 sm:mb-6 px-5 py-3.5 sm:px-8 sm:py-5 animate-fade-up delay-200" style={{ color: 'var(--ink)' }}>
          Your creative output runs on a production line: brief, concept, variants, review, export.
          CloutKart <span className="font-semibold" style={{ color: 'var(--accent-ink)' }}>automates the
          repetitive stretches of it</span> and tunes every run against what converted last time.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 animate-fade-up delay-300 pointer-events-auto">
          <button onClick={handlePrimary} className="btn-primary text-sm sm:text-base">
            Start a Production Run
            <ArrowRight size={15} />
          </button>
          <a href="#assembly" className="btn-secondary text-sm sm:text-base">
            See the Pipeline
          </a>
        </div>
      </div>
    </section>
  );
}
