#!/usr/bin/env python3
"""PC app — local server for the Mansoury jewelry grid.

Serves:
  GET  /                    → PC app UI
  GET  /api/months          → JSON { months: [...], data: { month: { photos: [...], layout: [ids x15] } } }
  GET  /api/photos/<month>/<fname>  → serve a photo file
  POST /api/upload          → { month, file: {name, b64, mime} } → resize 1080x1350 → save → rebuild → git add/commit/push
  POST /api/new-month       → { month } → create folder → rebuild
  POST /api/delete-photo     → { month, id } → delete file → rebuild
  POST /api/layout           → { layout: { month: [ids x15] } } → write layout/layout.json → git add/commit/push
  POST /api/rebuild          → rebuild manifests + layout
  POST /api/push             → git add/commit/push → returns log lines
  GET  /api/config           → owner/repo/token_expires/token_note

No external deps beyond Pillow (already installed). Run:  run.bat
"""
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import webbrowser
import threading
from datetime import date, datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, unquote

try:
    from PIL import Image, ImageOps
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

APP = Path(__file__).resolve().parent.parent
PC_DIR = Path(__file__).resolve().parent
PHOTOS_DIR = APP / "photos"
LAYOUT_DIR = APP / "layout"
LAYOUT_FILE = LAYOUT_DIR / "layout.json"
MANIFESTS = [APP / "photos.json", APP / "photos.js"]
MANIFEST_PY = APP / "build_manifest.py"
CONFIG_FILE = PC_DIR / "config.json"
GIT = r"C:\Program Files\Git\cmd\git.exe"
PORT = 8730

MONTH_RE = re.compile(r"^\d{4}-\d{2}$")


def load_config():
    try:
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def write_sync_status(status, by="pc"):
    """Write layout/sync-status.json — the shared GitHub state for both apps."""
    try:
        LAYOUT_DIR.mkdir(parents=True, exist_ok=True)
        payload = {"status": status, "at": datetime.now(timezone.utc).isoformat(), "by": by}
        with open(LAYOUT_DIR / "sync-status.json", "w", encoding="utf-8") as f:
            json.dump(payload, f)
    except Exception:
        pass


def list_months():
    if not PHOTOS_DIR.exists():
        return []
    months = []
    for d in PHOTOS_DIR.iterdir():
        if d.is_dir() and MONTH_RE.match(d.name):
            months.append(d.name)
    return sorted(months, reverse=True)


def photos_of(month):
    month_dir = PHOTOS_DIR / month
    if not month_dir.is_dir():
        return []
    files = [f for f in month_dir.iterdir() if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
    files.sort(key=lambda f: f.name)
    return [{"id": f"{month}/{f.name}", "src": f"photos/{month}/{f.name}", "name": f.name} for f in files]


def load_layout():
    try:
        with open(LAYOUT_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_layout(layout):
    LAYOUT_DIR.mkdir(exist_ok=True)
    with open(LAYOUT_FILE, "w", encoding="utf-8") as f:
        json.dump(layout, f, ensure_ascii=False, indent=2)


def layout_for(month, photo_ids):
    layout = load_layout()
    stored = layout.get(month)
    slots = [None] * 15
    if isinstance(stored, list) and len(stored) == 15:
        ids = set(photo_ids)
        for i, pid in enumerate(stored):
            slots[i] = pid if pid in ids else None
    else:
        for i, pid in enumerate(photo_ids[:15]):
            slots[i] = pid
    return slots


def rebuild_manifest():
    """Run build_manifest.py in the app root."""
    try:
        r = subprocess.run([sys.executable, str(MANIFEST_PY)], capture_output=True, text=True, timeout=60)
        out = (r.stdout or "") + (r.stderr or "")
        return True, out.strip() or "manifest mis à jour"
    except Exception as e:
        return False, str(e)


def git_run(args, timeout=120):
    try:
        r = subprocess.run([GIT] + args, cwd=str(APP), capture_output=True, text=True, timeout=timeout)
        return r.returncode, (r.stdout or "") + (r.stderr or "")
    except FileNotFoundError:
        return -1, "git introuvable (C:/Program Files/Git/cmd/git.exe)"
    except Exception as e:
        return -2, str(e)


def git_commit_push(message=None):
    """git add photos/ layout/ photos.* → commit → push. Returns (ok, log)."""
    logs = []
    rc, out = git_run(["status", "--short"])
    if rc != 0:
        return False, [f"git status: {out.strip()}"]
    lines = [l for l in out.splitlines() if l.strip()]
    if not lines:
        return True, ["Rien à pousser (rien de changé)"]
    logs.append("git status  →  " + "; ".join(lines[:10]))

    # staged sync-status goes out FIRST so the phone badge shows progress
    # (any push, from anywhere — PC or phone) before the real commit lands
    write_sync_status("syncing", by="pc")
    git_run(["add", "layout/sync-status.json"])
    git_run(["commit", "-m", "sync: syncing"])
    git_run(["push"])

    write_sync_status("done", by="pc")
    git_run(["add", "photos/", "layout/", "photos.json", "photos.js"])
    msg = message or f"pc app: {date.today().isoformat()} maj photos/layout/manifest"
    rc, out = git_run(["commit", "-m", msg])
    if rc != 0:
        logs.append(f"commit: {out.strip()}")
        return False, logs
    logs.append(f"commit ✓ ({msg})")

    rc, out = git_run(["push"])
    if rc == 0:
        logs.append("push ✓ — GitHub mis à jour")
        return True, logs
    # push failed — mark GitHub state 'error' honestly
    write_sync_status("error", by="pc")
    git_run(["add", "layout/sync-status.json"])
    git_run(["commit", "-m", "sync: error"])
    git_run(["push"])
    logs.append(f"push : {out.strip() or 'aucun remote configuré (GitHub = dernière étape)'}")
    return False, logs


def safe_filename(name):
    name = re.sub(r"[^\w\.\-]", "_", os.path.basename(name))
    return name or "photo.jpg"


def resize_and_save(month, raw_bytes, mime, original_name):
    if not HAS_PIL:
        return None, "Pillow non installé"
    month_dir = PHOTOS_DIR / month
    month_dir.mkdir(parents=True, exist_ok=True)
    existing = photos_of(month)
    n = max((int(f.stem.split("-")[-1]) for f in month_dir.iterdir()
             if f.stem.startswith("photo-") and f.stem[-2:].isdigit()), default=0) + 1
    target = month_dir / f"photo-{n:02d}.jpg"

    import io
    img = Image.open(io.BytesIO(raw_bytes))
    img = ImageOps.exif_transpose(img)
    img = ImageOps.fit(img, (1080, 1350), Image.LANCZOS)
    img.convert("RGB").save(target, "JPEG", quality=90, optimize=True)
    new_id = f"{month}/{target.name}"
    return {"id": new_id, "src": f"photos/{month}/{target.name}", "name": target.name, "bytes": target.stat().st_size}, None


def api_months():
    months = list_months()
    data = {}
    layout = load_layout()
    for m in months:
        photos = photos_of(m)
        ids = [p["id"] for p in photos]
        data[m] = {"photos": photos, "layout": layout_for(m, ids), "slots": 15}
    return {"months": months, "data": data, "config": load_config()}


def api_upload(month, file_dict):
    if not MONTH_RE.match(month or ""):
        return 400, {"error": "Mois invalide (format YYYY-MM)"}
    raw = file_dict.get("b64", "")
    mime = file_dict.get("mime", "image/jpeg")
    try:
        raw_bytes = base64.b64decode(raw)
    except Exception:
        return 400, {"error": "Fichier invalide"}

    photo, err = resize_and_save(month, raw_bytes, mime, file_dict.get("name", "photo.jpg"))
    if err:
        return 400, {"error": err}

    ok, manifest_log = rebuild_manifest()
    git_ok, git_log = git_commit_push(f"pc app: {month} + {photo['name']}")
    return 200, {
        "photo": photo,
        "manifest_ok": ok,
        "manifest_log": manifest_log,
        "git_ok": git_ok,
        "git_log": git_log,
    }


def api_new_month(month):
    if not MONTH_RE.match(month or ""):
        return 400, {"error": "Mois invalide (format YYYY-MM)"}
    month_dir = PHOTOS_DIR / month
    month_dir.mkdir(parents=True, exist_ok=True)
    # add an empty 15-slot layout entry so the app can list the month (grey, unchecked)
    layout = load_layout()
    if month not in layout:
        layout[month] = [None] * 15
        save_layout(layout)
    ok, manifest_log = rebuild_manifest()
    git_ok, git_log = git_commit_push(f"pc app: nouveau mois {month}")
    return 200, {"month": month, "manifest_ok": ok, "manifest_log": manifest_log,
                 "git_ok": git_ok, "git_log": git_log}


def api_delete_month(month):
    if not MONTH_RE.match(month or ""):
        return 400, {"error": "Mois invalide (format YYYY-MM)"}
    month_dir = PHOTOS_DIR / month
    layout = load_layout()
    if not month_dir.is_dir() and month not in layout:
        return 404, {"error": "Mois introuvable"}
    shutil.rmtree(month_dir, ignore_errors=True)
    if month in layout:
        del layout[month]
        save_layout(layout)
    ok, manifest_log = rebuild_manifest()
    git_ok, git_log = git_commit_push(f"pc app: suppression mois {month}")
    return 200, {"deleted_month": month, "manifest_ok": ok, "manifest_log": manifest_log,
                 "git_ok": git_ok, "git_log": git_log}


def api_delete_photo(month, photo_id):
    if not MONTH_RE.match(month or "") or not isinstance(photo_id, str):
        return 400, {"error": "Paramètres invalides"}
    target_name = photo_id.split("/", 1)[-1]
    target = PHOTOS_DIR / month / target_name
    try:
        if target.resolve().is_relative_to((PHOTOS_DIR / month).resolve()) and target.exists():
            target.unlink()
    except Exception as e:
        return 400, {"error": str(e)}
    layout = load_layout()
    slots = layout.get(month)
    if isinstance(slots, list):
        layout[month] = [None if pid == photo_id else pid for pid in slots]
        save_layout(layout)
    ok, manifest_log = rebuild_manifest()
    git_ok, git_log = git_commit_push(f"pc app: {month} - {target_name}")
    return 200, {"deleted": photo_id, "manifest_ok": ok, "git_ok": git_ok, "git_log": git_log}


def api_layout(body):
    incoming = body.get("layout", {})
    if not isinstance(incoming, dict):
        return 400, {"error": "layout doit être un objet {month: [ids x15]}"}
    # MERGE into the existing file so other months are preserved
    existing = load_layout()
    for month, slots in incoming.items():
        if not MONTH_RE.match(month) or not isinstance(slots, list):
            continue
        fixed = [s if isinstance(s, str) else None for s in slots][:15]
        while len(fixed) < 15:
            fixed.append(None)
        # verify photo ids exist
        ids = {p["id"] for p in photos_of(month)}
        existing[month] = [s if s in ids else None for s in fixed]
    save_layout(existing)
    ok, manifest_log = True, "layout enregistré"
    git_ok, git_log = git_commit_push("layout: maj depuis l'app PC")
    return 200, {"git_ok": git_ok, "git_log": git_log}


def api_push():
    git_ok, git_log = git_commit_push()
    return 200, {"git_ok": git_ok, "git_log": git_log}


def token_status(config):
    expires = (config or {}).get("token_expires", "")
    if not expires:
        return {"status": "unknown", "days": None, "message": "Date de token non définie dans pc/config.json"}
    try:
        d = date.fromisoformat(expires)
    except ValueError:
        return {"status": "unknown", "days": None, "message": "Date invalide (format YYYY-MM-DD)"}
    days = (d - date.today()).days
    if days < 0:
        return {"status": "expired", "days": days, "message": f"Token expiré depuis {-days} jour(s)"}
    if days <= 7:
        return {"status": "warning", "days": days, "message": f"Token expire dans {days} jour(s) — renouveler"}
    return {"status": "ok", "days": days, "message": f"Token valide encore {days} jours"}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, (str, bytes)) else json.dumps(body, ensure_ascii=False)
        if isinstance(data, str):
            data = data.encode("utf-8")
        self.send_response(code)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _send_file(self, path, ctype):
        try:
            data = Path(path).read_bytes()
        except Exception:
            return self._send(404, {"error": "not found"})
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_json(self):
        try:
            n = int(self.headers.get("Content-Length", 0))
            return json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            return {}

    # ---------- routing ----------
    def do_GET(self):
        url = urlparse(self.path)
        path = unquote(url.path)

        if path == "/" or path == "/index.html":
            return self._send_file(PC_DIR / "index.html", "text/html; charset=utf-8")
        if path == "/pc.css":
            return self._send_file(PC_DIR / "pc.css", "text/css; charset=utf-8")
        if path == "/pc.js":
            return self._send_file(PC_DIR / "pc.js", "text/javascript; charset=utf-8")
        if path == "/api/months":
            cfg = load_config()
            payload = api_months()
            payload["token"] = token_status(cfg)
            return self._send(200, payload)
        if path == "/api/config":
            cfg = load_config()
            return self._send(200, {"config": cfg, "token": token_status(cfg)})
        # serve static photos
        m = re.match(r"^/api/photos/(\d{4}-\d{2})/([\w\-\.]+)$", path)
        if m:
            month, fname = m.group(1), m.group(2)
            p = PHOTOS_DIR / month / fname
            try:
                if p.resolve().is_relative_to((PHOTOS_DIR / month).resolve()) and p.exists():
                    ctype = "image/jpeg" if p.suffix.lower() in (".jpg", ".jpeg") else "image/png"
                    return self._send_file(p, ctype)
            except Exception:
                pass
            return self._send(404, {"error": "not found"})
        return self._send(404, {"error": "not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        body = self._read_json()

        if path == "/api/upload":
            month = body.get("month", "")
            return self._send(*api_upload(month, body.get("file", {})))
        if path == "/api/new-month":
            return self._send(*api_new_month(body.get("month", "")))
        if path == "/api/delete-month":
            return self._send(*api_delete_month(body.get("month", "")))
        if path == "/api/delete-photo":
            return self._send(*api_delete_photo(body.get("month", ""), body.get("id", "")))
        if path == "/api/layout":
            return self._send(*api_layout(body))
        if path == "/api/push":
            return self._send(*api_push())
        if path == "/api/rebuild":
            ok, log = rebuild_manifest()
            git_ok, git_log = git_commit_push()
            return self._send(200, {"manifest_ok": ok, "manifest_log": log,
                                    "git_ok": git_ok, "git_log": git_log})
        return self._send(404, {"error": "not found"})


def main():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"PC app — http://127.0.0.1:{PORT}/")
    print("Ne ferme la fenêtre que quand tu as fini. Ctrl+C pour arrêter le serveur.")
    # open browser once
    threading.Timer(0.8, lambda: webbrowser.open(f"http://127.0.0.1:{PORT}/")).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nArrêté.")


if __name__ == "__main__":
    main()
