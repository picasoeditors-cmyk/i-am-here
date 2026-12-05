"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny persisted store on top of localStorage + useSyncExternalStore.
 *
 * Each store owns exactly one localStorage key. The shared memorial archive and
 * the private contributor vault are two separate stores with two separate keys,
 * so neither can read the other's records through this API.
 *
 * NOTE: localStorage is demo storage. It is not encrypted and anyone with access
 * to this browser profile can read it. Production needs a real backend.
 */
export type PersistedStore<T> = {
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
  setState: (updater: (state: T) => T) => void;
  reset: () => void;
  use: () => T;
};

type Versioned = { version: number };

export const createPersistedStore = <T extends Versioned>(
  key: string,
  seed: (now: number) => T,
  serverEpoch: number,
): PersistedStore<T> => {
  let state: T | null = null;
  const listeners = new Set<() => void>();
  const serverState = seed(serverEpoch);

  const load = (): T => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        if (parsed && parsed.version === serverState.version) return parsed;
      }
    } catch {
      // Corrupt or inaccessible storage: fall back to a fresh seed.
    }
    const fresh = seed(Date.now());
    persist(fresh);
    return fresh;
  };

  const persist = (value: T) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked (private mode). The demo keeps working in memory.
    }
  };

  const emit = () => listeners.forEach((listener) => listener());

  const getSnapshot = () => {
    if (state === null) state = load();
    return state;
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== key) return;
    state = load();
    emit();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (listeners.size === 1) window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  };

  const setState = (updater: (current: T) => T) => {
    state = updater(getSnapshot());
    persist(state);
    emit();
  };

  const reset = () => {
    state = seed(Date.now());
    persist(state);
    emit();
  };

  const getServerSnapshot = () => serverState;

  const use = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return { getSnapshot, getServerSnapshot, subscribe, setState, reset, use };
};

const noopSubscribe = () => () => {};

/** True only after hydration on the client. */
export const useHydrated = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
