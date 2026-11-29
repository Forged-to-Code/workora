from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1440,'height':900}); page.set_content((root/'Workora_Demo.html').read_text()); page.wait_for_timeout(250)
 assert page.locator('.category img').count()==12
 assert page.locator('.category img').evaluate_all('(imgs)=>imgs.every(i=>i.complete && i.naturalWidth>0)')
 page.screenshot(path=str(root/'workora_visual_home.png'))
 page.locator('.category-grid').scroll_into_view_if_needed(); page.locator('.category-grid').screenshot(path=str(root/'workora_visual_categories.png'))
 page.locator('.hero-voice').click(); assert page.locator('.command .hint').is_visible(); assert page.locator('.command textarea').evaluate('(e)=>e===document.activeElement')
 page.locator('.category').filter(has_text='Plumber').click(); page.wait_for_timeout(250); assert page.locator('.job-card').count()==3; assert all('Plumber' in x for x in page.locator('.job-card h3').all_text_contents()); assert page.locator('.job-card img').evaluate_all('(imgs)=>imgs.every(i=>i.complete && i.naturalWidth>0)')
 page.set_viewport_size({'width':390,'height':844}); page.evaluate("location.hash='/'"); page.wait_for_timeout(250); page.evaluate('window.scrollTo(0,0)'); assert not page.evaluate('document.documentElement.scrollWidth > innerWidth'); page.screenshot(path=str(root/'workora_visual_mobile.png')); print('PASS: 12 category illustrations, voice focus/help, picture-based category search, job images, mobile layout'); b.close()
