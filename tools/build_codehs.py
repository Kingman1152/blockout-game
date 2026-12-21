"""Build a single-file CodeHS copy of BLOCKOUT from the normal game sources."""
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
NODE_ROOT = ROOT / ".git-tools" / "node"
NODE = shutil.which("node") or next(NODE_ROOT.glob("node-v*-win-x64/node.exe"), None)
ESBUILD = next((p for p in (
    ROOT / "node_modules/esbuild/bin/esbuild",
    NODE_ROOT / "bundler/node_modules/esbuild/bin/esbuild",
) if p.exists()), None)


def main():
    if NODE is None or ESBUILD is None:
        raise SystemExit("Build requires Node.js and esbuild. Run `npm install --no-save esbuild` first.")
    with tempfile.TemporaryDirectory() as temp:
        bundle = Path(temp) / "game.js"
        subprocess.run(
            [str(NODE), str(ESBUILD), str(ROOT / "blockout/js/main.js"),
             "--bundle", "--format=esm", "--minify", "--external:three",
             "--external:@supabase/supabase-js", f"--outfile={bundle}"],
            cwd=ROOT, check=True,
        )
        html = (ROOT / "blockout/Blockout.html").read_text(encoding="utf-8")
        css = (ROOT / "blockout/style.css").read_text(encoding="utf-8")
        js = bundle.read_text(encoding="utf-8")
        html = html.replace('<link rel="stylesheet" href="./style.css">',
                            '<style>\n' + css + '\n</style>')
        html = html.replace('<script type="module" src="./js/main.js"></script>',
                            '<script type="module">\n' + js + '\n</script>')
        if "./style.css" in html or "./js/main.js" in html:
            raise SystemExit("Could not inline all local game assets.")
        (ROOT / "CodeHS.html").write_text(html, encoding="utf-8", newline="\n")
    print(f"Built {ROOT / 'CodeHS.html'}")


if __name__ == "__main__":
    main()
