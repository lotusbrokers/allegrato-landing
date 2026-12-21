/**
 * Peças comuns às páginas da Fase 3 do Site do Cliente (Proposta e
 * Acompanhamento): o topo verde com o logo e o WhatsApp, quem atende, a coluna
 * de leitura de celular, a linha do tempo, os arquivos e os documentos. Mesmo
 * visual da Seleção (components/PaginaDoCliente) e do protótipo
 * (docs/prototipos/site-do-cliente.html).
 *
 * Componentes de servidor, sem JavaScript no navegador: a página chega pronta
 * e só com o que a fase liberou (lib/cliente-fases).
 *
 * As seções são div com role="region", e não <section>: o styles/base.css põe
 * 20px de padding em toda <section> no celular, e a coluna já tem a margem dela.
 */
import type { CSSProperties, ReactNode } from 'react';
import { dataBr, type ArquivoNaPagina, type DocumentosNaPagina, type GrupoDeCertidoes, type Passo } from '@/lib/cliente-fases';
import type { PaginaDoCliente } from '@/lib/cliente-tipos';
import { imagemOtimizada, logoLotus } from '@/lib/imagem-otimizada';
import { falarComALotus } from './favoritos/whatsapp';

// `suave` é mais escuro que o #8aa593 do protótipo: aquele dá ~2,6:1 sobre o
// creme, abaixo dos 4,5:1 de texto; este dá ~4,9:1.
export const COR = { verde: '#1d3a2c', escuro: '#15241c', dourado: '#b18a4a', douradoClaro: '#cdab6e', creme: '#f7f2e8', bege: '#ece2cf', texto: '#3f6249', suave: '#566f5e' };
const SERIFA = "'Fraunces',serif";
/** Falta alguma coisa: o selo do documento e o aviso do passo atual. */
const PENDENTE: CSSProperties = { background: '#fdf0d5', color: '#7a5a12' };

export type Corretor = Pick<NonNullable<PaginaDoCliente['corretor']>, 'nome' | 'foto'>;

/** Texto só para leitor de tela. */
const SO_LEITOR: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

export const caixa: CSSProperties = { background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 16px 40px -32px rgba(21,36,28,.45)' };
const pilula: CSSProperties = { display: 'inline-block', borderRadius: 30, padding: '11px 18px', fontWeight: 600, textDecoration: 'none' };
export const botaoVerde: CSSProperties = { ...pilula, background: COR.verde, color: COR.creme };
export const botaoDourado: CSSProperties = { ...pilula, background: COR.dourado, color: COR.escuro };

export function ClienteMoldura({
  sobretitulo,
  titulo,
  corretor,
  mensagem,
  children,
}: {
  sobretitulo: string;
  titulo: string;
  corretor: Corretor | null;
  /** O texto que já vai escrito na conversa com a Lotus. */
  mensagem: string;
  children: ReactNode;
}) {
  const logo = logoLotus();
  const whatsapp = falarComALotus(mensagem);
  return (
    <div style={{ background: COR.creme, minHeight: '100vh', color: COR.escuro }}>
      <header style={{ background: COR.verde, padding: '14px 16px' }}>
        <div style={{ maxWidth: 688, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <img src={logo.src} srcSet={logo.srcSet} sizes={logo.sizes} alt="Lotus Brokers" style={{ height: 30, width: 'auto' }} />
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" style={{ color: COR.creme, fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
            WhatsApp
          </a>
        </div>
      </header>
      <main style={{ maxWidth: 720, margin: '0 auto', padding: '28px 16px 64px' }}>
        <p style={{ fontSize: 12.5, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase', color: COR.dourado, margin: '0 0 10px' }}>{sobretitulo}</p>
        <h1 style={{ fontFamily: SERIFA, fontWeight: 300, fontSize: 'clamp(28px,7vw,40px)', lineHeight: 1.08, margin: '0 0 14px' }}>{titulo}</h1>
        {corretor && <QuemAtende corretor={corretor} />}
        {children}
        <p style={{ margin: '34px 0 0', textAlign: 'center' }}>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" style={botaoVerde}>
            Falar com {corretor?.nome ?? 'a Lotus'} no WhatsApp
          </a>
        </p>
        <footer style={{ marginTop: 40, textAlign: 'center', fontSize: 12.5, color: COR.suave }}>
          Página pessoal, fora das buscas.{' '}
          <a href="/lotus-privacidade" style={{ color: COR.texto }}>
            Privacidade
          </a>
        </footer>
      </main>
    </div>
  );
}

function QuemAtende({ corretor: { nome, foto } }: { corretor: Corretor }) {
  const iniciais = nome.trim().split(/\s+/).map((parte) => parte[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }}>
      <div aria-hidden="true" style={{ width: 46, height: 46, borderRadius: '50%', background: COR.verde, color: COR.creme, display: 'grid', placeItems: 'center', overflow: 'hidden', flexShrink: 0, fontWeight: 600 }}>
        {foto ? <img src={imagemOtimizada(foto, [128]).src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : iniciais}
      </div>
      <p style={{ margin: 0, fontSize: 14.5, color: COR.texto }}>
        <strong style={{ color: COR.escuro }}>{nome}</strong>, da Lotus Brokers, está com você até as chaves.
      </p>
    </div>
  );
}

export function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <div role="region" aria-labelledby={id}>
      <h2 id={id} style={{ fontFamily: SERIFA, fontWeight: 400, fontSize: 24, margin: '34px 0 12px', scrollMarginTop: 20 }}>
        {titulo}
      </h2>
      {children}
    </div>
  );
}

const ROTULO_DA_SITUACAO: Record<Passo['situacao'], string> = { feito: 'concluída', agora: 'etapa atual', falta: 'ainda não começou' };
const BOLA: Record<Passo['situacao'], CSSProperties> = {
  feito: { background: COR.verde, borderColor: COR.verde },
  agora: { background: COR.douradoClaro, borderColor: COR.dourado },
  falta: { background: 'transparent', borderColor: COR.suave },
};

/**
 * A linha do tempo: feito (verde), atual (dourado) e o que falta (cinza).
 * `datasDeConclusao`: a data do passo é o dia em que ele terminou (o
 * acompanhamento). Sem ela, é o dia em que aconteceu (a proposta).
 */
export function ListaDePassos({ passos, titulo, datasDeConclusao = false }: { passos: Passo[]; titulo: string; datasDeConclusao?: boolean }) {
  const antesDaData = datasDeConclusao ? 'concluído em ' : '';
  return (
    <ol aria-label={titulo} style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
      {passos.map((p) => {
        const nota = [p.nota, p.data && `${antesDaData}${dataBr(p.data)}`, p.previsto && `previsto para ${dataBr(p.previsto)}`].filter(Boolean).join(' · ');
        return (
          <li key={p.chave} aria-current={p.situacao === 'agora' ? 'step' : undefined} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid', flexShrink: 0, marginTop: 2, ...BOLA[p.situacao] }} />
            <div style={{ minWidth: 0 }}>
              <strong style={{ color: p.situacao === 'falta' ? COR.suave : COR.escuro, fontWeight: p.situacao === 'falta' ? 600 : 700 }}>{p.titulo}</strong>
              <span style={SO_LEITOR}> ({ROTULO_DA_SITUACAO[p.situacao]})</span>
              {nota && <div style={{ fontSize: 13, color: COR.texto }}>{nota}</div>}
              {p.comQuem && (
                <div style={{ ...PENDENTE, marginTop: 6, fontSize: 13.5, borderRadius: 8, padding: '6px 10px' }}>
                  {p.comQuem}{' '}
                  {p.esperaDocumentos && (
                    <a href={`#${ID_DOS_DOCUMENTOS}`} style={{ color: 'inherit', fontWeight: 600 }}>
                      Ver o que falta enviar
                    </a>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Os arquivos do negócio. O link leva ao cadastro e ao telefone, que vêm antes
 * do arquivo; sem arquivo, só a nota de espera, nunca um link quebrado.
 */
export function ListaDeArquivos({ arquivos }: { arquivos: ArquivoNaPagina[] }) {
  const linha: CSSProperties = { ...caixa, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', textDecoration: 'none', color: 'inherit' };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {arquivos.map(({ arquivo, titulo, href, nota }) => {
        const conteudo = (
          <>
            <span aria-hidden="true" style={{ width: 36, height: 44, borderRadius: 6, background: '#f3e7e5', color: '#9a3b2f', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
              PDF
            </span>
            <span style={{ flex: 1 }}>
              <strong>{titulo}</strong>
              {nota && <span style={{ display: 'block', fontSize: 13, color: COR.texto }}>{nota}</span>}
            </span>
          </>
        );
        if (!href) {
          return (
            <div key={arquivo} style={linha}>
              {conteudo}
            </div>
          );
        }
        return (
          <a key={arquivo} href={href} target="_blank" rel="noopener noreferrer" style={linha}>
            {conteudo}
            <span style={{ color: COR.verde, fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap' }}>
              Abrir<span style={SO_LEITOR}> em PDF</span> →
            </span>
          </a>
        );
      })}
    </div>
  );
}

/**
 * As certidões que a Lotus tirou para a compra, nos blocos da aba Certidões da
 * Dash. Cada uma abre como os arquivos: cadastro e telefone antes.
 */
export function SuasCertidoes({ grupos }: { grupos: GrupoDeCertidoes[] }) {
  const linha: CSSProperties = { ...caixa, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', textDecoration: 'none', color: 'inherit' };
  return (
    <Secao id="certidoes" titulo="Certidões">
      <p style={{ margin: '0 0 12px', color: COR.texto }}>As certidões que a Lotus já tirou para a sua compra. Cada uma abre com o seu telefone, como os arquivos.</p>
      {grupos.map(({ titulo, certidoes }) => (
        <div key={titulo} style={{ marginTop: 16 }}>
          <h3 style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: COR.suave, margin: '0 0 8px' }}>{titulo}</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
            {certidoes.map((c) => (
              <li key={c.id}>
                <a href={c.href} target="_blank" rel="noopener noreferrer" style={linha}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <strong>{c.titulo}</strong>
                    {c.origem && <span style={{ display: 'block', fontSize: 13, color: COR.texto }}>{c.origem}</span>}
                    <span style={{ display: 'block', fontSize: 13, color: COR.texto }}>{c.resumo}</span>
                    {c.validade && (
                      <span style={{ ...(c.vencida ? PENDENTE : { background: '#d9ead3', color: '#2d5a27' }), display: 'inline-block', marginTop: 6, fontSize: 12, fontWeight: 700, borderRadius: 20, padding: '3px 9px' }}>
                        {c.validade}
                      </span>
                    )}
                  </span>
                  <span style={{ color: COR.verde, fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap' }}>
                    Abrir<span style={SO_LEITOR}> a certidão</span> →
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Secao>
  );
}

const ID_DOS_DOCUMENTOS = 'seus-documentos';

/**
 * Os documentos que o Jurídico pediu e o que já chegou. Enviar e ver é no portal
 * do cliente da Dash: nenhum arquivo passa pelo site.
 */
export function SeusDocumentos({ documentos: { lista, faltam, portal } }: { documentos: DocumentosNaPagina }) {
  return (
    <Secao id={ID_DOS_DOCUMENTOS} titulo="Seus documentos">
      <p style={{ margin: '0 0 12px', color: COR.texto }}>
        {faltam === 0 ? (
          `Recebemos os ${lista.length} documentos. Não falta nada.`
        ) : (
          <>
            {faltam === 1 ? 'Falta' : 'Faltam'} <strong>{`${faltam} de ${lista.length}`}</strong> documentos.
          </>
        )}
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        {lista.map(({ nome, recebido }) => (
          <li key={nome} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: '#fff', borderRadius: 12, padding: '10px 12px', fontSize: 15 }}>
            {nome}
            <span style={{ ...(recebido ? { background: '#d9ead3', color: '#2d5a27' } : PENDENTE), fontSize: 12, fontWeight: 700, borderRadius: 20, padding: '3px 9px' }}>
              {recebido ? 'recebido' : 'falta'}
            </span>
          </li>
        ))}
      </ul>
      {portal && (
        <p style={{ margin: '14px 0 0' }}>
          <a href={portal} target="_blank" rel="noopener noreferrer" style={botaoDourado}>
            {faltam === 0 ? 'Ver meus documentos →' : 'Enviar e ver meus documentos →'}
          </a>
        </p>
      )}
    </Secao>
  );
}
