"""Run from the repository root with Python Playwright and Chromium."""
import http.server, threading, sys
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def copyfile(self,*args):
  try:super().copyfile(*args)
  except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError): pass

def navigation(p,url):
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack[:200]))
 p.set_default_timeout(12000)
 p.route('**/*',lambda r:r.fulfill(body='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"/>',content_type="image/svg+xml") if r.request.resource_type=='image' else r.continue_())
 p.goto(url,wait_until='domcontentloaded')
 p.wait_for_selector('#landing a')
 table=p.locator('#landing .composition')
 for mode in ('По группам','По разделам'):
  table.get_by_role('button',name=mode).click()
  values=table.locator('tbody tr').evaluate_all("rows=>rows.map(r=>Array.from(r.cells).slice(1).map(c=>Number(c.textContent)||0))")
  assert len(values)>=3 and all(row[0]==sum(row[1:]) for row in values)
  assert all(a+b==c for a,b,c in zip(*values[:3]))
  if mode=='По группам':
   toggle=table.locator('.ct-expand')
   toggle.click()
   assert 'Красная угроза' in table.locator('.ct-detail').first.inner_text()
   assert table.locator('tbody tr').evaluate_all("rows=>rows.every(r=>Array.from(r.cells).slice(5).reduce((n,c)=>n+(Number(c.textContent)||0),0)===(Number(r.cells[4].textContent)||0))")
   toggle.click()
 links=p.locator('#landing section a').evaluate_all("aa=>aa.map(a=>a.hash)")
 doc=p.evaluate('()=>{window.marker=Math.random();return marker}')
 def visit(h):
  p.evaluate('h=>location.hash=h',h)
  p.wait_for_function("h=>location.hash===h&&document.body.getAttribute('aria-busy')==='false'&&document.querySelector('#sidebar a[aria-current]')?.hash===h",arg=h)
  assert p.evaluate('marker')==doc
  assert p.locator('.routeError:visible').count()==0
 for h in links:
  visit(h)
  assert p.locator('#list article').count(),h
  if not h.startswith('#all-') and h not in ('#mojave','#all','#set1','#set3','#set4','#set5'):
   p.locator('#list .composition summary').click()
   p.wait_for_selector('#list .composition tbody tr')
  print(h,p.locator('#list article').count(),flush=True)
  p.locator('#list .open').first.click()
  p.wait_for_selector('#viewer[open] #stage .art')
  p.locator('#close').click()
 for w in [1280,390]:
  p.set_viewport_size(dict(width=w,height=820))
  for h in ('#mojave','#all','#set1','#set3','#set4','#set5'):
   visit(h)
   p.wait_for_selector('#list .sheets article')
   for k in p.locator('#tabs .step').evaluate_all("aa=>aa.map(a=>a.dataset.step)").copy()[1:]:
    p.locator('[data-step="'+k+'"]').click()
    p.wait_for_selector('[data-step="'+k+'"].selected')
    if k=='components':p.wait_for_selector('#list .composition summary')
    if k=='quest':p.wait_for_selector('.qbar select')
    else:p.wait_for_selector('#list article')
   assert not p.locator('#list .sheets,#list .postcards').count()
   assert p.locator('#flip').count()==1
  print('steps',w,flush=True)
 assert not errors,errors[:5]
 print('PASS',len(links))

def open_tab(p,url):
 # A deployment may remove every hashed script after the first page opened.
 deleted=[]
 def intercept(r):
  deleted.append(r.request.url)
  r.fulfill(status=404,body='removed by deployment')
 p.goto(url+'#mojave',wait_until='domcontentloaded')
 p.wait_for_selector('#list .sheets')
 marker=p.evaluate('()=>{window.marker=Math.random();return marker}')
 p.route('**/dist/**',intercept)
 p.locator('#radioHome').click()
 p.wait_for_selector('#list article[data-key=a1], .routeError:visible')
 p.wait_for_function("document.body.getAttribute('aria-busy')==='false' && location.hash==='#radio'")
 assert not deleted and not p.locator('.routeError:visible').count(),deleted
 assert p.locator('#list article').count()==25
 p.evaluate("location.hash='radio-odds'")
 p.wait_for_selector('#odds tr')
 p.evaluate("location.hash='mojave-quest/NV06'")
 p.wait_for_selector('.qbar select')
 assert not deleted and p.evaluate('marker')==marker
 print('PASS open tab after deployment',flush=True)

def race(p,url):
 errors=[];hold=[];calls=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def intercept(r):
  name=r.request.url.split('?')[0].split('/')[-1]
  calls.append(name)
  if name=='mojave.json' and calls.count(name)==1:hold.append(r)
  elif name=='set3.json' and calls.count(name)==1:r.fulfill(status=503,body="temporary error")
  else:r.continue_()
 p.route('**/*.json*',intercept)
 p.goto(url,wait_until='domcontentloaded')
 p.wait_for_selector('#landing a')
 assert not calls,calls
 p.locator('#landing a[href="#mojave"]').click()
 p.wait_for_selector('html.switching',state='attached')
 assert hold and p.locator('#sidebar').is_visible()
 p.locator('#home').click()
 p.wait_for_selector('#list .sheets')
 hold.pop().continue_()
 p.wait_for_timeout(400)
 assert 'Голливуд' in p.inner_text('#trail')
 p.locator('#setHome3').click()
 p.wait_for_selector('.routeError')
 p.locator('.routeError button').click()
 p.wait_for_selector('#tabs a[href="#set3-sheets"]')
 p.locator('#nvHome').click()
 p.locator('[href="#mojave-components"]').click()
 p.wait_for_selector('#tabs .selected[href="#mojave-components"]')
 p.locator('#search').fill('NV06')
 p.wait_for_timeout(400)
 print(p.url,p.locator('#list article').evaluate_all("aa=>aa.slice(0,4).map(a=>a.dataset.key)"),flush=True)
 p.wait_for_function('()=>document.querySelector("#list article")?.dataset.key==="NV06"')
 p.locator('#list .open').first.click()
 p.wait_for_function('()=>document.querySelector("#stage img")?.naturalWidth>0')
 print(p.url,p.inner_text('#title'),flush=True)
 assert calls.count('mojave.json')==1 and calls.count('set3.json')==2
 assert not errors,errors
 print('PASS race, retry, search',calls)

def scenarios(p,url):
 p.set_default_timeout(30000)
 p.set_viewport_size(dict(width=1320,height=850))
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack[:200]))
 if '--live' not in sys.argv:p.route('**/stands/*',lambda r:r.fulfill(response=r.fetch(url='https://backskin.github.io/atomic-odyssey/stands/'+r.request.url.split('/stands/')[-1])))
 p.goto(url+'#mojave-quest/NV06',wait_until='domcontentloaded')
 for prefix in ['mojave-','','set1-','set3-','set4-','set5-']:
  h='#'+prefix+'quest'+('/NV06' if prefix=='mojave-' else '')
  p.evaluate("h=>location.hash=h",h)
  p.wait_for_selector('#tabs .selected[href="#'+prefix+'quest"]')
  p.wait_for_function("document.querySelector('.qpic img')?.naturalWidth>0")
  print(prefix,p.locator('.qbar select option').count(),p.locator('.qbar select').input_value(),flush=True)
  p.locator('.qpic button').first.click()
  p.wait_for_function("document.querySelector('#stage img')?.naturalWidth>0")
  p.locator('#reverse').click()
  p.wait_for_function("document.querySelector('#stage img')?.naturalWidth>0")
  p.locator('#close').click()
  p.wait_for_selector('.qgrid .qworld svg path.qroute',state='attached')
  assert p.locator('.qgrid .qnode[aria-current=true]').count()==1
  assert p.locator('.qgrid .qworld .qhint').count()==0
  p.locator('.qlegend button',has_text='Вся ветка').click()
  assert p.locator('.qpan').evaluate('el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1')
  selected=p.locator('.qbar select').input_value()
  if prefix=='mojave-':
   assert p.locator('.qworld path.qroute[opacity="0.16"]').count()>0
   assert p.locator('.qworld path.qroute[opacity="1"]').count()>0
   assert p.locator('.qgrid .qnode').count()==30

  p.locator('.qgrid .qnode[aria-current=false]').first.click()
  assert p.locator('.qbar select').input_value()!=selected
  if p.locator('.qmodes button').last.is_visible():
   p.locator('.qmodes button').last.click()
   p.wait_for_selector('.qgrid .qworld svg')
   p.locator('.qmodes button').first.click()
  p.locator('.qwide').first.click()
  p.wait_for_selector('.qfull .qnode')
  p.keyboard.press('Escape')
  p.wait_for_selector('.qgrid > .qmap')
 p.evaluate("location.hash='mojave/section/stands'")
 p.wait_for_selector('[data-section="stands"]')
 p.wait_for_function("document.querySelector('[data-section=stands] img')?.naturalWidth>0")
 assert p.locator('#toc').input_value()=='stands'
 p.evaluate("location.hash='radio-odds'")
 p.wait_for_selector('#odds tr')
 p.evaluate("location.hash='set1-rules'")
 p.wait_for_selector('#tabs [href="#set1-sheets"].selected')
 assert not p.locator('#tabs [href$="-rules"]').count()
 print('PASS',errors,flush=True)
 assert not errors
 p.unroute_all(behavior="wait")

if __name__=="__main__":
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  url="https://backskin.github.io/atomic-odyssey/gallery/" if '--live' in sys.argv else f'http://127.0.0.1:{server.server_port}/gallery/'
  b=pw.chromium.launch()
  for check in [open_tab,race,scenarios,navigation]:
   page=b.new_page(viewport=dict(width=1340,height=900))
   check(page,url)
   page.close()
  b.close()
  server.shutdown()
