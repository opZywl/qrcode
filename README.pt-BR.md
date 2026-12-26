<div align="center">
<img src="docs/assets/pt-BR/qrcode-banner.svg" alt="Gerador QR Code ¥$: em um palco roxo, um QR Code muda de visual ao lado das palavras Pronto e Leitura testada" width="100%">
<h3>QR Codes com as suas cores e o seu logo, testados antes de você baixar.</h3>
<p>Link, Wi-Fi, contato, evento, Pix e mais 11 tipos, desenhados no seu navegador. Sem cadastro, sem marca d'água e sem prazo de validade.</p>

<a href="https://github.com/opZywl/qrcode/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/qrcode/ci.yml?branch=main&label=build&color=9333ea&style=flat-square&labelColor=110f10" alt="Build"></a>
<a href="https://github.com/opZywl/qrcode/actions/workflows/security.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/qrcode/security.yml?branch=main&label=seguran%C3%A7a&color=9333ea&style=flat-square&labelColor=110f10" alt="Segurança"></a>
<a href="https://qrcode-yzy.vercel.app"><img src="https://img.shields.io/badge/testar-online-9333ea?style=flat-square&labelColor=110f10" alt="Testar online"></a>
<img src="https://img.shields.io/badge/Next.js-16-9333ea?style=flat-square&labelColor=110f10" alt="Next.js 16">
<img src="https://img.shields.io/badge/React-19-9333ea?style=flat-square&labelColor=110f10" alt="React 19">
<a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-9333ea?style=flat-square&labelColor=110f10" alt="Licença MIT"></a>

Abra: <a href="https://qrcode-yzy.vercel.app">qrcode-yzy.vercel.app</a><br>
Read it in <a href="README.md">English</a><br>
</div>

## Demonstração
<p align="center">
<img src="docs/assets/pt-BR/demo.webp" alt="Um link é digitado, o QR Code ganha um visual creme, um logo de xícara e uma moldura, e a página mostra Pronto. Depois o mesmo visual vai para um código de Wi-Fi, e os dois aparecem no histórico" width="100%">
</p>

<p align="center"><sub>Gravado no próprio site. O café, a rede dele e a senha são inventados.</sub></p>

## A ideia
Muitos geradores pedem cadastro ou põem o próprio endereço dentro do código, e ele para de funcionar no dia em que eles param. Este desenha o código no seu navegador, com o seu conteúdo dentro. Depois de baixado, ele não depende mais do site.

| Você quer passar | Tipos |
|---|---|
| Um link | URL ou texto, música e vídeo, videochamada, App Store e Play Store |
| Um jeito de falar com você | WhatsApp, grupo do WhatsApp, telefone, contato, email, SMS |
| Um lugar ou uma data | Wi-Fi, evento, localização |
| Algo que você vende | Pix, menu, cupom |

Há uma exceção: o código de um app para as duas lojas. Um QR Code guarda um endereço só, então esse abre uma página deste site, que manda cada celular para a loja dele.

A interface está em português, inglês e espanhol, e começa no idioma do seu navegador.

## Do texto ao código
<table>
<tr>
<td width="50%"><img src="docs/assets/pt-BR/01-tipo.webp" alt="Formulário de Wi-Fi com a rede Cafe Demo e a prévia do código no palco roxo"></td>
<td width="50%"><img src="docs/assets/pt-BR/02-visual.webp" alt="Aba de logo com uma xícara de café e o código marrom e laranja com a xícara no meio"></td>
</tr>
<tr>
<td valign="top"><b>1. Escolha o que ele abre.</b> Quinze tipos na primeira tela, cada um com os seus campos. O grupo do WhatsApp fica dentro de WhatsApp. A prévia acompanha o que você digita.</td>
<td valign="top"><b>2. Dê o seu visual.</b> Comece por um dos oito visuais, mude cores, pontos e cantos e ponha o seu logo ou uma foto de fundo. Salve o resultado como modelo para usar de novo.</td>
</tr>
<tr>
<td><img src="docs/assets/pt-BR/03-moldura.webp" alt="Aba de moldura com nove opções e um código de contato dentro de um cartão azul que diz Salve meu contato"></td>
<td><img src="docs/assets/pt-BR/04-pronto.webp" alt="Código verde de um evento, marcado como Leitura testada, com botões para baixar, copiar e compartilhar"></td>
</tr>
<tr>
<td valign="top"><b>3. Ponha uma moldura.</b> São oito, e quatro delas aceitam o seu texto.</td>
<td valign="top"><b>4. Baixe testado.</b> O site lê o próprio desenho e mostra o resultado antes de você baixar. Leve em PNG ou SVG, copie ou compartilhe.</td>
</tr>
<tr>
<td><img src="docs/assets/pt-BR/05-leitor.webp" alt="Leitor com um código de Wi-Fi lido de uma imagem: rede, segurança, senha escondida e ações"></td>
<td><img src="docs/assets/pt-BR/06-historico.webp" alt="Histórico com um código de Wi-Fi favorito, as etiquetas dele e um evento de degustação de café"></td>
</tr>
<tr>
<td valign="top"><b>5. Leia qualquer código.</b> Use a câmera, um arquivo, uma imagem arrastada ou Ctrl+V. <b>Usar no gerador</b> abre o formulário certo, já preenchido.</td>
<td valign="top"><b>6. Ache de novo.</b> Os últimos 24 códigos e até 48 favoritos ficam no seu navegador, com busca, etiquetas e desfazer.</td>
</tr>
</table>

<p align="center">
<img src="docs/assets/pt-BR/celular.webp" alt="O gerador no celular: primeira tela, formulário do Pix, visuais e um código pronto, nos temas escuro e claro" width="100%">
</p>

## Como começar
Você precisa de Windows com [Git](https://git-scm.com/download/win), [Node.js 22.12](https://nodejs.org) ou mais novo e Google Chrome.

```bat
git clone https://github.com/opZywl/qrcode.git
cd qrcode
.\dev.cmd
```

O `dev.cmd` confere o computador, instala o que falta, sobe o site, espera ele responder e abre no Chrome. A primeira vez leva um ou dois minutos. Sem o Git, baixe o [.zip do projeto](https://github.com/opZywl/qrcode/archive/refs/heads/main.zip), extraia e abra o `dev.cmd`.

| Comando | O que faz |
|---|---|
| `.\dev.cmd` | Sobe o site para desenvolvimento. O que você salva aparece na página na hora. |
| `.\dev.cmd prod` | Compila e serve a versão final, a mesma que vai ao ar. |
| `.\dev.cmd check` | Roda tipos, lint, testes, build e `npm audit`, sem abrir nada. |
| `.\dev.cmd telas` | Testa as telas no Chromium, no Firefox e no Safari, no computador e no celular. Baixa os navegadores de teste na primeira vez. |
| `.\dev.cmd dev 4000` | Usa outra porta. Vale para `prod` também. |
| `.\dev.cmd ajuda` | Mostra as opções. |

O endereço é `http://localhost:3000`, ou a próxima porta livre. No macOS e no Linux, rode `node ferramentas/abrir.mjs` e abra o endereço que ele mostrar. Não precisa de nenhuma chave.

## Como funciona
```mermaid
flowchart LR
  A[Formulário<br>tipo e campos] --> B[Conteúdo<br>Wi-Fi, vCard, Pix]
  B --> C[Matriz<br>uqr]
  C --> D[Desenho<br>pontos, cantos, logo, moldura]
  D --> E[Teste de leitura<br>jsQR]
  D -. só um resumo .-> H["/api/qr-events<br>Discord, opcional"]
  D --> F[PNG, SVG, copiar e compartilhar]
  D --> G[Só este navegador<br>histórico e modelos]
  I[Câmera ou foto] --> J[Leitor<br>ZXing em WebAssembly]
  J --> A
```

Não há banco de dados. Tudo neste desenho roda no navegador, menos `/api/qr-events`.

### Um código que lê
- **Testado, não adivinhado.** Depois de cada mudança, o site tenta ler o desenho em até três tamanhos e compara o resultado com o seu conteúdo. A etiqueta no palco diz se deu certo.
- **Pontos nítidos.** Cada ponto ocupa um número inteiro de pixels. Se o tamanho pedido for pequeno demais para o conteúdo, a imagem sai maior.
- **Lugar para o logo.** O logo ocupa até 28% da largura do código, e a correção de erro sobe para a mais forte que couber.
- **Foto em segundo plano.** A cor de fundo cobre a foto só o bastante para os pontos aparecerem.
- **Avisos que explicam.** O site avisa quando as cores têm contraste menor que 3:1 ou quando os pontos são mais claros que o fundo.
- **Conteúdo longo.** Quando ele não cabe na correção escolhida, ela desce para a mais forte que couber. O limite é de 2.953 bytes.

No SVG, o código e a moldura são vetores. O logo e a foto entram como imagem, em PNG ou JPEG, que qualquer programa abre. O texto da moldura usa Arial.

### Um leitor que acha o código
- **Foto ruim também serve.** O leitor é o ZXing C++, compilado para WebAssembly. Ele lê foto borrada, escura, torta, granulada ou com as cores invertidas. Onde o WebAssembly não roda, o jsQR entra no lugar.
- **A tela não trava.** A leitura roda separada da página. Se você troca de foto ou fecha a janela no meio, ela para na hora.
- **Só baixa quando você precisa.** O leitor chega quando você abre **Escanear**, e nada do que você lê sai do navegador.

### Um aplicativo, se você quiser
- **Funciona sem internet.** Depois do seu primeiro código, o navegador guarda uma cópia do site. Sem sinal, ele ainda abre, gera códigos, baixa e lê fotos.
- **Instala no celular e no computador.** Use o botão **Instalar**, em **Sobre**, ou o menu do navegador. No Android, segure o ícone para ir direto ao leitor, ao Pix ou ao Wi-Fi.
- **Lê o que você compartilha com ele.** No Android, mande uma imagem do WhatsApp ou da galeria pelo botão **Compartilhar**, e ela já abre lida. Se mandar várias, ele para na primeira que tiver um código. A leitura acontece no próprio celular.

### O que vai dentro
| Tipo | Formato | O que o site confere |
|---|---|---|
| Wi-Fi | `WIFI:` para redes WPA, WEP ou abertas, ocultas ou não | Tamanho da senha WPA |
| Contato | vCard 3.0 | Nome ou empresa, telefone, email e site |
| Evento | iCalendar, com a hora em UTC | O fim vem depois do começo |
| Pix | BR Code estático, do Banco Central, com CRC16 | Formato da chave e dígitos do CPF e do CNPJ |
| WhatsApp | Endereço `wa.me`, com mensagem se você quiser | Telefone com país e DDD |
| Email, SMS, telefone e localização | `mailto:`, `SMSTO:`, `tel:` e `geo:` | Endereço, número e coordenadas |
| Música, vídeo, chamadas e apps | Endereço do serviço | O link é do serviço escolhido |
| Menu e cupom | Texto puro | Cabe no código |

Da chave Pix, o site confere só o formato. Ele não sabe se ela existe nem de quem é.

### O que sai do seu navegador
Só um resumo curto de cada código que você gera. O conteúdo, as imagens que você escolhe, o histórico e os modelos ficam no seu navegador, no `localStorage`. Eles não são criptografados, e isso inclui senhas de Wi-Fi: limpe o histórico se você divide o computador.

O resumo vai para [`/api/qr-events`](app/api/qr-events/route.ts), para saber quais tipos são mais usados: tipo, número de caracteres, visual, idioma, aparelho e país. Em um link, vai também o domínio, como `exemplo.com`, e nunca o resto do endereço. Na sua cópia, ele não vai a lugar nenhum até você definir `DISCORD_WEBHOOK_URL`:

```ini
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/seu_webhook
```

Copie `.env.example` para `.env.local` e cole ali. Quem tem esse endereço consegue postar no seu canal, então nunca o envie ao git. A rota só aceita pedidos do próprio site, de até 4 KB, e 10 por minuto do mesmo endereço.

## Deixe com a sua cara
| Para mudar | Edite |
|---|---|
| Nome, descrição e links | [`lib/site.ts`](lib/site.ts) |
| Visuais prontos | `READY_LOOKS`, em [`lib/qr/looks.ts`](lib/qr/looks.ts) |
| Visual de um código novo | `DEFAULT_APPEARANCE`, em [`lib/qr/types.ts`](lib/qr/types.ts) |
| Tipos da primeira tela | `DEFAULT_VISIBLE_TYPES`, no mesmo arquivo |
| Nomes e descrições dos tipos | [`lib/qr/labels.ts`](lib/qr/labels.ts) |
| Molduras, tamanho do logo e menor ponto | [`lib/qr/scene.ts`](lib/qr/scene.ts) |
| Tamanho do histórico e das etiquetas | [`lib/qr/storage.ts`](lib/qr/storage.ts) |
| Cores do site, no escuro e no claro | [`app/globals.css`](app/globals.css) |
| Fontes | [`app/layout.tsx`](app/layout.tsx) e `public/fonts` |
| Ícones e imagem de compartilhamento | `public` e `app/opengraph-image.png` |

O [docs/arte.md](docs/arte.md) lista cada imagem e como refazer.

## Ponha o seu no ar
**Na Vercel**, não há nada para configurar:

1. Faça um fork do repositório e [importe na Vercel](https://vercel.com/new).
2. Adicione `DISCORD_WEBHOOK_URL` às variáveis de ambiente, se quiser os resumos.
3. Publique. Cada push na `main` publica de novo.

**Em um servidor com Node.js**, defina `NEXT_PUBLIC_SITE_URL` com o seu endereço e rode `npm ci`, `npm run build` e `npm start`. A imagem de compartilhamento e a página das duas lojas usam esse endereço. Sirva por HTTPS, senão os navegadores bloqueiam a câmera.

## Desenvolvimento
Rode o `.\dev.cmd` uma vez antes de tudo: ele instala o que os comandos abaixo precisam.

| Comando | O que faz |
|---|---|
| `npm run dev` | Site com recarga ao salvar |
| `npm run build` | Versão final |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Testes de unidade. Eles desenham códigos em todas as formas e molduras e leem de volta. |
| `npm run check` | Os três acima, em sequência |
| `npm run test:coverage` | Testes de unidade, com o relatório de quais linhas eles cobrem |
| `npm run test:e2e` | Testes de tela no Chromium, no Firefox e no Safari, no computador e no celular. O comando baixa os navegadores de teste e compila o site antes. |
| `npm run lighthouse` | Velocidade, acessibilidade, boas práticas e SEO do site compilado, no celular e no computador |
| `npm run captures` | Refaz as imagens desta página |

A cada pull request e a cada push na `main`, o [CI](.github/workflows/ci.yml) roda tudo isso no Linux: os testes de unidade no Node.js 22, 24 e 26, as telas no Chromium, no Firefox e no Safari, e o Lighthouse. O [Security](.github/workflows/security.yml) procura falhas no código, nos pacotes e nos próprios workflows. Os dois rodam de novo toda semana.

```
dev.cmd              confere, instala e abre o site
app/                 páginas, imagem de compartilhamento e a rota do resumo
components/qr-code/  formulário, visuais, palco e histórico
components/scanner/  câmera, imagem e resultado
components/ui/       botões, campos, janelas e abas
hooks/               estado do gerador, exportação e histórico
lib/qr/              formatos, desenho, leitura e armazenamento
workers/             leitor e cópia sem internet, separados da página
public/              fontes, ícones e telas da instalação
tests/               testes de tela e dos documentos
scripts/             imagens desta página
```

## Resolução de problemas
- **"Não passou na leitura":** use cores com mais contraste, diminua o logo, tire a foto ou encurte o conteúdo.
- **Lê na tela, mas não no papel:** imprima maior e mantenha a margem vazia em volta. Conteúdo longo deixa os pontos menores e pede mais espaço. Teste com dois celulares antes de imprimir muitas cópias.
- **A imagem saiu maior do que eu pedi:** o conteúdo tem pontos demais para aquele tamanho. Encurte o conteúdo ou troque, em **Formato**, os pontos redondos pelos quadrados.
- **A câmera não abre:** libere a câmera no navegador. Ela só funciona em `https://` ou `localhost`, e o navegador de dentro de outros apps pode bloquear: abra o site no Chrome ou no Safari.
- **O celular lê o código de Wi-Fi, mas não conecta:** confira o tipo de segurança e as maiúsculas do nome e da senha. Se a rede não aparece na lista, marque **Rede oculta**.
- **O banco recusa o código Pix:** veja no app do seu banco se a chave está ativa. O código é estático: não vence e pode ser pago mais de uma vez.
- **O histórico sumiu:** ele mora no navegador. Limpar os dados do site ou usar uma janela anônima apaga tudo.
- **Não abre sem internet:** gere um código ou abra **Escanear** com internet e espere alguns segundos. Limpar os dados do site apaga a cópia, e um navegador em modo de economia de dados não a baixa.
- **O app não aparece no Compartilhar do Android:** instale pelo Chrome e abra uma vez. O iPhone não deixa um site receber imagens compartilhadas: use **Escanear**.
- **Algo falhou no `dev.cmd`:** a saída inteira está em `dev.log`, na pasta do projeto.

## Como contribuir
Erros, ideias e pull requests são bem-vindos. Veja [como contribuir](docs/pt-BR/CONTRIBUTING.md), o [código de conduta](docs/pt-BR/CODE_OF_CONDUCT.md) e a [política de segurança](docs/pt-BR/SECURITY.md).

## Licença
O código e a arte original são abertos, sob a [licença MIT](LICENSE). As fontes ficam de fora: a Space Grotesk usa a SIL Open Font License, e a Glancyr é da Freepik. Se você publicar a sua cópia, tenha a sua própria licença da Glancyr ou use outra fonte. Os detalhes estão em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

QR Code é marca registrada da DENSO WAVE. Pix, WhatsApp, Spotify, YouTube, Zoom, Google Meet, Microsoft Teams, App Store e Google Play pertencem aos seus donos, e este projeto não tem ligação com eles.

<p align="center">
<img src="docs/assets/qrcode-icon.svg" alt="QR Code com pontos que mudam" width="96"><br>
<sub>Criado por <a href="https://lucas-lima.xyz">Lucas Lima (Zywl)</a> · <a href="https://github.com/opZywl">@opZywl</a></sub>
</p>
