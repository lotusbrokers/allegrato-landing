---
tags: [lotus, dev-handoff, site, easypanel, favoritos]
tipo: ticket pro dev
área: Lotus Brokers — Site (favoritos)
criado: 2026-12-08
status: 🟢 entregue
---

# 🛠️ DEV — Ligar o cadastro dos favoritos no Easypanel

> **Pedido do Erick em sessão com o Claude em 08/12/2026.** Uns 15 minutos, só no Easypanel: não precisa mexer em código nem na Dash. Este arquivo mora no repositório do portal; copiar para `2. LOTUS/_PARA-DEVS/`.

## Problema

O site ganhou um cadastro para quem favorita imóvel: nome, WhatsApp, e-mail, data de nascimento e senha. O código está no ar desde 08/12/2026, às 11:06, mas o cadastro só liga quando o servidor tem uma pasta que sobrevive ao deploy. Essa pasta ainda não está configurada.

**Comportamento atual:** o coração salva o imóvel só no navegador do visitante, sem pedir cadastro, e nenhum contato chega à Dash.
**Comportamento esperado:** o primeiro coração abre a janela "Salve nos seus favoritos", e cada cadastro chega à Dash como lead, com o imóvel salvo.

## O que precisamos

Um lugar permanente para as contas dos visitantes.

### Opção A · Volume no Easypanel
- **Prós:** o código já está pronto para isso, leva minutos e não muda nada na Dash.
- **Contras:** o volume precisa entrar no backup, e o site tem de continuar com uma réplica só.

### Opção B · Tabelas no Supabase da Dash
- **Prós:** as contas ficam no mesmo banco e no mesmo backup da Dash.
- **Contras:** pede tabelas, RLS e funções novas, e a parte das contas do site reescrita. Hoje o site só lê esse banco, por regra da Lotus.

**Recomendação:** Opção A. É a que está pronta.

## Passo a passo (Opção A)

No Easypanel, no serviço do site `www.lotusbrokers.com.br`:

1. **Mounts → Volume Mount:** nome `dados-do-site`, caminho `/data`.
2. **Environment:** acrescentar as duas linhas e salvar.

   ```
   FAVORITOS_DATA_DIR=/data/favoritos
   UTM_DATA_DIR=/data/utm
   ```

3. **Deploy.** A primeira variável é lida no build, então só reiniciar o serviço não basta.

**Siga essa ordem:** com a variável e sem o volume, o cadastro liga, mas as contas somem no deploy seguinte. O site cria as pastas sozinho no primeiro uso.

`UTM_DATA_DIR` é do UTM Manager (Área do Gestor), que hoje perde as importações a cada deploy.

## Como conferir

1. **Servidor:** rodar o comando abaixo, que não cria conta nem lead.

   ```sh
   curl -i -X POST https://www.lotusbrokers.com.br/api/favoritos/sessao -H "content-type: application/json" -d "{\"email\":\"teste@exemplo.com\",\"senha\":\"teste\"}"
   ```

   | Resposta | O que quer dizer |
   |---|---|
   | 401, "E-mail ou senha não conferem" | Certo: o cadastro está ligado e o site grava em `/data` |
   | 503, "O cadastro está fora do ar" | O serviço não tem a variável. É o estado de hoje |
   | 500 | O site não consegue gravar em `/data`, e todo cadastro vai falhar. Dar a pasta ao usuário que roda o site (`chown`) e repetir |

2. **Tela:** abrir https://www.lotusbrokers.com.br/lotus-busca numa janela anônima e tocar num coração. Tem de abrir "Salve nos seus favoritos". Se o passo 1 deu 401 e a janela não abre, o build não viu a variável: fazer o deploy de novo.
3. **Volume:** no console do serviço, rodar `ls -l /data/favoritos/segredo` antes e depois de outro Deploy. A data do arquivo tem de ser a mesma.
4. **Lead na Dash:** fazer um cadastro com o seu próprio WhatsApp e ver o lead chegar. No fim, apagar a conta em `/lotus-favoritos` ("Apagar minha conta") e o lead na Dash.

**Voltar atrás:** tirar `FAVORITOS_DATA_DIR` e dar Deploy. O coração volta a salvar só no navegador, e as contas continuam no volume.

## Dados / contexto adicional

- **Backup:** o volume inteiro, com o arquivo `/data/favoritos/segredo`. Sem ele, ninguém entra mais na própria conta.
- **O que fica no volume:** os códigos dos imóveis; a senha e a confirmação para trocá-la, as duas embaralhadas com scrypt; e as opiniões das listas, com o nome que cada convidado escreveu. O contato e o nascimento de quem se cadastra, legíveis, só existem na Dash.
- **Réplicas:** manter 1. A fila que evita perder gravações é do processo.
- **Origens novas de lead na Dash:**
  - `landing_lotus-favoritos`: cadastro nos favoritos, com o nascimento no texto da mensagem;
  - `landing_lotus-busca`: "Salvar esta busca", com os filtros. Esta já está valendo.
- **Documentação:** https://github.com/lotusbrokers/allegrato-landing/blob/main/docs/favoritos.md

## Workaround até o dev entregar

O coração já funciona sem cadastro, com a lista no navegador do visitante. Quando o cadastro ligar, a pessoa leva essa lista para a conta.

## Perguntas pro Erick antes do dev começar

Nenhuma. Pode começar.

## Perguntas pro dev

- O backup do servidor já inclui os volumes do Easypanel?
- As duas origens novas entram na distribuição normal de leads, ou a Dash filtra por origem?
- O lead da Dash tem campo de data de nascimento? Hoje ela chega no texto da mensagem.

*Criado 2026-12-08 por Claude + Erick.*
