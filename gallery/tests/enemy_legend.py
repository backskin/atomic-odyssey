"""Run after npm run build. Real image, mobile layout, reverse, navigation and comments."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, re, subprocess
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, *args):
        try:
            super().copyfile(*args)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


def resource(route):
    url = route.request.url
    if url.startswith('http://127.0.0.1:'):
        route.continue_()
        return
    match = re.fullmatch(r'https://raw\.githubusercontent\.com/backskin/atomic-odyssey/([a-f0-9]{40})/(set19/[a-zA-Z0-9-]+\.webp)', url)
    if not match:
        route.abort()
        return
    spec = ':'.join(match.groups())
    blob = subprocess.check_output(['git', 'cat-file', 'blob', spec], cwd=ROOT)
    route.fulfill(body=blob, content_type='image/webp')


def verify_catalog(p):
    gallery = ROOT / 'gallery'
    decks = json.loads((gallery / 'ready.json').read_bytes())
    files = ['mojave', 'hollywood'] + ['set'+str(d['m']) for d in decks
                                      if type(d.get('m')) is int and d['m'] != 18]
    keys = [c['id'] for name in files for c in json.loads((gallery / (name+'.json')).read_bytes())['cards']
            if c['cat'] == 'enemies']
    assert len(set(keys)) == len(keys) and 'vo-52-cut' in keys
    missing = p.evaluate("""async keys => {
        const icons = new Set(), failures = []
        for (const id of keys) {
            const entries=window.EnemyLegend.get(id)
            if (!entries?.length || entries.some(e=>!e.icon || !e.title || !e.text))
                failures.push(id)
            for (const item of entries || []) icons.add(item.icon)
        }
        await Promise.all([...icons].map(src=>{const img=new Image();img.src=src;return img.decode()}))
        return failures
    }""", keys)
    assert not missing, missing
    print('Verified', len(keys), 'enemy profiles')


def check(p, url, width, height):
    p.set_viewport_size(dict(width=width, height=height))
    p.goto(url + 'set19-enemies/vo-52-cut')
    legend = p.locator('#viewer[open] .enemyLegend')
    legend.wait_for(state='visible')
    if width == 1280:
        verify_catalog(p)
    assert legend.locator('summary').inner_text() == 'Значки на жетоне'
    p.locator('#large').evaluate('el=>el.decode()')
    assert 'Болотник' in p.locator('#title').inner_text()
    items = legend.locator('dl > div')
    names = items.locator('dt').all_text_contents()
    assert items.count() >= 4 and len(names) == len(set(names)), names
    assert set(['type','level','hits']).issubset(items.evaluate_all('els=>els.map(x=>x.dataset.kind)')), names
    legend.evaluate('el=>Promise.all([...el.querySelectorAll("img")].map(e=>e.decode()))')
    assert p.evaluate("""() => {
        const stage=document.querySelector('#stage').getBoundingClientRect()
        const links=document.querySelector('#links')
        const key=links.getBoundingClientRect()
        const panel=document.querySelector('#viewer')
        return stage.height>90 && stage.width>150 && key.height>40 &&
            (key.top>=stage.bottom-1 || key.left>=stage.right-1) &&
            links.scrollWidth <= links.clientWidth+1 &&
            panel.scrollWidth<=innerWidth+1 && panel.scrollHeight<=innerHeight+1
    }"""), (width, height)
    legend.locator('summary').click()
    assert not items.first.is_visible()
    legend.locator('summary').click()
    p.click('#reverse')
    assert items.count() == 1 and items.first.get_attribute('data-kind') == 'type'
    p.click('#reverse')
    assert items.locator('dt').all_text_contents() == names
    p.click('#next')
    assert 'Болотник' not in p.locator('#title').inner_text()
    assert items.count() > 1
    p.click('#prev')
    assert items.locator('dt').all_text_contents() == names
    if width == 1280:
        p.evaluate('()=>{window.presentLegend=window.EnemyLegend; delete window.EnemyLegend}')
        p.click('#next')
        assert not legend.count() and p.locator('#viewer[open] #large').is_visible()
        p.evaluate('()=>{window.EnemyLegend=window.presentLegend; delete window.presentLegend}')
        p.click('#prev')
        assert items.locator('dt').all_text_contents() == names
    p.click('#discuss')
    assert p.locator('#feedback').is_visible()
    assert p.locator('#stage').bounding_box()['height'] > 45
    p.click('#hideDiscussion')
    p.click('#close')
    p.goto(url + 'mojave/NV01')
    p.locator('#viewer[open] #title').filter(has_text='NV01').wait_for(state='visible')
    assert p.locator('.enemyLegend').count() == 0
    p.click('#close')
    print(width, height, names)


def main():
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch()
                p = browser.new_page()
                errors = []
                p.set_default_timeout(4500)
                p.on('pageerror', lambda exc: errors.append(str(exc)))
                p.route('**/*', resource)
                for size in [(1280, 900),(390,844),(320,568),(844,390)]:
                    check(p, f'http://127.0.0.1:{server.server_port}/gallery/#', *size)
                browser.close()
                assert not errors, errors
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
