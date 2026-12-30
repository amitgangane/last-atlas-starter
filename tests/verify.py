from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--use-gl=angle','--use-angle=metal'])
 p=b.new_page(viewport=dict(width=874,height=402),device_scale_factor=3,is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:print('ERR',str(e)[:150],flush=True))
 p.set_default_timeout(12000)
 import sys
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'file://'+os.path.abspath('dist/index.html'))
 f=p.frames[1]
 f.locator('#start:enabled').wait_for()
 f.locator('#start').tap()
 p.wait_for_timeout(2450)
 cdp=p.context.new_cdp_session(p)
 def touch(kind,pts):cdp.send("Input.dispatchTouchEvent",dict(type=kind,touchPoints=[dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(pts)]))
 def at(id):
  d=f.locator('#'+id).bounding_box();return (d['x']+d['width']/2,d['y']+d['height']/2)
 def ammo():return int(f.locator('#ammo').inner_text().split('/')[0])
 def snap(name):
  p.wait_for_timeout(220)
  p.screenshot(path=name+'.jpg',scale='css',quality=94)
  print(name,f.locator('#ammo').inner_text(),flush=True)
 p.evaluate("document.querySelector('#insets').style.padding='0 62px 21px';window.dispatchEvent(new Event('resize'))")
 assert not f.locator('#trigger').is_visible()
 n=ammo();f.locator('#fire').tap();p.wait_for_timeout(180);assert ammo()<n
 snap('default')
 def click(name): f.get_by_role('button',name=name,exact=True).tap()
 f.locator('#pause').tap();click('Customize')
 f.locator('#upperFire').check();f.locator('#swipeSpeed').select_option('125')
 snap('custom')
 click('Save');click('Resume')
 p.reload();f=p.frames[1];f.locator('#start:enabled').tap();p.wait_for_timeout(2450)
 assert f.locator('#trigger').is_visible()
 assert f.evaluate('JSON.parse(localStorage.atlasTouch).speed')==125
 j=at('joy');t=at('trigger');a=(588,160)
 n=ammo()
 touch('touchStart',[j]);touch('touchStart',[j,a])
 j=(j[0],j[1]-25);a=(526,158)
 touch('touchMove',[j,a]);snap('aim')
 assert ammo()==n
 touch('touchStart',[j,a,t]);touch('touchMove',[j,(477,155),t])
 snap('three')
 assert ammo()<n
 touch('touchEnd',[])
 p.wait_for_timeout(150)
 n=ammo();p.wait_for_timeout(250);assert ammo()==n
 f.locator('#trigger').tap();p.wait_for_timeout(130);assert ammo()==n-1
 p.set_viewport_size(dict(width=402,height=874))
 p.evaluate("document.querySelector('#insets').style.padding='62px 0 34px';window.dispatchEvent(new Event('resize'))")
 snap('portrait')
 p.set_viewport_size(dict(width=667,height=375))
 p.evaluate("document.querySelector('#insets').style.padding='0px';window.dispatchEvent(new Event('resize'))")
 snap('compact')
 f.locator('#viewBtn').tap();p.wait_for_timeout(400)
 f.locator('#trigger').tap();snap('overhead')

 f.locator('#pause').tap();click('Customize');click('Reset');click('Resume')
 assert not f.locator('#trigger').is_visible()
 print('Touch checks passed')
