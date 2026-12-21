"""Build the CodeHS loader that runs the live game in the current document."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME_URL = "https://kingman1152.github.io/blockout-game/blockout/Blockout.html"
GAME_BASE = "https://kingman1152.github.io/blockout-game/blockout/"


def main():
    html = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <meta name="theme-color" content="#10141b">
  <title>BLOCKOUT | Loading</title>
  <style>
    *{{box-sizing:border-box}}
    html,body{{margin:0;width:100%;height:100%;overflow:hidden;background:#10141b;color:#fff;font-family:system-ui,Segoe UI,Arial,sans-serif}}
    body{{display:grid;place-items:center}}
    #load{{text-align:center;color:#a9cfff;font-weight:800;letter-spacing:2px}}
    #open{{display:block;margin-top:14px;color:#fff;font-size:12px;letter-spacing:0}}
  </style>
</head>
<body>
  <div id="load">LOADING LIVE BLOCKOUT<div id="open" hidden>The CodeHS connection blocked the live files. <a href="{GAME_URL}" target="_blank" rel="noopener">Open the game in a new tab</a>.</div></div>
  <script>
    (async () => {{
      const source = new URL('{GAME_URL}');
      source.searchParams.set('source', 'codehs');
      source.searchParams.set('start', Date.now().toString());
      try {{
        const response = await fetch(source, {{ cache: 'no-store' }});
        if (!response.ok) throw new Error('Could not fetch BLOCKOUT: ' + response.status);
        let page = await response.text();
        page = page.replace('<head>', '<head><base href="{GAME_BASE}">', 1);
        document.open(); document.write(page); document.close();
      }} catch (error) {{
        console.error(error);
        document.getElementById('load').firstChild.textContent = 'BLOCKOUT COULD NOT LOAD';
        document.getElementById('open').hidden = false;
      }}
    }})();
  </script>
</body>
</html>
'''
    (ROOT / "CodeHS.html").write_text(html, encoding="utf-8", newline="\n")
    print(f"Built {ROOT / 'CodeHS.html'}")


if __name__ == "__main__":
    main()
