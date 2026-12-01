"""Exercise a deploy while a signed-in reader is typing on the Desk."""
import base64
import json
import time
from urllib.parse import urlsplit

from playwright.sync_api import expect


def check_site_update(browser, base):
    origin = urlsplit(base)
    origin = origin.scheme + "://" + origin.netloc
    route = base + "desk?chart=7#book"
    version = "aaaaaaaaaaaaaaaaaaaa"
    account = "00000000-0000-4000-a000-000000000007"
    expiry = int(time.time()) + 3600
    claims = {"sub": account, "role": "authenticated", "exp": expiry}
    encoded = base64.urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip("=")
    token = "eyJhbGciOiJIUzI1NiJ9." + encoded + ".fixture"
    session = {"access_token": token, "refresh_token": "test", "expires_at": expiry,
               "token_type": "bearer", "user": {"id": account, "email": "reader@example.test"}}
    key = "sb-lkzcybzhjjxdqetwwdrx-auth-token"
    context = browser.new_context(viewport={"width": 390, "height": 844}, storage_state={
        "cookies": [], "origins": [{"origin": origin, "localStorage": [{"name": key, "value": json.dumps(session)}]}]
    })
    try:
        page = context.new_page()
        seen = []
        def account_api(request):
            seen.append((request.request.url, request.request.headers.get("authorization")))
            request.fulfill(json=[])

        page.route("https://**", lambda request: request.abort())
        page.route("https://*.supabase.co/**", account_api)
        released = page.request.get(base + "release.json").json()["version"]
        page.route("**/bazi/release.json", lambda request: request.fulfill(json={"version": version}))
        def document(request):
            response = request.fetch()
            request.fulfill(response=response, body=response.text().replace(
                f'data-release="{released}"', f'data-release="{version}"'))
        page.route(route.split("#")[0], document)
        page.goto(route)
        name = page.get_by_placeholder("My own chart")
        name.fill("Unfinished chart")
        notice = page.get_by_role("complementary", name="Site update")
        expect(notice).to_have_count(0)
        version = "bbbbbbbbbbbbbbbbbbbb"
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(notice.get_by_role("status")).to_contain_text("A site update is ready")
        expect(name).to_be_focused()
        expect(name).to_have_value("Unfinished chart")
        for button in notice.get_by_role("button").all():
            box = button.bounding_box()
            assert box["width"] >= 44 and box["height"] >= 44 and box["x"] + box["width"] <= 390
        notice.get_by_role("button", name="Later").click()
        with page.expect_response("**/bazi/release.json"):
            page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(notice).to_have_count(0)
        expect(name).to_have_value("Unfinished chart")
        version = released
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(notice).to_be_visible()
        seen.clear()
        with page.expect_navigation():
            notice.get_by_role("button", name="Refresh").click()
        expect(page).to_have_url(route)
        expect(name).to_be_visible()
        expect(notice).to_have_count(0)
        page.wait_for_function("performance.getEntriesByType('resource').some(e => e.name.includes('/rest/v1/bazi_charts'))")
        assert any("/rest/v1/bazi_charts" in url and auth == "Bearer " + token for url, auth in seen)
        assert json.loads(page.evaluate("key => localStorage.getItem(key)", key))["user"]["id"] == account
        assert not any("/logout" in url for url, _ in seen)
    finally:
        context.close()
