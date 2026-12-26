# Arte do Gerador QR Code

De onde vem cada imagem do projeto e como refazer.

| Arquivo | O que é | Como refazer |
|---|---|---|
| `docs/assets/01-tipo.webp` a `06-historico.webp` | Telas do README em inglês | `npm run captures en` |
| `docs/assets/celular.webp` | O site no celular, em inglês | `npm run captures en celular` |
| `docs/assets/pt-BR/*.webp`, menos `demo.webp` | As mesmas telas em português | `npm run captures pt` |
| `docs/assets/demo.webp` e `docs/assets/pt-BR/demo.webp` | Gravação do link ao histórico | Grave a tela do site, em 960 x 640 |
| `docs/assets/qrcode-banner.svg` e `docs/assets/pt-BR/qrcode-banner.svg` | Capa animada do README | Edite o próprio SVG |
| `docs/assets/qrcode-icon.svg` | Ícone animado do README | Edite o próprio SVG |
| `public/favicon.*`, `apple-touch-icon.png`, `icon-192.png` e `icon-maskable-512.png` | Ícones da aba e do app | Exporte de novo nos mesmos tamanhos |
| `public/telas/*.webp` | Telas que o Android mostra ao instalar o app | `npm run captures telas` |
| `app/opengraph-image.png` | Imagem que aparece ao compartilhar o link, em 1200 x 630 | Exporte de novo e ajuste o `opengraph-image.alt.txt` |

O `npm run captures`, sem mais nada, refaz as telas dos dois idiomas. Ele precisa do Google Chrome e do site no ar em `http://localhost:3000`: abra o `.\dev.cmd prod` antes. Em outra porta, defina `SITE` com o endereço. A data é fixa, e o café, a rede e as senhas são inventados. A assinatura das imagens é a constante `SIGNATURE`, em `scripts/captures.mjs`.

O QR Code da capa leva a `https://qrcode-yzy.vercel.app`. Depois de mudar a capa, leia o código com o celular.

## Marca

O símbolo é o ícone `qr-code` da Lucide, com traço de 2,4. Os discos atrás dele são os mesmos do palco: círculos brancos, um dentro do outro, que clareiam o roxo até o lilás.

| Cor | Onde aparece |
|---|---|
| `#110f10` | Fundo da página no tema escuro |
| `#fafafa` | Títulos e botão principal no tema escuro |
| `#9333ea` | Palco no tema escuro, ícones e capa |
| `#76a8f9` | Palco no tema claro |
| `#18181b` | Desenho do símbolo e botão principal no tema claro |

As letras são Space Grotesk, no site inteiro, e Glancyr, nas palavras do palco: Exemplo, Prévia e Pronto. As licenças das duas estão em [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
