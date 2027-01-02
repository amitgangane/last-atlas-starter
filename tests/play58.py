from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport=dict(width=874,height=402),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERR',str(e)[:160],flush=True)))
 p.set_default_timeout(45000)
 p.add_init_script("""if(window.AudioContext){
 window.sp=[];const orig=AudioContext.prototype.createPanner
 AudioContext.prototype.createPanner=function(){const p=orig.call(this);window.sp.push(p);return p}
 }""")
 p.goto(sys.argv[1] if len(sys.argv)>1 else Path('dist/index.html').resolve().as_uri())
 f=p.frames[1]
 f.locator('#start:enabled').tap()
 f.locator('#replay').wait_for(state='visible')
 print('KILL',f.locator('#replay').inner_text(),flush=True)
 timer=f.locator('#time').inner_text()
 p.wait_for_timeout(700);p.screenshot(path='kill.jpg',scale='css')
 assert f.locator('#time').inner_text()==timer
 print('audio',f.evaluate('sp.slice(-5).map(p=>[p.panningModel,p.positionX.value,p.positionZ.value])'),flush=True)
 f.locator('#skipReplay').tap();p.wait_for_timeout(270)
 assert f.locator('#replay').is_hidden()
 assert f.locator('#play').is_visible()
 assert not errors
 print('Skip passed',flush=True)
 f.locator('#replay').wait_for(state='visible')
 p.wait_for_timeout(1800);p.screenshot(path='kill2.jpg',scale='css')
 p.wait_for_timeout(800)
 assert f.locator('#replay').is_hidden()
 assert not errors
 print('Auto resume passed')
