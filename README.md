# BLOCKOUT

BLOCKOUT is a browser-based first-person arena game with offline bots and online rooms.

## Run the game

Double-click the **BLOCKOUT** desktop shortcut if you have set up the desktop launcher. It opens the current GitHub Pages release in its own desktop window. To run from source, create the launcher environment and install its one dependency:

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
- Open a nearby chest: E; room chat: T or Enter; scoreboard: Tab; pause: Esc
- Spectate a live room with its code; cycle viewed players with [ and ]

## Game features

- 15 arenas expanded by 30%, with distinct layouts and map details
- Free-for-all and team deathmatch, with offline bots and online rooms
- Live room chat and spectator mode, with an option to join the match
- 13 weapon types, five carry slots, drops, chests, shield and health boosters
- Four saved texture presets (High by default), generated map textures, detailed weapon pickups and upgraded player armor
- Startup splash shows version 1.4 and the player name
- 100 shield and 100 health; shield absorbs damage first
- Relaxed, Easy, Standard, Hard and Expert bot difficulty

The browser game files are in [`blockout/`](blockout/). Desktop launcher setup is in [`desktop_launcher.py`](desktop_launcher.py).

## Run in CodeHS

[`CodeHS.html`](CodeHS.html) is a small loader for the live GitHub Pages game. Paste its contents into your CodeHS HTML project once; it fetches the current game HTML and runs it in the CodeHS output document, so new GitHub Pages deployments load automatically. Run with internet access so the game can load Three.js, Supabase, and the hosted game files.

To rebuild `CodeHS.html`, run `python tools/build_codehs.py`.
