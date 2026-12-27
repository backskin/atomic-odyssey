"""Run against the local HTML file or a deployed gallery URL with Chrome."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def verify(path):
    url = path if path.startswith('http') else Path(path).resolve().as_uri()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        page = browser.new_page(viewport={'width':1360,'height':850})
        page.set_default_timeout(12000)
        page.goto(url+'#set7-backs',wait_until='domcontentloaded')
        def show(title):
            image = page.locator('#list img[alt="'+title+'"]').first
            image.scroll_into_view_if_needed()
            image.evaluate('im=>im.decode()')
            return image
        def rounded(image):
            assert image.evaluate("""im=>{
              const s=getComputedStyle(im.parentElement);
              return s.overflow==='hidden' && parseFloat(s.borderRadius)>0
            }""")
        def drag():
            card = page.locator('#large')
            r=card.bounding_box()
            x,y=r['x']+r['width']/2,r['y']+r['height']/2
            page.mouse.click(x,y)
            assert card.is_visible()
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+80,y+10,steps=6)
            page.mouse.up()
            assert card.is_visible() and abs(card.bounding_box()['x']-r['x']-80)<2
            page.locator('#close').click()
        for title in ['Уникальные активы','Сила','Восприятие','Выносливость','Харизма','Интеллект','Ловкость','Удача']:
            image=show(title)
            rounded(image)
            image.click()
            large=page.locator('#large img')
            large.evaluate('im=>im.decode()')
            rounded(large)
            for im in [image,large]:
                scale=im.evaluate('im=>im.offsetWidth/im.parentElement.offsetWidth')
                assert abs(scale-(3316/2666 if title=='Уникальные активы' else 1))<.01
            drag()
        page.goto(url+'#set1-tokens')
        token=show('Заражён / Вакцинирован')
        rounded(token)
        token.click()
        page.locator('#reverse').click()
        page.wait_for_selector('#large img[src*="vaccinated"]')
        assert page.locator('#large').evaluate('e=>getComputedStyle(e).borderRadius')=='50%'
        page.wait_for_timeout(350)
        drag()
        page.goto(url+'#set1-sheets')
        sheet=page.locator('#list .sheets img').first
        assert sheet.evaluate('im=>getComputedStyle(im).borderRadius')=='0px'
        page.goto(url+'#set4-items')
        car=show('ВИШНЕВАЯ БОМБА')
        car.click()
        page.locator('#large img').evaluate('im=>im.decode()')
        rounded(page.locator('#large img'))
        stage=page.locator('#stage').bounding_box()
        page.mouse.click(stage['x']+8,stage['y']+stage['height']/2)
        page.locator('#viewer').wait_for(state='hidden')
        page.goto(url+'#set1-items')
        page.wait_for_function("location.hash==='#set1-items' && document.querySelector('#trail').textContent.includes('Вторжение')")
        assert not page.locator('#list img[alt="ВИШНЕВАЯ БОМБА"]').count()
        browser.close()
        print('Gallery checks passed')

if __name__=='__main__':
    verify(sys.argv[1])
