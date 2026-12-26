'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { startSignatureMotion } from '@/lib/signature-motion';

export function SignatureMotion() {
  const home = usePathname() === '/';
  useEffect(() => {
    if (!home) return;
    return startSignatureMotion({
      scene: 'pass', colors: ['#CE1126', '#E0A800', '#006B3F'], light: true, strength: 0.8,
    });
  }, [home]);
  return null;
}
