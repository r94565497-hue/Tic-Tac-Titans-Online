# Tic Tac Titan – Online Edition

A browser-based 3D Tic-Tac-Toe game with online private rooms. The Node.js server serves the game and synchronizes multiplayer moves.

## Run on your computer
1. Install Node.js 18 or newer from https://nodejs.org/
2. Extract this ZIP.
3. Open a terminal in the `tic-tac-titan-online` folder.
4. Run `npm install`
5. Run `npm start`
6. Open `http://localhost:3000` in your browser.

To play with another device on the same Wi-Fi, open `http://YOUR-COMPUTER-IP:3000` on both devices. Find your computer's local IP address in its network settings.

## Put it online (so friends can play from anywhere)
This project is ready for a Node.js web host:
- Build command: `npm install`
- Start command: `npm start`
- Node version: 18 or newer
- The host must support WebSockets and provide the `PORT` environment variable.

A `render.yaml` Blueprint file is included as a deployment starting point. To publish it, upload the project to a GitHub repository, sign in to a hosting provider such as Render, connect the repository, and deploy the web service. The provider will give you a public HTTPS URL to share.

**Important:** I cannot publish it to a public hosting account or create an Android APK from this ZIP alone. Publishing requires your hosting/GitHub account; an APK requires an Android packaging/build step. The game itself is a responsive browser game and can be opened on phones using its hosted URL.

## Multiplayer test
1. Open the public game URL in browser/device A.
2. Select Online Match and create a private room.
3. Copy the five-character room code.
4. On browser/device B, open the same URL, enter the code, and join.
5. Play by taking turns.

## Online games
Tic Tac Toe, Ludo (2 to 4 players) and Chess all use private five-character room codes. Chess and Ludo rules run on the server (`gameRooms.js`, `public/chess-rules.js`); the screens are in `public/games.js`. Chess auto-promotes pawns to queens.

## Offline games
Under "More games": 8 Ball Pool, Carrom, Water Sort, Air Hockey, Hexa Fall, Crazy Knife, Block Puzzle, Dice Dom and Tile Dom. All in `public/arcade.js`; they need no server.

## Included features
- 3D Tic-Tac-Toe board
- Online private rooms with five-character invite codes
- Server-authoritative move validation and turn order
- Reconnection window (30 seconds)
- Rematch with symbol swapping
- Local two-player mode
- Three AI difficulty levels
- Levels, coins, rewards, profile and settings saved in each browser

## Notes and limitations
- Rooms are stored in server memory. Run one server instance; multiple instances need shared storage such as Redis and a Socket.IO adapter.
- Coins, levels and profile are stored in each player's browser (`localStorage`). They are not protected server-side accounts.
- The game uses Three.js and Google Fonts from CDNs, so the first load requires an internet connection for those external assets.
