import React, { useRef, useEffect, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'motion/react';

interface ParallaxLayerProps {
  children: React.ReactNode;
  speed?: number; // Speed multiplier (e.g. -0.2 for slower scroll up, 0.2 for scroll down)
  className?: string;
  style?: React.CSSProperties;
}

/**
 * High-performance, GPU-accelerated scroll parallax layer.
 * Uses motion/react scroll progress and respects prefers-reduced-motion.
 */
export const ParallaxLayer: React.FC<ParallaxLayerProps> = ({
  children,
  speed = 0.15,
  className = '',
  style = {}
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start']
  });

  // Calculate translation range based on speed multiplier
  const rangeMultiplier = speed * 100;
  const rawY = useTransform(scrollYProgress, [0, 1], [-rangeMultiplier, rangeMultiplier]);
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.2 });

  return (
    <div ref={ref} className={`relative ${className}`} style={style}>
      <motion.div
        style={{
          y: shouldReduceMotion ? 0 : smoothY,
          willChange: 'transform'
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

interface FloatingElementProps {
  children: React.ReactNode;
  duration?: number;
  yOffset?: number;
  xOffset?: number;
  rotateOffset?: number;
  className?: string;
  delay?: number;
}

/**
 * Subtle floating ambient motion for background icons and decorative badges.
 */
export const FloatingElement: React.FC<FloatingElementProps> = ({
  children,
  duration = 7,
  yOffset = 8,
  xOffset = 4,
  rotateOffset = 2,
  className = '',
  delay = 0
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      animate={{
        y: [-yOffset, yOffset, -yOffset],
        x: [-xOffset, xOffset, -xOffset],
        rotate: [-rotateOffset, rotateOffset, -rotateOffset]
      }}
      transition={{
        duration,
        repeat: Infinity,
        ease: 'easeInOut',
        delay
      }}
      className={className}
      style={{ willChange: 'transform' }}
    >
      {children}
    </motion.div>
  );
};

interface MouseParallaxContainerProps {
  children: React.ReactNode;
  intensity?: number;
  className?: string;
}

/**
 * Desktop interactive mouse tilt & depth container.
 * Automatically disables on touch devices and small screens for max mobile performance.
 */
export const MouseParallaxContainer: React.FC<MouseParallaxContainerProps> = ({
  children,
  intensity = 15,
  className = ''
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isDesktop, setIsDesktop] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    // Check desktop capabilities
    const checkDesktop = () => {
      const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
      const isWideScreen = window.innerWidth >= 768;
      setIsDesktop(hasFinePointer && isWideScreen);
    };

    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDesktop || shouldReduceMotion) return;
    const { clientX, clientY } = e;
    const x = (clientX / (window.innerWidth || 1) - 0.5) * intensity;
    const y = (clientY / (window.innerHeight || 1) - 0.5) * intensity;
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
    >
      {children}
    </div>
  );
};
