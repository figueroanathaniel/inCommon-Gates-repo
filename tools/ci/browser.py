"""Check the vendored routes, header geometry and anonymous RPC boundary."""
import os
from playwright.sync_api import sync_playwright, expect
from site_update import check_site_update

base = "http://127.0.0.1:4173/bazi/"


def check_entrance(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    # A delayed font or painting must never hold up the title or either door.
    held = []
    page.route("https://**", lambda route: route.abort())
    page.route("https://fonts.googleapis.com/**", lambda route: held.append(route))
    page.route("**/gate-bamboo*.webp", lambda route: held.append(route))
    page.add_init_script("""requestAnimationFrame(function sample() {
      const title = document.querySelector('.gate-title h1');
      const door = document.querySelector('[data-brand-face]');
      if (!title || !door) { requestAnimationFrame(sample); return; }
      window.firstGateFrame = {
        title: getComputedStyle(title).visibility, label: getComputedStyle(door).opacity,
        frames: document.querySelectorAll('.arr-frame, .arr-stratum').length,
        interactive: getComputedStyle(document.querySelector('#academy-sky')).pointerEvents
      };
    });""")
    try:
        page.goto(base + "?arrive=1", wait_until="domcontentloaded")
        page.wait_for_function("window.firstGateFrame")
        assert page.evaluate("window.firstGateFrame") == {
            "title": "visible", "label": "1", "frames": 0, "interactive": "none"
        }
        expect(page.get_by_role("heading", level=1)).to_contain_text("Academy")
        page.wait_for_function("!document.documentElement.hasAttribute('data-arrive')")
        assert any(".webp" in r.request.url for r in held)
        page.unroute("https://fonts.googleapis.com/**")
        page.unroute("**/gate-bamboo*.webp")
        for request in held:
            if ".webp" in request.request.url:
                request.continue_()
            else:
                request.abort()
        page.wait_for_function("document.querySelector('.gate-bamboo').hasAttribute('data-painted')")
        grove = page.locator(".gate-bamboo")
        growth = []
        for moment in (0, 750, 1550, 2700):
            grove.evaluate("""(el, t) => {
                const growth = el.getAnimations({subtree: true});
                if (!growth.length) throw new Error("Missing bamboo growth");
                for (const motion of growth) { motion.pause(); motion.currentTime = t; }
            }""", moment)
            growth.append(grove.screenshot())
        assert len(set(growth)) == len(growth), "The shoots and canopy must grow in distinct stages"
        for width in (320, 390, 820, 1440):
            page.set_viewport_size({"width": width, "height": 844})
            metrics = page.evaluate("""() => {
              const art = document.querySelector('.gate-bamboo').getBoundingClientRect();
              const title = document.querySelector('.gate-title').getBoundingClientRect();
              return [document.documentElement.scrollWidth, art.right <= title.left, art.width > 0];
            }""")
            assert metrics == [width, True, True], (width, metrics)
        page.emulate_media(reduced_motion="reduce")
        page.goto(base + "?arrive=1", wait_until="domcontentloaded")
        expect(page.get_by_role("link", name="Enter the hall")).to_be_visible()
        assert page.evaluate("!document.documentElement.hasAttribute('data-arrive')")
        assert grove.evaluate("""el => el.getAnimations({subtree: true}).length === 0 &&
            [...el.querySelectorAll('img')].every(img => getComputedStyle(img).maskImage === 'none')""")
        page.get_by_role("link", name="Enter the hall").click()
        expect(page).to_have_url(base + "hall")
    finally:
        page.close()

routes = ("register", "", "hall", "desk", "stone", "ziwei", "?room=almanac")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(reduced_motion="reduce")
    # Use a signed-out local browser, including when the host service is offline.
    page.route("https://**", lambda route: route.abort())
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        for width in (390, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            for route in routes:
                response = page.goto(base + route, wait_until="domcontentloaded")
                assert response and response.ok, route
                expect(page.locator("h1").first).to_be_visible()
                if route == "?room=almanac":
                    expect(page).to_have_url(base + "almanac?room=almanac")
                assert page.evaluate("document.documentElement.scrollWidth") == width, (width, route)
                header = page.locator("[data-lintel]")
                expect(header).to_be_visible()
                metrics = header.evaluate("""bar => {
                    const boxes = [...bar.querySelectorAll('button, a')].filter(el => el.getClientRects().length)
                        .map(el => el.getBoundingClientRect());
                    return {height: bar.getBoundingClientRect().height,
                            indent: getComputedStyle(bar).textIndent,
                            floor: boxes.length > 0 && boxes.every(r => r.width >= 44 && r.height >= 44),
                            rows: Math.max(...boxes.map(r => r.top)) - Math.min(...boxes.map(r => r.top))};
                }""")
                assert metrics["floor"] and metrics["rows"] < 1 and metrics["indent"] == "0px", (route, metrics)
                assert metrics["height"] <= (45 if width == 390 else 57), (route, metrics)
            if width == 390:
                menu = header.get_by_role("button", name="Rooms")
                menu.click()
                expect(header.get_by_role("navigation").get_by_role("link")).to_have_count(7)
                header.get_by_role("link", name="Register", exact=True).click()
                expect(page.get_by_role("heading", name="The Register")).to_be_visible()
                expect(menu).to_have_attribute("aria-expanded", "false")
        response = page.request.get(base + "api/trpc/stamps", params={"input": '{"chartId":1}'})
        assert response.status == 401, response.status
        assert not errors, errors
        check_site_update(browser, base)
        check_entrance(browser)
    except Exception:
        page.screenshot(path="browser-failure.png")
        raise
    finally:
        browser.close()
