import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, origin, width):
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("https://**", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
    page.goto(origin)
    page.locator('#uxDock [data-route="-1"]').click()
    page.locator("#uxMenu").get_by_role("button", name="評價榜", exact=True).click()

    board = page.locator("#tl-root")
    search = board.get_by_role("searchbox")
    expect(search).to_be_visible()
    expect(board.locator(".tl-card").first.locator(".hd-icon.hd-ready")).to_be_visible()

    arena = board.locator('[data-tl-board="arena"]')
    box = arena.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.evaluate("window.dispatchEvent(new Event('focus')); render()")
    page.wait_for_timeout(100)
    page.mouse.up()
    expect(arena).to_have_attribute("aria-pressed", "true")
    expect(arena).to_be_focused()

    quest = board.locator('[data-tl-board="quest"]')
    quest.click()
    expect(quest).to_have_attribute("aria-pressed", "true")
    card_count = board.locator(".tl-card").count()
    search.focus()
    search.evaluate("""input => {
        input.value = 'ミラクロア・モルス・オリジン';
        input.dispatchEvent(new InputEvent('input', {bubbles: true, isComposing: true}));
    }""")
    expect(board.locator(".tl-card")).to_have_count(card_count)
    search.evaluate("input => input.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true}))")
    expect(search).to_be_focused()
    expect(board.locator(".tl-card")).to_have_count(1)

    first = board.locator(".tl-card")
    first.locator(".tl-name").click()
    expect(page.locator("#dw")).to_have_class("on")
    expect(page.locator("#dbk")).to_have_text("← 返回「評價榜」")
    expect(page.locator("#db")).to_contain_text("ミラクロア・モルス・オリジン")
    page.go_back()
    expect(page.locator("#dw")).not_to_have_class("on")
    expect(search).to_have_value("ミラクロア・モルス・オリジン")
    first.locator(".tl-portrait").click()
    expect(page.locator("#dw")).to_have_class("on")
    page.locator("#dx").click()
    expect(page.locator("#dw")).not_to_have_class("on")

    owned = first.locator(".tl-own")
    was_owned = owned.get_attribute("aria-pressed") == "true"
    owned.click()
    expect(owned).to_have_attribute("aria-pressed", str(not was_owned).lower())
    expect(owned).to_be_focused()
    selected = "unowned" if was_owned else "owned"
    own_filter = board.locator(f'[data-tl-own="{selected}"]')
    own_filter.click()
    expect(first).to_be_visible()
    owned.click()
    expect(first).to_have_count(0)
    expect(own_filter).to_be_focused()
    board.locator('[data-tl-own="all"]').click()
    search.fill("")
    water = board.locator('[data-tl-el="2"]')
    water.click()
    expect(water).to_have_attribute("aria-pressed", "true")
    assert 0 < board.locator(".tl-card").count() < card_count
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.locator('#uxDock [data-route="0"]').click()
    expect(board).to_have_count(0)
    page.go_back()
    expect(water).to_have_attribute("aria-pressed", "true")
    assert not errors, errors
    page.close()


def check_retry(browser, origin):
    page = browser.new_page()
    calls = []

    def first_fetch_fails(route):
        calls.append(route.request.url)
        if len(calls) == 1:
            route.abort()
        else:
            route.continue_()

    page.route("https://**", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
    page.route("**/assets/tier-list.json", first_fetch_fails)
    page.goto(origin + "?page=tier")
    retry = page.get_by_role("button", name="重新載入")
    expect(retry).to_be_visible()
    retry.click()
    expect(page.locator("#tl-root .tl-card").first).to_be_visible()
    assert len(calls) == 2
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=Path(__file__).resolve().parents[1] / "public")) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    site = os.environ.get("ELEST_TEST_URL", f"http://127.0.0.1:{server.server_port}/")
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
        for viewport_width in (1440, 390):
            check(browser, site, viewport_width)
        check_retry(browser, site)
        browser.close()
    print("Tier interactions, high-resolution portrait, and retry passed on desktop and mobile.")
