# Jeeshan D Silva · portfolio

Extract the folder, open it in Antigravity and open index.html in a browser. No build step.

## Exploring

- File → Ask searches the portfolio. Press / to find a section or ~ for Terminal. Type help for commands.
- Special → Games includes Memory and Tic-tac-toe. Scroll down for the other games. Use arrows or buttons. Click inside a game to restore keyboard focus.
- Special → Music plays files selected on this device. Drop audio files into the player to build a queue. Minimize it for compact controls.
- View → Preferences changes wallpaper, brightness, CRT, sounds, double-click, the pet and the screensaver. Drag desktop icons to move them. Window restores hidden windows. Reset layout reloads the page.
- Click Pixel for tips. Power sleeps the simulated desktop. Click again to start.
- Guestbook entries, scratchpad, Trash, scores and settings use browser storage where available. No shared guestbook or uploads. File mode and server mode have different storage. Do not enter sensitive information.
- Contact → Mail opens your mail app. Gallery previews local images. GitHub requests live public repository metadata only when opened.
- Before publishing, review the phone number and email in resume.pdf. Replace the file with a public version if needed.

## Optional local answers

With Python 3 and Ollama running locally with llama3.2 installed, run `python server.py` (or `py server.py` on Windows). Visit http://127.0.0.1:8787 and use File → Ask. Stop the server with Ctrl+C. PORTFOLIO_MODEL can select another installed Ollama model.

This optional demo ranks portfolio excerpts by keywords and sends matching text plus the question to local Ollama. It is separate from JeeRAG. Answers can be incorrect. Check the linked sections. If Ollama is unavailable, it displays keyword matches. Keep the server local. For static hosting use only HTML, CSS, JS, WebP, SVG, font, license and resume.pdf.

## Editing

app.js defines content, windows, menus and core apps. extras.js handles the desktop, search and portfolio tools. arcade.js defines games. style.css controls typography, palette and layout. Grid is a pixel adaptation of DejaVu Sans Bold, see FONT-LICENSE.txt.

## 3D studio

Open index.html directly. The studio uses a bundled copy of Three.js (MIT license in THREE-LICENSE.txt). Drag to look around. Click the monitor or press Enter to focus. Lamp switches the lamp on and off. Recruiter skips to the overview. Click Room to return. Reduced-motion preferences skip camera animation. Add ?desktop to the URL for desktop-only mode. When WebGL is unavailable the site starts with the 2D portfolio.

Edit room-source.js for 3D changes. To regenerate room.js in the Antigravity terminal, run

    npm install --no-save three@0.160.0 esbuild
    npx esbuild room-source.js --bundle --minify --outfile=room.js

No install is needed to view the included build. Include room.js and THREE-LICENSE.txt in static deployments.

## Daylight edition

Use Skip intro or Escape during the memory test, then START. The top right Day / Night switch blends the sky and room lighting and resets the lamp. Use Lamp for a manual override. Auto sky gives clear days and rainy nights. Click it to cycle through Clear, Rain and Auto sky. This is simulated weather. On the standalone desktop use the sun or moon beside the clock for a lighting tint. The separate half-circle changes the desktop theme.

Click a key or type in the room to depress a keycap. Click the mouse or monitor to enter the desktop. Escape reverses camera travel. The background track fades to a quarter of its room gain while you use the desktop. Pixel reacts to clicks and music.

Projects includes an editable keyword retrieval demo and a binary search demonstration. File → Ask offers suggested questions. The hosted edition uses local text matching. See Optional local answers above for Ollama.

studio.js contains the player, Pixel interactions, retrieval demo and fallback lighting. intro.js controls startup and audio. signal.js handles CRT effects. Keep all assets in the extracted folder.

## Vinyl edition

In the WebGL room, click or tap the black record to pause or resume. The indicator turns mint during playback. Click the wooden base or press M in the room to open Music, add a local audio file, then use Room to return while the file plays. The tonearm follows the track and the platter spins at 33⅓ rpm. Reduced motion keeps the record still. On devices without WebGL use the Music folder directly.

## Hover edition

Hover over the monitor to zoom in. Move outside the display to return to the room. Click the monitor directly or choose Enter desktop to keep it open until you select Room. The mouse on the desk stays in place and still opens the desktop when clicked. Touch devices retain tap controls.
