'use client';

/**
 * Cartões dos lançamentos e o estudo completo de cada um, na Página do
 * investidor. Ficam no mesmo componente porque o "Ver estudo" do cartão
 * escolhe a aba do estudo.
 *
 * Todos os estudos saem no HTML do servidor (os que não estão escolhidos com
 * `hidden`): o Google lê todos e a troca de aba não pede nada à rede. As abas
 * seguem o padrão de abas da WAI-ARIA, com setas, Home e End.
 */
import { useId, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import type { CartaoDoEstudo } from '@/lib/investidor';
import s from './LotusInvestidor.module.css';

export default function LotusInvestidorEstudos({
  cartoes,
  atualizadoEm,
}: {
  cartoes: CartaoDoEstudo[];
  /** "21/12/2026" */
  atualizadoEm: string | null;
}) {
  const prefixo = useId();
  const [escolhido, setEscolhido] = useState(cartoes[0]?.id ?? '');
  const atual = cartoes.find((c) => c.id === escolhido) ?? cartoes[0];
  if (!atual) return null;

  const idDaAba = (id: string) => `${prefixo}-aba-${id}`;
  const idDoPainel = (id: string) => `${prefixo}-painel-${id}`;

  function abrirEstudo(id: string) {
    setEscolhido(id);
    // A aba já existe no HTML: o foco vai para ela, e quem usa teclado continua dali.
    document.getElementById(idDaAba(id))?.focus({ preventScroll: true });
    document.getElementById('estudo')?.scrollIntoView({ block: 'start' });
  }

  function navegarNasAbas(evento: KeyboardEvent<HTMLButtonElement>) {
    const posicao = cartoes.findIndex((c) => c.id === escolhido);
    const destino = {
      ArrowRight: (posicao + 1) % cartoes.length,
      ArrowLeft: (posicao - 1 + cartoes.length) % cartoes.length,
      Home: 0,
      End: cartoes.length - 1,
    }[evento.key];
    if (destino === undefined) return;
    evento.preventDefault();
    const id = cartoes[destino].id;
    setEscolhido(id);
    document.getElementById(idDaAba(id))?.focus();
  }

  return (
    <>
      <section id="lancamentos" className={`${s.secao} ${s.clara} ${s.ancora}`}>
        <div className={s.conteudo}>
          <div className={s.cabeca}>
            <span className={s.olho}>Lançamentos parceiros</span>
            <h2 className={s.titulo}>Cada lançamento, com o seu estudo</h2>
            <p className={s.texto}>
              Escolha um lançamento para ver os três cenários, as premissas usadas e o que mudou desde o mês passado.
            </p>
          </div>
          <div className={s.grade}>
            {cartoes.map((c) => (
              <article key={c.id} className={`${s.cartao} ${c.id === atual.id ? s.cartaoAtivo : ''}`}>
                <div className={s.etiquetas}>
                  <span className={s.etiqueta}>{c.perfil}</span>
                  {c.estagio && <span className={s.etiquetaContorno}>{c.estagio}</span>}
                </div>
                <div className={s.cabecaDoCartao}>
                  <h3 className={s.nome}>{c.href ? <Link href={c.href}>{c.nome}</Link> : c.nome}</h3>
                  <span className={s.apoio}>{c.apoio}</span>
                </div>
                <dl className={s.numeros}>
                  <div className={s.numero}>
                    <dt>Valorização</dt>
                    <dd>{c.valorizacao}</dd>
                  </div>
                  <div className={s.numero}>
                    <dt>Aluguel</dt>
                    <dd>{c.aluguel}</dd>
                  </div>
                  <div className={s.numero}>
                    <dt>TIR</dt>
                    <dd>{c.tir}</dd>
                  </div>
                </dl>
                <div className={s.pe}>
                  <span className={s.preco}>{c.preco}</span>
                  <button
                    type="button"
                    className={s.botaoContorno}
                    aria-controls={idDoPainel(c.id)}
                    onClick={() => abrirEstudo(c.id)}
                  >
                    Ver estudo<span className={s.soParaLeitor}> de {c.nome}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="estudo" className={`${s.secao} ${s.escura} ${s.ancora}`}>
        <div className={s.conteudo}>
          <div className={s.cabeca}>
            <span className={s.olho}>
              Estudo de rentabilidade{atualizadoEm ? ` · atualizado em ${atualizadoEm}` : ''}
            </span>
            <h2 className={s.titulo}>{atual.nome}</h2>
            <p className={s.texto}>{[atual.apoio, atual.perfil].join(' · ')}</p>
          </div>

          {cartoes.length > 1 && (
            <div role="tablist" aria-label="Escolha o lançamento" className={s.abas}>
              {cartoes.map((c) => (
                <button
                  key={c.id}
                  id={idDaAba(c.id)}
                  type="button"
                  role="tab"
                  aria-selected={c.id === atual.id}
                  aria-controls={idDoPainel(c.id)}
                  tabIndex={c.id === atual.id ? 0 : -1}
                  className={s.aba}
                  onClick={() => setEscolhido(c.id)}
                  onKeyDown={navegarNasAbas}
                >
                  {c.nome}
                </button>
              ))}
            </div>
          )}

          {cartoes.map((c) => (
            <div
              key={c.id}
              id={idDoPainel(c.id)}
              role={cartoes.length > 1 ? 'tabpanel' : undefined}
              aria-labelledby={cartoes.length > 1 ? idDaAba(c.id) : undefined}
              hidden={c.id !== atual.id}
              className={s.painel}
            >
              <div className={s.cenarios}>
                {c.cenarios.map((cen) => (
                  <article key={cen.nome} className={`${s.cenario} ${cen.destaque ? s.cenarioDestaque : ''}`}>
                    <div className={s.cabecaDoCartao}>
                      <h3 className={s.cenarioNome}>Cenário {cen.nome}</h3>
                      <p className={s.cenarioDescricao}>{cen.descricao}</p>
                    </div>
                    <div className={s.cabecaDoCartao}>
                      <span className={s.tirRotulo}>Retorno total estimado (TIR)</span>
                      <span className={s.tirValor}>{cen.tir}</span>
                    </div>
                    <dl className={s.linhas}>
                      <div className={s.linha}>
                        <dt>Valorização até a entrega</dt>
                        <dd className={s.valorDaLinha}>{cen.valorizacao}</dd>
                      </div>
                      <div className={s.linha}>
                        <dt>Renda de aluguel ao ano</dt>
                        <dd className={s.valorDaLinha}>{cen.aluguel}</dd>
                      </div>
                      <div className={s.linha}>
                        <dt>Lucro na revenda</dt>
                        <dd className={s.valorDaLinha}>{cen.lucro}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>

              <div className={s.blocos}>
                <div className={s.bloco}>
                  <h3 className={s.blocoTitulo}>Premissas usadas</h3>
                  <dl className={s.linhas}>
                    {c.premissas.map((p) => (
                      <div key={p.rotulo} className={s.linha}>
                        <dt>{p.rotulo}</dt>
                        <dd className={s.valorDaLinha}>{p.valor}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className={s.bloco}>
                  <h3 className={s.blocoTitulo}>Fluxo de pagamento</h3>
                  <dl className={s.linhas}>
                    {c.fluxo.map((f) => (
                      <div key={f.rotulo} className={s.linha}>
                        <dt>{f.rotulo}</dt>
                        <dd className={s.valorDaLinha}>{f.valor}</dd>
                      </div>
                    ))}
                  </dl>
                  {c.oQueMudou && (
                    <p className={s.mudou}>
                      <strong>O que mudou desde {c.oQueMudou.desde}:</strong> {c.oQueMudou.texto}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
