# Afterlight | Hide & Seek

**Game version 100.1** · Browser game for desktop and mobile

Afterlight includes seven maps, third-person characters, solo practice, private rooms for 2–20 players, chat and proximity voice. See [GAMEPLAY.md](GAMEPLAY.md) for controls, map navigation and hiding places.

## Run locally

Use Node.js 24 with npm. Extract the whole archive, including the hidden `.openai` directory. Open a terminal in the folder containing `package.json`. Internet access is needed to download packages on the first install. Local play requires no hosting account or API keys.

```sh
npm ci
node scripts/bundle-game.mjs
npm run build
node scripts/setup-local-db.mjs
npm start
```

Confirm the local migrations if prompted. Open the loopback URL printed by Wrangler in your browser. Leave the terminal open during play. Press Ctrl+C to stop. For subsequent sessions with an unchanged build, run `npm start`.

- For a quick check, select **Practice solo**, choose **Hider**, select a map and enter the round.
- For a multiplayer check, create a private room. Open the same local URL in a separate browser profile, choose **Join room** and enter the code. Start from the host's window. Microphone access requires browser permission and a secure context such as localhost or HTTPS.
- Local data stays in `.wrangler/state`. The setup helper applies pending SQL migrations from `drizzle/` to the local `DB` binding and tracks completed migrations. You can run it again after adding migrations. The archive contains no previous players, chat messages or recordings.

## Development

After the first setup, run `npm run dev` for development and open the URL printed in the terminal. Run `node --test` in the project root to check the game logic. The server tests use an in-memory database.

Edit the source in `game/`. After changes, run `node scripts/bundle-game.mjs` and reload the page. This rebuilds `public/play.js` and `public/forest.js`. Keep both in the repository. To check the production build again, stop the server, run `npm run build`, then `npm start`.

| Location | Contents |
| --- | --- |
| `game/` | 3D rendering, maps, movement, audio, UI and game rules |
| `public/` | Textures, avatar assets, fonts, audio, voice worklet and browser bundles |
| `app/`, `worker/`, `server/` | Interface, Worker entry point, room and communication APIs |
| `db/`, `drizzle/` | Database schema and five ordered migrations |
| `scripts/`, `tests/` | Build tools, asset generators and tests |

All runtime artwork and sound files are included. Optional Python generators are only needed to regenerate selected assets. Texture generation uses Pillow and NumPy. Foley generation uses NumPy, SciPy and FFmpeg with libvorbis. Preserve the credits and licenses under `public/audio/`, `public/avatars/`, `public/fonts/`, `licenses/`, `vendor/` and `scripts/vite/`. The original framework notes are in [FRAMEWORK.md](FRAMEWORK.md).

## Upload to GitHub

Extract the ZIP first. Upload the **contents** of this directory so that `package.json` and this README are at the repository root. Include the dotfiles, especially `.openai/hosting.json` for local binding configuration. Git will respect the included `.gitignore`. With Git installed, you can prepare a local repository with these commands before choosing a remote.

```sh
git init
git add .
git status --short
```

Check that `.openai/hosting.json` is listed and that dependencies, build outputs, environment files and databases are excluded. Keep any future service credentials out of Git. The full multiplayer game needs a Worker and a D1 database. GitHub Pages alone cannot run the two server API routes.

## Export details

This snapshot comes from commit `f9ec7606c6c07725a393d949d548f3453ad65857`. The hosted project ID was removed. The local DB binding is retained. The package name and version in `package.json` belong to the framework starter. The game version appears in the title menu.

If the build reports a missing hosting configuration, re-extract the hidden `.openai` folder. If joining a room reports a missing table, run the build and local database setup from this same folder. Use a local server for play. Opening a JavaScript file directly will not start the game.
