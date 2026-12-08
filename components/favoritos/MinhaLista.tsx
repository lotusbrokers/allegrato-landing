'use client';

/**
 * A lista da própria pessoa: dar notas, pôr em ordem, comparar, compartilhar e
 * ver o que os convidados acharam.
 *
 * As notas e as respostas precisam da conta. Quem ainda tem a lista só neste
 * navegador compartilha, ordena e compara.
 */

import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import CartaoImovel from '@/components/CartaoImovel';
import { linkDaLista, resumoDaOpiniao, type Convidado, type ListaDoDono } from '@/lib/favoritos/regras';
import type { ImovelBusca } from '@/lib/imoveis';
import Comparador from './Comparador';
import botoes from './favoritos.module.css';
import s from './lista.module.css';
import { MAXIMO_DE_NOTAS_ABERTAS, Notas } from './Opiniao';
import { COM_CADASTRO, type Favoritos } from './useFavoritos';
import { useOpinioes } from './useOpinioes';
import { mandarParaAlguem } from './whatsapp';

export default function MinhaLista({
  imoveis,
  favoritos,
  agendarVisita,
}: {
  imoveis: ImovelBusca[];
  favoritos: Favoritos;
  agendarVisita: ReactNode;
}) {
  const { conectado } = favoritos;
  const { lista, minhas, responder, enviar } = useOpinioes<ListaDoDono>(conectado ? '/api/favoritos/lista' : null, favoritos.aoFalhar);
  const convidados = lista?.convidados ?? [];
  const link = linkDaLista(
    imoveis.map((im) => im.codigo),
    lista?.convite,
  );
  const compartilhar = (aparencia: string) => (
    <a
      className={aparencia}
      href={mandarParaAlguem(`Me ajuda a escolher? Veja os imóveis que eu separei e diga o que achou: ${link}`)}
      target="_blank"
      rel="noopener"
    >
      Compartilhar no WhatsApp
    </a>
  );

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      favoritos.avisar('Link da lista copiado.');
    } catch {
      window.prompt('Copie o link da sua lista:', link);
    }
  };

  const tirarConvidado = ({ id, nome }: Convidado) => {
    if (window.confirm(`Tirar ${nome} da lista e apagar as respostas?`)) void enviar('DELETE', { convidado: id });
  };

  return (
    <>
      <p>Esta lista não é pública. Outra pessoa só vê se você compartilhar.</p>
      <div className={s.acoes}>
        {agendarVisita}
        {compartilhar(botoes.botaoVazado)}
        {imoveis.length > 1 && (
          <a href="#comparar" className={s.atalho}>
            Comparar lado a lado
          </a>
        )}
      </div>

      <div className={s.grade}>
        {imoveis.map((im) => (
          <CartaoImovel key={im.id} imovel={im} favorito aoFavoritar={favoritos.alternar}>
            {conectado && (
              <fieldset className={s.opiniao} disabled={!lista} aria-label={`Opiniões sobre o ${im.codigo}`}>
                <Respostas convidados={convidados} codigo={im.codigo} />
                <Notas codigo={im.codigo} opiniao={minhas[im.codigo]} aberta={imoveis.length <= MAXIMO_DE_NOTAS_ABERTAS} aoResponder={responder} />
              </fieldset>
            )}
          </CartaoImovel>
        ))}
      </div>

      {imoveis.length > 1 && (
        <div className={s.decidir}>
          <Ordem imoveis={imoveis} favoritos={favoritos} />
          <Comparador imoveis={imoveis} minhas={conectado ? minhas : undefined} convidados={convidados} />
        </div>
      )}

      <div className={s.junto}>
        <h2>Decide junto com alguém?</h2>
        <p>
          Mande a lista para quem escolhe com você. Cada pessoa diz se gostou, dá notas e comenta.{' '}
          {conectado ? 'As respostas aparecem nos imóveis desta página, só para você.' : 'As respostas chegam pelo WhatsApp.'}
        </p>
        {COM_CADASTRO && !conectado && (
          <p>
            <button type="button" className={botoes.link} onClick={() => favoritos.pedirCadastro('cadastro')}>
              Faça o cadastro
            </button>{' '}
            para dar as suas notas e ver as respostas aqui.
          </p>
        )}
        <div className={s.acoes}>
          {compartilhar(botoes.botao)}
          <button type="button" className={botoes.link} onClick={copiar}>
            Copiar link da lista
          </button>
        </div>
        {convidados.length > 0 && (
          <ul className={s.convidados} aria-label="Quem já abriu a lista">
            {convidados.map((convidado) => (
              <li key={convidado.id}>
                {convidado.nome} opinou em {imoveis.filter((im) => convidado.opinioes[im.codigo]).length} de {imoveis.length}
                <button type="button" aria-label={`Tirar ${convidado.nome} da lista`} onClick={() => tirarConvidado(convidado)}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/** O que cada convidado achou de um imóvel. */
function Respostas({ convidados, codigo }: { convidados: Convidado[]; codigo: string }) {
  const respostas = convidados.filter(({ opinioes }) => opinioes[codigo]);
  if (respostas.length === 0) return null;
  return (
    <ul className={s.respostas}>
      {respostas.map(({ id, nome, opinioes }) => (
        <li key={id}>
          <strong>{nome}</strong> {resumoDaOpiniao(opinioes[codigo])}
          {opinioes[codigo].comentario && <q>{opinioes[codigo].comentario}</q>}
        </li>
      ))}
    </ul>
  );
}

function Ordem({ imoveis, favoritos }: { imoveis: ImovelBusca[]; favoritos: Favoritos }) {
  const trocar = (de: number, para: number, botao: HTMLButtonElement) => {
    if (!imoveis[para]) return;
    const codigos = imoveis.map((im) => im.codigo);
    [codigos[de], codigos[para]] = [codigos[para], codigos[de]];
    // A linha que desce sai da página e volta: o botão perderia o foco.
    flushSync(() => void favoritos.ordenar(codigos));
    botao.focus();
  };

  return (
    <div>
      <h2>Sua ordem de preferência</h2>
      <p>Quem recebe a lista vê os imóveis nesta ordem.</p>
      <ol className={s.ordem}>
        {imoveis.map((im, i) => (
          <li key={im.id}>
            <span>
              <strong>{im.codigo}</strong> · {im.price} · {im.neighborhood}
            </span>
            <button type="button" aria-label={`Subir o ${im.codigo}`} aria-disabled={i === 0} onClick={(e) => trocar(i, i - 1, e.currentTarget)}>
              ↑
            </button>
            <button
              type="button"
              aria-label={`Descer o ${im.codigo}`}
              aria-disabled={i === imoveis.length - 1}
              onClick={(e) => trocar(i, i + 1, e.currentTarget)}
            >
              ↓
            </button>
            <button type="button" aria-label={`Tirar o ${im.codigo} dos favoritos`} onClick={() => favoritos.tirar([im.codigo])}>
              ✕
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
