"""Check the vendored routes, header geometry and anonymous RPC boundary."""
import os
from playwright.sync_api import sync_playwright, expect
from site_update import check_site_update

base = "http://127.0.0.1:4173/bazi/"
routes = ("register", "", "hall", "desk", "stone", "?room=almanac")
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
                expect(header.get_by_role("navigation").get_by_role("link")).to_have_count(6)
                header.get_by_role("link", name="Register", exact=True).click()
                expect(page.get_by_role("heading", name="The Register")).to_be_visible()
                expect(menu).to_have_attribute("aria-expanded", "false")
        response = page.request.get(base + "api/trpc/stamps", params={"input": '{"chartId":1}'})
        assert response.status == 401, response.status
        assert not errors, errors
        check_site_update(browser, base)
    except Exception:
        page.screenshot(path="browser-failure.png")
        raise
    finally:
        browser.close()
