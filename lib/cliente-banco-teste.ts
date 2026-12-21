/**
 * MODO DE TESTE da página do cliente: as funções do banco (migration 0007) em
 * memória, com uma página de exemplo. Só roda com SITE_DO_CLIENTE_TESTE=1 e
 * fora de produção (ver modoDeTeste em lib/cliente-banco). Some ao reiniciar o
 * servidor, de propósito.
 *
 * Segue as mesmas regras do SQL: papel pelo token, simulação só para o
 * cliente, evento do cliente só com consentimento, convidado só vota, um aviso
 * por página, tipo e dia. Se o SQL mudar, isto muda junto.
 *
 * Abrir no navegador, com `npm run dev`:
 *   cliente:  /erick.ferrigatti/teste-cliente-erick-0001
 *   convite:  /erick.ferrigatti/teste-convite-erick-0001
 *
 * Fase 3 (proposta e acompanhamento): SITE_DO_CLIENTE_TESTE_NEGOCIO escolhe o
 * negócio de exemplo do Jurídico: "nenhum", "proposta" (padrão, em
 * negociação), "contrato" (aceita, contrato a assinar), "assinada" ou
 * "lancamento". Depois, /proposta e /acompanhamento no fim do endereço do
 * cliente. Os arquivos abrem com o telefone (11) 99999-0000.
 */
import { diaEmSaoPaulo } from './cliente-aberturas';
import { EXEMPLOS } from './cliente-exemplos';
import type { AvisoNovo, BancoDoCliente, EventoDaPagina, TipoDeAviso } from './cliente-banco';
import type { ImovelDaPagina, ModoDaPagina, NegocioDoCliente, PaginaDoCliente, Papel, VotoDaPagina } from './cliente-tipos';

type Convidado = { id: string; nome: string; token: string };
type EventoGuardado = EventoDaPagina & { convidadoId: string | null; em: Date };

/** A página de exemplo. A Área do Corretor (lib/cliente-corretor) edita esta mesma. */
export const PAGINA_DE_TESTE = {
  id: 'pagina-teste',
  leadId: 'lead-teste',
  nomeDoLead: 'Erick Ferrigatti',
  corretorId: 'corretor-teste',
  slug: 'erick.ferrigatti',
  token: 'teste-cliente-erick-0001',
  tokenConvite: 'teste-convite-erick-0001',
  modo: 'selecao' as ModoDaPagina,
  mensagem: 'Separei estes três para você comparar com calma. Qualquer dúvida, me chama.' as string | null,
  corretor: { id: 'corretor-teste', nome: 'Lara Matos', foto: null as string | null },
  imoveis: [
    {
      codigo: 'AP0693',
      ordem: 1,
      por_que_combina: 'Quatro dormitórios e lazer completo, perto das escolas que você citou. (Texto de exemplo do modo de teste.)',
      simulacao: { banco: 'Banco de exemplo', entrada: 400000, parcela: 14200, prazo_meses: 360, sistema: 'SAC', feita_em: '2026-11-10' },
    },
    { codigo: 'CA0056', ordem: 2, por_que_combina: 'Casa em condomínio, com quintal para o cachorro. (Exemplo.)', simulacao: null },
    { codigo: 'AP001', ordem: 3, por_que_combina: null, simulacao: null },
  ] as ImovelDaPagina[],
  consentimentoEm: null as string | null,
  removida: false,
  favoritos: [] as string[],
  votos: [] as (VotoDaPagina & { convidadoId: string | null })[],
  convidados: [] as Convidado[],
  eventos: [] as EventoGuardado[],
  avisos: [] as (AvisoNovo & { tipo: TipoDeAviso; dia: string })[],
};

const P = PAGINA_DE_TESTE;

function negocioDeTeste(): NegocioDoCliente | null {
  switch (process.env.SITE_DO_CLIENTE_TESTE_NEGOCIO) {
    case 'nenhum':
      return null;
    case 'contrato':
      return EXEMPLOS.contrato;
    case 'assinada':
      return EXEMPLOS.pronto;
    case 'lancamento':
      return EXEMPLOS.lancamento;
    default:
      return EXEMPLOS.negociando;
  }
}

function resolver(token: string): { papel: Papel; convidado: Convidado | null } | null {
  if (P.removida) return null;
  if (token === P.token) return { papel: 'cliente', convidado: null };
  if (token === P.tokenConvite) return { papel: 'convite', convidado: null };
  const convidado = P.convidados.find((c) => c.token === token);
  return convidado ? { papel: 'convidado', convidado } : null;
}

const primeiroNome = () => P.nomeDoLead.trim().split(/\s+/)[0];

export const bancoDeTeste: BancoDoCliente = {
  async pagina(token) {
    const r = resolver(token);
    if (!r) return null;
    const doCliente = r.papel === 'cliente';
    const pagina: PaginaDoCliente = {
      papel: r.papel,
      convidado: r.convidado ? { id: r.convidado.id, nome: r.convidado.nome } : null,
      slug: P.slug,
      modo: P.modo,
      mensagem: P.mensagem,
      primeiro_nome: primeiroNome(),
      consentimento_em: doCliente ? P.consentimentoEm : null,
      token_convite: doCliente ? P.tokenConvite : null,
      corretor: P.corretor,
      imoveis: [...P.imoveis].sort((a, b) => a.ordem - b.ordem).map((i) => ({ ...i, simulacao: doCliente ? i.simulacao : null })),
      favoritos: [...P.favoritos],
      votos: P.votos.map(({ convidadoId: _c, ...v }) => v),
    };
    return pagina;
  },

  async entrarComoConvidado(tokenConvite, nome) {
    const r = resolver(tokenConvite);
    const limpo = nome.trim();
    if (r?.papel !== 'convite' || limpo.length < 1 || limpo.length > 60 || P.convidados.length >= 20) return null;
    const n = P.convidados.length + 1;
    const convidado = { id: `convidado-${n}`, nome: limpo, token: `teste-convidado-${String(n).padStart(4, '0')}-x` };
    P.convidados.push(convidado);
    return convidado.token;
  },

  async registrarEvento(token, e) {
    const r = resolver(token);
    const nada = { registrado: false, aberturasHoje: [] as string[] };
    if (!r || r.papel === 'convite') return nada;
    if (r.papel === 'cliente' && !P.consentimentoEm) return nada;
    if (r.papel === 'convidado' && e.tipo !== 'votou') return nada;
    const repetido = P.eventos.some((x) => x.chave === e.chave);
    if (!repetido) P.eventos.push({ ...e, convidadoId: r.convidado?.id ?? null, em: new Date() });
    const hoje = diaEmSaoPaulo(new Date());
    const aberturasHoje =
      e.tipo === 'abriu' && r.papel === 'cliente'
        ? P.eventos.filter((x) => x.tipo === 'abriu' && !x.convidadoId && diaEmSaoPaulo(x.em) === hoje).map((x) => x.em.toISOString())
        : [];
    return { registrado: !repetido, aberturasHoje };
  },

  async registrarAviso(token, tipo, codigo) {
    if (resolver(token)?.papel !== 'cliente') return null;
    const dia = diaEmSaoPaulo(new Date());
    if (P.avisos.some((a) => a.tipo === tipo && a.dia === dia)) return null;
    const aviso = { aviso_id: P.avisos.length + 1, lead_id: P.leadId, corretor_id: P.corretorId, primeiro_nome: primeiroNome(), codigo_imovel: codigo };
    P.avisos.push({ ...aviso, tipo, dia });
    return aviso;
  },

  async favoritar(token, codigo, favorito) {
    if (resolver(token)?.papel !== 'cliente') return false;
    P.favoritos = P.favoritos.filter((c) => c !== codigo);
    if (favorito) P.favoritos.push(codigo);
    return true;
  },

  async reordenarFavoritos(token, codigos) {
    if (resolver(token)?.papel !== 'cliente') return false;
    const conhecidos = codigos.filter((c) => P.favoritos.includes(c));
    P.favoritos = [...conhecidos, ...P.favoritos.filter((c) => !conhecidos.includes(c))];
    return true;
  },

  async votar(token, codigo, voto) {
    const r = resolver(token);
    if (!r || r.papel === 'convite' || !P.imoveis.some((i) => i.codigo === codigo)) return false;
    const quem = r.convidado?.id ?? null;
    P.votos = P.votos.filter((v) => !(v.codigo === codigo && v.convidadoId === quem));
    if (voto !== 0) P.votos.push({ codigo, voto, convidado_id: quem, convidadoId: quem, quem: r.convidado?.nome ?? primeiroNome() });
    return true;
  },

  async consentir(token, aceito) {
    if (resolver(token)?.papel !== 'cliente') return false;
    P.consentimentoEm = aceito ? new Date().toISOString() : null;
    return true;
  },

  async pedirRemocao(token) {
    if (resolver(token)?.papel !== 'cliente') return false;
    P.removida = true;
    return true;
  },

  // Como a função do banco: só o token do cliente recebe o negócio.
  async negocio(token) {
    return resolver(token)?.papel === 'cliente' ? negocioDeTeste() : null;
  },

  // O papel da Dash: confere o telefone. Não há PDF: abre a página da prévia que explica o arquivo.
  async linkDoArquivo(token, pedido, telefone) {
    const confere = resolver(token)?.papel === 'cliente' && telefone.replace(/\D/g, '').endsWith('11999990000');
    const caminho = 'arquivo' in pedido ? `arquivo/${pedido.arquivo}` : `certidao/${pedido.certidao}`;
    return confere ? { url: `/lotus-previa-do-cliente/pronto/${caminho}` } : { falha: 'recusado' };
  },
};
