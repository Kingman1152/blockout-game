"""Build the small CodeHS loader that opens the live GitHub Pages game."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME_URL = "https://kingman1152.github.io/blockout-game/blockout/Blockout.html"


def main():
    html = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <meta name="theme-color" content="#10141b">
  <title>BLOCKOUT | Live</title>
  <style>
    *{{box-sizing:border-box}}
    html,body{{margin:0;width:100%;height:100%;overflow:hidden;background:#10141b;color:#fff;font-family:system-ui,Segoe UI,Arial,sans-serif}}
    #game{{position:fixed;inset:0;width:100%;height:100%;border:0;background:#10141b}}
    #open{{position:fixed;z-index:2;right:8px;top:8px;padding:7px 10px;border:1px solid #77aaff;border-radius:7px;background:#101b2add;color:#dceaff;font-size:11px;font-weight:700;text-decoration:none;opacity:.78}}
    #open:hover{{opacity:1;background:#1b3150}}
  </style>
</head>
<body>
  <iframe id="game" title="BLOCKOUT game" allow="fullscreen; pointer-lock; gamepad; autoplay" allowfullscreen></iframe>
  <a id="open" href="{GAME_URL}" target="_blank" rel="noopener">OPEN GAME IN NEW TAB</a>
  <script>
    const url = new URL('{GAME_URL}');
    url.searchParams.set('source', 'codehs');
    url.searchParams.set('start', Date.now().toString());
    document.getElementById('game').src = url.toString();
  </script>
</body>
</html>
'''
    (ROOT / "CodeHS.html").write_text(html, encoding="utf-8", newline="\n")
    print(f"Built {ROOT / 'CodeHS.html'}")


if __name__ == "__main__":
    main()
