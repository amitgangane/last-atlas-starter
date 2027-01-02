from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=metal'])
 for mobile in (True,False):
  p=b.new_page(viewport=dict(width=874,height=402) if mobile else dict(width=1366,height=768),device_scale_factor=3 if mobile else 1,is_mobile=mobile,has_touch=mobile)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)[:150]))
  p.on('console',lambda m:errors.append(m.text[:150]) if 'Shader Error' in m.text else None)
  p.set_default_timeout(10000)
  p.goto(sys.argv[1] if len(sys.argv)>1 else Path('dist/index.html').resolve().as_uri())
  f=p.frames[1]
  def click(t): f.get_by_role('button',name=t,exact=True).click()
  def esc(): f.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape'}))")
  f.locator('#start:enabled').click();p.wait_for_timeout(2650)
  if mobile:
   joy=f.locator('#joy')
   j=joy.bounding_box()
   p.mouse.move(j['x']+25,j['y']+30);p.mouse.down()
   assert joy.evaluate('el=>!!el.firstElementChild.style.transform')
   f.evaluate("window.dispatchEvent(new Event('blur'))")
   assert not joy.evaluate('el=>!!el.firstElementChild.style.transform')
   p.mouse.up()
  esc()
  if mobile:
   click('Customize');f.locator('#upperFire').check();esc()
   assert not f.evaluate('localStorage.atlasTouch')
   click('Display');click('Auto · Graphics');click('Sharp')
   click('Display');click('Sharp · Graphics');esc()
   assert f.evaluate('localStorage.atlasGraphics')=='Sharp'
   click('Display');click('Sharp · Graphics');click('Back')
  else:
   click('Display');esc()
  click('Controls');esc();esc()
  assert f.locator('#overlay').is_hidden()
  p.wait_for_timeout(500)
  if mobile: assert f.locator('#scale').inner_text()=='2×'
  esc();click('Exit');f.locator('#start:enabled').wait_for()
  assert not errors,errors
  print('PASS', 'phone' if mobile else 'desktop',flush=True)
  p.close()
