'use client';

import { useEffect } from 'react';
import { anotarOrigen } from '@/lib/origen-visita';

/** Anota la red de origen al entrar, antes de que la persona cambie de pagina. */
export default function OrigenVisita() {
  useEffect(anotarOrigen, []);
  return null;
}
