'use client';

/**
 * /lotus-favoritos: a lista da pessoa (MinhaLista) e a lista que alguém
 * compartilhou (ListaCompartilhada).
 *
 * A compartilhada vem no próprio link (?lista=AP0683,CA0056), só com os códigos
 * dos imóveis. É a única parte pública: não diz de quem é, nem muda quando a
 * pessoa salva outro imóvel.
 */

import Link from 'next/link';
import LotusHeader from '@/components/LotusHeader';
import RodapeEnxuto from '@/components/RodapeEnxuto';
import type { ImovelBusca } from '@/lib/imoveis';
import botoes from './favoritos.module.css';
import s from './lista.module.css';
import ListaCompartilhada from './ListaCompartilhada';
import MinhaLista from './MinhaLista';
import { COM_CADASTRO, useFavoritos } from './useFavoritos';
import { falarComALotus } from './whatsapp';

export default function LotusFavoritos({
  imoveis,
  compartilhados,
  convite,
}: {
  imoveis: ImovelBusca[];
  /** Códigos do ?lista= do link; vazio na página da própria pessoa. */
  compartilhados: string[];
  /** O &convite= do link, para responder a quem enviou a lista; '' se não veio. */
  convite: string;
}) {
  const favoritos = useFavoritos();
  const ehCompartilhada = compartilhados.length > 0;
  // Na lista da pessoa, o último que ela salvou vem primeiro.
  const codigos = ehCompartilhada ? compartilhados : favoritos.codigos && [...favoritos.codigos].reverse();
  const naLista = (codigos ?? []).flatMap((codigo) => imoveis.find((im) => im.codigo === codigo) ?? []);
  const sairam = (codigos ?? []).filter((codigo) => !imoveis.some((im) => im.codigo === codigo));
  const agendarVisita = (
    <a
      className={botoes.botao}
      href={falarComALotus(`Olá! Quero visitar ${naLista.length === 1 ? 'o imóvel' : 'os imóveis'} ${naLista.map((im) => im.codigo).join(', ')}.`)}
      target="_blank"
      rel="noopener"
    >
      Agendar visita com a Lotus
    </a>
  );

  return (
    <div className={s.pagina}>
      <LotusHeader />
      <main className={s.conteudo}>
        <h1>{ehCompartilhada ? 'Uma lista de imóveis para você' : 'Meus favoritos'}</h1>
        {ehCompartilhada && (
          <p>
            Alguém separou estes imóveis e compartilhou com você. Toque no coração para guardar os que gostar em{' '}
            <Link href="/lotus-favoritos" className={botoes.link}>
              Meus favoritos
            </Link>
            .
          </p>
        )}

        {codigos && codigos.length > 0 && imoveis.length === 0 && (
          <p>Não conseguimos carregar os imóveis agora. A lista continua guardada: tente de novo em alguns minutos.</p>
        )}

        {/* A key recomeça a lista quando muda de quem são as opiniões (useOpinioes). */}
        {naLista.length > 0 &&
          (ehCompartilhada ? (
            <ListaCompartilhada key={convite} imoveis={naLista} convite={convite} favoritos={favoritos} agendarVisita={agendarVisita} />
          ) : (
            <MinhaLista key={String(favoritos.conectado)} imoveis={naLista} favoritos={favoritos} agendarVisita={agendarVisita} />
          ))}

        {sairam.length > 0 && imoveis.length > 0 && (
          <p>
            {sairam.length === 1 ? '1 imóvel desta lista já saiu do site.' : `${sairam.length} imóveis desta lista já saíram do site.`}{' '}
            {!ehCompartilhada && (
              <button type="button" className={botoes.link} onClick={() => favoritos.tirar(sairam)}>
                Tirar da lista
              </button>
            )}
          </p>
        )}

        {codigos?.length === 0 && <p>Sua lista está vazia. Toque no coração de um imóvel para guardar aqui.</p>}

        {codigos && naLista.length === 0 && (
          <div className={s.acoes}>
            <Link href="/lotus-busca" className={botoes.botao}>
              Ver imóveis à venda
            </Link>
            {COM_CADASTRO && !ehCompartilhada && !favoritos.conectado && (
              <button type="button" className={botoes.botaoVazado} onClick={() => favoritos.pedirCadastro('entrar')}>
                Já tenho cadastro
              </button>
            )}
          </div>
        )}

        {favoritos.conectado && !ehCompartilhada && (
          <div className={s.conta}>
            <button type="button" className={botoes.link} onClick={favoritos.sair}>
              Sair
            </button>
            <button
              type="button"
              className={botoes.link}
              onClick={() => {
                if (window.confirm('Apagar sua conta, sua lista e as opiniões dela? Não dá para desfazer.')) void favoritos.apagarConta();
              }}
            >
              Apagar minha conta
            </button>
          </div>
        )}
      </main>
      <RodapeEnxuto />
      {favoritos.elementos}
    </div>
  );
}
