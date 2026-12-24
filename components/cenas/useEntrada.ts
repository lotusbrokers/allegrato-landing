import { useEffect, useRef, useState } from 'react';
import { aoEntrarNaTela, menosMovimento } from '@/lib/movimento';

/**
 * Para a cena que se monta quando a pessoa chega nela. A cena vem pronta no
 * HTML; só quem está fora da tela (mais abaixo, ou numa aba fechada) fica
 * `esperando` até aparecer. Com menos movimento, ou sem JavaScript, nada espera.
 */
export function useEntrada<T extends Element>(fracao = 0.5) {
  const ref = useRef<T>(null);
  const [esperando, setEsperando] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || menosMovimento()) return;
    const { top, height } = el.getBoundingClientRect();
    if (height > 0 && top < window.innerHeight) return;
    setEsperando(true);
    return aoEntrarNaTela(el, () => setEsperando(false), fracao);
  }, [fracao]);

  return { ref, esperando };
}
