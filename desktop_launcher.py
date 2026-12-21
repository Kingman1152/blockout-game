"""Launch BLOCKOUT in its own native Windows WebView window."""
import ctypes

import webview


GAME_URL = "https://kingman1152.github.io/blockout-game/blockout/Blockout.html?build=1.2"


def main():
    webview.create_window(
        "BLOCKOUT",
        GAME_URL,
        width=1280,
        height=800,
        min_size=(850, 560),
        background_color="#10141b",
    )
    webview.start(gui="edgechromium", debug=False)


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
