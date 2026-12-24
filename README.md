# Scarlet Stacks

Daily deep-cut trivia for Columbus campus life. A daily, open-answer trivia game: type any valid answer in 25 seconds, and rarer answers score more. Includes peer-to-peer party lobbies (up to 12 players), share cards, streaks and Vercel Analytics.

Fan-made and unofficial. Uses no university or team logos, mascots, or trademarked marks.

## Run locally
```
npm install
npm run dev      # http://localhost:5173
npm test         # checks the answer bank for conflicts
```

## Deploy (Vercel)
```
npx vercel --prod
```
Or import this repo at vercel.com/new (framework preset: Vite). No environment variables needed.

## See how many players you have
In the Vercel dashboard open the project → **Analytics** → Enable. You'll get visitors and page views, plus these custom events:
- `daily_complete` (with score and puzzle number)
- `lobby_create`, `lobby_join`
- `share`

## Edit the questions
All prompts and answers live in `src/config.js`. Each answer is `"Name|alias|alias"` in tier 1 (obvious, 10 pts) through tier 4 (deep cut, 100 pts). Run `npm test` after editing.

## How party lobbies work
The host's browser runs the lobby. Friends join with a 4-letter code or an invite link (`/?room=CODE`) through the free PeerJS broker, then connect directly over WebRTC. No server or database. If the host closes the tab, the lobby ends. A few strict networks (some school or corporate Wi-Fi) block peer-to-peer connections; switching to mobile data usually fixes it.
