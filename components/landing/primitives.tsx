"use client";

import { motion, useScroll, useSpring, type Variants } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utilities";

const EASE = [0.22, 1, 0.36, 1] as const;

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 1.2, ease: EASE } },
};

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "p" | "h2" | "h3" | "li" | "span";
  amount?: number;
};

export const Reveal = ({ children, className, delay = 0, as = "div", amount = 0.5 }: RevealProps) => {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={revealVariants}
      transition={{ delay }}
    >
      {children}
    </Tag>
  );
};

/** Staggered children reveal. Children should use `revealVariants`. */
export const Stagger = ({
  children,
  className,
  stagger = 0.18,
  delay = 0,
  amount = 0.3,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
  amount?: number;
}) => (
  <motion.div
    className={className}
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount }}
    variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
  >
    {children}
  </motion.div>
);

export const SectionMarker = ({ index, label, className }: { index: string; label: string; className?: string }) => (
  <Reveal className={cn("flex items-center gap-4 text-[11px] uppercase tracking-[0.32em] text-muted", className)}>
    <span className="font-serif text-sm tracking-normal text-gold">{index}</span>
    <motion.span
      className="h-px w-12 origin-left bg-gold/50"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
    />
    <span>{label}</span>
  </Reveal>
);

export const ScrollProgress = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-px origin-left bg-gradient-to-r from-gold/0 via-gold to-gold/0"
      style={{ scaleX }}
    />
  );
};

export const GoldLine = ({ className, delay = 0 }: { className?: string; delay?: number }) => (
  <motion.div
    aria-hidden
    className={cn("hairline origin-center", className)}
    initial={{ scaleX: 0, opacity: 0 }}
    whileInView={{ scaleX: 1, opacity: 1 }}
    viewport={{ once: true }}
    transition={{ duration: 1.8, ease: EASE, delay }}
  />
);
