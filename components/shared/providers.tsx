"use client";

import { MotionConfig, useReducedMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { useSharedState } from "@/lib/memory-service/store";
import { ToastProvider } from "./toast";

const MOTION_MAP = { system: "user", reduced: "always", full: "never" } as const;

export const Providers = ({ children }: { children: ReactNode }) => {
  const { settings } = useSharedState();

  useEffect(() => {
    const root = document.documentElement;
    if (settings.motion === "reduced") root.dataset.motion = "reduced";
    else delete root.dataset.motion;
  }, [settings.motion]);

  return (
    <MotionConfig reducedMotion={MOTION_MAP[settings.motion]}>
      <ToastProvider>{children}</ToastProvider>
    </MotionConfig>
  );
};

/** Reduced motion, combining the OS preference with the in-app setting. */
export const useCalmMotion = () => {
  const system = useReducedMotion();
  const { settings } = useSharedState();
  if (settings.motion === "reduced") return true;
  if (settings.motion === "full") return false;
  return !!system;
};
