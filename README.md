# CobraOS

CobraOS is a fullscreen, borderless desktop workspace for CobraLM, Cobra Call, and Cobra Messaging.

## Features

- Desktop-style launcher with draggable app icons
- Persistent pinned apps and desktop icon positions
- CobraLM powered by Groq and `openai/gpt-oss-20b`
- Local authentication with securely hashed passwords
- SQLite-backed messaging storage
- WebSocket room signaling for Cobra Call
- Fullscreen, borderless Electron shell
- `Esc` shutdown confirmation

## Requirements

- Node.js 18 or newer
- npm
- A Groq API key for CobraLM

## Setup

Install dependencies:

```powershell
npm run setup
```

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key_here
PORT=8787
JWT_SECRET=replace_with_a_long_random_secret
```

Start the local CobraOS service in one terminal:

```powershell
npm run server
```

Start the desktop app in another terminal:

```powershell
npm start
```

## Project structure

```text
.
├── main.js          Electron window and shutdown behavior
├── preload.js       Secure renderer bridge
├── server.js        Local API, authentication, messaging, and call signaling
├── src/
│   ├── index.html   CobraOS interface
│   ├── renderer.js  App behavior and service connections
│   └── styles.css   Desktop visual design
└── package.json     Scripts and dependencies
```

## Security notes

Never commit `.env`, API keys, JWT secrets, or database files. The repository ignores these files by default. Commit `.env.example` only with placeholder values.

## Development status

CobraLM chat and local messaging are connected to the backend. Cobra Call currently includes media permissions, local preview, room signaling, and call controls; full peer-to-peer remote media negotiation is still in development.
