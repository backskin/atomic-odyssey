"""Exercise the gallery offline or against a published URL."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

def verify(src, out=None):
    offline=not src.startswith('http')
    url=Path(src).resolve().as_uri() if offline else src
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        p=browser.new_page(viewport={'width':1360,'height':820},device_scale_factor=.6)
        if offline:p.route('https://**',lambda route:route.abort())
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(12000)
        def snap(name):
            if out:p.screenshot(path=Path(out)/(name+'.png'))
        p.goto(url+'#all-postcards',wait_until='domcontentloaded')
        p.wait_for_selector('#list .postcards')
        assert p.locator('#list .postcards article').count()==21
        if offline:
            count=p.evaluate("""async()=>{
              const urls=new Set(publicSet.flatMap(c=>[...c.faces,...c.thumbs,c.task]).filter(Boolean));
              for(const url of urls){const img=new Image();img.src=url;await img.decode()}
              return urls.size
            }""")
            print(count,'collection files decoded')
        p.locator('#list img').first.evaluate('i=>i.decode()')
        snap('postcards')
        p.locator('#list .open').first.click()
        p.locator('#large').evaluate('i=>i.decode()')
        p.locator('#reverse').click()
        p.locator('#large').evaluate('i=>i.decode()')
        p.locator('#close').click()
        p.goto(url+'#all-stands')
        p.wait_for_selector('.stands .acrylic')
        assert p.locator('#list .acrylic').count()==32
        if offline:
            p.evaluate("""async()=>{for(const c of allStands())for(const url of c.faces){const i=new Image();i.src=url;await i.decode()}}""")
        p.locator('.stands img').first.evaluate('i=>i.decode()')
        p.wait_for_timeout(300)
        snap('figures')
        widths=p.evaluate("""()=>[200,201,202,240,280,350].map(v=>{
          const s=document.querySelector('#size');s.value=v;s.dispatchEvent(new Event('input'));
          return document.querySelector('.stands .acrylic').getBoundingClientRect().width
        })""")
        print('sizes',widths)
        assert len(set(widths))==6
        p.evaluate("document.getElementById('content').scrollTop=1450")
        p.wait_for_timeout(200)
        snap('tools')
        assert p.evaluate("Math.abs(document.querySelector('#tools').getBoundingClientRect().top-document.querySelector('#content').getBoundingClientRect().top)<2")
        p.goto(url+'#set3/stands-c05998a8ed')
        p.locator('#large.acrylic img').evaluate('i=>i.decode()')
        snap('deathclaw')
        p.locator('#reverse').click()
        p.locator('#large.acrylic img').evaluate('i=>i.decode()')
        p.locator('#close').click()
        assert not errors,errors
        print('OK')
        browser.close()

if __name__=='__main__':verify(*sys.argv[1:])
