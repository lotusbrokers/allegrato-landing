'use client';

/**
 * O caminho do sol no lugar do fio que abre os títulos do Auten: de manhã no
 * empreendimento, à tarde no lazer, no poente dentro de casa e a lua no convite
 * final. Enfeite: o leitor de tela não o anuncia.
 */

import { useEffect, useRef, useState } from 'react';
import { aoEntrarNaTela } from '@/lib/movimento';
import s from './HoraDoDia.module.css';

export default function HoraDoDia({ hora }: { hora: 'manha' | 'tarde' | 'poente' | 'noite' }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [chegou, setChegou] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    return aoEntrarNaTela(ref.current, () => setChegou(true), 1);
  }, []);

  return (
    <span ref={ref} className={`${s.ceu} ${s[hora]} ${chegou ? s.chegou : ''}`} aria-hidden="true">
      <svg viewBox="0 0 72 28" fill="none" stroke="currentColor">
        <path d="M6 24A30 18 0 0 1 66 24" strokeDasharray="1.5 4" strokeLinecap="round" />
        <path d="M0 24H72" />
      </svg>
      <i />
    </span>
  );
}
