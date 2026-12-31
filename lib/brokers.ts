import { supabase, TENANT_ID } from './supabase';
import { fotoDoCorretor } from './corretores-conteudo';
import { estaNoSite, slugsDosCorretores } from './corretores-perfil';
import type { PessoaDoCartao } from './corretor-do-link';

// Camada de dados dos CORRETORES do Portal.
// Fonte: view pública portal_brokers = tenant_memberships (quem é corretor:
// role + tenant) JOIN user_profiles (nome/foto). Leitura anônima; a view expõe
// só id/name/photo_url — PII (email/phone) fica de fora por grant de coluna.
// Ver supabase/migrations/0002_portal_brokers_view.sql. As especialidades
// (até 5, NULL = nenhuma) entram pela migration 20261311 da Dash.

export type Broker = {
  id: string;
  name: string;
  photoUrl: string | null;
  creci: string | null;
  imoveisAtivos: number;
  especialidades: string[] | null;
};

type BrokerRow = {
  id: string;
  name: string;
  photo_url: string | null;
  creci: string | null;
  imoveis_ativos: number;
  especialidades: string[] | null;
};

/**
 * AJUSTES LOCAIS DA LISTA — paliativo, não a fonte de verdade.
 *
 * A composição da equipe é dado do dashboard (octo-dash2): quem entra e quem
 * sai deve ser alterado lá, na `tenant_memberships`. O portal só LÊ o Supabase,
 * então estes dois blocos permitem refletir uma mudança de equipe no site antes
 * do dashboard ser atualizado.
 *
 * Assim que o cadastro real for feito, ESVAZIE os dois: manter um corretor
 * inventado aqui depois de ele existir no banco produz entrada duplicada, e
 * manter alguém em OCULTOS depois de removido no banco vira código morto.
 */
// Existem no Supabase, mas não devem aparecer no site.
// No banco o Samir está cadastrado como "Samir Said" (não "Augusto").
// Alex Xavier da Silva saiu do site em 22/09/2026, a pedido da Lotus. Enquanto
// o cadastro dele existir no dashboard, é esta linha que o mantém fora; tirando
// de lá, apague-a — a foto e a bio dele continuam em LotusCorretores.
// Gabriele Fávaro saiu do site em 30/11/2026, a pedido da Lotus. O que a
// mantinha em /lotus-corretores era a cópia em EXTRAS, já apagada; ela fica
// aqui também porque esteve em portal_brokers (em 07/2026) e, se o cadastro
// dela voltar a aparecer lá, continua fora da lista, da página e do cartão de
// captador do imóvel. Saindo do dashboard, apague esta entrada; a foto e a bio
// continuam em lib/corretores-conteudo.
const OCULTOS = new Set(['reginaldo barbosa faleiros', 'samir said', 'alex xavier da silva', 'gabriele fávaro']);

// A EQUIPE, ENQUANTO O BANCO NÃO RESPONDE — apagar quando ele voltar.
//
// Desde 23/09/2026 a leitura de portal_brokers responde 401 ("permission
// denied for view user_profiles"): o anon perdeu o SELECT nessa relação, que
// foi recriada do lado do dashboard. Sem isto, /lotus-corretores fica sem
// ninguém.
//
// Os nomes e os CRECIs são cópia do que o próprio dashboard tinha, lidos horas
// antes de a permissão cair. Nada aqui é estimado: quem não tinha CRECI lá
// continua fora, e `imoveisAtivos` fica em zero porque o número muda todo dia
// e não dá para conferir agora — em zero, a linha simplesmente não aparece.
//
// Foto e descritivo NÃO moram aqui: vêm de CONTEUDO_REAL, em
// components/LotusCorretores, casados pelo nome.
//
// Restaurado o acesso, o banco volta a mandar sozinho (quem já existe lá é
// descartado daqui pelo nome) e esta lista deve ser esvaziada.
//
// Marcos Lafratta saiu da lista em 09/11/2026, a pedido da Lotus: ele já não
// estava em portal_brokers, e era esta cópia que o mantinha em /lotus-corretores.
// Gabriele Fávaro saiu em 30/11/2026, também a pedido da Lotus (ver OCULTOS).
const EXTRAS: Broker[] = [
  { id: 'alexandra-niero', name: 'Alexandra Niero', photoUrl: null, creci: '272.515-F', imoveisAtivos: 0, especialidades: null },
  { id: 'fabio-goncalves', name: 'Fábio Gonçalves', photoUrl: null, creci: '319294-F', imoveisAtivos: 0, especialidades: null },
  { id: 'fernanda-souza', name: 'Fernanda Souza', photoUrl: null, creci: '219893', imoveisAtivos: 0, especialidades: null },
  { id: 'flavia-ceolin', name: 'Flavia Ceolin', photoUrl: null, creci: '324927', imoveisAtivos: 0, especialidades: null },
  { id: 'gisele-alves', name: 'Gisele Alves', photoUrl: null, creci: '328459', imoveisAtivos: 0, especialidades: null },
  { id: 'humberto-martinez', name: 'Humberto Martinez', photoUrl: null, creci: '302852', imoveisAtivos: 0, especialidades: null },
  { id: 'lara-matos', name: 'Lara Matos', photoUrl: null, creci: '382.076 - F', imoveisAtivos: 0, especialidades: null },
  { id: 'mariana-mamede', name: 'Mariana Mamede', photoUrl: null, creci: '251592 F', imoveisAtivos: 0, especialidades: null },
];

const chaveNome = (nome: string) => nome.normalize('NFC').toLowerCase().trim().replace(/\s+/g, ' ');

// Quem a Lotus mandou tirar do site fica fora venha do banco ou da lista local.
const semOcultos = (itens: Broker[]) => itens.filter((b) => !OCULTOS.has(chaveNome(b.name)));

/** Corretores do tenant Lotus (para /lotus-corretores).
 *  A view portal_brokers já filtra role (corretor/team_leader), tenant e
 *  nome não-vazio. O .eq(tenant_id) aqui é defesa em profundidade. */
export async function getBrokers(): Promise<Broker[]> {
  const { data, error } = await supabase
    .from('portal_brokers')
    .select('id, name, photo_url, creci, imoveis_ativos, especialidades')
    .eq('tenant_id', TENANT_ID)
    .order('name');

  if (error) {
    console.error('[getBrokers] erro Supabase:', error.message);
    // Antes daqui saía [], e fazia sentido: os EXTRAS tinham uma pessoa só, e
    // publicar uma equipe de um nome era pior do que assumir o vazio. Hoje os
    // EXTRAS são a equipe inteira, copiada do dashboard, então segurar a
    // página com eles é melhor do que deixá-la sem ninguém.
    return semOcultos(EXTRAS).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }

  const doBanco = (data as BrokerRow[])
    .map((r) => ({
      id: r.id,
      name: r.name,
      photoUrl: r.photo_url,
      creci: r.creci,
      imoveisAtivos: r.imoveis_ativos ?? 0,
      especialidades: r.especialidades,
    }))
    .filter((b) => !OCULTOS.has(chaveNome(b.name)));


  // Se o corretor já existe no banco, o banco vence e o EXTRA é descartado —
  // evita duplicata no dia em que o cadastro real for feito. Os OCULTOS saem
  // também daqui: como `doBanco` já vem sem eles, um oculto que estivesse nos
  // EXTRAS voltaria por esta lista.
  const jaNoBanco = new Set(doBanco.map((b) => chaveNome(b.name)));
  const extras = semOcultos(EXTRAS).filter((e) => !jaNoBanco.has(chaveNome(e.name)));

  // A ordenação por nome vinha do `.order('name')`; refaz porque os extras
  // entrariam sempre no fim.
  return [...doBanco, ...extras].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Quem tem página no site (/lotus-corretores/<slug>) e o slug de cada um, por
 * id. A página do corretor e o cartão do captador no imóvel usam esta conta,
 * para o link do cartão chegar ao mesmo endereço que a página tem.
 */
export async function getCorretoresDoSite(): Promise<{ todos: Broker[]; slugs: Record<string, string> }> {
  const todos = (await getBrokers()).filter(estaNoSite);
  return { todos, slugs: slugsDosCorretores(todos) };
}

type LinhaDoCartao = Pick<BrokerRow, 'name' | 'photo_url' | 'especialidades'>;
const COLUNAS_DO_CARTAO = 'name, photo_url, especialidades';

/**
 * Uma linha de portal_brokers como o cartão do imóvel a mostra. Sem linha, sem
 * nome ou de quem a Lotus tirou do site, null: quem chama mostra o genérico.
 * A foto tem a mesma reserva da página de corretores.
 */
function pessoaDoSite(row: LinhaDoCartao | null): PessoaDoCartao | null {
  // "Mariana  Mamede": o cadastro tem espaço duplo em vários nomes.
  const nome = row?.name?.trim().replace(/\s+/g, ' ');
  if (!nome || OCULTOS.has(chaveNome(nome))) return null;
  return { nome, foto: fotoDoCorretor({ name: nome, photoUrl: row?.photo_url }), especialidades: row?.especialidades ?? null };
}

/**
 * Nome e foto de quem captou o imóvel: o cartão da página do imóvel (sempre,
 * mesmo com link de corretor, desde 03/11/2026; ver quemApareceNoCartao) e o
 * "Corretor captador" da Área do Corretor.
 *
 * Até 03/11/2026 havia também getBrokerDoLink, que buscava pelo `codigo_link`
 * o corretor do link para trocar o rosto do cartão. Saiu com a decisão de
 * mostrar sempre o captador: o código segue no WhatsApp, e quem o resolve é a Dash.
 *
 * `portal_imoveis.captador_id` entra pela migration 20261176 da Dash. A leitura
 * fica fora do SELECT_FULL de propósito: sem a coluna (antes da migration), só
 * esta consulta falha e devolve null, e a página do imóvel continua de pé. Com
 * erro, sem captador, com captador fora de portal_brokers (Diretoria,
 * ex-membro) ou oculto, também null. O 2º captador não aparece.
 */
/**
 * Códigos dos imóveis que o corretor captou (portal_imoveis.captador_id), para
 * a página dele (/lotus-corretores/<slug>). É a leitura inversa de
 * getCaptadorDoImovel. Erro de leitura vira lista vazia: a página fica sem a
 * seção de imóveis, mas de pé.
 */
export async function getCodigosDoCaptador(captadorId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('portal_imoveis')
    .select('codigo_imovel')
    .eq('tenant_id', TENANT_ID)
    .eq('captador_id', captadorId);
  if (error) {
    console.error('[getCodigosDoCaptador] erro Supabase:', error.message);
    return [];
  }
  return (data as { codigo_imovel: string | null }[]).map((r) => r.codigo_imovel).filter((c): c is string => Boolean(c));
}

/** O captador como o cartão o mostra, mais o id em portal_brokers, que leva à página dele. */
export type CaptadorDoImovel = PessoaDoCartao & { id: string };

export async function getCaptadorDoImovel(codigoImovel: string): Promise<CaptadorDoImovel | null> {
  const { data: imovel, error } = await supabase
    .from('portal_imoveis')
    .select('captador_id')
    .eq('tenant_id', TENANT_ID)
    .eq('codigo_imovel', codigoImovel)
    .maybeSingle();
  if (error) {
    console.error('[getCaptadorDoImovel] erro Supabase:', error.message);
    return null;
  }
  const captadorId = (imovel as { captador_id: string | null } | null)?.captador_id;
  if (!captadorId) return null;

  const { data, error: erroDoCaptador } = await supabase
    .from('portal_brokers')
    .select(COLUNAS_DO_CARTAO)
    .eq('tenant_id', TENANT_ID)
    .eq('id', captadorId)
    .maybeSingle();
  if (erroDoCaptador) {
    console.error('[getCaptadorDoImovel] erro Supabase:', erroDoCaptador.message);
    return null;
  }
  const pessoa = pessoaDoSite(data as LinhaDoCartao | null);
  return pessoa ? { id: captadorId, ...pessoa } : null;
}
