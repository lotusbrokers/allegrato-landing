import type { CSSProperties } from 'react';
import type { Exemplo } from '@/lib/cliente-exemplos';

export type PaginaDaPrevia = 'proposta' | 'acompanhamento';

const PAGINAS: Record<PaginaDaPrevia, string> = { proposta: 'Proposta', acompanhamento: 'Acompanhamento' };
const EXEMPLOS: Record<Exemplo, string> = { negociando: 'Em negociação', contrato: 'Contrato a assinar', pronto: 'Contrato assinado', lancamento: 'Lançamento' };

const grupo: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8 };
const opcao = (atual: boolean): CSSProperties => ({
  padding: '6px 12px',
  border: '1px solid rgba(247,242,232,.35)',
  borderRadius: 20,
  ...(atual ? { background: '#cdab6e', borderColor: '#cdab6e', color: '#15241c', fontWeight: 600 } : {}),
});

/** Troca de página e de exemplo. Só existe na prévia: o cliente não vê esta barra. */
export default function BarraDaPrevia({ exemplo, pagina }: { exemplo: Exemplo; pagina: PaginaDaPrevia }) {
  const link = (e: Exemplo, p: PaginaDaPrevia, rotulo: string) => {
    const atual = e === exemplo && p === pagina;
    return (
      <a key={e + p} href={`/lotus-previa-do-cliente/${e}/${p}`} aria-current={atual ? 'page' : undefined} style={opcao(atual)}>
        {rotulo}
      </a>
    );
  };
  return (
    <div role="region" aria-label="Opções da prévia" style={{ background: '#0b1610', color: '#f7f2e8', padding: '12px 16px', fontSize: 13.5 }}>
      <div style={{ maxWidth: 688, margin: '0 auto', display: 'grid', gap: 10 }}>
        <p style={{ margin: 0 }}>
          <strong>Prévia com dados de exemplo.</strong> O cliente não vê esta faixa.
        </p>
        <div role="group" aria-label="Página" style={grupo}>
          <a href={`/lotus-previa-do-cliente/${exemplo}`} target="_blank" rel="noopener" style={opcao(false)}>
            Seleção ↗
          </a>
          {(Object.keys(PAGINAS) as PaginaDaPrevia[]).map((p) => link(exemplo, p, PAGINAS[p]))}
        </div>
        <div role="group" aria-label="Exemplo" style={grupo}>
          {(Object.keys(EXEMPLOS) as Exemplo[]).map((e) => link(e, pagina, EXEMPLOS[e]))}
        </div>
      </div>
    </div>
  );
}
