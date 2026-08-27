"use client";

import React, { ReactNode } from "react";
import { useScroll, useTransform, motion } from "framer-motion";
import { ChevronDown, Droplets, Gauge, ShieldCheck, Sparkles, Waves } from "lucide-react";

interface ImmersiveScrollWaterProps {
  children: ReactNode;
}

export default function ImmersiveScrollWater({
  children,
}: ImmersiveScrollWaterProps) {
  // 1. Track scroll progress with high precision
  const { scrollYProgress } = useScroll();

  // 2. Scroll Transforms
  // Water Y-axis draining drop: drops down from 0% to 100% over first 42% of scroll
  const waterY = useTransform(scrollYProgress, [0, 0.42], ["0%", "100%"]);
  
  // Water evaporation opacity: smoothly dissolves as bottom drains
  const waterOpacity = useTransform(scrollYProgress, [0.32, 0.52], [1, 0]);
  
  // Dashboard emerging scale & opacity
  const dashScale = useTransform(scrollYProgress, [0.1, 0.48], [0.96, 1]);
  const dashOpacity = useTransform(scrollYProgress, [0.08, 0.32], [0.7, 1]);
  
  // Background transition: deep aquatic slate to crisis-ready dark indigo
  const bgColor = useTransform(
    scrollYProgress,
    [0.25, 0.6],
    ["#0b1120", "#131f37"]
  );

  // Hero section fade-out & lift as user scrolls
  const heroOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 0.28], [0, -70]);

  const handleScrollDown = () => {
    window.scrollTo({
      top: window.innerHeight * 0.88,
      behavior: "smooth",
    });
  };

  return (
    <motion.div
      style={{ backgroundColor: bgColor }}
      className="relative min-h-[200vh] w-full text-slate-100 selection:bg-cyan-500/30 overflow-x-hidden"
    >
      {/* ── 1. The Hook: Fullscreen Hero Section (Foreground) ── */}
      <motion.section
        style={{ opacity: heroOpacity, y: heroY }}
        className="h-screen w-full flex flex-col items-center justify-center relative z-30 px-4 text-center pointer-events-auto"
      >
        {/* Background ambient liquid glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
          <div className="w-[700px] h-[700px] rounded-full bg-cyan-500/15 blur-[140px] -translate-y-12 animate-pulse" />
          <div className="w-[500px] h-[500px] rounded-full bg-blue-600/15 blur-[120px] translate-y-24" />
        </div>

        {/* Municipal Badge */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-bold tracking-wider uppercase mb-6 backdrop-blur-md shadow-[0_0_25px_rgba(34,211,238,0.25)]">
          <Droplets className="w-4 h-4 text-cyan-400 animate-bounce" />
          <span>Kangeyam Municipal Water Grid · Real-Time Optimization</span>
        </div>

        {/* Title */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight max-w-4xl mb-4">
          <span className="text-white drop-shadow-lg">
            AquaFair
          </span>
          <br />
          <span className="bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-300 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(34,211,238,0.4)]">
            Algorithmic Water Equity
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-white/90 text-sm sm:text-base md:text-lg max-w-2xl mx-auto mb-10 leading-relaxed font-semibold drop-shadow-md">
          Experience realistic liquid physics and dynamic municipal redistribution.
          Scroll down to simulate reservoir drainage, trigger automated equity constraints,
          and protect essential human survival baselines.
        </p>

        {/* Hero Interactive Scroll Button */}
        <button
          onClick={handleScrollDown}
          className="group flex flex-col items-center gap-3.5 cursor-pointer select-none transition-transform active:scale-95"
        >
          <div className="flex items-center gap-3 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500/30 via-blue-600/30 to-indigo-600/30 hover:from-cyan-500/45 hover:to-blue-600/45 border border-cyan-400/60 hover:border-cyan-300 text-cyan-100 hover:text-white font-extrabold text-xs sm:text-sm tracking-widest uppercase transition-all shadow-[0_0_35px_rgba(34,211,238,0.35)] backdrop-blur-xl">
            <Waves className="w-4 h-4 text-cyan-300 group-hover:rotate-12 transition-transform" />
            <span>SCROLL TO DRAIN SUPPLY</span>
          </div>

          <div className="w-11 h-11 rounded-full bg-slate-900/90 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.3)] animate-bounce">
            <ChevronDown className="w-5 h-5" />
          </div>
        </button>
      </motion.section>

      {/* ── 2. The Realistic Water Layer (Background Physics Liquid Overlay) ─ */}
      <motion.div
        style={{
          y: waterY,
          opacity: waterOpacity,
        }}
        className="fixed inset-x-0 top-0 bottom-0 pointer-events-none z-10 overflow-hidden flex flex-col justify-end"
      >
        {/* Layered Liquid Wave SVG System */}
        <div className="relative w-full h-[360px] sm:h-[460px] shrink-0">
          <svg className="absolute w-0 h-0">
            <defs>
              <linearGradient id="grad-wave-deep" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0369a1" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#075985" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0c4a6e" stopOpacity="1" />
              </linearGradient>

              <linearGradient id="grad-wave-mid" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0284c7" stopOpacity="0.7" />
                <stop offset="40%" stopColor="#0369a1" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#075985" stopOpacity="0.98" />
              </linearGradient>

              <linearGradient id="grad-wave-front" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                <stop offset="30%" stopColor="#0284c7" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="0.95" />
              </linearGradient>

              <linearGradient id="grad-wave-foam" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="25%" stopColor="#a5f3fc" stopOpacity="0.75" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="75%" stopColor="#a5f3fc" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
              </linearGradient>

              <filter id="water-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
          </svg>

          {/* Wave Layer 3 (Deep Oceanic Swell - Heavy Abyssal Blue) */}
          <svg
            className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-realistic-3 opacity-90"
            viewBox="0 0 2880 400"
            preserveAspectRatio="none"
          >
            <path
              fill="url(#grad-wave-deep)"
              d="M 0,220 C 360,150 720,290 1080,210 C 1440,140 1800,280 2160,200 C 2520,130 2700,260 2880,220 L 2880,400 L 0,400 Z"
            />
          </svg>

          {/* Wave Layer 2 (Mid-water Azure Current) */}
          <svg
            className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-realistic-2 opacity-85"
            viewBox="0 0 2880 400"
            preserveAspectRatio="none"
          >
            <path
              fill="url(#grad-wave-mid)"
              d="M 0,180 C 400,260 760,110 1140,190 C 1520,270 1900,120 2280,180 C 2560,240 2760,130 2880,180 L 2880,400 L 0,400 Z"
            />
          </svg>

          {/* Wave Layer 1 (Surface Translucent Turquoise Wave) */}
          <svg
            className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-realistic-1 opacity-90"
            viewBox="0 0 2880 400"
            preserveAspectRatio="none"
          >
            <path
              fill="url(#grad-wave-front)"
              d="M 0,140 C 320,80 640,220 1000,140 C 1360,60 1720,200 2080,130 C 2440,70 2720,190 2880,140 L 2880,400 L 0,400 Z"
            />
          </svg>

          {/* Surface Foam / Froth Crest Line (Bright White-Cyan Edge) */}
          <svg
            className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-foam pointer-events-none"
            viewBox="0 0 2880 400"
            preserveAspectRatio="none"
          >
            <path
              fill="none"
              stroke="url(#grad-wave-foam)"
              strokeWidth="4.5"
              filter="url(#water-glow)"
              d="M 0,140 C 320,80 640,220 1000,140 C 1360,60 1720,200 2080,130 C 2440,70 2720,190 2880,140"
            />
          </svg>

          {/* Bioluminescent Specular Highlights along wave peak */}
          <div className="absolute bottom-[240px] sm:bottom-[310px] inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-200 to-transparent blur-xs opacity-90 shadow-[0_0_20px_rgba(255,255,255,0.9)]" />
        </div>

        {/* Deep Water Volumetric Basin */}
        <div className="w-full h-screen bg-gradient-to-b from-[#0c4a6e] via-[#082f49] to-[#020617] relative overflow-hidden">
          {/* Dynamic Underwater Light Caustics Web */}
          <div className="absolute inset-0 underwater-caustics" />

          {/* Sunlight Shafts Filtering Through Water */}
          <div className="absolute -top-10 left-[12%] w-32 h-[80vh] sunray-beam" />
          <div
            className="absolute -top-10 left-[48%] w-44 h-[85vh] sunray-beam"
            style={{ animationDelay: "3s" }}
          />
          <div
            className="absolute -top-10 left-[78%] w-36 h-[75vh] sunray-beam"
            style={{ animationDelay: "5.5s" }}
          />

          {/* Physics Glass Bubbles Rising Naturally */}
          <div
            className="glass-bubble w-4 h-4 left-[14%] bottom-[5%]"
            style={
              {
                "--bubble-duration": "6.8s",
                "--bubble-delay": "0.2s",
              } as React.CSSProperties
            }
          />
          <div
            className="glass-bubble w-6 h-6 left-[28%] bottom-[2%]"
            style={
              {
                "--bubble-duration": "8.4s",
                "--bubble-delay": "2.1s",
              } as React.CSSProperties
            }
          />
          <div
            className="glass-bubble w-3 h-3 left-[42%] bottom-[8%]"
            style={
              {
                "--bubble-duration": "5.6s",
                "--bubble-delay": "1.4s",
              } as React.CSSProperties
            }
          />
          <div
            className="glass-bubble w-7 h-7 left-[58%] bottom-[4%]"
            style={
              {
                "--bubble-duration": "9.2s",
                "--bubble-delay": "3.8s",
              } as React.CSSProperties
            }
          />
          <div
            className="glass-bubble w-3.5 h-3.5 left-[72%] bottom-[6%]"
            style={
              {
                "--bubble-duration": "6.2s",
                "--bubble-delay": "0.9s",
              } as React.CSSProperties
            }
          />
          <div
            className="glass-bubble w-5 h-5 left-[86%] bottom-[3%]"
            style={
              {
                "--bubble-duration": "7.9s",
                "--bubble-delay": "4.5s",
              } as React.CSSProperties
            }
          />
          <div
            className="glass-bubble w-2.5 h-2.5 left-[93%] bottom-[10%]"
            style={
              {
                "--bubble-duration": "5.1s",
                "--bubble-delay": "2.7s",
              } as React.CSSProperties
            }
          />
        </div>
      </motion.div>

      {/* ── 3. The Content Wrapper (Main Interactive Dashboard) ─ */}
      <motion.div
        style={{
          scale: dashScale,
          opacity: dashOpacity,
        }}
        className="relative z-10 w-full transition-shadow duration-500"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
