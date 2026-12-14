import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1080,'height':840})
 page.on('pageerror',lambda e:print(e,flush=True))
 page.set_default_timeout(4500)
 page.goto(Path('Signal-Grove.html').resolve().as_uri())
 page.wait_for_timeout(300)
 page.screenshot(path='./view.png')
 page.set_viewport_size({'width':390,'height':844})
 page.screenshot(path='./mobile.png')
 click=page.click
 click('#next');click('text=Test this machine');click('text=Continue journey')
 for i in range(3):
  click('text=Create companion')
  page.select_option('#graph',index=i)
  click('#create');click('#train');print(page.inner_text('#result'),flush=True)
  if i==1:page.screenshot(path='./work.png')
  click('#test');click('text=Return to grove')
  if i<2:click('#next')
 page.reload();page.wait_for_timeout(300);print(page.inner_text('#badges'))
 click('#chip');click('text=Test this machine');click('dialog [aria-label=Close]');click('#book')
 with page.expect_download() as d:click('#out')
 d.value.save_as('./roster.json')
 page.set_input_files('#file','./roster.json');page.wait_for_timeout(300);print(page.inner_text('#book'))
 b.close()
