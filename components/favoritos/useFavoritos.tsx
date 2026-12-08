'use client';

/**
 * Os favoritos do visitante, para a busca, a página do imóvel e a lista em
 * /lotus-favoritos.
 *
 * Com o cadastro ligado (docs/favoritos.md), o primeiro coração abre a janela
 * de cadastro, e a lista fica na conta da pessoa, no servidor. Pedido da Lotus
 * em 08/12/2026: a única parte pública é a lista que a própria pessoa
 * compartilha. Com o cadastro desligado, a lista fica só neste navegador.
 *
 * A tela muda na hora do toque e o servidor é avisado em seguida; se ele não
 * aceitar, a mudança é desfeita.
 */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { reabrirPreferencias } from '@/lib/consent';
import { comMudanca, comOrdem } from '@/lib/favoritos/regras';
import { esquecerConta, guardarFavoritos, lembrarConta, lerFavoritos, podeGuardar, temConta } from '@/lib/preferencias';
import type { PedidoDeCadastro } from './JanelaDeCadastro';
import s from './favoritos.module.css';
import { usePedidos } from './usePedidos';

// Só quem toca no coração sem ter conta baixa a janela.
const JanelaDeCadastro = dynamic(() => import('./JanelaDeCadastro'), { ssr: false });

/** Decidido no build pelo next.config.mjs (lib/favoritos/pasta.mjs). */
export const COM_CADASTRO = process.env.FAVORITOS_COM_CADASTRO === '1';

const AVISO_NA_TELA_MS = 6000;
const FALHOU = 'Não deu certo agora. Tente de novo.';

export type Favoritos = ReturnType<typeof useFavoritos>;

export function useFavoritos() {
  // null até o navegador ler a lista: no HTML do servidor ela não existe.
  const [codigos, setCodigos] = useState<string[] | null>(null);
  const [conectado, setConectado] = useState(false);
  const [pedido, setPedido] = useState<PedidoDeCadastro | null>(null);
  const [aviso, setAviso] = useState<ReactNode>(null);
  const mexeu = useRef(false);
  const pedir = usePedidos();
  const router = useRouter();

  const mostrar = (lista: string[]) => {
    guardarFavoritos(lista);
    setCodigos(lista);
  };

  const desconectar = () => {
    esquecerConta();
    setCodigos([]);
    setConectado(false);
  };

  // A cópia deste navegador aparece primeiro; a lista da conta chega em seguida.
  useEffect(() => {
    setCodigos(lerFavoritos());
    if (!COM_CADASTRO || !temConta()) return;
    setConectado(true);
    fetch('/api/favoritos')
      .then(async (resposta) => {
        if (resposta.status === 401) desconectar();
        // Se a pessoa já tocou num coração, esta resposta é mais velha que a tela.
        else if (resposta.ok && !mexeu.current) mostrar((await resposta.json()).codigos);
      })
      .catch(() => {}); // sem rede, fica a cópia
    // Só na montagem: depois disso quem muda a lista é o toque da pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const relogio = setTimeout(() => setAviso(null), AVISO_NA_TELA_MS);
    return () => clearTimeout(relogio);
  }, [aviso]);

  /** O servidor não aceitou. Com a sessão vencida, a pessoa entra de novo, e o `codigo` vai para a lista. */
  const aoFalhar = async (resposta: Response | null, codigo?: string) => {
    if (resposta?.status === 401) {
      desconectar();
      setPedido({ modo: 'entrar', codigo });
      return;
    }
    const corpo = await resposta?.json().catch(() => null);
    setAviso(corpo?.erro ?? FALHOU);
  };

  const mudar = async (mudanca: string[], favorito: boolean) => {
    mexeu.current = true;
    setAviso(null);
    mostrar(comMudanca(lerFavoritos(), mudanca, favorito));
    if (!conectado) {
      // Sem resposta ao banner, a lista ainda está só na memória da página.
      if (!podeGuardar()) reabrirPreferencias();
      return;
    }
    const resposta = await pedir('POST', '/api/favoritos', { codigos: mudanca, favorito });
    if (resposta?.ok) return;
    mostrar(comMudanca(lerFavoritos(), mudanca, !favorito));
    void aoFalhar(resposta, favorito ? mudanca[0] : undefined);
  };

  /** `daTela` começa pelo primeiro da página, que é o último da lista guardada. */
  const ordenar = async (daTela: string[]) => {
    const antes = lerFavoritos();
    mexeu.current = true;
    mostrar(comOrdem(antes, [...daTela].reverse()));
    if (!conectado) return;
    const resposta = await pedir('PUT', '/api/favoritos', { codigos: lerFavoritos() });
    if (resposta?.ok) return;
    mostrar(comOrdem(lerFavoritos(), antes));
    void aoFalhar(resposta);
  };

  const tirar = (lista: string[]) => {
    void mudar(lista, false);
    setAviso(
      <>
        Tirado dos favoritos.{' '}
        <button type="button" onClick={() => void mudar(lista, true)}>
          Desfazer
        </button>
      </>,
    );
  };

  const avisarQueSalvou = () => {
    setAviso(
      <>
        Salvo nos seus favoritos. <Link href="/lotus-favoritos">Ver a lista</Link>
      </>,
    );
  };

  /** `descricao` vai no lead de quem se cadastra: "AP0683 · Apartamento no Centro". */
  const alternar = (codigo: string, descricao: string) => {
    if (lerFavoritos().includes(codigo)) return tirar([codigo]);
    if (COM_CADASTRO && !conectado) return setPedido({ modo: 'cadastro', codigo, descricao });
    void mudar([codigo], true);
    avisarQueSalvou();
  };

  const aoEntrar = (lista: string[]) => {
    mexeu.current = true;
    lembrarConta(lista);
    setCodigos(lista);
    setConectado(true);
    setPedido(null);
    if (pedido?.codigo) avisarQueSalvou();
    if (pedido?.abrirLista) router.push('/lotus-favoritos');
  };

  /** A lista da própria pessoa. Quem não tem conta faz o cadastro primeiro e começa uma do zero. */
  const abrirMinhaLista = () => {
    if (COM_CADASTRO && !conectado) setPedido({ modo: 'cadastro', abrirLista: true });
    else router.push('/lotus-favoritos');
  };

  /** Sai da conta neste navegador ("sessao") ou apaga a conta ("cadastro"). */
  const encerrar = async (rota: 'sessao' | 'cadastro') => {
    const resposta = await pedir('DELETE', `/api/favoritos/${rota}`);
    if (resposta?.ok) desconectar();
    else void aoFalhar(resposta);
  };

  return {
    codigos,
    conectado,
    alternar,
    tirar,
    ordenar,
    avisar: setAviso,
    aoFalhar,
    pedirCadastro: (modo: PedidoDeCadastro['modo']) => setPedido({ modo }),
    abrirMinhaLista,
    sair: () => encerrar('sessao'),
    apagarConta: () => encerrar('cadastro'),
    /** Aviso e janela de cadastro. A página põe em qualquer lugar: os dois flutuam. */
    elementos: (
      <>
        <div role="status" className={aviso ? s.aviso : undefined}>
          {aviso}
        </div>
        {pedido && (
          <JanelaDeCadastro pedido={pedido} aoEntrar={aoEntrar} aoFechar={() => setPedido(null)} />
        )}
      </>
    ),
  };
}
