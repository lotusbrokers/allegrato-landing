'use client';

/**
 * /lotus-favoritos: a lista da pessoa e a lista que alguém compartilhou.
 *
 * A compartilhada vem no próprio link (?lista=AP0683,CA0056), só com os códigos
 * dos imóveis. É a única parte pública: não diz de quem é, nem muda quando a
 * pessoa salva outro imóvel.
 */

import Link from 'next/link';
import type { ReactNode } from 'react';
import CartaoImovel from '@/components/CartaoImovel';
import LotusHeader from '@/components/LotusHeader';
import RodapeEnxuto from '@/components/RodapeEnxuto';
import { linkDaLista } from '@/lib/favoritos/regras';
import type { ImovelBusca } from '@/lib/imoveis';
import { SITE } from '@/lib/site';
import s from './favoritos.module.css';
import { COM_CADASTRO, useFavoritos } from './useFavoritos';

const WHATSAPP_DA_LOTUS = SITE.telefone.replace(/\D/g, '');

const linkDoWhatsApp = (texto: string, numero = '') => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

export default function LotusFavoritos({
  imoveis,
  compartilhados,
}: {
  imoveis: ImovelBusca[];
  /** Códigos do ?lista= do link; vazio na página da própria pessoa. */
  compartilhados: string[];
}) {
  const favoritos = useFavoritos();
  const ehCompartilhada = compartilhados.length > 0;
  // Na lista da pessoa, o último que ela salvou vem primeiro.
  const codigos = ehCompartilhada ? compartilhados : favoritos.codigos && [...favoritos.codigos].reverse();
  const naLista = (codigos ?? []).flatMap((codigo) => imoveis.find((im) => im.codigo === codigo) ?? []);
  const sairam = (codigos ?? []).filter((codigo) => !imoveis.some((im) => im.codigo === codigo));

  return (
    <div className={s.pagina}>
      <LotusHeader />
      <main className={s.conteudo}>
        <h1>{ehCompartilhada ? 'Uma lista de imóveis para você' : 'Meus favoritos'}</h1>
        {ehCompartilhada && (
          <p>
            Alguém separou estes imóveis e compartilhou com você. Toque no coração para guardar os que gostar em{' '}
            <Link href="/lotus-favoritos" className={s.link}>
              Meus favoritos
            </Link>
            .
          </p>
        )}

        {codigos && codigos.length > 0 && imoveis.length === 0 && (
          <p>Não conseguimos carregar os imóveis agora. A lista continua guardada: tente de novo em alguns minutos.</p>
        )}

        {naLista.length > 0 && (
          <>
            {!ehCompartilhada && <p>Esta lista não é pública. Outra pessoa só vê se você compartilhar.</p>}
            <Acoes codigos={naLista.map((im) => im.codigo)} ehCompartilhada={ehCompartilhada} avisar={favoritos.avisar} />
            <div className={s.grade}>
              {naLista.map((im) => (
                <CartaoImovel
                  key={im.id}
                  imovel={im}
                  favorito={favoritos.codigos?.includes(im.codigo) ?? false}
                  aoFavoritar={favoritos.alternar}
                />
              ))}
            </div>
          </>
        )}

        {sairam.length > 0 && imoveis.length > 0 && (
          <p>
            {sairam.length === 1 ? '1 imóvel desta lista já saiu do site.' : `${sairam.length} imóveis desta lista já saíram do site.`}{' '}
            {!ehCompartilhada && (
              <button type="button" className={s.link} onClick={() => favoritos.tirar(sairam)}>
                Tirar da lista
              </button>
            )}
          </p>
        )}

        {codigos?.length === 0 && <p>Sua lista está vazia. Toque no coração de um imóvel para guardar aqui.</p>}

        {codigos && naLista.length === 0 && (
          <div className={s.acoes}>
            <Link href="/lotus-busca" className={s.botao}>
              Ver imóveis à venda
            </Link>
            {COM_CADASTRO && !ehCompartilhada && !favoritos.conectado && (
              <button type="button" className={s.botaoVazado} onClick={favoritos.entrar}>
                Já tenho cadastro
              </button>
            )}
          </div>
        )}

        {favoritos.conectado && !ehCompartilhada && (
          <div className={s.conta}>
            <button type="button" className={s.link} onClick={favoritos.sair}>
              Sair
            </button>
            <button
              type="button"
              className={s.link}
              onClick={() => {
                if (window.confirm('Apagar sua conta e sua lista de favoritos? Não dá para desfazer.')) void favoritos.apagarConta();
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

/** Falar com a Lotus sobre a lista e, na da própria pessoa, compartilhar. */
function Acoes({ codigos, ehCompartilhada, avisar }: { codigos: string[]; ehCompartilhada: boolean; avisar: (texto: ReactNode) => void }) {
  const link = linkDaLista(codigos);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      avisar('Link da lista copiado.');
    } catch {
      window.prompt('Copie o link da sua lista:', link);
    }
  };

  return (
    <div className={s.acoes}>
      <a
        className={s.botao}
        href={linkDoWhatsApp(`Olá! Quero visitar ${codigos.length === 1 ? 'o imóvel' : 'os imóveis'} ${codigos.join(', ')}.`, WHATSAPP_DA_LOTUS)}
        target="_blank"
        rel="noopener"
      >
        Agendar visita com a Lotus
      </a>
      {!ehCompartilhada && (
        <>
          <a className={s.botaoVazado} href={linkDoWhatsApp(`Veja os imóveis que eu separei: ${link}`)} target="_blank" rel="noopener">
            Compartilhar no WhatsApp
          </a>
          <button type="button" className={s.link} onClick={copiar}>
            Copiar link da lista
          </button>
        </>
      )}
    </div>
  );
}
