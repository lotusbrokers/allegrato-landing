# Favoritos do site

O visitante salva imóveis com o coração, na busca e na página do imóvel, e vê todos em **`/lotus-favoritos`**. O cadastro
é pedido da Lotus, de 08/12/2026:

- no primeiro coração, a pessoa informa nome, WhatsApp, e-mail, data de nascimento e a senha que vai usar;
- a caixa da LGPD é obrigatória, e o cadastro é para maiores de 18 anos;
- a única parte pública é a lista que a própria pessoa compartilha.

## Ligar o cadastro (Easypanel)

1. **Criar um volume persistente** no serviço do site, montado em `/data`. É o mesmo do UTM Manager: se já existe, pule.
2. **Criar a variável de ambiente** `FAVORITOS_DATA_DIR=/data/favoritos`.
3. **Publicar de novo** (Deploy). A variável é lida no build, então sem o deploy nada muda na tela.

Nesta ordem: com a variável e sem o volume, o cadastro liga, mas as contas somem no deploy seguinte.

**Enquanto a variável não existe**, o coração funciona sem cadastro e a lista fica só no navegador da pessoa. Quando o
cadastro for ligado, ela leva essa lista para a conta.

## Onde ficam os dados

| Dado | Onde |
|---|---|
| Nome, WhatsApp, e-mail, nascimento e o imóvel salvo no cadastro | Dashboard, como lead de origem `landing_lotus-favoritos` |
| Senha, e a confirmação para trocar a senha (WhatsApp e nascimento) | `contas/<id>.json`, embaralhadas: ninguém consegue ler |
| Códigos dos imóveis, datas do cadastro e do consentimento | `contas/<id>.json` |
| Lista compartilhada | No próprio link (`?lista=AP0683,CA055`), só com os códigos |

- **Por que não o Supabase:** o site só lê o banco da Dashboard, por regra da Lotus, e o login de lá é o da equipe.
- **Cópia de segurança:** a pasta inteira, com o arquivo `segredo`. Sem ele, ninguém entra mais na própria conta.
- **O que a Dashboard não recebe:** os favoritos salvos depois do cadastro.

## Atendimento

**Esqueceu a senha:** em "Já tenho cadastro", "Esqueci a senha" pede o WhatsApp, o nascimento e o e-mail do cadastro. O
site não manda e-mail. Se a pessoa trocou de número, apague a conta, como abaixo, e ela se cadastra de novo.

**Apagar a conta:** a própria pessoa apaga em `/lotus-favoritos`, "Apagar minha conta". Se ela pedir para a Lotus, rode no
console do serviço, no Easypanel, com o e-mail dela no fim:

```sh
node -e 'const fs=require("fs"),pasta=process.env.FAVORITOS_DATA_DIR,id=require("crypto").createHmac("sha256",fs.readFileSync(pasta+"/segredo","utf8")).update("email:"+process.argv[1].toLowerCase()).digest("hex");fs.rmSync(pasta+"/contas/"+id+".json");console.log("Conta apagada.")' pessoa@exemplo.com
```

Se aparecer `ENOENT`, não há conta com esse e-mail. O contato na Dashboard é apagado por lá.

## Limites

- **Tentativas de entrar ou cadastrar:** 30 por IP a cada 10 minutos e 10 por e-mail a cada hora. Zeram no deploy.
- **Conectado por 180 dias.** Trocar a senha desconecta os outros aparelhos.
- **100 favoritos por lista.**
- **Uma instância só do site:** a fila que evita perder gravações é do processo, como no UTM Manager.

## Arquivos

| Parte | Arquivo |
|---|---|
| Regras dos campos e da lista (navegador e servidor) | `lib/favoritos/regras.ts` |
| Contas em arquivo, senha e sessão | `lib/favoritos/contas.ts` |
| Quando o cadastro fica ligado | `lib/favoritos/pasta.mjs`, usado também no `next.config.mjs` |
| Cookie, limite de tentativas e respostas | `lib/favoritos/api.ts` |
| Rotas | `app/api/favoritos/**` |
| Cópia da lista no navegador | `lib/preferencias.ts` |
| Telas | `components/favoritos/**`, `components/CartaoImovel.tsx`, `app/lotus-favoritos/page.tsx` |
| Testes | `lib/favoritos.test.ts`, `lib/preferencias.test.ts` |
