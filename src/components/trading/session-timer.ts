// ──────────────────────────────────────────────────────────────
// SESSION TIMER HOOK
// ──────────────────────────────────────────────────────────────
'use client';

import { useState, useEffect, useRef } from 'react';

export function useSessionTimer() {
  const [seconds, setSeconds] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startRef.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return seconds;
}
