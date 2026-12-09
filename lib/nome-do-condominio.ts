import { slugCondominio } from './slug-condominio';

/**
 * Nome com que o condomínio aparece na própria página, quando o nome
 * cadastrado na Dashboard não é o que as pessoas buscam.
 *
 * A chave é o slug, e o endereço continua saindo do nome da Dashboard
 * (lib/slug-condominio.ts): renomear lá mudaria a URL, que já está no Google.
 * Aqui muda só o que a página do condomínio mostra: título, H1, textos e dados
 * estruturados. Cards, índice e página do imóvel seguem com o nome da Dashboard.
 *
 *  - duo-japi: "duo reserva do japi" é a busca que traz gente a este condomínio
 *    (123 exibições no Search Console) e o nome com que ele aparece nos
 *    portais. Pedido de 09/12/2026.
 *
 * Se a Lotus renomear o cadastro na Dashboard para o mesmo nome daqui, a linha
 * deixa de ter efeito (o slug muda) e pode sair.
 *
 * Módulo puro, para o teste importar sem o cliente do Supabase.
 */
const NOME_NA_PAGINA: Readonly<Record<string, string>> = {
  'duo-japi': 'Duo Reserva do Japi',
};

export function nomeNaPagina(nomeNaDashboard: string): string {
  return NOME_NA_PAGINA[slugCondominio(nomeNaDashboard)] ?? nomeNaDashboard;
}
