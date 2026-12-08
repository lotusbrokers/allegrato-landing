import { useEffect, useState } from 'react';
import { comResposta, type Opinioes, type Resposta } from '@/lib/favoritos/regras';
import type { Favoritos } from './useFavoritos';
import { usePedidos } from './usePedidos';

// As respostas de quem abriu uma lista sem convite, que não têm servidor para
// guardar. Fora do componente, continuam aqui quando a pessoa vai ver um imóvel
// e volta.
let soNaPagina: Opinioes = {};

/**
 * O que a pessoa achou dos imóveis de uma lista (`minhas`), e a `lista` como a
 * rota manda: com o convite e os convidados para o dono, com o próprio nome para
 * o convidado. Sem rota, as respostas ficam só na página.
 *
 * A tela muda na hora do toque e o servidor recebe em seguida. Se ele não
 * aceitar, a tela volta ao que está guardado lá.
 */
export function useOpinioes<Lista extends { minhas: Opinioes }>(rota: string | null, aoFalhar: Favoritos['aoFalhar']) {
  // undefined até o servidor responder; null quando ele não guarda esta lista.
  const [lista, setLista] = useState<Lista | null | undefined>(rota ? undefined : null);
  const [minhas, setMinhas] = useState<Opinioes>(rota ? {} : soNaPagina);
  const pedir = usePedidos();

  const carregar = async () => {
    const resposta = await pedir('GET', rota!);
    if (resposta?.ok) {
      const guardada: Lista = await resposta.json();
      setLista(guardada);
      setMinhas(guardada.minhas);
    } else if (resposta?.status === 404) {
      setLista(null);
      setMinhas((atuais) => ({ ...soNaPagina, ...atuais }));
    } else if (resposta?.status !== 401) {
      // Da sessão vencida (401) quem cuida é o useFavoritos.
      void aoFalhar(resposta);
    }
  };

  useEffect(() => {
    if (rota) void carregar();
    // Só na montagem: quem usa troca a `key` quando a rota muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lista === null) soNaPagina = minhas;
  }, [lista, minhas]);

  const enviar = async (metodo: 'POST' | 'PUT' | 'DELETE', corpo?: object) => {
    const resposta = await pedir(metodo, rota!, corpo);
    if (!resposta?.ok) void aoFalhar(resposta);
    // Depois de uma resposta aceita (POST), a tela já está certa.
    if (!resposta?.ok || metodo !== 'POST') await carregar();
  };

  /** Muda só a tela. */
  const mostrar = (codigo: string, resposta: Resposta) => {
    setMinhas((atuais) => ({ ...atuais, [codigo]: comResposta(atuais[codigo], resposta) }));
  };

  const responder = (codigo: string, resposta: Resposta) => {
    mostrar(codigo, resposta);
    if (lista) void enviar('POST', { codigo, resposta });
  };

  return { lista, minhas, mostrar, responder, enviar };
}
