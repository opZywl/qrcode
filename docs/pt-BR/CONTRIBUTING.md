[![EN](https://img.shields.io/badge/lang-EN-blue)](../../CONTRIBUTING.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](CONTRIBUTING.md)

# Como contribuir

Obrigado pelo interesse no Gerador QR Code ¥$! Bugs, ideias e pull requests são bem-vindos.

## Antes de começar

- **Encontrou um problema ou tem uma ideia?** Abra uma [issue](https://github.com/opZywl/qrcode/issues/new/choose) usando um dos modelos.
- **Encontrou uma falha de segurança?** Não abra issue pública. Veja a [política de segurança](SECURITY.md).
- Issues e pull requests podem ser escritos em português ou em inglês.
- Ao participar, você concorda com o [código de conduta](CODE_OF_CONDUCT.md).
- As contribuições são publicadas sob a [licença MIT](../../LICENSE) do projeto.

## Preparando o ambiente

Você vai precisar do [Git](https://git-scm.com) e do [Node.js 22.12](https://nodejs.org) ou mais novo.

```bash
git clone https://github.com/opZywl/qrcode.git
cd qrcode
```

- **No Windows**, rode `.\dev.cmd`. Ele instala as dependências, sobe o site e abre no Chrome.
- **No macOS e no Linux**, rode `node ferramentas/abrir.mjs`. Ele faz o mesmo e mostra o endereço para você abrir.

O que você salva aparece na página na hora. Não precisa de nenhuma chave: a `DISCORD_WEBHOOK_URL`, do [`.env.example`](../../.env.example), é opcional.

## Onde fica cada coisa

| Pasta | O que tem nela |
|---|---|
| `app/` | Página inicial, a página `/app` das duas lojas, imagem de compartilhamento, a lista de arquivos que funcionam sem internet e a rota do resumo |
| `components/qr-code/` | Palco e cabeçalho, formulários em `content/`, visuais em `style/` e códigos salvos em `history/` |
| `components/scanner/` | Câmera, imagem e o resultado da leitura |
| `components/ui/` | Botões, campos, janelas e abas |
| `hooks/` | Estado do gerador, exportação, teste de leitura e códigos salvos |
| `lib/qr/` | Formatos, desenho, cores, leitura e armazenamento, cada um com o teste na mesma pasta |
| `workers/` | O leitor e a cópia sem internet, que rodam separados da página |
| `tests/` | Testes de tela, em `e2e/`, e dos links destes documentos |
| `ferramentas/` | O que o `dev.cmd` roda |
| `scripts/` | Imagens do README e Lighthouse |
| `.github/` | O que roda no GitHub: testes, verificações de segurança e atualização de pacotes |

## Por onde começar

- **Um visual novo.** Acrescente ao `READY_LOOKS`, em [`lib/qr/looks.ts`](../../lib/qr/looks.ts), com o nome nos três idiomas. Os testes pedem contraste acima de 7:1 nos pontos e de 4:1 nos cantos.
- **Uma moldura nova.** Acrescente o nome a `FRAME_TYPES`, em [`lib/qr/types.ts`](../../lib/qr/types.ts), o rótulo a [`lib/qr/labels.ts`](../../lib/qr/labels.ts) e o desenho a [`lib/qr/scene.ts`](../../lib/qr/scene.ts). Os testes já desenham a moldura nova, pequena e com texto longo, e leem o código de volta.
- **Um código que algum celular não lê.** Abra uma issue com a imagem, o celular e o app. Faça um com conteúdo inventado que tenha o mesmo problema, porque a imagem carrega tudo o que você digitou.
- **Um texto estranho em inglês ou espanhol.** A maioria fica ao lado do componente, em `t({ pt, en, es })`. As mensagens de erro estão em [`lib/qr/payload-messages.ts`](../../lib/qr/payload-messages.ts) e [`lib/messages.ts`](../../lib/messages.ts).
- **Acessibilidade.** Teclado, leitor de tela, contraste, zoom e movimento reduzido, em qualquer tela.

## Fazendo uma mudança

1. Crie uma branch a partir da `main`.
2. Faça a mudança e rode `npm run check`, que passa por tipos, lint e testes. Depois, faça o que couber:

   | Você alterou | Também |
   |---|---|
   | Desenho, formatos ou leitura, em `lib/qr/` | Escreva um teste ao lado do arquivo e leia o código com um celular |
   | Uma tela | Rode `npm run test:e2e` e depois olhe no celular e no computador, nos temas escuro e claro e nos três idiomas |
   | A cópia sem internet, em `workers/offline.js` | Rode `npm run test:e2e`. O `npm run dev` não usa a cópia: experimente com `.\dev.cmd prod`. Depois de publicar, rode `npx playwright test aplicativo --project=chromium` com a `E2E_BASE_URL` no endereço do site, porque cada hospedagem guarda os arquivos de um jeito |
   | Dependências ou o `next.config.mjs` | Rode `.\dev.cmd check`, que também compila o site e roda o `npm audit` |
   | Algo que o README mostra | Abra o site e rode `npm run captures` |

3. Faça commits no formato `tipo: (escopo) descrição`, por exemplo `fix: (leitor) lê códigos com as cores invertidas`.
4. Se alguma tela mudou, anexe imagens de antes e depois, no celular e no computador.
5. Abra o pull request preenchendo o modelo. As verificações **CI** e **Security** precisam passar antes do merge. Quando um teste de tela falha, o relatório com a foto da tela fica anexado à execução.

### O que os testes fazem

O `npm test` não usa navegador nem internet. Ele desenha códigos com todos os tipos de ponto, canto e moldura, transforma em pixels e lê com a mesma biblioteca do site. Também confere o conteúdo de cada tipo, o Pix contra o exemplo do manual do Banco Central, e se o histórico salvo por versões antigas ainda abre.

O `npm run test:e2e` abre o site compilado no Chromium, no Firefox e no Safari, no computador e no celular. Ele gera os 16 tipos, baixa cada arquivo e lê de volta com dois leitores. Também lê fotos difíceis, corta a internet, compartilha uma imagem com o aplicativo, passa pelo histórico, pelos visuais e pelo teclado, e confere a acessibilidade com o axe. Qualquer erro no console do navegador reprova o teste. No Linux, rode `npx playwright install-deps` uma vez antes da primeira execução.

## Regras do projeto

- **O que a pessoa digita fica no navegador dela.** O único pedido é o resumo para `/api/qr-events`. Nunca inclua nele o conteúdo digitado. Nada de métricas de visita, anúncios ou cookies de rastreio.
- **Os códigos não vencem.** O conteúdo vai direto dentro do código, sem endereço nosso no meio. A página `/app` das duas lojas é a exceção, por isso os códigos já impressos com ela precisam continuar funcionando.
- **Ler vem primeiro.** Uma opção que atrapalha a leitura precisa de um aviso na tela.
- **Nada de outros sites.** Fontes, ícones e scripts saem do próprio projeto, e a Content Security Policy do [`next.config.mjs`](../../next.config.mjs) bloqueia o resto.
- Textos do site em português, inglês e espanhol. README e estes documentos em inglês e português.
- Sem comentários no código.
- Uma dependência nova precisa de um bom motivo: converse em uma issue antes.
- Só arte original. Nada de logotipos de outras empresas.
- Nunca envie `.env.local`, arquivos gerados ou logs.
