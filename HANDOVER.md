# Video Meeting App - Project Handover

## Overview
A high-quality, real-time video and audio meeting application built for immediate, instant "room-based" connections. It features dynamic user identification, WebRTC peer-to-peer streaming, and a modern, minimalist, glassmorphic UI.

## Tech Stack
*   **Backend:** Node.js, Express
*   **Signaling:** Socket.io (WebSocket for room coordination and chat)
*   **P2P Brokering:** PeerJS (`peer` library running on the same Express server)
*   **Frontend UI:** EJS Templating, Tailwind CSS (compiled via PostCSS)
*   **Web API:** `navigator.mediaDevices` (`getUserMedia`, `getDisplayMedia`), `MediaRecorder` API.

## Features Implemented
*   **Instant Rooms:** Generates unique UUIDs to route users into private rooms.
*   **WebRTC Video/Audio:** High-quality constraints (1080p, 60fps) with progressive fallbacks for hardware that doesn't support HD, down to audio-only. Echo cancellation and noise suppression are active.
*   **Chat:** Real-time text messaging within the room.
*   **Screen Sharing:** Ability to replace the video track with screen capture.
*   **Local Recording:** Users can click a "record" button to capture their screen and audio locally. Saves to a `.webm` file when stopped.
*   **UI/UX:** Dark-themed, glassmorphic design based on a specific Stitch design system. Responsive grid layouts. Safe-guards against missing media devices causing UI crashes.

## Architecture & Data Flow
1.  **No Database:** All state is transient and managed in-memory via `Socket.io`.
2.  **Connection Flow:**
    *   Client loads page -> establishes `Socket.io` connection to server.
    *   Client initializes `PeerJS` connection to server -> receives unique WebRTC ID.
    *   Client tells `Socket.io` "I am joining Room X with Peer ID Y".
    *   Server broadcasts to all other users in Room X: "User Y connected".
    *   Existing users initiate a `PeerJS` call to User Y, sending their media streams.
    *   User Y answers and sends their media stream back.
    *   On disconnect, `Socket.io` broadcasts the disconnect event, and clients clean up the video elements.

## Local Setup & Development
1.  **Install Dependencies:**
    ```bash
    npm install
    ```
2.  **Build Tailwind CSS (Required after UI changes):**
    ```bash
    npm run build
    ```
3.  **Start Server:**
    ```bash
    node server.js
    ```
    *The application will be accessible at `http://localhost:3030`.*

## Deployment
*   **Platform:** Render
*   **Service Name:** `video-meeting-app`
*   **Live URL:** [https://video-meeting-app-n3t2.onrender.com](https://video-meeting-app-n3t2.onrender.com)
*   **Source Code:** [https://github.com/vishwajithmr11/video-meeting-app](https://github.com/vishwajithmr11/video-meeting-app)
*   **Build Command:** `npm install && npm run build`
*   **Start Command:** `node server.js`

## Credentials / Secrets
*   **GitHub Personal Access Token (Used for pushes):** `ghp_***(redacted)***`
*   **Render API Token (Used during dev):** `rnd_p_***(redacted)***` (Note: May be invalid/expired, requires re-authentication if used for API calls outside the platform's linked GitHub integration).
