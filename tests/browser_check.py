"""Run from any directory after installing Playwright and Chromium."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, url, width):
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "/before/study-note.html")
    page.locator("#borrow").click()
    page.locator("#borrow").click()
    expect(page.locator("#status")).to_have_text("대출 중")
    expect(page.locator("#result")).to_contain_text("이미 대출 중")
    page.locator("#give-back").click()
    expect(page.locator("#status")).to_have_text("대출 가능")

    page.goto(url + "/")
    pick = page.locator(".spine")
    history = page.locator("#history li")
    expect(pick).to_have_count(3)
    expect(page.locator("#empty")).to_be_visible()
    page.locator("#give-back").click()
    expect(page.locator("#result")).to_contain_text("반납 거절")
    expect(history).to_have_count(0)
    page.locator("#borrow").click()
    page.locator("#borrow").click()
    expect(page.locator("#result")).to_contain_text("대출 거절")
    expect(history).to_have_count(1)
    expect(page.locator("#stock")).to_have_text("대출 가능 2 / 3")

    pick.nth(1).focus()
    page.keyboard.press("Enter")
    expect(pick.nth(1)).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#book-title")).to_have_text("캡슐화 연습장")
    expect(page.locator("#status")).to_have_text("대출 가능")
    expect(history).to_have_count(0)
    page.locator("#borrow").click()
    pick.first.click()
    expect(page.locator("#status")).to_have_text("대출 중")
    expect(history).to_have_count(1)
    page.locator("#give-back").click()
    expect(page.locator("#status")).to_have_text("대출 가능")
    expect(history.locator(".event")).to_have_text(["반납", "대출"])
    expect(pick.nth(1)).to_contain_text("대출 중")
    expect(page.locator("#stock")).to_have_text("대출 가능 2 / 3")
    page.reload()
    expect(page.locator("#empty")).to_be_visible()
    expect(page.locator("#stock")).to_have_text("대출 가능 3 / 3")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print(f"PASS {width}px · 원본 전이 / 거절 / 독립성 / 최신순 / 키보드 / 초기화 / 가로폭")

    # 실제 카탈로그 뒤에 테스트 데이터 한 줄을 넣어 동일한 화면 진입점을 실행한다.
    original = (ROOT / "src/catalog.js").read_text(encoding="utf-8")
    extra = '\ncatalog.push({id:"CS-04", title:"테스트 노트", topic:"확장 확인"});'
    page.route("**/src/catalog.js", lambda route: route.fulfill(
        content_type="text/javascript; charset=utf-8", body=original + extra))
    page.reload()
    expect(pick).to_have_count(4)
    pick.nth(3).click()
    expect(page.locator("#book-title")).to_have_text("테스트 노트")
    page.locator("#borrow").click()
    expect(page.locator("#status")).to_have_text("대출 중")
    expect(history).to_have_count(1)
    expect(page.locator("#stock")).to_have_text("대출 가능 3 / 4")
    assert not errors, errors
    print(f"PASS {width}px · 네 번째 책 표시·대출 / 페이지 오류 0건")
    page.close()


if __name__ == "__main__":
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                print("Chromium", browser.version)
                for width in (1280, 390, 320):
                    check(browser, f"http://127.0.0.1:{server.server_port}", width)
                browser.close()
        finally:
            server.shutdown()
