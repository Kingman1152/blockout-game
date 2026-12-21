"""Launch BLOCKOUT in its own native Windows WebView window."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
from threading import Thread
import ctypes

import webview


ROOT = Path(__file__).resolve().parent
PAGE = "/blockout/Blockout.html"


def check_for_updates():
    """Offer to fast-forward this checkout before opening the game."""
    if not (ROOT / ".git").is_dir():
        return
    local_git = ROOT / ".git-tools" / "PortableGit" / "cmd" / "git.exe"
    git = str(local_git) if local_git.is_file() else shutil.which("git")
    if not git:
        return

    try:
        fetched = subprocess.run(
            [git, "fetch", "--quiet", "--prune", "origin"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=25,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        ctypes.windll.user32.MessageBoxW(
            None,
            "BLOCKOUT couldn't check GitHub for updates.\n\nStarting the installed version.",
            "BLOCKOUT update check",
            0x30,
        )
        return

    if fetched.returncode != 0:
        ctypes.windll.user32.MessageBoxW(
            None,
            "BLOCKOUT couldn't check GitHub for updates.\n\nStarting the installed version.",
            "BLOCKOUT update check",
            0x30,
        )
        return

    ahead = subprocess.run(
        [git, "rev-list", "--count", "HEAD..origin/main"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    if ahead.returncode != 0 or not ahead.stdout.strip().isdigit() or int(ahead.stdout.strip()) == 0:
        return

    answer = ctypes.windll.user32.MessageBoxW(
        None,
        "A BLOCKOUT update is available. Install it before starting the game?",
        "BLOCKOUT update available",
        0x24,  # MB_YESNO | MB_ICONQUESTION
    )
    if answer != 6:  # IDYES
        return

    try:
        pulled = subprocess.run(
            [git, "pull", "--ff-only", "--quiet", "origin", "main"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=45,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        pulled = None

    if pulled is None or pulled.returncode != 0:
        ctypes.windll.user32.MessageBoxW(
            None,
            "BLOCKOUT couldn't install the update. Your current version will start.",
            "BLOCKOUT update",
            0x30,
        )
    else:
        ctypes.windll.user32.MessageBoxW(
            None,
            "Update installed. Starting BLOCKOUT.",
            "BLOCKOUT updated",
            0x40,
        )


def main():
    check_for_updates()
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}{PAGE}"
    try:
        webview.create_window(
            "BLOCKOUT",
            url,
            width=1280,
            height=800,
            min_size=(850, 560),
            background_color="#10141b",
        )
        webview.start(gui="edgechromium", debug=False)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        ctypes.windll.user32.MessageBoxW(
            None,
            f"BLOCKOUT could not start.\n\n{exc}",
            "BLOCKOUT launcher",
            0x10,
        )
