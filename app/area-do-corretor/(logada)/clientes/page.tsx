import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirCorretor } from '@/lib/area-do-corretor/sessao';
import { minhasPaginas } from '@/lib/cliente-corretor';
import estilos from '@/components/area-do-corretor/area.module.css';

export const metadata: Metadata = { title: 'Páginas de clientes' };

export default async function PaginasDeClientes() {
  await exigirCorretor();
  const paginas = await minhasPaginas();
  return (
    <>
      <div className={estilos.saudacao}>
        <h1 className={estilos.titulo}>Páginas de clientes</h1>
        <p className={estilos.subtitulo}>
          A seleção de imóveis de cada lead, no endereço dele. Para criar uma, use o botão &quot;Gerar página do cliente&quot; no lead, na Dash.
        </p>
      </div>
      <div style={{ marginTop: 18 }}>
        {paginas.length === 0 ? (
          <p className={estilos.vazio}>Nenhuma página ainda.</p>
        ) : (
          <ul className={estilos.listaCompacta}>
            {paginas.map((p) => (
              <li key={p.id} className={estilos.itemCompacto}>
                <Link href={`/area-do-corretor/clientes/${p.id}`}>
                  <span className={estilos.resultadoTitulo}>{p.slug}</span>
                  <span className={estilos.resultadoDetalhe}>
                    Criada em {new Date(p.criada_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
