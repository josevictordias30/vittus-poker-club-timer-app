# Vittus Poker Club · Blinds

App (PWA) para conduzir os torneios do clube: contador de mãos, estrutura de blinds com Big Blind Ante,
intervalos com guia de troca de fichas, relógio de estimativa, alertas sonoros e premiação.
Funciona no celular, no computador e na TV, sem internet depois da primeira abertura.

As regras vêm do documento "Torneio do Clube — Especificação para o app de blinds" e ficam em
`src/tournament/config.ts`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm install` | Instala as dependências |
| `npm run dev` | Abre o app em modo de desenvolvimento (http://localhost:5173) |
| `npm test` | Roda os testes da lógica do torneio |
| `npm run build` | Gera a versão final em `dist/` (com o service worker) |
| `npm run preview` | Serve a versão final localmente (http://localhost:4173) |
| `npm run chips` | Recorta as fichas, a logo e a base do ícone a partir da foto `design/fichas-vittus.webp` |
| `npm run icons` | Gera os ícones do app a partir de `public/icon.png` (rodar depois de `npm run chips`) |

## Estrutura

- `src/tournament/` — regras (`config.ts`), lógica pura (`engine.ts`), alertas (`alerts.ts`) e estado salvo (`storage.ts`), com testes.
- `src/screens/` — telas: configuração, principal, intervalo e fim, além dos controles de mesa e da instalação.
- `src/sound.ts` — sons dos alertas, gerados no navegador.
- `src/useDevice.ts` — tela sempre ligada, tela cheia e instalação.

## Publicar

`npm run build` gera a pasta `dist/`, que pode ser hospedada em qualquer serviço de site estático com HTTPS
(o service worker e a instalação exigem HTTPS). Os caminhos são relativos, então funciona também numa subpasta.
