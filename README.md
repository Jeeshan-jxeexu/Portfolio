# Jeeshan D Silva · portfolio

Extract the folder, open it in Antigravity and open index.html in a browser. No build step.

## Exploring

- File → Ask searches the portfolio. Press / to find a section or ~ for Terminal. Type help for commands.
- Special → Games includes Memory and Tic-tac-toe. Scroll down for the other games. Use arrows or buttons. Click inside a game to restore keyboard focus.
- Special → Music plays files selected on this device. The reels indicate playback and the strip tracks progress.
- View → Preferences changes wallpaper, brightness, CRT, sounds, double-click, the pet and the screensaver. Drag desktop icons to move them. Window restores hidden windows. Reset layout reloads the page.
- Click Pixel for tips. Power sleeps the simulated desktop. Click again to start.
- Guestbook entries, scratchpad, Trash, scores and settings use browser storage where available. No shared guestbook or uploads. File mode and server mode have different storage. Do not enter sensitive information.
- Contact → Mail opens your mail app. Gallery previews local images. GitHub requests live public repository metadata only when opened.
- Before publishing, review the phone number and email in resume.pdf. Replace the file with a public version if needed.

## Optional local answers

With Python 3 and Ollama running locally with llama3.2 installed, run `python server.py` (or `py server.py` on Windows). Visit http://127.0.0.1:8787 and use File → Ask. Stop the server with Ctrl+C. PORTFOLIO_MODEL can select another installed Ollama model.

This optional demo ranks portfolio excerpts by keywords and sends matching text plus the question to local Ollama. It is separate from JeeRAG. Answers can be incorrect. Check the linked sections. If Ollama is unavailable, it displays keyword matches. Keep the server local. For static hosting use only HTML, CSS, JS, SVG, font, license and resume.pdf.

## Editing

app.js defines content, windows, menus and core apps. extras.js handles the desktop, search and portfolio tools. arcade.js defines games. style.css controls typography, palette and layout. Grid is a pixel adaptation of DejaVu Sans Bold, see FONT-LICENSE.txt.

## 3D studio

Open index.html directly. The studio uses a bundled copy of Three.js (MIT license in THREE-LICENSE.txt). Drag to look around. Click the monitor or press Enter to focus. Lamp switches the lamp on and off. Recruiter skips to the overview. Click Room to return. Reduced-motion preferences skip camera animation. Add ?desktop to the URL for desktop-only mode. When WebGL is unavailable the site starts with the 2D portfolio.

Edit room-source.js for 3D changes. To regenerate room.js in the Antigravity terminal, run

    npm install --no-save three@0.160.0 esbuild
    npx esbuild room-source.js --bundle --minify --outfile=room.js

No install is needed to view the included build. Include room.js and THREE-LICENSE.txt in static deployments.

## Studio Pro update

Extract the entire Studio-Pro folder before opening index.html. Open desktop.html for a lightweight version that skips the room. Both launchers work offline for the core portfolio. Keep the previous version separately if you made local edits.

The 3D screen shows a rendered welcome card. Click the monitor or Enter desktop for the interactive desktop. Choose Room for the reverse transition. The desktop stays mounted, so open apps retain their state. Escape during the transition reverses direction. The system reduced-motion preference disables camera travel. If WebGL is unavailable, index.html opens the desktop directly.

### Verification scope

Chromium checks covered desktop and portrait navigation, the lamp, room reentry, recruiter mode, reduced motion, the desktop-only route, local keyword fallback, local audio loading, terminal, note recovery, selected games, invalid persisted settings and the WebGL-disabled path. The live Ollama model, external mail handler and GitHub availability depend on your environment. Files opened from a new folder may have separate browser storage.

## Studio CRT
Open index.html for the 3D room or desktop.html for the desktop alone. Keep evening.webp, night.webp and signal.js with the other assets. The outer background uses still renders of the same scene. Changing the lamp in the 3D room selects the corresponding view.

View → Preferences includes Sea glass and Classic wallpapers, CRT scanlines and a separate CRT glitch and grain option. Reduced motion disables glitch bursts. The effect pauses during text entry.

## BIOS intro & background music
Opening index.html launches a retro BIOS/POST boot sequence (`intro.js`). Choose **START** (or press `Enter`) to power on the 3D studio with procedural Web Audio ambient music, or **Start muted** to enter silently. Use the `♪ On / Off` button in the 3D room bar or `♪` in the desktop menu bar to toggle music anytime; the preference is saved locally and automatically ducks when playing audio inside Special → Music or sleeping via Power.

The 3D monitor glass now displays a smooth horizontal CRT tracking effect synced to the CRT glitch preference and `prefers-reduced-motion`.
