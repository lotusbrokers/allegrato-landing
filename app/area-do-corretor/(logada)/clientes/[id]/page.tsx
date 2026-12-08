import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { exigirCorretor } from '@/lib/area-do-corretor/sessao';
import { paginaDoCorretor } from '@/lib/cliente-corretor';
import { aberturasNoDia } from '@/lib/cliente-aberturas';
import { escreverNumero } from '@/lib/cliente-simulacao';
import { DOMINIO_OFICIAL } from '@/lib/indexacao.mjs';
import Icone from '@/components/area-do-corretor/Icone';
import estilos from '@/components/area-do-corretor/area.module.css';
import { adicionarImovel, salvarImovel, salvarRecado, tirarImovel } from '../acoes';
import { AVISOS } from '../avisos';

export const metadata: Metadata = { title: 'Página do cliente' };
export const dynamic = 'force-dynamic';

const QUE_FEZ: Record<string, string> = {
  abriu: 'abriu a página',
  viu_imovel: 'viu o',
  tempo_imovel: 'ficou no',
  favoritou: 'pôs na lista o',
  desfavoritou: 'tirou da lista o',
  votou: 'votou no',
  comparou: 'comparou',
  compartilhou: 'compartilhou a seleção',
};
const minutos = (ms: number) => (ms < 60_000 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 60_000)} min`);
const hora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const BOTAO_PRIMARIO = `${estilos.botao} ${estilos.botaoPrimario}`;
const TEXTO_LONGO = `${estilos.entradaTexto} ${estilos.textoLongo}`;
const FICHA_DO_IMOVEL = `${estilos.formulario} ${estilos.imovelDaSelecao}`;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> };

export default async function EditorDaPaginaDoCliente({ params, searchParams }: Props) {
  await exigirCorretor();
  const { id } = await params;
  const { aviso: chaveDoAviso } = await searchParams;
  const aviso = Object.entries(AVISOS).find(([chave]) => chave === chaveDoAviso)?.[1];
  const pagina = await paginaDoCorretor(id);
  if (!pagina) notFound();

  const link = `${DOMINIO_OFICIAL}/${pagina.slug}/${pagina.token}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Separei uns imóveis para você, com tudo num lugar só: ${link}`)}`;

  // Termômetro: o que o cliente olhou e por quanto tempo.
  const tempoPorImovel = new Map<string, number>();
  for (const e of pagina.eventos) {
    if (e.tipo === 'tempo_imovel' && e.codigo_imovel) tempoPorImovel.set(e.codigo_imovel, (tempoPorImovel.get(e.codigo_imovel) ?? 0) + (e.duracao_ms ?? 0));
  }
  const aberturasHoje = aberturasNoDia(pagina.eventos.filter((e) => e.tipo === 'abriu').map((e) => e.ocorrido_em), new Date());
  const salvar = salvarImovel.bind(null, pagina.id);
  const recado = salvarRecado.bind(null, pagina.id);

  return (
    <>
      <nav className={estilos.migalha}>
        <Link href="/area-do-corretor/clientes">Páginas de clientes</Link> › {pagina.slug}
      </nav>
      {aviso && (
        <p role="alert" className={estilos.erro}>
          {aviso}
        </p>
      )}
      <div className={estilos.saudacao}>
        <h1 className={estilos.titulo}>{pagina.slug}</h1>
        <label className={estilos.campo} style={{ maxWidth: 560, marginTop: 14 }}>
          <span className={estilos.rotulo}>Link do cliente (só quem tem o link abre)</span>
          <input readOnly value={link} className={estilos.entradaTexto} />
        </label>
        <div className={estilos.acoes}>
          <a className={`${estilos.botao} ${estilos.botaoWhatsApp}`} href={whatsapp} target="_blank" rel="noopener noreferrer">
            <Icone nome="whatsapp" />
            Mandar no WhatsApp
          </a>
          {/* Com ?previa=1 a visita do corretor não conta como visita do cliente (components/PaginaDoCliente). */}
          <a className={estilos.botao} href={`${link}?previa=1`} target="_blank" rel="noopener noreferrer">
            <Icone nome="externo" />
            Ver como o cliente vê
          </a>
        </div>
      </div>

      <section className={estilos.secao}>
        <div className={estilos.cabecalhoSecao}>
          <h2 className={estilos.tituloSecao}>Termômetro</h2>
        </div>
        {!pagina.consentimento_em && <p className={estilos.vazio}>O registro de visitas ainda não foi aceito na página: sem isso, não há aberturas nem tempo por imóvel.</p>}
        <p className={estilos.texto} style={{ margin: '14px 0' }}>
          Aberturas hoje: <strong>{aberturasHoje}</strong> · Na lista dele: <strong>{pagina.favoritos.join(', ') || 'nada ainda'}</strong>
        </p>
        <ul className={estilos.listaCompacta}>
          {pagina.imoveis.map((i) => {
            const votos = pagina.votos.filter((v) => v.codigo === i.codigo);
            return (
              <li key={i.codigo} className={estilos.itemCompacto}>
                <strong>{i.codigo}</strong>
                <span>
                  {minutos(tempoPorImovel.get(i.codigo) ?? 0)} olhando
                  {votos.length > 0 && ` · ${votos.map((v) => `${v.voto === 1 ? '❤️' : '👎'} ${v.quem}`).join(', ')}`}
                </span>
              </li>
            );
          })}
        </ul>
        {pagina.avisos.length > 0 && (
          <p className={estilos.texto} style={{ marginTop: 14 }}>
            Avisos: {pagina.avisos.map((a) => `${a.tipo === 'tres_aberturas' ? '3 aberturas' : 'pediu remoção'} em ${a.dia.split('-').reverse().join('/')}${a.codigo_imovel ? ` (${a.codigo_imovel})` : ''}`).join(' · ')}
          </p>
        )}
      </section>

      <section className={estilos.secao}>
        <div className={estilos.cabecalhoSecao}>
          <h2 className={estilos.tituloSecao}>Recado no topo da página</h2>
        </div>
        <form action={recado} className={estilos.campo}>
          <textarea name="mensagem" aria-label="Recado no topo da página" defaultValue={pagina.mensagem ?? ''} maxLength={600} rows={3} className={TEXTO_LONGO} />
          <div className={estilos.acoes}>
            <button type="submit" className={BOTAO_PRIMARIO}>Salvar recado</button>
          </div>
        </form>
      </section>

      <section className={estilos.secao}>
        <h2 className={estilos.tituloSecao}>Imóveis da seleção</h2>
        {pagina.imoveis.map((i) => (
          <form key={i.codigo} action={salvar} className={FICHA_DO_IMOVEL}>
            <input type="hidden" name="codigo" value={i.codigo} />
            <p className={estilos.texto}>
              <strong>{i.codigo}</strong> · <a href={`/lotus-imovel/${i.codigo}`} target="_blank" rel="noopener noreferrer">ver no site</a>
            </p>
            <label className={estilos.campo}>
              <span className={estilos.rotulo}>Ordem</span>
              <input name="ordem" type="number" min={0} defaultValue={i.ordem} className={estilos.entradaTexto} style={{ width: 90 }} />
            </label>
            <label className={estilos.campo}>
              <span className={estilos.rotulo}>Por que combina com o que o lead procura</span>
              <textarea name="por_que_combina" defaultValue={i.por_que_combina ?? ''} maxLength={800} rows={3} className={TEXTO_LONGO} />
            </label>
            <fieldset className={estilos.camposCurtos}>
              <legend className={estilos.rotulo}>Simulação do banco ou do correspondente (em branco, se não houver)</legend>
              <label className={estilos.campo}>
                Banco
                <input name="banco" defaultValue={i.simulacao?.banco ?? ''} className={estilos.entradaTexto} />
              </label>
              <label className={estilos.campo}>
                Entrada (R$)
                <input name="entrada" inputMode="decimal" defaultValue={escreverNumero(i.simulacao?.entrada)} className={estilos.entradaTexto} />
              </label>
              <label className={estilos.campo}>
                Parcela (R$)
                <input name="parcela" inputMode="decimal" defaultValue={escreverNumero(i.simulacao?.parcela)} className={estilos.entradaTexto} />
              </label>
              <label className={estilos.campo}>
                Prazo (meses)
                <input name="prazo_meses" inputMode="numeric" defaultValue={i.simulacao?.prazo_meses ?? ''} className={estilos.entradaTexto} />
              </label>
              <label className={estilos.campo}>
                Sistema
                <select name="sistema" defaultValue={i.simulacao?.sistema ?? ''} className={estilos.entradaTexto}>
                  <option value="">Não sei</option>
                  <option value="SAC">SAC</option>
                  <option value="Price">Price</option>
                </select>
              </label>
              <label className={estilos.campo}>
                Feita em
                <input name="feita_em" type="date" defaultValue={i.simulacao?.feita_em ?? ''} className={estilos.entradaTexto} />
              </label>
            </fieldset>
            <div className={estilos.acoes}>
              <button type="submit" className={BOTAO_PRIMARIO}>Salvar</button>
              <button type="submit" formAction={tirarImovel.bind(null, pagina.id, i.codigo)} className={estilos.botao}>Tirar da seleção</button>
            </div>
          </form>
        ))}

        <form action={adicionarImovel.bind(null, pagina.id)} className={FICHA_DO_IMOVEL}>
          <label className={estilos.campo} style={{ maxWidth: 320 }}>
            <span className={estilos.rotulo}>Adicionar imóvel (código, como AP0018)</span>
            <input name="codigo" required pattern="[A-Za-z]{1,4}[0-9]{1,8}" className={estilos.entradaTexto} />
          </label>
          <input type="hidden" name="ordem" value={Math.max(0, ...pagina.imoveis.map((i) => i.ordem)) + 1} />
          <div className={estilos.acoes}>
            <button type="submit" className={BOTAO_PRIMARIO}>Adicionar</button>
          </div>
        </form>
      </section>

      <section className={estilos.secao}>
        <div className={estilos.cabecalhoSecao}>
          <h2 className={estilos.tituloSecao}>Linha do tempo</h2>
        </div>
        {pagina.eventos.length === 0 ? (
          <p className={estilos.vazio}>Nada ainda.</p>
        ) : (
          <ul className={estilos.listaCompacta}>
            {pagina.eventos.slice(0, 40).map((e, n) => (
              <li key={n} className={estilos.itemCompacto}>
                {hora(e.ocorrido_em)}: {QUE_FEZ[e.tipo] ?? e.tipo}
                {e.codigo_imovel && e.tipo !== 'abriu' && e.tipo !== 'compartilhou' ? ` ${e.codigo_imovel}` : ''}
                {e.tipo === 'tempo_imovel' && e.duracao_ms ? ` por ${minutos(e.duracao_ms)}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
