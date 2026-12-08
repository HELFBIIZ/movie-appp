'use client';
import { useCallback, useEffect, useState } from 'react';
import { captionTimingKey } from '@/lib/watch/caption-timing';

type Alignment = { enOffset: number; mnOffset: number };
const emptyAlignment: Alignment = { enOffset: 0, mnOffset: 0 };
export function useSubtitleTiming(subtitleKey: string, provider: string, variant: number) {
  const key = captionTimingKey(subtitleKey, provider, variant);
  const [saved, setSaved] = useState({ key: '', delay: 0 });
  const [alignment, setAlignment] = useState({ subtitleKey: '', ...emptyAlignment });
  const [error, setError] = useState('');
  useEffect(() => {
    let delay = 0;
    let offsets = emptyAlignment;
    let restoreError = '';
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        const value: unknown = JSON.parse(raw);
        if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 600)
          throw new Error('INVALID_TIMING');
        delay = value;
      }
      const captions = localStorage.getItem(`vxnta.scenechain.captions.${subtitleKey}.v2`);
      if (captions) {
        const value: unknown = JSON.parse(captions);
        if (
          value &&
          typeof value === 'object' &&
          'enOffset' in value &&
          'mnOffset' in value &&
          typeof value.enOffset === 'number' &&
          typeof value.mnOffset === 'number' &&
          Number.isFinite(value.enOffset) &&
          Number.isFinite(value.mnOffset) &&
          Math.abs(value.enOffset) <= 600 &&
          Math.abs(value.mnOffset) <= 600
        )
          offsets = { enOffset: value.enOffset, mnOffset: value.mnOffset };
      }
    } catch {
      restoreError = 'Хадмалын өмнөх цагийг уншиж чадсангүй.';
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore this movie/provider's browser preference after hydration, never another route's offset.
    setSaved({ key, delay });
    setAlignment({ subtitleKey, ...offsets });
    setError(restoreError);
  }, [key, subtitleKey]);
  const delay = saved.key === key ? saved.delay : 0;
  const setDelay = useCallback(
    (next: number) => {
      if (!Number.isFinite(next) || Math.abs(next) > 600) return;
      const value = Math.round(next * 1000) / 1000;
      setSaved({ key, delay: value });
      try {
        localStorage.setItem(key, JSON.stringify(value));
        setError('');
      } catch {
        setError('Цаг энэ удаад таарсан ч дараа ашиглахаар хадгалагдсангүй.');
      }
    },
    [key],
  );
  const onAlignmentChange = useCallback(
    (offsets: Alignment) => {
      setAlignment({ subtitleKey, ...offsets });
    },
    [subtitleKey],
  );
  return {
    delay,
    setDelay,
    error,
    onAlignmentChange,
    alignment: alignment.subtitleKey === subtitleKey ? alignment : emptyAlignment,
  };
}
