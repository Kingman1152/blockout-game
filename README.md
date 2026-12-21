# BLOCKOUT

BLOCKOUT is a browser-based first-person arena game with offline bots and online rooms.

## Run the game

Double-click the **BLOCKOUT** desktop shortcut if you have set up the desktop launcher. It checks the private GitHub repo for updates and asks before installing them. To run from source, create the launcher environment and install its one dependency:

```powershell
python -m venv .desktop-env
.\.desktop-env\Scripts\python.exe -m pip install -r requirements-desktop.txt
.\.desktop-env\Scripts\pythonw.exe desktop_launcher.py
```

The launcher opens the GitHub Pages version of the game in its own WebView window. WebView2 Runtime and an internet connection are required on Windows. Every push to `main` publishes the current game files through `.github/workflows/pages.yml`.

The Pages site starts at [`index.html`](index.html), which opens [`blockout/Blockout.html`](blockout/Blockout.html). In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. After the first successful deployment, the launcher uses `https://kingman1152.github.io/blockout-game/`.

## Controls

- Move: WASD or arrow keys; jump: Space; sprint: Shift
- Aim and fire: mouse; aim down sights: right mouse button
- Reload: R; select weapon slots: 1–5; drop selected weapon: G
- Open a nearby chest: E; scoreboard: Tab; pause: Esc

## Game features

-25 selectable maps to play with friends 
- Free-for-all and team deathmatch, with offline bots and online rooms
- Five weapon slots, drops, chests, shield and health boosters
- Startup splash shows version 1.2 and the player name
- 100 shield and 100 health; shield absorbs damage first
- Relaxed, Easy, Standard, Hard and Expert bot difficulty

The browser game files are in [`blockout/`](blockout/). Desktop launcher setup is in [`desktop_launcher.py`](desktop_launcher.py).

## Run in CodeHS

[`CodeHS.html`](CodeHS.html) is a single-file build with the game's CSS and JavaScript bundled into the HTML. In CodeHS, create an **HTML/JavaScript** project, open its HTML file, and paste in the full contents of `CodeHS.html`. Run it with internet access so it can load Three.js and Supabase from their CDNs. Offline bot matches work without a Supabase connection; online rooms need it.

To rebuild `CodeHS.html` after changing the game, install Node.js, run `npm install --no-save esbuild`, then run `python tools/build_codehs.py`.
