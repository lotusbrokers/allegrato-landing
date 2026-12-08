'use client';

/**
 * A lista que alguém compartilhou: quem abriu diz o que achou de cada imóvel.
 *
 * Com o convite do link, a pessoa diz o nome e as respostas ficam guardadas para
 * quem enviou a lista. Sem convite (link antigo, ou de quem não tem conta), as
 * respostas vão só pelo WhatsApp, e ninguém precisa dizer o nome.
 */

import Link from 'next/link';
import type { ReactNode } from 'react';
import CartaoImovel from '@/components/CartaoImovel';
import { ERRO_DO_NOME, lerNome, MAXIMO_DO_NOME, resumoDaOpiniao, type ListaDoConvidado } from '@/lib/favoritos/regras';
import type { ImovelBusca } from '@/lib/imoveis';
import Comparador from './Comparador';
import botoes from './favoritos.module.css';
import s from './lista.module.css';
import { Comentario, MAXIMO_DE_NOTAS_ABERTAS, Notas, Voto } from './Opiniao';
import type { Favoritos } from './useFavoritos';
import { useOpinioes } from './useOpinioes';
import { falarComALotus, mandarParaAlguem } from './whatsapp';

export default function ListaCompartilhada({
  imoveis,
  convite,
  favoritos,
  agendarVisita,
}: {
  imoveis: ImovelBusca[];
  /** '' quando o link não tem. */
  convite: string;
  favoritos: Favoritos;
  agendarVisita: ReactNode;
}) {
  const { lista, minhas, mostrar, responder, enviar } = useOpinioes<ListaDoConvidado>(
    convite ? `/api/favoritos/convite/${convite}` : null,
    favoritos.aoFalhar,
  );
  const semConvite = lista === null;
  const podeOpinar = semConvite || !!lista?.nome;

  // "AP0683 (Centro): 👍 4,2 · Gostei da varanda", um imóvel por linha.
  const respostas = imoveis.flatMap(({ codigo, neighborhood }) => {
    const resposta = [resumoDaOpiniao(minhas[codigo]), minhas[codigo]?.comentario].filter(Boolean).join(' · ');
    return resposta ? `${codigo} (${neighborhood}): ${resposta}` : [];
  });

  return (
    <>
      <div className={s.junto} aria-live="polite">
        <h2>{lista?.nome ? `Oi, ${lista.nome}! O que você achou?` : 'O que você achou?'}</h2>
        {podeOpinar ? (
          <p>
            Diga se gostou, dê notas e comente em cada imóvel.{' '}
            {semConvite ? 'No fim, mande as respostas pelo WhatsApp para quem enviou a lista.' : 'Tudo é salvo na hora, e só quem enviou a lista vê.'}
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void enviar('PUT', { nome: new FormData(e.currentTarget).get('nome') });
            }}
          >
            <label htmlFor="seu-nome">Quem enviou a lista quer a sua opinião. Como você se chama?</label>
            <div className={s.nome}>
              <input
                id="seu-nome"
                name="nome"
                placeholder="Seu nome"
                autoComplete="given-name"
                required
                maxLength={MAXIMO_DO_NOME}
                onInput={(e) => e.currentTarget.setCustomValidity(lerNome(e.currentTarget.value) ? '' : ERRO_DO_NOME)}
              />
              <button type="submit" className={botoes.botao} disabled={!lista}>
                Opinar
              </button>
            </div>
            <p>
              Seu nome e suas respostas aparecem só para quem enviou a lista. <Link href="/lotus-privacidade">Privacidade</Link>
            </p>
          </form>
        )}
      </div>

      <div className={s.grade}>
        {imoveis.map((im) => {
          const controle = { codigo: im.codigo, opiniao: minhas[im.codigo], aoResponder: responder };
          return (
            <CartaoImovel key={im.id} imovel={im} favorito={favoritos.codigos?.includes(im.codigo) ?? false} aoFavoritar={favoritos.alternar}>
              <div className={s.opiniao}>
                {podeOpinar ? (
                  <>
                    <Voto {...controle} />
                    <Notas {...controle} aberta={imoveis.length <= MAXIMO_DE_NOTAS_ABERTAS} />
                    <Comentario {...controle} aoDigitar={mostrar} />
                  </>
                ) : (
                  <a href="#seu-nome" className={botoes.botaoVazado}>
                    Dar a minha opinião
                  </a>
                )}
              </div>
            </CartaoImovel>
          );
        })}
      </div>

      {imoveis.length > 1 && <Comparador imoveis={imoveis} minhas={minhas} />}

      <div className={s.acoes}>
        {respostas.length > 0 && (
          <a
            className={botoes.botao}
            href={mandarParaAlguem(['O que eu achei dos imóveis da lista:', ...respostas].join('\n'))}
            target="_blank"
            rel="noopener"
          >
            Mandar minhas respostas no WhatsApp
          </a>
        )}
        {agendarVisita}
        {lista?.nome && (
          <button
            type="button"
            className={botoes.link}
            onClick={() => {
              if (window.confirm('Apagar seu nome e suas respostas desta lista?')) void enviar('DELETE');
            }}
          >
            Apagar minhas respostas
          </button>
        )}
      </div>

      <div className={s.suaLista}>
        <h2>Quer uma lista só sua?</h2>
        <p>Conte o que você procura, e um especialista da Lotus separa os imóveis para você.</p>
        <a
          className={botoes.botaoVazado}
          href={falarComALotus('Olá! Recebi uma lista de imóveis da Lotus e quero uma feita para mim.')}
          target="_blank"
          rel="noopener"
        >
          Montar a minha lista
        </a>
      </div>
    </>
  );
}
