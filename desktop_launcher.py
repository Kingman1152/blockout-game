"""Launch BLOCKOUT in its own native Windows WebView window."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import ctypes

import webview


ROOT = Path(__file__).resolve().parent
PAGE = "/blockout/Blockout.html"


def main():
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
