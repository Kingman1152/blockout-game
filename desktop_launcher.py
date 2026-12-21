"""Launch BLOCKOUT in its own native Windows WebView window."""
import ctypes
from pathlib import Path
from time import time_ns

import webview


ROOT = Path(__file__).resolve().parent
GAME_URL = "https://kingman1152.github.io/blockout-game/blockout/Blockout.html?build=1.4"
APP_ID = "Kingman1152.Blockout.Game"


def main():
    ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_ID)
    launch_url = f"{GAME_URL}&launch={time_ns()}"
    webview.create_window(
        "BLOCKOUT",
        launch_url,
        width=1280,
        height=800,
        min_size=(850, 560),
        background_color="#10141b",
    )
    webview.start(gui="edgechromium", debug=False, icon=str(ROOT / "blockout" / "BLOCKOUT.ico"))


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
