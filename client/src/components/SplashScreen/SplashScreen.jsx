import React, { useState, useEffect, useRef } from 'react';

const SplashScreen = ({
  onFinish,
  progress = 0,
  statusMessage = 'Connecting to database...',
  errorMessage = '',
  retryIn = 0,
  onRetry,
  readyToDismiss = false,
}) => {
  const [fadeOut, setFadeOut] = useState(false);
  const [animDone, setAnimDone] = useState(false);
  const stageRef = useRef(null);
  const dotRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const animTimer = setTimeout(() => setAnimDone(true), 1650);
    return () => {
      clearTimeout(animTimer);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!animDone || !readyToDismiss) return;
    const fadeTimer = setTimeout(() => setFadeOut(true), 180);
    const finishTimer = setTimeout(() => onFinish?.(), 560);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [animDone, readyToDismiss, onFinish]);

  useEffect(() => {
    const stage = stageRef.current;
    const dot = dotRef.current;
    if (!stage || !dot) return;

    const NS = "http://www.w3.org/2000/svg";
    const svg = stage.querySelector('svg');
    const maskA = svg.querySelector('#mask-a');
    const maskB = svg.querySelector('#mask-b');
    const geo = svg.querySelector('#trace-geo');
    const glowGrad = svg.querySelector('#head-glow');
    const glowUse = svg.querySelector('#glow-layer');
    const sweepGrad = svg.querySelector('#sweep-grad');
    const sweepUse = svg.querySelector('#sweep-layer');
    const layerA = svg.querySelector('#layer-a');
    const layerB = svg.querySelector('#layer-b');
    const finalUse = svg.querySelector('#final-layer');

    const T_APPEAR = 100, T_DRAW = 1200, T_FINISH = 300;
    const LAG = 140;
    const MOVE_WEIGHT = 0.15;

    const C_LOOP = { x: 1048, y: 350 };
    const RAD = Math.PI / 180;

    function arcPts(c, r0, r1, a0, a1) {
      const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 1.5));
      const out = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, a = (a0 + (a1 - a0) * u) * RAD, r = r0 + (r1 - r0) * u;
        out.push([c.x + r * Math.cos(a), c.y + r * Math.sin(a)]);
      }
      return out;
    }

    function toD(p) {
      return "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L");
    }

    const items = [
      // V stroke: thick left stem down to apex, then tapered right stroke up
      {
        draw: true,
        w: 110,
        pts: [
          [175, 132],
          [295, 340],
          [416, 548],
          [555, 405],
          [685, 258],
          [780, 172],
          [858, 138],
        ],
      },
      // Fast jump to start of infinity loop tail
      { draw: false, pts: [[858, 138], [414, 154]] },
      // Infinity loop with tapered tails
      {
        draw: true,
        w: 110,
        pts: [
          [414, 154],
          [560, 225],
          [695, 348],
          [830, 470],
          [940, 542],
          [1040, 557],
          ...arcPts(C_LOOP, 204, 200, 92, -92),
          [945, 172],
          [853, 240],
          [740, 368],
          [625, 495],
          [510, 569],
        ],
      },
    ];

    let segs = [], total = 0, scale = 1;
    const head = { x: 175, y: 132 };

    const list = [];
    items.forEach((it, i) => {
      if (i > 0) {
        const prev = list[list.length - 1].pts;
        const a = prev[prev.length - 1], b = it.pts[0];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.5) list.push({ draw: false, pts: [a, b] });
      }
      list.push(it);
    });

    let acc = 0;
    list.forEach(it => {
      const d = toD(it.pts);
      const g = document.createElementNS(NS, "path");
      g.setAttribute("d", d);
      geo.appendChild(g);
      const len = g.getTotalLength();
      const seg = { draw: it.draw, len, cost: len * (it.draw ? 1 : MOVE_WEIGHT), start: acc, geo: g };
      if (it.draw) {
        ["a", "b"].forEach(k => {
          const p = document.createElementNS(NS, "path");
          p.setAttribute("d", d);
          p.setAttribute("fill", "none");
          p.setAttribute("stroke", "#fff");
          p.setAttribute("stroke-width", it.w);
          p.setAttribute("stroke-linecap", "round");
          p.setAttribute("stroke-linejoin", "round");
          p.setAttribute("stroke-dasharray", len + " " + len);
          p.setAttribute("stroke-dashoffset", len);
          (k === "a" ? maskA : maskB).appendChild(p);
          seg[k] = p;
        });
      }
      segs.push(seg);
      acc += seg.cost;
    });
    total = acc;

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function easeIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function ease(t) { return 0.3 * easeIO(t) + 0.7 * t; }

    function resize() { scale = stage.clientWidth / 1176; }
    window.addEventListener("resize", resize);
    resize();

    function render(d, lag) {
      let found = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (s.draw) {
          s.a.setAttribute("stroke-dashoffset", s.len * (1 - clamp01((d - s.start) / s.cost)));
          s.b.setAttribute("stroke-dashoffset", s.len * (1 - clamp01((d - lag - s.start) / s.cost)));
        }
        if (!found && (d <= s.start + s.cost || i === segs.length - 1)) {
          const p = clamp01((d - s.start) / s.cost);
          const pt = s.geo.getPointAtLength(p * s.len);
          head.x = pt.x;
          head.y = pt.y;
          found = true;
        }
      }
      glowGrad.setAttribute("cx", head.x);
      glowGrad.setAttribute("cy", head.y);
    }

    function placeDot(opacity, k) {
      dot.style.opacity = opacity;
      dot.style.transform = `translate3d(${(head.x - 120) * scale}px,${(head.y - 100) * scale}px,0) scale(${k})`;
    }

    function setSweep(sp) {
      if (sp <= 0 || sp >= 1) { sweepUse.setAttribute("opacity", 0); return; }
      const x = -250 + sp * (1176 + 600);
      sweepGrad.setAttribute("x1", x);
      sweepGrad.setAttribute("x2", x + 260);
      sweepUse.setAttribute("opacity", 1);
    }

    function setFinal(on) {
      finalUse.setAttribute("visibility", on ? "visible" : "hidden");
      layerA.setAttribute("visibility", on ? "hidden" : "visible");
      layerB.setAttribute("visibility", on ? "hidden" : "visible");
    }

    function showComplete() {
      setFinal(true);
      render(total + 1, 0);
      glowUse.setAttribute("opacity", 0);
      setSweep(0);
      dot.style.opacity = 0;
    }

    let t0 = 0;
    function frame(now) {
      const e = now - t0;
      if (e < T_APPEAR) {
        render(0, LAG);
        glowUse.setAttribute("opacity", 0);
        placeDot(clamp01(e / T_APPEAR), 1);
      } else if (e < T_APPEAR + T_DRAW) {
        render(ease((e - T_APPEAR) / T_DRAW) * total, LAG);
        glowUse.setAttribute("opacity", 1);
        placeDot(1, 1);
      } else if (e < T_APPEAR + T_DRAW + T_FINISH) {
        const f = e - T_APPEAR - T_DRAW;
        render(total, LAG * (1 - easeIO(clamp01(f / 350))));
        const k = f < 200 ? 1 + 0.9 * easeIO(f / 200) : 1.9 - 0.9 * clamp01((f - 200) / 220);
        placeDot(f < 200 ? 1 : 1 - clamp01((f - 200) / 220), k);
        glowUse.setAttribute("opacity", 1 - clamp01(f / 400));
        setSweep(f / T_FINISH);
      } else {
        showComplete();
        return;
      }
      rafRef.current = requestAnimationFrame(frame);
    }

    // Start animation
    setFinal(false);
    render(0, LAG);
    placeDot(0, 1);
    rafRef.current = requestAnimationFrame(now => { t0 = now; frame(now); });

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center transition-opacity duration-400 ${
        fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ background: '#14161a' }}
    >
      <div
        ref={stageRef}
        className="relative w-[76vw] max-w-[680px]"
        style={{ aspectRatio: '1176 / 500' }}
      >
        <svg
          viewBox="120 100 1176 500"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full block"
          style={{ overflow: 'visible' }}
          role="img"
          aria-label="Vision Eye Care logo"
        >
          <defs>
            <g id="logo-path">
              <path d="M142 132 L208 132 L434 522 C500 456 560 384 628 308 C700 226 780 157 858 138 C800 170 745 222 686 290 C600 390 520 490 440 569 L392 569 Z" />
              <path d="M510 569 C575 535 625 477 690 398 C735 343 795 266 860 207 C920 154 975 126 1048 126 C1180 126 1271 225 1271 350 C1271 482 1170 573 1035 573 C915 573 838 508 740 412 L698 372 L652 328 C575 255 500 185 414 154 C500 163 585 220 673 301 L718 343 L762 386 C860 482 940 541 1038 541 C1145 541 1222 458 1222 352 C1222 241 1150 169 1048 169 C975 169 915 204 853 267 C790 332 750 391 690 454 C625 524 570 560 510 569 Z" />
            </g>

            <mask id="mask-a" maskUnits="userSpaceOnUse" x="120" y="100" width="1176" height="500"></mask>
            <mask id="mask-b" maskUnits="userSpaceOnUse" x="120" y="100" width="1176" height="500"></mask>

            <linearGradient id="champagneGold" gradientUnits="userSpaceOnUse" x1="140" y1="120" x2="1280" y2="580">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="35%" stopColor="#E7B84A" />
              <stop offset="65%" stopColor="#C88A1A" />
              <stop offset="100%" stopColor="#F6D77A" />
            </linearGradient>

            <radialGradient id="head-glow" gradientUnits="userSpaceOnUse" cx="175" cy="132" r="140">
              <stop offset="0" stopColor="#F6D77A" stopOpacity="0.95" />
              <stop offset="0.45" stopColor="#F6D77A" stopOpacity="0.35" />
              <stop offset="1" stopColor="#F6D77A" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="sweep-grad" gradientUnits="userSpaceOnUse" x1="-250" y1="100" x2="10" y2="600">
              <stop offset="0" stopColor="#FFF0B3" stopOpacity="0" />
              <stop offset="0.5" stopColor="#FFF0B3" stopOpacity="0.8" />
              <stop offset="1" stopColor="#FFF0B3" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g id="trace-geo" fill="none" stroke="none"></g>

          <use id="layer-a" href="#logo-path" fill="#FFF0B3" mask="url(#mask-a)" />
          <use id="layer-b" href="#logo-path" fill="url(#champagneGold)" mask="url(#mask-b)" />
          <use id="glow-layer" href="#logo-path" fill="url(#head-glow)" mask="url(#mask-a)" opacity="0" />
          <use id="final-layer" href="#logo-path" fill="url(#champagneGold)" visibility="hidden" />
          <use id="sweep-layer" href="#logo-path" fill="url(#sweep-grad)" opacity="0" />
        </svg>

        <div
          ref={dotRef}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 'clamp(4px, 0.45vw, 6px)',
            height: 'clamp(4px, 0.45vw, 6px)',
            margin: 'calc(clamp(4px, 0.45vw, 6px) / -2) 0 0 calc(clamp(4px, 0.45vw, 6px) / -2)',
            borderRadius: '50%',
            background: '#FFF0B3',
            boxShadow: '0 0 6px 1px rgba(246,215,122,.9), 0 0 18px 5px rgba(231,184,74,.30)',
            opacity: 0,
            willChange: 'transform, opacity',
          }}
        />
      </div>
      <p className="mt-6 text-[11px] sm:text-xs font-light tracking-[0.42em] uppercase text-[#E7B84A]/90 select-none">
        VISION EYE CARE
      </p>

      {/* Database & Content Bootstrap Progress Bar */}
      <div className="mt-7 w-[78vw] max-w-[340px] flex flex-col items-center gap-2.5 px-2 select-none">
        <div
          className="w-full h-1.5 rounded-full overflow-hidden border border-white/10"
          style={{ background: 'rgba(255, 255, 255, 0.08)' }}
          role="progressbar"
          aria-valuenow={Math.round(Math.max(0, Math.min(100, progress)))}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{
              width: `${Math.max(4, Math.min(100, progress))}%`,
              background: errorMessage
                ? 'linear-gradient(90deg, #b45309 0%, #f59e0b 100%)'
                : 'linear-gradient(90deg, #C88A1A 0%, #E7B84A 55%, #FFF0B3 100%)',
              boxShadow: '0 0 12px rgba(231, 184, 74, 0.45)',
            }}
          />
        </div>

        <div className="w-full flex items-center justify-between text-[10px] sm:text-[11px] tracking-wider uppercase font-medium">
          <span className={errorMessage ? 'text-amber-300 truncate pr-2' : 'text-neutral-400 truncate pr-2'}>
            {statusMessage}
          </span>
          <span className="text-[#E7B84A] font-mono font-bold tabular-nums flex-shrink-0">
            {Math.round(Math.max(0, Math.min(100, progress)))}%
          </span>
        </div>

        {errorMessage && (
          <div className="mt-2 w-full rounded-xl border border-amber-500/25 bg-black/40 px-4 py-3 text-center space-y-2.5">
            <p className="text-[11px] text-amber-200/90 leading-relaxed">
              {errorMessage}
            </p>
            <div className="flex items-center justify-center gap-3">
              {retryIn > 0 && (
                <span className="text-[10px] font-mono text-neutral-400">
                  Retrying in {retryIn}s...
                </span>
              )}
              {typeof onRetry === 'function' && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-3.5 py-1.5 rounded-lg bg-[#E7B84A] hover:bg-[#FFF0B3] text-[#14161a] text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Retry Now
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SplashScreen;
