import { logoLotus } from '@/lib/imagem-otimizada';
import { footerLegalLine } from '@/lib/site';

/** Rodapé de uma linha (marca e dados legais), da busca e de /lotus-favoritos. */
export default function RodapeEnxuto() {
  return (
    <footer data-rodape-portal="" style={{ background: '#15241c', padding: '40px 32px', marginTop: 24 }}>
      <div style={{ maxWidth: 1480, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <img {...logoLotus()} alt="Lotus Brokers" width={800} height={300} loading="lazy" style={{ height: 34, width: 'auto', display: 'block' }} />
          <span style={{ fontFamily: "'Fraunces',serif", fontStyle: 'italic', fontSize: 15, color: 'rgba(247,242,232,.8)' }}>
            Grandes histórias têm endereço.
          </span>
        </div>
        <div style={{ fontSize: 12.5, color: 'rgba(247,242,232,.5)' }}>{footerLegalLine()}</div>
      </div>
    </footer>
  );
}
