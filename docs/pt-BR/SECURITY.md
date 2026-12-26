[![EN](https://img.shields.io/badge/lang-EN-blue)](../../SECURITY.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](SECURITY.md)

# Política de segurança

## Versões com suporte

As correções de segurança vão para a branch `main`, que é a versão no ar. As versões antigas não são atualizadas.

## Como relatar uma vulnerabilidade

Não abra issue pública. Use um destes canais privados:

- o botão **Report a vulnerability** na aba [Security](https://github.com/opZywl/qrcode/security/advisories/new) do repositório;
- ou o e-mail contato@lucas-lima.dev.

Inclua o que acontece, como reproduzir e qual o impacto. Uma pessoa só cuida do projeto, por isso não há prazo definido para a resposta.

Teste na sua própria cópia, com o `dev.cmd` ou o `npm run dev`. Não rode varreduras nem testes de carga no site público. Não envie senhas ou chaves Pix de verdade nem dados de outras pessoas: a imagem de um QR Code carrega tudo o que foi digitado.

## O que está no escopo

| Parte | Como funciona | O que seria uma falha |
|---|---|---|
| `/api/qr-events` | Só aceita pedidos do próprio site, em JSON, de até 4 KB, e limita quantos passam. Confere cada campo e só envia para um endereço do Discord | Fazer a rota chamar outro endereço, levar texto livre ou mostrar a `DISCORD_WEBHOOK_URL` |
| Página `/app` | Recebe o número de um app na App Store e o nome dele na Play Store, e monta o endereço da loja sozinha | Levar a pessoa para outro site |
| Leitor | Mostra o que leu como texto. Só abre link quando você clica, e só `http` e `https` | Um código que abra sozinho ou rode algo na página |
| Imagens que você escolhe | O navegador redesenha o logo e a foto em PNG, WebP ou JPEG antes de usar | Uma imagem que rode algo na página ou chegue ao SVG baixado do jeito que veio |
| Dados no navegador | Histórico, favoritos, modelos e escolhas no `localStorage`, sem criptografia | Outro site ou um link ler ou mudar esses dados |
| Cópia sem internet | Um service worker guarda os arquivos do site, e uma imagem ou um texto compartilhado com o aplicativo até a página abrir | Outro site mudar esses arquivos, ou um link ler o que foi compartilhado |
| Cabeçalhos do site | A Content Security Policy só aceita arquivos do próprio site, e nenhum outro site consegue abrir a página dentro de um quadro | Um jeito de contornar essas regras |

Uma chave que vá parar no código, no histórico do git ou nos arquivos publicados também está no escopo.

## O que acontece com os seus dados

- **O conteúdo de um código** fica no seu navegador. Não há conta nem banco de dados.
- **Imagens, câmera e localização** só são usadas no seu navegador, e as duas últimas só se você permitir.
- **Uma imagem ou um texto que você compartilha com o aplicativo instalado** fica guardado no celular até a página abrir e é apagado logo depois. Se a cópia sem internet ainda não está lá, por exemplo porque você limpou os dados do site, ele chega à rota `/compartilhar` do site, que descarta sem ler.
- **O resumo** de cada código gerado vai para uma rota do próprio site: tipo, número de caracteres, domínio quando é um link, tamanho, cores, se há logo, foto ou moldura, idioma, e se é celular ou computador. O servidor acrescenta o país e a hora e envia a um canal privado do Discord. Sem a `DISCORD_WEBHOOK_URL`, nada é enviado.
- **O seu endereço IP** é usado na memória para limitar o número de pedidos. O projeto não guarda esse endereço nem inclui no resumo.
- **Rastreamento:** não há métricas de visita, anúncios nem cookies de rastreio.
- **Os códigos das duas lojas** abrem a página `/app` do site, que só lê o tipo do aparelho para escolher a loja.

Para apagar tudo, limpe os dados do site no seu navegador. Os códigos que você já baixou ou compartilhou continuam com o conteúdo deles.

## Como o projeto se confere

A cada push na `main`, a cada pull request e uma vez por semana, o GitHub roda o CodeQL no código, o `npm audit` e a conferência das assinaturas nos pacotes, e o actionlint e o zizmor nos workflows. Um pull request não consegue trazer um pacote com falha conhecida. O Dependabot abre as correções e espera sete dias antes de sugerir uma versão nova comum. Cada action fica presa a um commit exato e só recebe as permissões de que precisa.

## Fora do escopo

- Falhas do Discord, da Vercel, do GitHub ou dos serviços que os links abrem. Relate a cada um.
- Um código que um celular não lê. Isso é um bug: abra uma [issue](https://github.com/opZywl/qrcode/issues/new/choose).
- Alguém ler o histórico em um computador ou navegador que já controla.
- Links e pagamentos dentro de códigos feitos por outras pessoas. O gerador não confere quem fez.
- Derrubar o site com excesso de pedidos.
