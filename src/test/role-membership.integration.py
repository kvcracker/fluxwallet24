"""Live security regression requiring a temporary ordinary test-user session.
ROLE_TEST_ADMIN_ID must name an existing administrator. No data is changed.
"""
import asyncio
import os
from urllib.parse import urlsplit, parse_qs
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main():
    admin_id = os.environ['ROLE_TEST_ADMIN_ID']
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width':1280,'height':1800})
        page = await context.new_page()
        page.on('pageerror', lambda e: print('PAGEERROR:', e))
        try:
            async with page.expect_response(lambda r: '/rest/v1/user_roles?' in r.url) as pending:
                await page.goto('http://localhost:8080/dashboard', wait_until='domcontentloaded')
            response = await pending.value
            await expect(page.get_by_role('link', name='Deposit', exact=True)).to_be_visible()
            url = urlsplit(response.url)
            own_id = parse_qs(url.query)['user_id'][0].removeprefix('eq.')
            headers = await response.request.all_headers()
            api_headers = {key:headers[key] for key in ['authorization','apikey']}
            endpoint = f'{url.scheme}://{url.netloc}/rest/v1/rpc/has_role'
            async def check(target, role, expected):
                result = await context.request.post(endpoint, headers=api_headers, data={'_user_id':target,'_role':role})
                assert result.ok, 'Role check request failed'
                assert await result.json() is expected, 'Unexpected role access'
            await check(own_id, 'user', True)
            print('PASS: ordinary users can verify their own role')
            await check(own_id, 'admin', False)
            print('PASS: ordinary users do not gain administrator rights')
            await check(admin_id, 'admin', False)
            print('PASS: ordinary users cannot probe a known administrator')
            denied = await context.request.post(endpoint, headers={'apikey':headers['apikey']}, data={'_user_id':admin_id,'_role':'admin'})
            assert denied.status in [401,403]
            print('PASS: anonymous role checks are denied')
        except Exception:
            print(await page.locator('body').aria_snapshot())
            raise
        await browser.close()
asyncio.run(main())
