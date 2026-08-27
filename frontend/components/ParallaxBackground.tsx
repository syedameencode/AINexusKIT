"use client";

import React, { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/**
 * Multi-plane parallax depth background.
 * Uses VERY subtle ambient glow orbs that never interfere with text readability.
 * All animations are GPU-composited (translate3d only).
 */
export default function ParallaxBackground() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 35, stiffness: 50, mass: 1.2 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // Parallax planes — subtle shifts only
  const orb1X = useTransform(smoothX, [-1, 1], [-30, 30]);
  const orb1Y = useTransform(smoothY, [-1, 1], [-25, 25]);

  const orb2X = useTransform(smoothX, [-1, 1], [20, -20]);
  const orb2Y = useTransform(smoothY, [-1, 1], [25, -25]);

  const gridX = useTransform(smoothX, [-1, 1], [-8, 8]);
  const gridY = useTransform(smoothY, [-1, 1], [-6, 6]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      mouseX.set((e.clientX / innerWidth) * 2 - 1);
      mouseY.set((e.clientY / innerHeight) * 2 - 1);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 0 }}
    >
      {/* Ambient cyan orb — very faint, behind everything */}
      <motion.div
        style={{
          x: orb1X,
          y: orb1Y,
          willChange: "transform",
        }}
        className="absolute top-[-8%] left-[12%] w-[500px] h-[500px] rounded-full bg-cyan-500/[0.06] blur-[160px]"
      />

      {/* Ambient indigo orb — very faint */}
      <motion.div
        style={{
          x: orb2X,
          y: orb2Y,
          willChange: "transform",
        }}
        className="absolute top-[45%] right-[8%] w-[450px] h-[450px] rounded-full bg-indigo-600/[0.05] blur-[150px]"
      />

      {/* Ultra-subtle grid — nearly invisible, adds depth perception */}
      <motion.div
        style={{
          x: gridX,
          y: gridY,
          willChange: "transform",
        }}
        className="absolute inset-0 opacity-[0.02] bg-[linear-gradient(to_right,#38bdf8_1px,transparent_1px),linear-gradient(to_bottom,#38bdf8_1px,transparent_1px)] bg-[size:52px_52px]"
      />
    </div>
  );
}
