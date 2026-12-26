"""รัน: python3 tests/test.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={"width": 360, "height": 740}, accept_downloads=True)
    errors = []
    g.on("pageerror", lambda e: errors.append(str(e)))
    g.goto(f"http://127.0.0.1:{srv.server_port}/")
    g.click("nav >> text=+ เพิ่มงาน")
    g.fill("#f_name", "งานทดสอบ")
    g.fill("#f_fee", "8000")
    assert "฿7,760" in g.inner_text(".total")
    g.click("text=บันทึกงาน")
    g.reload()
    g.wait_for_selector("text=฿7,760")
    g.click("[data-go=cfg]")
    with g.expect_download() as d:
        g.click("text=ดาวน์โหลดไฟล์สำรอง")
    backup = pathlib.Path(d.value.path()).read_bytes()
    g.evaluate("localStorage.clear()")
    g.reload()
    g.click("[data-go=cfg]")
    g.set_input_files("#restore", files=[{"name": "b.json", "mimeType": "application/json", "buffer": backup}])
    g.wait_for_selector("text=กู้คืน 1 จาก 1 งาน")
    g.set_input_files("#restore", files=[{"name": "x.json", "mimeType": "application/json", "buffer": b"nope"}])
    g.wait_for_selector("text=ไฟล์นี้ไม่ใช่ไฟล์สำรอง")
    g.reload()
    g.wait_for_selector("text=฿7,760")
    assert g.evaluate("document.documentElement.scrollWidth") <= 360
    assert not errors, errors
    b.close()
srv.shutdown()
print("ผ่านทั้งหมด")
