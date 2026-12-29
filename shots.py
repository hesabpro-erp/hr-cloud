"""Header and pager frames for the report."""
import subprocess
import time
import urllib.request

from playwright.sync_api import sync_playwright

PORT = 3116
BASE = f"http://127.0.0.1:{PORT}"

server = subprocess.Popen(
    ["node", "server.js"],
    env={"PORT": str(PORT), "PATH": "/usr/local/bin:/usr/bin:/bin"},
    stdout=subprocess.PIPE,
    stderr=subprocess.DEVNULL,
    cwd="/workspace/build/hrc",
)
for _ in range(60):
    try:
        urllib.request.urlopen(BASE + "/api/health", timeout=1)
        break
    except Exception:
        time.sleep(0.3)

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="ar-EG", device_scale_factor=2)
        page = ctx.new_page()
        page.goto(BASE + "/login")
        page.fill('input[name="email"]', "admin@hrcloud.app")
        page.fill('input[name="password"]', "admin1234")
        page.click('button[type="submit"]')
        page.wait_for_url("**/app")

        page.goto(BASE + "/app/payslips?page=2")
        page.wait_for_load_state("networkidle")
        page.locator(".topbar").screenshot(path="/downloads/hrc-390-topbar-ar.png")
        page.locator("nav.pager").screenshot(path="/downloads/hrc-390-pager.png")

        page.goto(BASE + "/lang/en?next=%2Fapp%2Fpayslips%3Fpage%3D2")
        page.wait_for_load_state("networkidle")
        print("en url:", page.url)
        page.locator(".topbar").screenshot(path="/downloads/hrc-390-topbar-en.png")
        page.locator("nav.pager").screenshot(path="/downloads/hrc-390-pager-en.png")

        # a card with its header and rows, in Arabic, at 390
        page.goto(BASE + "/app/payslips")
        page.wait_for_load_state("networkidle")
        page.locator(".card").first.screenshot(path="/downloads/hrc-390-payslips-card.png")
        ctx.close()

        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ar-EG")
        page = ctx.new_page()
        page.goto(BASE + "/login")
        page.fill('input[name="email"]', "admin@hrcloud.app")
        page.fill('input[name="password"]', "admin1234")
        page.click('button[type="submit"]')
        page.wait_for_url("**/app")
        page.goto(BASE + "/app/employees?q=Mohamed")
        page.wait_for_load_state("networkidle")
        page.locator(".topbar").screenshot(path="/downloads/hrc-desk-topbar.png")
        ctx.close()
        browser.close()
finally:
    server.terminate()
