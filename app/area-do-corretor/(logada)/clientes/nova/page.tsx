import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { exigirCorretor } from '@/lib/area-do-corretor/sessao';
import { gerarPagina, leadParaPagina } from '@/lib/cliente-corretor';
import { slugsCandidatos } from '@/lib/cliente-slug';
import estilos from '@/components/area-do-corretor/area.module.css';

export const metadata: Metadata = { title: 'Gerar página do cliente' };

/**
 * O "um clique" do corretor: o botão no lead, na Dash, abre
 * /area-do-corretor/clientes/nova?lead=<id>. Aqui o slug é montado do nome do
 * lead (lib/cliente-slug) e o banco cria a página, ou devolve a que já existe.
 * Depois, o editor.
 */
export default async function NovaPaginaDeCliente({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  await exigirCorretor();
  const { lead } = await searchParams;
  const leadId = (lead ?? '').trim();

  const doLead = leadId ? await leadParaPagina(leadId) : null;
  const pagina = doLead ? (doLead.pagina ?? (await gerarPagina(leadId, slugsCandidatos(doLead.nome)))) : null;
  if (pagina) redirect(`/area-do-corretor/clientes/${pagina.id}`);

  return (
    <div className={estilos.saudacao}>
      <h1 className={estilos.titulo}>Não deu para gerar a página</h1>
      <p className={estilos.subtitulo}>
        {leadId
          ? 'Este lead não está com você, ou não existe. Confira na Dash se o lead é seu e tente de novo pelo botão do lead.'
          : 'Abra pelo botão "Gerar página do cliente" no lead, na Dash: ele traz o lead junto.'}
      </p>
    </div>
  );
}
