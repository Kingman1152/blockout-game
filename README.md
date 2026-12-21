# BLOCKOUT

BLOCKOUT is a browser-based first-person arena game with offline bots and online rooms.

## Run the game

Double-click the **BLOCKOUT** desktop shortcut if you have set up the desktop launcher. It checks the private GitHub repo for updates and asks before installing them. To run from source, create the launcher environment and install its one dependency:

```powershell
python -m venv .desktop-env
.\.desktop-env\Scripts\python.exe -m pip install -r requirements-desktop.txt
.\.desktop-env\Scripts\pythonw.exe desktop_launcher.py
```

The launcher starts a small local server and opens the game in its own WebView window. WebView2 Runtime is required on Windows.

## Controls

- Move: WASD or arrow keys; jump: Space; sprint: Shift
- Aim and fire: mouse; aim down sights: right mouse button
- Reload: R; select weapon slots: 1–5; drop selected weapon: G
- Open a nearby chest: E; scoreboard: Tab; pause: Esc

## Game features

- 15 selectable arenas, including 10 larger maps
- Free-for-all and team deathmatch, with offline bots and online rooms
- Five weapon slots, drops, chests, shield and health boosters
- 100 shield and 100 health; shield absorbs damage first
- Relaxed, Easy, Standard, Hard and Expert bot difficulty

The browser game files are in [`blockout/`](blockout/). Desktop launcher setup is in [`desktop_launcher.py`](desktop_launcher.py).
