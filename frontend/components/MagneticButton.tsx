"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Magnetic cursor-attraction button with 3D tilt.
 * Uses GPU-composited transforms only (translate + rotate) for 60fps.
 */
export default function MagneticButton({
  children,
  className = "",
  strength = 0.35,
  onClick,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springConfig = { damping: 15, stiffness: 200, mass: 0.12 };
  const magneticX = useSpring(x, springConfig);
  const magneticY = useSpring(y, springConfig);

  // Subtle 3D tilt
  const rotateX = useTransform(magneticY, [-18, 18], [4, -4]);
  const rotateY = useTransform(magneticX, [-18, 18], [-4, 4]);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    x.set((e.clientX - cx) * strength);
    y.set((e.clientY - cy) * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      style={{
        x: magneticX,
        y: magneticY,
        rotateX,
        rotateY,
        willChange: "transform",
        transformStyle: "preserve-3d",
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 18 }}
      className={`relative inline-flex items-center justify-center select-none cursor-pointer focus:outline-none ${className}`}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}
