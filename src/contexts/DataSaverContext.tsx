'use client';

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'hunar:data-saver';
const listeners = new Set<() => void>();
let cached: boolean | null = null;

function readStored(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function getSnapshot(): boolean {
  if (cached === null) cached = readStored();
  return cached;
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function writeDataSaver(value: boolean) {
  cached = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // localStorage may be unavailable in private mode
  }
  listeners.forEach(listener => listener());
}

interface DataSaverValue {
  dataSaver: boolean;
  setDataSaver: (value: boolean) => void;
  toggleDataSaver: () => void;
}

const DataSaverContext = createContext<DataSaverValue | null>(null);

export function DataSaverProvider({ children }: { children: React.ReactNode }) {
  const dataSaver = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.dataset.dataSaver = dataSaver ? 'true' : 'false';
  }, [dataSaver]);

  const setDataSaver = useCallback((value: boolean) => writeDataSaver(value), []);
  const toggleDataSaver = useCallback(() => writeDataSaver(!getSnapshot()), []);

  return (
    <DataSaverContext.Provider value={{ dataSaver, setDataSaver, toggleDataSaver }}>
      {children}
    </DataSaverContext.Provider>
  );
}

export function useDataSaver(): DataSaverValue {
  const ctx = useContext(DataSaverContext);
  if (!ctx) {
    throw new Error('useDataSaver must be used inside a DataSaverProvider');
  }
  return ctx;
}
