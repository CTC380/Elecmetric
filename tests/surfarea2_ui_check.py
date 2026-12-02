from playwright.sync_api import sync_playwright
errs=[]
U='file:///home/claude/w/Elecmetric/calculators/total-lateral-curved-surface-area/index.html'
with sync_playwright() as p:
    b=p.chromium.launch()
    for vp in ({'width':1280,'height':900},{'width':390,'height':800}):
        pg=b.new_page(viewport=vp)
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(U); pg.wait_for_selector('.sa-tile')
        t=lambda s:pg.inner_text(s).replace('\n',' | ')
        print(vp['width'],t('#tl-out .sa-tiles'),'| overflowX',pg.evaluate('document.documentElement.scrollWidth>innerWidth'))
        if vp['width']==1280:
            print('sel total:',pg.inner_text('#tl-seltot'),'|',pg.inner_text('#tl-seltext'))
            pg.click('[data-preset="lateral"]'); print('lateral:',pg.inner_text('#tl-seltot'),pg.inner_text('#tl-seltext'))
            pg.click('[data-preset="bases"]'); print('bases:',pg.inner_text('#tl-seltot'))
            pg.click('[data-preset="curved"]'); pg.select_option('#tl-p-1','1'); print('curved+1 base:',pg.inner_text('#tl-seltot'),'|',pg.inner_text('#tl-seltext'))
            pg.fill('#tl-v-r','4'); pg.wait_for_timeout(300); print('after edit keeps sel:',pg.inner_text('#tl-seltext'))
            pg.click('[data-shape="sphere"]'); print('sphere:',t('#tl-out .sa-tiles')); print(pg.inner_text('#tl-out p.note')); print('lateral disabled:',pg.is_disabled('[data-preset="lateral"]'))
            pg.click('[data-shape="cube"]'); print('cube:',t('#tl-out .sa-tiles'))
            pg.click('[data-shape="cone"]'); pg.select_option('#tl-o-hmode','slant'); pg.fill('#tl-v-s','5'); pg.wait_for_timeout(300); print('cone slant:',t('#tl-out .sa-tiles'))
            pg.click('[data-shape="conical-frustum"]'); print('frustum:',t('#tl-out .sa-tiles'))
            pg.screenshot(path='/tmp/d2.png',full_page=False)
        else: pg.screenshot(path='/tmp/m2.png')
    b.close()
print('ERRORS',errs)
