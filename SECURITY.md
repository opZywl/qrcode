[![EN](https://img.shields.io/badge/lang-EN-blue)](SECURITY.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](docs/pt-BR/SECURITY.md)

# Security policy

## Supported versions

Security fixes go to the `main` branch, which is the version online. Older versions are not updated.

## Reporting a vulnerability

Do not open a public issue. Use one of these private channels:

- the **Report a vulnerability** button in the repository's [Security](https://github.com/opZywl/qrcode/security/advisories/new) tab;
- or the email contato@lucas-lima.dev.

Include what happens, how to reproduce it and what the impact is. One person maintains the project, so there is no set deadline for the answer.

Test on your own copy, with `dev.cmd` or `npm run dev`. Do not run scanners or load tests on the public site. Do not send real passwords, Pix keys or other people's data: an image of a QR code carries everything that was typed.

## What is in scope

| Part | How it works | What would be a flaw |
|---|---|---|
| `/api/qr-events` | Accepts only requests from the site itself, in JSON, up to 4 KB, and limits how many go through. Checks each field and sends only to a Discord address | Making it call another address, carry free text or reveal `DISCORD_WEBHOOK_URL` |
| `/app` page | Takes the number of an app in the App Store and its name in the Play Store, and builds the address of the store itself | Sending people to another site |
| Scanner | Shows what it read as text. Opens a link only when you click, and only `http` and `https` | A code that opens on its own or runs something in the page |
| Images you pick | The browser redraws the logo and the photo as PNG, WebP or JPEG before using them | An image that runs something in the page or ends up in the downloaded SVG as it came |
| Data in the browser | History, favorites, templates and choices in `localStorage`, not encrypted | Another site or a link reading or changing this data |
| Offline copy | A service worker keeps the files of the site, and an image or a text shared with the app until the page opens it | Another site changing these files, or a link reading what was shared |
| Site headers | The Content Security Policy only accepts files from the site itself, and no other site can open it inside a frame | A way around these rules |

A key that ends up in the code, in the git history or in the published files is also in scope.

## What happens to your data

- **The content of a code** stays in your browser. There is no account and no database.
- **Images, camera and location** are only used in your browser, and the last two only if you allow them.
- **An image or a text you share with the installed app** is kept on the phone until the page opens it, and is erased right after. If the offline copy isn't there yet, for example because you cleared the site's data, it reaches the site's `/compartilhar` route, which drops it without reading it.
- **The summary** of each generated code goes to the site's own route: type, number of characters, domain when it is a link, size, colors, whether there is a logo, photo or frame, language, and phone or computer. The server adds the country and the time, and sends it to a private Discord channel. If `DISCORD_WEBHOOK_URL` is not set, nothing is sent.
- **Your IP address** is used in memory to limit the number of requests. The project does not store it or include it in the summary.
- **Tracking:** there are no analytics, ads or tracking cookies.
- **Codes for both stores** open the `/app` page of the site, which only reads the type of device to choose the store.

To erase everything, clear the site's data in your browser. Codes you have already downloaded or shared keep their content.

## How the project checks itself

On each push to `main`, on each pull request and once a week, GitHub runs CodeQL on the code, `npm audit` and the signatures of the packages, and actionlint and zizmor on the workflows. A pull request can't bring in a package with a known flaw. Dependabot opens the fixes, and waits seven days before it suggests an ordinary new version. Every action is pinned to an exact commit and gets only the permissions it needs.

## Out of scope

- Flaws in Discord, Vercel, GitHub or in the services the links open. Report them to each one.
- A code that a phone doesn't read. That is a bug: open an [issue](https://github.com/opZywl/qrcode/issues/new/choose).
- Someone reading the history on a computer or browser they already control.
- Links and payments inside codes made by other people. The generator doesn't check who made them.
- Bringing the site down with too many requests.
