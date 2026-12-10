import Link from 'next/link';
import type { ReactNode } from 'react';
import { imagemOtimizada } from '@/lib/imagem-otimizada';
import type { ImovelBusca } from '@/lib/imoveis';
import s from './CartaoImovel.module.css';

/** "3 dorms · 120 m² · 2 vagas". */
export function medidasDoImovel({ beds, area, vagas }: ImovelBusca): string {
  return (
    (beds ? beds + (beds > 1 ? ' dorms' : ' dorm') + ' · ' : '') +
    area +
    ' m²' +
    (vagas ? ' · ' + vagas + (vagas > 1 ? ' vagas' : ' vaga') : '')
  );
}

/**
 * Cartão de imóvel da busca e de /lotus-favoritos.
 *
 * O coração é vizinho do link, e não filho dele: botão dentro de link é HTML
 * inválido, e o toque no coração precisava ser impedido de abrir o imóvel.
 */
export default function CartaoImovel({
  imovel,
  favorito,
  aoFavoritar,
  prioridade = false,
  children,
}: {
  imovel: ImovelBusca;
  favorito: boolean;
  /** O `alternar` de useFavoritos. */
  aoFavoritar: (codigo: string, descricao: string) => void;
  /** Foto visível sem rolar: sai do lazy e pede prioridade, para não atrasar o LCP. */
  prioridade?: boolean;
  /** O que vai embaixo dos dados, fora do link do imóvel. */
  children?: ReactNode;
}) {
  const { codigo, type, neighborhood, city, price } = imovel;
  return (
    <article id={'card-' + imovel.id} className={s.cartao}>
      <Link href={'/lotus-imovel/' + codigo} className={s.elo} aria-label={`Ver ${type} em ${neighborhood}, ${city}, ${price}`}>
        <div className={s.foto}>
          {imovel.img && (
            <img
              {...imagemOtimizada(imovel.img)}
              sizes="(max-width: 640px) calc(100vw - 64px), (max-width: 1100px) 50vw, 33vw"
              alt={type + ' · ' + neighborhood}
              loading={prioridade ? 'eager' : 'lazy'}
              fetchPriority={prioridade ? 'high' : undefined}
              decoding={prioridade ? 'sync' : 'async'}
            />
          )}
          {imovel.badge && <span className={s.selo}>{imovel.badge}</span>}
        </div>
        <div className={s.dados}>
          <div className={s.preco}>{price}</div>
          <div className={s.lugar}>
            {type} · {neighborhood} <span>· {city}</span>
          </div>
          <div className={s.medidas}>{medidasDoImovel(imovel)}</div>
          <div className={s.resumo}>{imovel.resumo}</div>
        </div>
      </Link>
      <button
        type="button"
        className={s.coracao}
        aria-pressed={favorito}
        aria-label={`Favoritar ${type} em ${neighborhood}, ${price}`}
        onClick={() => aoFavoritar(codigo, `${codigo} · ${type} em ${neighborhood}`)}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill={favorito ? '#b18a4a' : 'none'} stroke={favorito ? '#b18a4a' : '#3f6249'} strokeWidth={favorito ? 1.5 : 1.8} aria-hidden="true">
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
        </svg>
      </button>
      {children}
    </article>
  );
}
