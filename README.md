# AKR Genesis website

By AKR Genesis. Innovation, Intelligence, Infinity.

## Stack
React 18, TypeScript, Vite, Tailwind CSS. Cloudflare Workers (static site + `/api` Worker). Supabase (login, chats).

## Run
```
npm install
npm run dev
npm run build     # type-checks and builds into dist/
npm test          # security + ORIS prompt tests
```

## Pages
- Intro film (`src/pages/Intro.tsx`, do not change)
- `/` homepage, plus About, Services, Privacy, Terms, Contact (placeholders until written)
- `/vectra` VECTRA UNIT 1A 3D viewer (in progress)
- `/oris` ORIS AI chat (in progress)

The old HUMAN X AI / ALLY website is kept in Git history (branch `archive-human-x-ai`).

## Secrets
Never commit keys. See `.env.example`.
