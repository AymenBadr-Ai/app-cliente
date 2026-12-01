#!/usr/bin/env python3
"""Entrypoint for the Mansoury Jewelry PWA.
Usage:  python main.py --screenshot <file.png>
Launches Chrome headless, opens the app, waits, saves a PNG and exits."""
import argparse
import os
import subprocess
import sys
import time

APP = os.path.dirname(os.path.abspath(__file__))

CHROME_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def find_chrome():
    for c in CHROME_CANDIDATES:
        if os.path.exists(c):
            return c
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshot", metavar="FILE", help="Save a PNG screenshot of the app and exit")
    parser.add_argument("--width", type=int, default=478, help="Screenshot width (default 478)")
    parser.add_argument("--height", type=int, default=750, help="Screenshot height (default 750 — headless content area)")
    parser.add_argument("--wait", type=int, default=4, help="Seconds to wait before screenshot (default 4)")
    parser.add_argument("--admin", action="store_true", help="Show the admin filter bar (?admin=1)")
    args = parser.parse_args()

    if not args.screenshot:
        # No option: open the app in the default browser
        import webbrowser
        webbrowser.open("file:///" + os.path.join(APP, "index.html").replace("\\", "/"))
        return

    chrome = find_chrome()
    if not chrome:
        print("Chrome not found", file=sys.stderr)
        sys.exit(1)

    out = os.path.abspath(args.screenshot)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    url = "file:///" + os.path.join(APP, "index.html").replace("\\", "/") + ("?admin=1" if args.admin else "")

    cmd = [
        chrome,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        f"--window-size={args.width},{args.height}",
        "--screenshot=" + out,
        "--hide-scrollbars",
        "--virtual-time-budget=8000",
        url,
    ]
    print("chrome:", " ".join(cmd))
    subprocess.run(cmd, capture_output=True, timeout=60)

    if os.path.exists(out):
        # Headless reserves dead space below the viewport; crop to the last
        # visible content row so the phone frame fills the screenshot flush.
        try:
            from PIL import Image
            im = Image.open(out).convert("RGB")
            w, h = im.size
            px = im.load()
            last_content_y = h
            for y in range(h - 1, max(0, h - 400), -1):
                row_nonblack = 0
                for x in range(0, w, 3):
                    r, g, b = px[x, y]
                    if r + g + b > 60:
                        row_nonblack += 1
                        if row_nonblack >= 3:
                            break
                if row_nonblack >= 3:
                    last_content_y = y
                    break
            target = min(h, last_content_y + 20)
            if target < h:
                im.crop((0, 0, w, target)).save(out)
            print(f"cropped to {target}px (was {h})")
        except Exception as e:
            print("crop skipped:", e)
        size = os.path.getsize(out)
        print(f"screenshot saved: {out} ({size} bytes)")
    else:
        print("screenshot not created", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
