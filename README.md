# BOBLOX

BOBLOX is a Russian-language 3D gaming platform prototype inspired by Roblox-style block worlds.

## Features

- Multiplayer world using WebSockets
- Three.js 3D play and build modes
- Friends and player presence
- Avatar customization
- Clothing and accessory marketplace
- Player-published items
- Server-side daily 10-Bobux rewards
- Protected admin commands
- Script and AI Creator studio interfaces

## Run locally

```bash
npm install
npm run build
cp .env.example .env
npm start
```

Open `http://127.0.0.1:5173`.

Configure the admin code in `.env`:

```text
ADMIN_CODE=your-private-admin-code
PORT=5173
```
