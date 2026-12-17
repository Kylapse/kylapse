"""Pruebas de avisos, borde derecho con ROI y precarga, contra el visor simulado (visor_simulado.py).

    python pruebas/mejoras.py                     (sm.js del repo)
    KYL_SM=/ruta/a/otro/sm.js python pruebas/mejoras.py   (para comparar con otra versión)
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
PUERTO = 8768
B = f'http://127.0.0.1:{PUERTO}'
SEL = 'button,input[type=button],a.btn,.btn'
ok = True


def chk(cond, msg):
    global ok
    ok &= bool(cond)
    print(('OK   ' if cond else 'FALLA') + ' ' + msg)


def cargar_sm(pg):
    pg.evaluate("() => { window.__KYL_APP=1; const s=document.createElement('script'); s.src='/sm.js'; document.body.append(s) }")
    pg.wait_for_function('() => !!document.getElementById("smv")', timeout=15000)


def panel_tiempos(pg):
    eje = pg.get_by_text('Eje ▾')
    for _ in range(5):
        eje.click()
        time.sleep(0.12)
    txt = pg.evaluate("() => document.getElementById('smvser').innerText")
    pg.get_by_text('Cerrar', exact=True).last.click()
    return txt


def deslizar_borde(pg):
    """Un dedo en el 5 % derecho de la imagen, bajando 60 px."""
    pg.evaluate("""async () => {
      const tv=document.querySelector('.TileView_IV'),r=tv.getBoundingClientRect(),x=innerWidth*0.95,y=r.top+r.height/2;
      const el=document.elementFromPoint(x,y);const T=(yy)=>new Touch({identifier:1,target:el,clientX:x,clientY:yy,pageX:x,pageY:yy});
      const ev=(ty,yy,lista)=>el.dispatchEvent(new TouchEvent(ty,{bubbles:true,cancelable:true,touches:lista?[T(yy)]:[],targetTouches:lista?[T(yy)]:[],changedTouches:[T(yy)]}));
      ev('touchstart',y,true);for(let i=1;i<=6;i++){await new Promise(r=>setTimeout(r,30));ev('touchmove',y+i*10,true)}ev('touchend',y+60,false);
      await new Promise(r=>setTimeout(r,200))}""")


def main():
    raiz = Path(tempfile.mkdtemp(prefix='kyl_'))
    shutil.copy(AQUI / 'visor_simulado.py', raiz / 'visor_simulado.py')
    shutil.copy(Path(os.environ.get('KYL_SM') or AQUI.parent / 'sm.js'), raiz / 'sm.js')
    srv = subprocess.Popen([sys.executable, '-c', f'''
import sys;sys.path.insert(0,{str(raiz)!r});import visor_simulado as v;from pathlib import Path
v.REPO=v.HERE=Path({str(raiz)!r});import socketserver;socketserver.TCPServer.allow_reuse_address=True
s=socketserver.ThreadingTCPServer(("127.0.0.1",{PUERTO}),v.H);s.serve_forever()'''])
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path=os.environ.get('KYL_CHROME') or None, headless=True)

            # --- avisos ---
            ctx = br.new_context(viewport={'width': 420, 'height': 860}, has_touch=True)
            ctx.add_init_script(f"""(()=>{{window.__qsa=0;const q=Document.prototype.querySelectorAll;
              Document.prototype.querySelectorAll=function(s){{if(s==={SEL!r})window.__qsa++;return q.apply(this,arguments)}}}})()""")
            pg = ctx.new_page()
            pg.request.get(f'{B}/control?picker=shown')
            pg.goto(f'{B}/ImageViewer/layout')
            cargar_sm(pg)
            time.sleep(14)  # que termine el arranque
            pg.evaluate("() => window.__aviso(['Aceptar'])")
            time.sleep(1.0)
            chk('clic Aceptar' in pg.evaluate('() => LOG'), 'aviso con solo «Aceptar» se cierra en menos de 1 s')
            pg.evaluate("() => window.__aviso(['Aceptar','Cancelar'])")
            time.sleep(1.5)
            chk(not any(x.startswith('clic') and 'Cancelar' not in x and x != 'clic Aceptar' for x in pg.evaluate('() => LOG'))
                and pg.evaluate("() => LOG.filter(x=>x.startsWith('clic')).length") == 1, 'aviso con «Cancelar» no se toca')
            pg.evaluate("() => document.querySelectorAll('.modal').forEach(m=>m.remove())")
            pg.evaluate("() => { window.__m=window.__aviso(['Cerrar'],true); setTimeout(()=>{__m.className='modal in';__m.style.display='block'},300) }")
            time.sleep(1.2)
            chk('clic Cerrar' in pg.evaluate('() => LOG'), 'aviso que aparece cambiando clase y estilo se cierra')
            # costo mientras el visor cambia mucho la página (como al pasar cortes)
            n0 = pg.evaluate('() => window.__qsa')
            pg.evaluate("""() => { const d=document.createElement('div');document.body.append(d);const hs=[];for(let i=0;i<60;i++){const s=document.createElement('span');d.append(s);hs.push(s)}
              let k=0;window.__churn=setInterval(()=>{k++;hs.forEach((s,i)=>{s.style.left=(k+i)+'px';s.textContent=k})},16) }""")
            time.sleep(6)
            pg.evaluate('() => clearInterval(window.__churn)')
            n = pg.evaluate('() => window.__qsa') - n0
            chk(n <= 4, f'recorridos de todos los botones en 6 s con la página cambiando: {n} (antes eran 10)')

            # --- borde derecho con ROI ---
            pg.evaluate("() => { window.__mouse=0; window.__flecha=0 }")
            pg.get_by_text('Medir ▾').click()
            pg.get_by_text('ROI', exact=True).click()
            deslizar_borde(pg)
            m1, f1 = pg.evaluate('() => [window.__mouse, window.__flecha]')
            chk(m1 > 0 and f1 == 0, f'con ROI encendida, el borde derecho dibuja (mousedown={m1}, cortes={f1})')
            pg.get_by_text('ROI ●').click()
            pg.get_by_text('Apagar', exact=True).click()
            pg.evaluate("() => { window.__mouse=0; window.__flecha=0 }")
            deslizar_borde(pg)
            m2, f2 = pg.evaluate('() => [window.__mouse, window.__flecha]')
            chk(f2 > 0 and m2 == 0, f'sin herramienta, el borde derecho cambia de corte (cortes={f2})')
            ctx.close()

            # --- precarga con un teléfono de 2 GB (tope 60 MB) ---
            ctx = br.new_context(viewport={'width': 420, 'height': 860})
            ctx.add_init_script("Object.defineProperty(Navigator.prototype,'deviceMemory',{get:()=>2})")
            pg = ctx.new_page()
            pg.goto(f'{B}/ImageViewer/precarga?n=400')  # 400 cortes de 300 KB = 117 MB
            cargar_sm(pg)

            def linea():
                return next((l for l in panel_tiempos(pg).splitlines() if l.startswith('precarga:') and ' MB' in l), '')

            l1 = ''
            for _ in range(40):
                time.sleep(1.5)
                l1 = linea()
                if re.search(r' en \d+ ms', l1):
                    break
            mb = re.search(r'· (\d+) de (\d+) MB', l1)
            chk(mb and int(mb.group(2)) == 60 and int(mb.group(1)) <= 61 and 'memoria' in l1,
                f'serie de 117 MB con tope 60: para al llenarse → {l1}')
            pg.evaluate('() => window.__serie(2, 100)')  # otra serie (30 MB): los pedidos anteriores ya pasan de 250
            l2 = ''
            for _ in range(40):
                time.sleep(1.5)
                l2 = linea()
                if re.search(r'precarga: \d+/100 cortes en \d+ ms', l2):
                    break
            mb2 = re.search(r'precarga: (\d+)/100 cortes en \d+ ms · (\d+) de 60 MB', l2)
            chk(mb2 and int(mb2.group(1)) == 100 and int(mb2.group(2)) <= 60,
                f'segunda serie entera, sacando cortes de la primera → {l2}')
            ctx.close()

            # --- al cambiar de serie a mitad de la precarga, la nueva parte enseguida (no espera a que termine la anterior) ---
            ctx = br.new_context(viewport={'width': 420, 'height': 860})
            ctx.add_init_script("Object.defineProperty(Navigator.prototype,'deviceMemory',{get:()=>8})")
            pg = ctx.new_page()
            pg.request.get(f'{B}/control?lento=40')
            pg.goto(f'{B}/ImageViewer/precarga?n=400')
            cargar_sm(pg)
            for _ in range(60):
                time.sleep(1)
                m = re.search(r'precarga: (\d+)/400', linea())
                if m and int(m.group(1)) >= 20:
                    break
            t0 = time.time()
            pg.evaluate('() => window.__serie(3, 100)')
            l3 = ''
            for _ in range(30):
                time.sleep(0.5)
                l3 = linea()
                if re.search(r'precarga: 100/100 cortes en \d+ ms', l3):
                    break
            seg = time.time() - t0
            chk(re.search(r'precarga: 100/100 cortes en \d+ ms', l3) and seg < 5,
                f'cambio de serie a mitad de la precarga: la nueva queda en {seg:.1f} s → {l3}')
            pg.request.get(f'{B}/control?lento=0')
            ctx.close()
            br.close()
    finally:
        srv.terminate()
    print('RESULTADO:', 'TODO OK' if ok else 'HAY FALLAS')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
