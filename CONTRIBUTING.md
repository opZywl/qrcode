[![EN](https://img.shields.io/badge/lang-EN-blue)](CONTRIBUTING.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](docs/pt-BR/CONTRIBUTING.md)

# Contributing

Thanks for your interest in the QR Code ¥$ Generator! Bugs, ideas and pull requests are welcome.

## Before you start

- **Found a problem or have an idea?** Open an [issue](https://github.com/opZywl/qrcode/issues/new/choose) using one of the templates.
- **Found a security flaw?** Do not open a public issue. See the [security policy](SECURITY.md).
- Issues and pull requests can be written in English or Portuguese.
- By taking part, you agree to the [code of conduct](CODE_OF_CONDUCT.md).
- Contributions are published under the project's [MIT license](LICENSE).

## Setting up the environment

You will need [Git](https://git-scm.com) and [Node.js 22.12](https://nodejs.org) or newer.

```bash
git clone https://github.com/opZywl/qrcode.git
cd qrcode
```

- **On Windows**, run `.\dev.cmd`. It installs the dependencies, starts the site and opens it in Chrome.
- **On macOS and Linux**, run `node ferramentas/abrir.mjs`. It does the same and shows the address for you to open.

What you save shows up on the page right away. No key is needed: `DISCORD_WEBHOOK_URL`, in [`.env.example`](.env.example), is optional.

## Where things are

| Folder | What is in it |
|---|---|
| `app/` | Home page, the `/app` page of the two stores, share image, the list of files that work offline and the summary route |
| `components/qr-code/` | Stage and header, forms in `content/`, looks in `style/` and saved codes in `history/` |
| `components/scanner/` | Camera, image and the result of the reading |
| `components/ui/` | Buttons, fields, dialogs and tabs |
| `hooks/` | State of the generator, export, reading test and saved codes |
| `lib/qr/` | Formats, drawing, colors, reading and storage, each with its test in the same folder |
| `workers/` | The reader and the offline copy, which run apart from the page |
| `tests/` | Tests of the screens, in `e2e/`, and of the links in these documents |
| `ferramentas/` | What `dev.cmd` runs |
| `scripts/` | Pictures of the README and Lighthouse |
| `.github/` | What runs on GitHub: tests, security checks and package updates |

## Good places to start

- **A new look.** Add it to `READY_LOOKS`, in [`lib/qr/looks.ts`](lib/qr/looks.ts), with a name in the three languages. The tests ask for a contrast above 7:1 in the dots and above 4:1 in the corners.
- **A new frame.** Add its name to `FRAME_TYPES`, in [`lib/qr/types.ts`](lib/qr/types.ts), its label to [`lib/qr/labels.ts`](lib/qr/labels.ts) and its drawing to [`lib/qr/scene.ts`](lib/qr/scene.ts). The tests draw it on their own, small and with long text, and read the code back.
- **A code that some phone doesn't read.** Open an issue with the image, the phone and the app. Make one with made-up content that has the same problem, because the image carries everything you typed.
- **A text that sounds odd in English or Spanish.** Most of them sit next to the component, as `t({ pt, en, es })`. The error messages are in [`lib/qr/payload-messages.ts`](lib/qr/payload-messages.ts) and [`lib/messages.ts`](lib/messages.ts).
- **Accessibility.** Keyboard, screen reader, contrast, zoom and reduced motion, on any screen.

## Making a change

1. Create a branch from `main`.
2. Make the change and run `npm run check`, which goes through types, lint and tests. Then do what fits your change:

   | You changed | Also |
   |---|---|
   | Drawing, formats or reading, in `lib/qr/` | Write a test next to the file, and read the code with a phone |
   | A screen | Run `npm run test:e2e`, then look at it on a phone and on a PC, in the dark and light themes and in the three languages |
   | The offline copy, in `workers/offline.js` | Run `npm run test:e2e`. `npm run dev` doesn't use the copy, so try it with `.\dev.cmd prod`. Once it is live, run `npx playwright test aplicativo --project=chromium` with `E2E_BASE_URL` set to the address of the site, because each host keeps the files in its own way |
   | Dependencies or `next.config.mjs` | Run `.\dev.cmd check`, which builds the site and runs `npm audit` too |
   | Something the README shows | Open the site and run `npm run captures` |

3. Write commits in the format `type: (scope) description`, for example `fix: (scanner) read codes with inverted colors`.
4. If a screen changed, attach images of before and after, on a phone and on a PC.
5. Open the pull request and fill in the template. The **CI** and **Security** checks must pass before the merge. When a screen test fails, the report with the picture of the screen is attached to the run.

### What the tests do

`npm test` needs neither a browser nor the internet. It draws codes with every kind of dot, corner and frame, turns them into pixels and reads them with the same library the site uses. It also checks the content of each type, the Pix code against the example in the Central Bank's manual, and that history saved by older versions still opens.

`npm run test:e2e` opens the built site on Chromium, Firefox and Safari, on a computer and on a phone. It makes the 16 types, downloads each file and reads it back with two readers. It also reads hard photos, cuts the internet, shares an image with the app, goes through the history, the looks and the keyboard, and checks accessibility with axe. Any error in the browser console fails the test. On Linux, run `npx playwright install-deps` once before the first time.

## Project rules

- **What people type stays in their browser.** The only request is the summary to `/api/qr-events`. Never add typed content to it. No analytics, ads or tracking cookies.
- **Codes don't expire.** The content goes straight into the code, with no address of ours in between. The `/app` page of the two stores is the exception, so the codes already printed with it must keep working.
- **Reading comes first.** An option that spoils the reading needs a warning on the screen.
- **Nothing from other sites.** Fonts, icons and scripts are served by the project itself, and the Content Security Policy in [`next.config.mjs`](next.config.mjs) blocks the rest.
- Site text in Portuguese, English and Spanish. The README and these documents in English and Portuguese.
- No code comments.
- A new dependency needs a good reason: discuss it in an issue first.
- Original art only. No logos of other companies.
- Never commit `.env.local`, generated files or logs.
