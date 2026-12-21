---
tags: [lotus, dev-handoff, dash, site-do-cliente, juridico]
tipo: ticket pro dev da Octo Dash
área: Lotus Brokers — Site do Cliente (Fase 3) e Jurídico
criado: 2026-12-21
status: 🔴 pendente dev
---

# 🛠️ DEV — Certidões no Site do Cliente

> **Descoberto em sessão Claude + Erick 21/12/2026, via conversa e leitura da aba Certidões do Jurídico.**

## Problema

A Lotus quer mandar ao comprador um link da proposta que mostre **as certidões que já foram tiradas** para a compra. O portal já tem a parte dele pronta. A Dash ainda não manda certidões ao portal.

No negócio que originou o pedido (o Erick passa ao dev qual é, para testar), a aba Certidões tem 6 certidões do comprador com arquivo: Justiça Federal, Executivos Fiscais (TJSP), CND Federais (Receita/PGFN), Ações Trabalhistas (TST), Protesto (CENPROT) e SPC. Todas aparecem como "Negativa · Manual", e cada uma tem um "Abrir arquivo". Mesmo assim, a página do cliente (`/<nome>/<token>/proposta`) não mostra nenhuma delas.

**Comportamento atual:** `pagina_do_cliente_juridico(p_token)` não devolve certidões. `POST /api/v1/site-do-cliente/arquivo` só aceita os 4 nomes de arquivo (`proposta`, `contrato`, `proposta-assinada`, `matricula`).

**Comportamento esperado:** a página da proposta lista as certidões com arquivo, em blocos ("Dos compradores", "Do imóvel", "Dos vendedores"). Para cada uma aparecem o resultado, a data de emissão e a validade. A certidão vencida ganha um selo amarelo. Cada certidão abre como os arquivos: cadastro no site, telefone conferido pela Dash e link de 1 minuto.

## O que precisamos

1. **Dados:** a função `pagina_do_cliente_juridico` passa a devolver um campo `certidoes`, com uma lista. O portal já lê esse campo e, enquanto ele não vier, simplesmente não mostra a seção.
2. **Arquivo:** o endpoint de arquivo passa a aceitar uma certidão pelo id e conferir o telefone do mesmo jeito que já faz hoje.

### Formato do campo `certidoes` (já implementado no portal)

```jsonc
"certidoes": [
  {
    "id": "8f0c…",                     // id da certidão na Dash (uuid); é o que o portal manda de volta para abrir
    "nome": "Certidão de Ações Trabalhistas",
    "de": "comprador",                 // "comprador" | "imovel" | "vendedor"
    "titular": "JOAO DA SILVA",        // nome da pessoa/empresa, SEM CPF/CNPJ; null nas do imóvel
    "orgao": "Tribunal Superior do Trabalho (TST)",   // ou null
    "resultado": "Negativa",           // texto como na Dash, ou null
    "emitida_em": "2026-12-19",        // YYYY-MM-DD
    "valida_ate": "2027-01-17"         // YYYY-MM-DD, ou null se não tem validade
  }
]
```

- Só certidão **com arquivo anexado**. As "Não solicitada" ou sem arquivo não vêm.
- A ordem é a da aba Certidões. O portal agrupa as certidões por `de`.
- O portal decide sozinho se a certidão venceu (pelo dia em São Paulo). A Dash não precisa mandar esse status.
- A regra de hoje continua valendo: só o token do **cliente** recebe o negócio (convidado e convite, nada).

### Pedido de arquivo de certidão (já implementado no portal)

```http
POST {DASH_API_URL}/api/v1/site-do-cliente/arquivo
Authorization: Bearer {DASH_API_KEY}
{ "token": "...", "certidao": "8f0c…", "telefone": "(11) 99999-0000" }
```

- O corpo traz **ou** `arquivo` **ou** `certidao`, nunca os dois.
- As respostas são as mesmas de hoje: `{ "url": "https://…" }` (1 minuto), ou 404 `arquivo_indisponivel` para telefone errado, página travada ou **certidão que não é deste negócio**.
- A Dash precisa conferir que a certidão pertence ao negócio do token. O portal também confere, mas a trava que conta é a da Dash.
- As 5 tentativas e a trava de 15 minutos são compartilhadas com os arquivos.

**Opções possíveis:**

### Opção A · Campo `certidao` no endpoint que já existe (recomendada, já é o que o portal manda)
O mesmo endpoint, com a mesma chave, o mesmo telefone e o mesmo contador de erros.
Prós: menos código, um só lugar para auditar, e o portal já está pronto.
Contras: o endpoint passa a ter dois tipos de pedido.

### Opção B · Endpoint separado `/api/v1/site-do-cliente/certidao`
Prós: separa as responsabilidades.
Contras: duplica a validação do token e do telefone e a trava, e o portal teria de mudar.

### Opção C · Link público da certidão no próprio JSON (bônus, não recomendada)
Prós: é a mais simples.
Contras: o link vaza em histórico, cache e captura de tela, e a certidão abriria sem o telefone. Isso quebra a regra que a Lotus aprovou para os arquivos.

**Recomendação:** Opção A · o portal já foi feito assim, e ela reaproveita toda a segurança que já existe.

## Dados / contexto adicional

| Peça | Onde | Situação |
|---|---|---|
| Seção "Certidões" na proposta | portal, `components/ClienteMoldura.tsx` (`SuasCertidoes`) | pronta, aparece quando `certidoes` vier |
| Regras (quem vê, vencida, grupos) | portal, `lib/cliente-fases.ts` | pronta, com testes |
| Página que abre a certidão | portal, `/<nome>/<token>/certidao/<id>` | pronta |
| Envio `{ token, certidao, telefone }` à Dash | portal, `lib/cliente-banco.ts` | pronto |
| `certidoes` em `pagina_do_cliente_juridico` | Dash | **falta** |
| `certidao` em `/api/v1/site-do-cliente/arquivo` | Dash | **falta** |

Prévia com dados de exemplo (sem dado real): `/lotus-previa-do-cliente/contrato/proposta#certidoes`.

## Workaround até dev entregar

O corretor manda os PDFs das certidões pelo WhatsApp, a partir do "Abrir arquivo" da aba Certidões. O link da proposta continua funcionando, só que sem a seção.

## Perguntas pro Erick antes do dev começar

1. As certidões **dos vendedores** também aparecem ao comprador? Hoje o portal mostra o que a Dash mandar. Se não devem aparecer, basta a Dash não mandar `de: "vendedor"`.
2. Certidão **positiva** também aparece, ou só as negativas e as "positivas com efeito de negativa"?
3. A Guia de ITBI ("Do negócio") entra nessa lista, ou fica para os arquivos?

## Perguntas pro dev

- O id da certidão é estável, ou muda quando o arquivo é substituído? O portal só usa o id na hora de abrir, então mudar não quebra nada além de um link aberto há pouco.
- Certidão tirada mais de uma vez (reemissão): a Dash manda só a mais recente? Recomendação: sim.
- `titular`: há como mandar só o nome, sem CPF/CNPJ? Nada de documento deve ir à página.

## Conexões

- [[DEV — Site do Cliente (16-11-2026)]]: Fase 1 e o contrato da `pagina_do_cliente_juridico`.
- Briefing da Fase 3 (arquivos com telefone): fora do repositório, com o Erick.

*Criado 2026-12-21 por Claude + Erick.*
