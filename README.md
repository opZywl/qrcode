<div align="center">
<img src="docs/assets/qrcode-banner.svg" alt="QR Code ¥$ Generator: on a purple stage, a QR code changes its look next to the words Ready and Reading tested" width="100%">
<h3>QR codes with your colors and your logo, tested before you download them.</h3>
<p>Links, Wi-Fi, contacts, events, Pix and 11 more types, drawn in your browser. No sign-up, no watermark and no expiry date.</p>

<a href="https://github.com/opZywl/qrcode/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/qrcode/ci.yml?branch=main&label=build&color=9333ea&style=flat-square&labelColor=110f10" alt="Build"></a>
<a href="https://github.com/opZywl/qrcode/actions/workflows/security.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/qrcode/security.yml?branch=main&label=security&color=9333ea&style=flat-square&labelColor=110f10" alt="Security"></a>
<a href="https://qrcode-yzy.vercel.app"><img src="https://img.shields.io/badge/try%20it-online-9333ea?style=flat-square&labelColor=110f10" alt="Try it online"></a>
<img src="https://img.shields.io/badge/Next.js-16-9333ea?style=flat-square&labelColor=110f10" alt="Next.js 16">
<img src="https://img.shields.io/badge/React-19-9333ea?style=flat-square&labelColor=110f10" alt="React 19">
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-9333ea?style=flat-square&labelColor=110f10" alt="MIT license"></a>

Open it: <a href="https://qrcode-yzy.vercel.app">qrcode-yzy.vercel.app</a><br>
Leia em <a href="README.pt-BR.md">português</a><br>
</div>

## Demo
<p align="center">
<img src="docs/assets/demo.webp" alt="A link is typed, the QR code gets a cream look, a coffee cup logo and a frame, and the page shows Ready. Then the same look goes on a Wi-Fi code, and both appear in the history" width="100%">
</p>

<p align="center"><sub>Recorded on the site. The café, its network and the password are made up.</sub></p>

## The idea
Many generators ask for an account, or put their own address inside the code, so it stops working the day they do. This one draws the code in your browser, with your content inside it. Once you download it, it no longer depends on the site.

| You want to share | Types |
|---|---|
| A link | URL or text, music and video, video call, App Store and Play Store |
| A way to reach you | WhatsApp, WhatsApp group, phone, contact, email, SMS |
| A place or a date | Wi-Fi, event, location |
| Something you sell | Pix, menu, coupon |

There is one exception: an app code for both stores. A QR code holds a single address, so that one opens a page on this site, which sends each phone to its own store.

Pix is Brazil's instant payment system. The interface is in English, Portuguese and Spanish, and starts in the language of your browser.

## From the text to the code
<table>
<tr>
<td width="50%"><img src="docs/assets/01-tipo.webp" alt="Wi-Fi form with the network Cafe Demo, and the preview of the code on the purple stage"></td>
<td width="50%"><img src="docs/assets/02-visual.webp" alt="Logo tab with a coffee cup, and the code in brown and orange with the cup in the middle"></td>
</tr>
<tr>
<td valign="top"><b>1. Choose what it opens.</b> Fifteen types on the first screen, each with its own fields. The WhatsApp group is inside WhatsApp. The preview follows what you type.</td>
<td valign="top"><b>2. Give it your look.</b> Start from one of eight looks, then change colors, dots and corners, and add your logo or a background photo. Save the result as a template to use it again.</td>
</tr>
<tr>
<td><img src="docs/assets/03-moldura.webp" alt="Frame tab with nine options, and a contact code inside a blue card that says Save my contact"></td>
<td><img src="docs/assets/04-pronto.webp" alt="Green event code marked as Reading tested, with buttons to download, copy and share"></td>
</tr>
<tr>
<td valign="top"><b>3. Put it in a frame.</b> There are eight frames, and four of them take your own text.</td>
<td valign="top"><b>4. Download it tested.</b> The site reads its own drawing and shows the result before you download it. Take it as PNG or SVG, copy it or share it.</td>
</tr>
<tr>
<td><img src="docs/assets/05-leitor.webp" alt="Scanner with a Wi-Fi code read from an image: network, security, hidden password and actions"></td>
<td><img src="docs/assets/06-historico.webp" alt="History with a favorite Wi-Fi code, its tags and a coffee tasting event"></td>
</tr>
<tr>
<td valign="top"><b>5. Read any code.</b> Use the camera, a file, a dragged image or Ctrl+V. <b>Use in the generator</b> opens the right form, already filled in.</td>
<td valign="top"><b>6. Find it again.</b> The last 24 codes and up to 48 favorites stay in your browser, with search, tags and undo.</td>
</tr>
</table>

<p align="center">
<img src="docs/assets/celular.webp" alt="The generator on the phone: first screen, Pix form, looks and a finished code, in the dark and light themes" width="100%">
</p>

## Getting started
You need Windows with [Git](https://git-scm.com/download/win), [Node.js 22.12](https://nodejs.org) or newer and Google Chrome.

```bat
git clone https://github.com/opZywl/qrcode.git
cd qrcode
.\dev.cmd
```

`dev.cmd` checks your setup, installs what is missing, starts the site, waits until it answers and opens it in Chrome. The first run takes a minute or two. Without Git, download the [project .zip](https://github.com/opZywl/qrcode/archive/refs/heads/main.zip), extract it and open `dev.cmd`.

| Command | What it does |
|---|---|
| `.\dev.cmd` | Starts the site for development. What you save shows up on the page right away. |
| `.\dev.cmd prod` | Builds and serves the final version, the same one that goes online. |
| `.\dev.cmd check` | Runs types, lint, tests, build and `npm audit`, and opens nothing. |
| `.\dev.cmd telas` | Tests the screens on Chromium, Firefox and Safari, on a computer and on a phone. Downloads the test browsers the first time. |
| `.\dev.cmd dev 4000` | Uses another port. It works with `prod` too. |
| `.\dev.cmd ajuda` | Shows the options. |

The address is `http://localhost:3000`, or the next free port. On macOS and Linux, run `node ferramentas/abrir.mjs` and open the address it shows. No key is needed.

## How it works
```mermaid
flowchart LR
  A[Form<br>type and fields] --> B[Content<br>Wi-Fi, vCard, Pix]
  B --> C[Matrix<br>uqr]
  C --> D[Drawing<br>dots, corners, logo, frame]
  D --> E[Reading test<br>jsQR]
  D -. summary only .-> H["/api/qr-events<br>Discord, optional"]
  D --> F[PNG, SVG, copy and share]
  D --> G[This browser only<br>history and templates]
  I[Camera or photo] --> J[Reader<br>ZXing in WebAssembly]
  J --> A
```

There is no database. Everything on this chart runs in the browser, except `/api/qr-events`.

### A code that reads
- **Tested, not guessed.** After each change, the site tries to read the drawing at up to three sizes and compares the result with your content. The label on the stage says if it worked.
- **Sharp dots.** Every dot takes a whole number of pixels. If the size you ask for is too small for the content, the image comes out larger.
- **Room for the logo.** The logo takes up to 28% of the width of the code, and the correction level goes up to the strongest one that fits.
- **Photos step back.** The background color covers the photo just enough for the dots to stand out.
- **Warnings that say why.** The site tells you when the colors have a contrast below 3:1 or when the dots are lighter than the background.
- **Long content.** When it doesn't fit the correction level you chose, the level goes down to the strongest one that fits. The limit is 2,953 bytes.

The code and the frame are vectors in the SVG. A logo or a photo goes in as a PNG or JPEG image, which any program opens. The text of the frame uses Arial.

### A reader that finds the code
- **Bad photos work too.** The reader is ZXing C++, compiled to WebAssembly. It reads photos that are blurred, dark, tilted, grainy or with inverted colors. Where WebAssembly doesn't run, jsQR takes its place.
- **The screen never freezes.** Reading runs apart from the page. Change the photo or close the dialog halfway, and it stops right there.
- **Downloaded only when you need it.** The reader arrives when you open **Scan**, and nothing you read leaves the browser.

### An app, if you want one
- **Works without internet.** After your first code, the browser keeps a copy of the site. With no signal, it still opens, makes codes, downloads them and reads photos.
- **Installs on the phone and on the computer.** Use the **Install** button in **About**, or the browser menu. On Android, hold the icon to go straight to the scanner, Pix or Wi-Fi.
- **Reads what you share with it.** On Android, send it an image from WhatsApp or from the gallery with the **Share** button, and it opens already read. Send several, and it stops at the first one with a code. The reading happens on the phone itself.

### What goes inside
| Type | Format | What the site checks |
|---|---|---|
| Wi-Fi | `WIFI:` for WPA, WEP or open networks, hidden or not | Length of the WPA password |
| Contact | vCard 3.0 | Name or company, phone, email and website |
| Event | iCalendar, with the time in UTC | The end comes after the start |
| Pix | Static BR Code, from the Central Bank of Brazil, with CRC16 | Format of the key, and check digits of CPF and CNPJ |
| WhatsApp | `wa.me` address, with a message if you want one | Phone number with country and area code |
| Email, SMS, phone and location | `mailto:`, `SMSTO:`, `tel:` and `geo:` | Address, number and coordinates |
| Music, video, calls and apps | Address of the service | The link belongs to the service you chose |
| Menu and coupon | Plain text | It fits in the code |

The Pix key is checked for its format only. The site can't tell if it exists or whose it is.

### What leaves your browser
Only a short summary of each code you generate. The content, the images you pick, the history and the templates stay in your browser, in `localStorage`. They are not encrypted, and that includes Wi-Fi passwords, so clear the history if you share the computer.

The summary goes to [`/api/qr-events`](app/api/qr-events/route.ts), to show which types are used the most: type, number of characters, design, language, kind of device and country. For a link, it also has the domain, such as `example.com`, and never the rest of the address. In your copy, it goes nowhere until you set `DISCORD_WEBHOOK_URL`:

```ini
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your_webhook
```

Copy `.env.example` to `.env.local` and paste it there. Whoever has this address can post to your channel, so never commit it. The route only accepts requests from the site itself, up to 4 KB each and 10 per minute from the same address.

## Make it yours
| To change | Edit |
|---|---|
| Name, description and links | [`lib/site.ts`](lib/site.ts) |
| Ready looks | `READY_LOOKS`, in [`lib/qr/looks.ts`](lib/qr/looks.ts) |
| Look of a new code | `DEFAULT_APPEARANCE`, in [`lib/qr/types.ts`](lib/qr/types.ts) |
| Types on the first screen | `DEFAULT_VISIBLE_TYPES`, in the same file |
| Names and descriptions of the types | [`lib/qr/labels.ts`](lib/qr/labels.ts) |
| Frames, logo size and smallest dot | [`lib/qr/scene.ts`](lib/qr/scene.ts) |
| Size of the history and of the tags | [`lib/qr/storage.ts`](lib/qr/storage.ts) |
| Colors of the site, dark and light | [`app/globals.css`](app/globals.css) |
| Fonts | [`app/layout.tsx`](app/layout.tsx) and `public/fonts` |
| Icons and share image | `public` and `app/opengraph-image.png` |

[docs/arte.md](docs/arte.md) lists every image and how to make it again.

## Put yours online
**Vercel** needs no settings:

1. Fork the repository and [import it on Vercel](https://vercel.com/new).
2. Add `DISCORD_WEBHOOK_URL` to the environment variables, if you want the summaries.
3. Deploy. Every push to `main` publishes again.

**On a server with Node.js**, set `NEXT_PUBLIC_SITE_URL` to your address, then run `npm ci`, `npm run build` and `npm start`. The share image and the page of the two stores use that address. Serve it over HTTPS, or browsers will block the camera.

## Development
Run `.\dev.cmd` once before anything else: it installs what the commands below need.

| Command | What it does |
|---|---|
| `npm run dev` | Site with reload on save |
| `npm run build` | Final version |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests. They draw codes in every shape and frame and read them back. |
| `npm run check` | The three above, in a row |
| `npm run test:coverage` | Unit tests, with a report of the lines they cover |
| `npm run test:e2e` | Screen tests on Chromium, Firefox and Safari, on a computer and on a phone. The command downloads the test browsers and builds the site first. |
| `npm run lighthouse` | Speed, accessibility, best practices and SEO of the built site, on a phone and on a computer |
| `npm run captures` | Takes the pictures of this page again |

On each pull request and on each push to `main`, [CI](.github/workflows/ci.yml) runs all of this on Linux: the unit tests on Node.js 22, 24 and 26, the screens on Chromium, Firefox and Safari, and Lighthouse. [Security](.github/workflows/security.yml) looks for flaws in the code, in the packages and in the workflows themselves. Both run again every week.

```
dev.cmd              checks, installs and opens the site
app/                 pages, share image and the summary route
components/qr-code/  form, looks, stage and history
components/scanner/  camera, image and result
components/ui/       buttons, fields, dialogs and tabs
hooks/               state of the generator, export and history
lib/qr/              formats, drawing, reading and storage
workers/             reader and offline copy, which run apart from the page
public/              fonts, icons and install screens
tests/               tests of the screens and of the documents
scripts/             pictures of this page
```

## Troubleshooting
- **"Did not pass the reading test":** use colors with more contrast, make the logo smaller, remove the photo or shorten the content.
- **It reads on the screen but not on paper:** print it larger and keep the empty margin around it. Long content makes the dots smaller, so it needs more room. Try it with two phones before printing many copies.
- **The image came out larger than I asked:** the content has too many dots for that size. Shorten it or change **Shape** from round dots to square ones.
- **The camera doesn't open:** allow it in the browser. It only works on `https://` or `localhost`, and browsers inside other apps may block it: open the site in Chrome or Safari.
- **The phone reads the Wi-Fi code but doesn't connect:** check the security type and the capital letters in the name and in the password. For a network that doesn't show up in the list, tick **Hidden network**.
- **The bank refuses the Pix code:** check in your bank's app that the key is active. The code is static, so it doesn't expire and can be paid more than once.
- **The history is gone:** it lives in the browser. Clearing the site's data or using a private window erases it.
- **It doesn't open without internet:** make one code or open **Scan** while you are online, and wait a few seconds. Clearing the site's data erases the copy, and a browser set to save data doesn't download it.
- **The app is not in the Android Share menu:** install it from Chrome and open it once. The iPhone doesn't let sites receive shared images: use **Scan**.
- **Something failed on `dev.cmd`:** the whole output is in `dev.log`, in the project folder.

## Contributing
Bugs, ideas and pull requests are welcome. See [how to contribute](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).

## License
The code and the original art are open source, under the [MIT license](LICENSE). The fonts are not part of it: Space Grotesk uses the SIL Open Font License, and Glancyr belongs to Freepik. If you publish your own copy, get your own license for Glancyr or use another font. The details are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

QR Code is a registered trademark of DENSO WAVE. Pix, WhatsApp, Spotify, YouTube, Zoom, Google Meet, Microsoft Teams, App Store and Google Play belong to their owners, and this project is not associated with them.

<p align="center">
<img src="docs/assets/qrcode-icon.svg" alt="QR code with dots that change" width="96"><br>
<sub>Created by <a href="https://lucas-lima.xyz">Lucas Lima (Zywl)</a> · <a href="https://github.com/opZywl">@opZywl</a></sub>
</p>
