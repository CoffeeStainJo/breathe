import { useState, useEffect, useRef, useCallback } from "react";

const PM = 4000, TM = 16000;
const PHASES = [
  { label: "Inhale", sub: "breathe in slowly", color: "#22d3ee", rgb: "34,211,238" },
  { label: "Hold", sub: "hold your breath", color: "#a78bfa", rgb: "167,139,250" },
  { label: "Exhale", sub: "breathe out gently", color: "#f472b6", rgb: "244,114,182" },
  { label: "Hold", sub: "rest in emptiness", color: "#60a5fa", rgb: "96,165,250" },
];
const ease = t => -(Math.cos(Math.PI * t) - 1) / 2;

const STARS = Array.from({ length: 55 }, (_, i) => ({
  id: i,
  left: `${(i * 73 + 11) % 100}%`,
  top: `${(i * 61 + 7) % 100}%`,
  size: 0.6 + (i % 5) * 0.35,
  delay: `${(i * 0.37) % 6}s`,
  dur: `${2.5 + (i % 5) * 0.4}s`,
}));

const CX = 195, CY = 195, BOX = 216, HALF = 108;
const ARC_R = 176, ARC_C = parseFloat((2 * Math.PI * ARC_R).toFixed(2));

export default function App() {
  const [playing, setPlaying] = useState(false);
  const [pi, setPi] = useState(0);
  const [sec, setSec] = useState(4);

  const orbRef = useRef(null);
  const r1Ref = useRef(null);
  const r2Ref = useRef(null);
  const r3Ref = useRef(null);
  const dotRef = useRef(null);
  const dg1Ref = useRef(null);
  const dg2Ref = useRef(null);
  const boxRef = useRef(null);
  const arcRef = useRef(null);
  const bgRef = useRef(null);

  const rafRef = useRef(null);
  const elRef = useRef(0);
  const lastTsRef = useRef(null);
  const lastPiRef = useRef(-1);
  const lastSecRef = useRef(-1);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    lastTsRef.current = null;
  }, []);

  const tick = useCallback((ts) => {
    if (!lastTsRef.current) lastTsRef.current = ts;
    elRef.current = (elRef.current + (ts - lastTsRef.current)) % TM;
    lastTsRef.current = ts;

    const e = elRef.current;
    const pi = Math.floor(e / PM) % 4;
    const pt = (e % PM) / PM;
    const ph = PHASES[pi];
    const cp = e / TM;

    const s = pi === 0 ? 0.36 + ease(pt) * 0.64
      : pi === 1 ? 1.0
        : pi === 2 ? 1.0 - ease(pt) * 0.64
          : 0.36;

    let dx, dy;
    if (pi === 0) { dx = CX - HALF + pt * BOX; dy = CY - HALF; }
    else if (pi === 1) { dx = CX + HALF; dy = CY - HALF + pt * BOX; }
    else if (pi === 2) { dx = CX + HALF - pt * BOX; dy = CY + HALF; }
    else { dx = CX - HALF; dy = CY + HALF - pt * BOX; }

    if (orbRef.current) {
      orbRef.current.style.transform = `scale(${s.toFixed(4)})`;
      orbRef.current.style.boxShadow =
        `0 0 ${(18 * s) | 0}px rgba(${ph.rgb},.65),` +
        `0 0 ${(65 * s) | 0}px rgba(${ph.rgb},.28),` +
        `0 0 ${(115 * s) | 0}px rgba(${ph.rgb},.1)`;
    }

    [[r1Ref, 0.4, 0.22], [r2Ref, 0.85, 0.13], [r3Ref, 1.4, 0.07]].forEach(([r, f, mo]) => {
      if (r.current) {
        r.current.style.transform = `scale(${(1 + s * f).toFixed(4)})`;
        r.current.style.opacity = (mo * s).toFixed(4);
      }
    });

    [dotRef, dg1Ref, dg2Ref].forEach(r => {
      if (r.current) {
        r.current.setAttribute("cx", dx.toFixed(1));
        r.current.setAttribute("cy", dy.toFixed(1));
      }
    });

    if (arcRef.current)
      arcRef.current.setAttribute("stroke-dashoffset", (ARC_C * (1 - cp)).toFixed(2));

    if (pi !== lastPiRef.current) {
      lastPiRef.current = pi;
      if (orbRef.current)
        orbRef.current.style.background =
          `radial-gradient(circle at 38% 32%,rgba(255,255,255,.2),` +
          `rgba(${ph.rgb},.78) 45%,rgba(${ph.rgb},.16) 75%,transparent)`;
      [boxRef, arcRef].forEach(r => { if (r.current) r.current.setAttribute("stroke", ph.color); });
      [r1Ref, r2Ref, r3Ref].forEach(r => { if (r.current) r.current.style.borderColor = ph.color; });
      [dotRef, dg1Ref, dg2Ref].forEach(r => { if (r.current) r.current.setAttribute("fill", ph.color); });
      if (bgRef.current)
        bgRef.current.style.background =
          `radial-gradient(circle at 50% 50%,rgba(${ph.rgb},.11) 0%,transparent 65%)`;
      setPi(pi);
    }

    const ns = Math.max(1, Math.ceil(PM * (1 - pt) / 1000));
    if (ns !== lastSecRef.current) { lastSecRef.current = ns; setSec(ns); }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(registration => {
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New content is available, notify user
                if (confirm('New version available! Would you like to update?')) {
                  window.location.reload();
                }
              }
            });
          });
        })
        .catch(error => console.log('Service worker registration failed:', error));
    }
  }, []);

  useEffect(() => {
    if (playing) rafRef.current = requestAnimationFrame(tick);
    else stop();
    return stop;
  }, [playing, tick, stop]);

  const handlePlay = () => {
    if (!playing) {
      elRef.current = 0;
      lastPiRef.current = -1;
      lastSecRef.current = -1;
      setPi(0); setSec(4);
    }
    setPlaying(p => !p);
  };

  const ph = PHASES[pi];

  return (
    <>
      <style>{`
        @keyframes tw { 0%,100%{opacity:.07} 50%{opacity:.6} }
        @keyframes ip { 0%{transform:scale(1);opacity:.2} 100%{transform:scale(2.1);opacity:0} }
        @keyframes ip2 { 0%{transform:scale(1);opacity:.12} 100%{transform:scale(2.6);opacity:0} }
        html,body { background:#02040b; margin:0; padding:0; overscroll-behavior:none; }
        * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
        button:active { opacity:.65; transform:scale(0.95); }
      `}</style>

      <div style={{
        height: "100svh",
        paddingTop: "max(52px,env(safe-area-inset-top,0px))",
        paddingBottom: "max(40px,env(safe-area-inset-bottom,0px))",
        background: "linear-gradient(155deg,#020409 0%,#050d1c 50%,#020409 100%)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "space-between",
        overflow: "hidden", position: "relative",
        fontFamily: "Georgia,'Times New Roman',serif",
        WebkitFontSmoothing: "antialiased", userSelect: "none",
      }}>

        {/* Stars */}
        {STARS.map(s => (
          <div key={s.id} style={{
            position: "absolute", left: s.left, top: s.top,
            width: `${s.size}px`, height: `${s.size}px`,
            borderRadius: "50%", background: "#dde8f8",
            animation: `tw ${s.dur} ${s.delay} ease-in-out infinite`,
            pointerEvents: "none",
          }} />
        ))}

        {/* Header */}
        <div style={{ textAlign: "center", zIndex: 1 }}>
          <div style={{
            fontSize: "10px", letterSpacing: ".28em",
            color: "rgba(148,163,184,.75)", textTransform: "uppercase",
          }}>
            Box Breathing
          </div>
          <div style={{
            fontSize: "9px", letterSpacing: ".22em",
            color: "rgba(148,163,184,.5)", marginTop: "4px",
          }}>
            4 &middot; 4 &middot; 4 &middot; 4
          </div>
        </div>

        {/* Visualization */}
        <div style={{ position: "relative", width: "390px", height: "390px", flexShrink: 0 }}>

          {/* Ambient background glow */}
          <div ref={bgRef} style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            background: `radial-gradient(circle at 50% 50%,rgba(34,211,238,.09) 0%,transparent 65%)`,
            transition: "background 1.8s ease",
          }} />

          {/* Expansion rings */}
          {[r3Ref, r2Ref, r1Ref].map((ref, i) => (
            <div key={i} ref={ref} style={{
              position: "absolute", top: "50%", left: "50%",
              width: "130px", height: "130px",
              marginLeft: "-65px", marginTop: "-65px",
              borderRadius: "50%", border: "0.75px solid #22d3ee",
              opacity: 0, pointerEvents: "none",
              willChange: "transform,opacity",
              transition: "border-color 1.5s ease",
            }} />
          ))}

          {/* Idle pulse rings (only when paused) */}
          {!playing && (<>
            <div style={{
              position: "absolute", top: "50%", left: "50%",
              width: "130px", height: "130px",
              marginLeft: "-65px", marginTop: "-65px",
              borderRadius: "50%", border: "1px solid rgba(34,211,238,.3)",
              animation: "ip 2.8s ease-out infinite", pointerEvents: "none",
            }} />
            <div style={{
              position: "absolute", top: "50%", left: "50%",
              width: "130px", height: "130px",
              marginLeft: "-65px", marginTop: "-65px",
              borderRadius: "50%", border: "1px solid rgba(34,211,238,.18)",
              animation: "ip2 2.8s 1s ease-out infinite", pointerEvents: "none",
            }} />
          </>)}

          {/* Breathing orb */}
          <div ref={orbRef} style={{
            position: "absolute", top: "50%", left: "50%",
            width: "130px", height: "130px",
            marginLeft: "-65px", marginTop: "-65px",
            borderRadius: "50%",
            background: "radial-gradient(circle at 38% 32%,rgba(255,255,255,.2),rgba(34,211,238,.78) 45%,rgba(34,211,238,.16) 75%,transparent)",
            transform: "scale(0.36)", transformOrigin: "center",
            willChange: "transform,box-shadow",
            pointerEvents: "none",
            transition: "background 1.5s ease",
          }} />

          {/* SVG: arc + box + dot */}
          <svg width="390" height="390" viewBox="0 0 390 390"
            style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
            <defs>
              <filter id="gA" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="4.5" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              <filter id="gB" x="-200%" y="-200%" width="500%" height="500%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>

            {/* Arc track */}
            <circle cx="195" cy="195" r={ARC_R}
              fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />

            {/* Progress arc */}
            <circle ref={arcRef}
              cx="195" cy="195" r={ARC_R}
              fill="none" stroke="#22d3ee" strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray={ARC_C}
              strokeDashoffset={ARC_C}
              transform="rotate(-90,195,195)"
            />

            {/* Box outline */}
            <rect ref={boxRef}
              x={CX - HALF} y={CY - HALF} width={BOX} height={BOX}
              rx="16" fill="none" stroke="#22d3ee"
              strokeWidth="0.75" strokeOpacity="0.3" />

            {/* Corner accents */}
            {[[CX - HALF, CY - HALF], [CX + HALF, CY - HALF], [CX + HALF, CY + HALF], [CX - HALF, CY + HALF]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="2.5"
                fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.75" />
            ))}

            {/* Dot outer glow */}
            <circle ref={dg2Ref} cx={CX - HALF} cy={CY - HALF}
              r="24" fill="#22d3ee" opacity="0.16" filter="url(#gB)" />

            {/* Dot inner glow */}
            <circle ref={dg1Ref} cx={CX - HALF} cy={CY - HALF}
              r="9" fill="#22d3ee" opacity="0.55" filter="url(#gA)" />

            {/* Dot core */}
            <circle ref={dotRef} cx={CX - HALF} cy={CY - HALF}
              r="4.5" fill="#22d3ee" />
          </svg>
        </div>

        {/* Phase label */}
        <div style={{ textAlign: "center", zIndex: 1, minHeight: "70px" }}>
          <div style={{
            fontSize: "44px", fontWeight: "300",
            letterSpacing: ".05em", lineHeight: 1,
            color: playing ? ph.color : "rgba(148,163,184,.18)",
            textShadow: playing ? `0 0 34px rgba(${ph.rgb},.9)` : "none",
            transition: "color 1s ease, text-shadow 1s ease",
          }}>
            {playing ? ph.label : "· · · ·"}
          </div>
          <div style={{
            fontSize: "12px", fontStyle: "italic",
            letterSpacing: ".1em", marginTop: "11px",
            color: "rgba(148,163,184,.4)",
          }}>
            {playing ? ph.sub : "tap to begin"}
          </div>
        </div>

        {/* Countdown */}
        <div style={{
          fontSize: "50px", fontWeight: "300",
          color: "rgba(226,232,240,.65)",
          lineHeight: 1, textAlign: "center",
          visibility: playing ? "visible" : "hidden",
          minHeight: "50px", zIndex: 1,
        }}>
          {sec}
        </div>

        {/* Play / Pause */}
        <button onClick={handlePlay} style={{
          width: "70px", height: "70px", borderRadius: "50%",
          background: "rgba(255,255,255,.025)",
          border: `0.75px solid ${playing ? "rgba(255,255,255,.09)" : "rgba(34,211,238,.25)"}`,
          cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center",
          outline: "none", zIndex: 1,
          transition: "border-color .4s ease, box-shadow .4s ease, opacity .15s, transform .15s",
          boxShadow: playing
            ? "none"
            : "0 0 30px rgba(34,211,238,.1),inset 0 0 0 1px rgba(34,211,238,.05)",
        }}>
          {playing
            ? <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="3" y="3" width="4" height="12" rx="1.5" fill="rgba(226,232,240,.6)" />
              <rect x="11" y="3" width="4" height="12" rx="1.5" fill="rgba(226,232,240,.6)" />
            </svg>
            : <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M5 2.5L16 9L5 15.5V2.5Z" fill="rgba(226,232,240,.6)" />
            </svg>
          }
        </button>

      </div>
    </>
  );
}