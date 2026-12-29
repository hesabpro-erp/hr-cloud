"""Phone and desktop checks for the hr-cloud console: no page overflow at 390, every
action label on one line, every short table cell showing its label beside its value,
and screenshots of the frames the report quotes."""
import json
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

PORT = 3113
BASE = f"http://127.0.0.1:{PORT}"
ROUTES = [
    "/app", "/app/employees", "/app/attendance", "/app/leave", "/app/payroll",
    "/app/payslips", "/app/performance", "/app/recruitment", "/app/reports", "/app/admin",
]

MEASURE = """
() => {
  const out = { overflow: document.documentElement.scrollWidth - window.innerWidth, wrapped: [], squeezed: [], cells: 0, cellsBad: [] };
  const lineRects = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    const tops = new Set(rects.map((r) => Math.round(r.top)));
    return tops.size;
  };
  for (const el of document.querySelectorAll('button, .btn, .chip, .badge, .page-num, .page-step')) {
    if (!el.textContent.trim()) continue;
    if (el.classList.contains('dot') || el.classList.contains('icon-btn')) continue;   // the bell's badge is a circle, not a label
    if (lineRects(el) > 1) out.wrapped.push(el.textContent.trim());
  }
  // a labelled cell whose value is short must hold one line: label beside value
  const stacked = getComputedStyle(document.querySelector('table.data td') || document.body).display === 'flex';
  for (const td of stacked ? document.querySelectorAll('table.data tbody td[data-l]') : []) {
    const text = (td.textContent || '').trim();
    if (!text || text.length > 18) continue;
    const cs = getComputedStyle(td);
    const budget = parseFloat(cs.lineHeight) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 8;
    out.cells += 1;
    const label = getComputedStyle(td, '::before').content;
    if (label === 'none' || label === 'normal') out.cellsBad.push(text.slice(0, 18) + ' has no label');
    else if (td.getBoundingClientRect().height > budget) out.cellsBad.push(text.slice(0, 18) + ' h=' + Math.round(td.getBoundingClientRect().height) + ' budget=' + Math.round(budget));
  }
  return out;
}
"""


def main():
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

    problems = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
            for label, width, height in [("390", 390, 844), ("1440", 1440, 900)]:
                ctx = browser.new_context(viewport={"width": width, "height": height}, locale="ar-EG")
                page = ctx.new_page()
                page.goto(BASE + "/login")
                page.fill('input[name="email"]', "admin@hrcloud.app")
                page.fill('input[name="password"]', "admin1234")
                page.click('button[type="submit"]')
                page.wait_for_url("**/app")
                for route in ROUTES:
                    page.goto(BASE + route)
                    page.wait_for_load_state("networkidle")
                    m = page.evaluate(MEASURE)
                    if m["overflow"] > 1:
                        problems.append(f"{label} {route}: page is {m['overflow']}px wider than the viewport")
                    if m["wrapped"]:
                        problems.append(f"{label} {route}: labels wrap: {m['wrapped']}")
                    if label == "390" and m["cellsBad"]:
                        problems.append(f"{label} {route}: label and value on separate lines: {m['cellsBad']}")
                    print(f"{label} {route}: overflow={m['overflow']} wrapped={len(m['wrapped'])} cells={m['cells']} bad={len(m['cellsBad'])}")
                ctx.close()

            # ---- screenshots: full frames, header plus rows -------------------
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="ar-EG", device_scale_factor=2)
            page = ctx.new_page()
            page.goto(BASE + "/login")
            page.fill('input[name="email"]', "admin@hrcloud.app")
            page.fill('input[name="password"]', "admin1234")
            page.click('button[type="submit"]')
            page.wait_for_url("**/app")

            page.goto(BASE + "/app/employees")
            page.fill('input[name="q"]', "Mohamed")
            page.press('input[name="q"]', "Enter")
            page.wait_for_load_state("networkidle")
            page.screenshot(path="/downloads/hrc-390-employees-search.png", full_page=False)
            page.screenshot(path="/downloads/hrc-390-employees-search-full.png", full_page=True)

            page.goto(BASE + "/app/leave")
            page.wait_for_load_state("networkidle")
            page.screenshot(path="/downloads/hrc-390-leave-actions.png")

            page.goto(BASE + "/app/payslips")
            page.wait_for_load_state("networkidle")
            page.locator("nav.pager").scroll_into_view_if_needed()
            page.screenshot(path="/downloads/hrc-390-payslips-pager.png")

            # the header, with the language switch
            page.goto(BASE + "/app/employees?q=Mohamed&page=2")
            page.wait_for_load_state("networkidle")
            page.screenshot(path="/downloads/hrc-390-header-lang.png", clip={"x": 0, "y": 0, "width": 390, "height": 200})

            # English, same page, to show the switch kept the search and the page
            page.goto(BASE + "/lang/en?next=" + "%2Fapp%2Femployees%3Fq%3DMohamed%26page%3D2")
            page.wait_for_load_state("networkidle")
            print("after switch url:", page.url)
            print("search box:", page.input_value('input[name="q"]'))
            page.screenshot(path="/downloads/hrc-390-en-employees-search.png")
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
            page.screenshot(path="/downloads/hrc-desk-employees-search.png")
            page.goto(BASE + "/app/payslips")
            page.wait_for_load_state("networkidle")
            page.screenshot(path="/downloads/hrc-desk-payslips.png")
            ctx.close()
            browser.close()
    finally:
        server.terminate()

    if problems:
        print("\nPROBLEMS:")
        for p_ in problems:
            print(" -", p_)
        sys.exit(1)
    print("\nno overflow, no wrapped labels, no split label/value at 390")


if __name__ == "__main__":
    main()
