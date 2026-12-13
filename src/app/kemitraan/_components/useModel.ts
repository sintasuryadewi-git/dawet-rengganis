'use client';

import { useEffect, useState } from 'react';
import type { ModelId } from './business';

const KEY = 'rengganis_model_mitra';
const EVT = 'rengganis-model-change';

/**
 * Pilihan model kemitraan dibagikan antar section (selector, simulator,
 * journey, form) tanpa context yang harus menembus server component.
 * Tersimpan di sessionStorage agar bertahan sampai pendaftaran.
 */
export function useModel(): [ModelId, (m: ModelId) => void] {
  const [model, setModelState] = useState<ModelId>('dropshipper');

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved === 'dropshipper' || saved === 'stockist') setModelState(saved);
    } catch { /* abaikan */ }

    const onChange = (e: Event) => {
      const next = (e as CustomEvent<ModelId>).detail;
      if (next) setModelState(next);
    };
    window.addEventListener(EVT, onChange);
    return () => window.removeEventListener(EVT, onChange);
  }, []);

  const setModel = (m: ModelId) => {
    setModelState(m);
    try { sessionStorage.setItem(KEY, m); } catch { /* abaikan */ }
    window.dispatchEvent(new CustomEvent<ModelId>(EVT, { detail: m }));
  };

  return [model, setModel];
}
