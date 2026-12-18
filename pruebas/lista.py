"""Prueba de la lista de exámenes de Kylapse (botón de imágenes, caché al volver del visor, inicio con recientes, ✕, informe,
cabecera) contra un Synapse simulado (synapse_simulado.py, datos ficticios).

    pip install playwright && python -m playwright install chromium
    python pruebas/lista.py            (usa sm.js del repo; KYL_CHROME=/ruta/a/chrome para otro navegador)
"""
import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
PUERTO = 8772
B = f'http://127.0.0.1:{PUERTO}'
ok = True


def chk(cond, msg):
    global ok
    ok &= bool(cond)
    print(('OK   ' if cond else 'FALLA') + ' ' + msg)


def ctl(**kw):
    q = '&'.join(f'{k}={v}' for k, v in kw.items())
    with urllib.request.urlopen(f'{B}/control?{q}') as r:
        return json.loads(r.read())


INY = """() => { window.__KYL_APP=1; window.KylApp={ver(){return '1.0.16'},acc(){return ''},accDone(){}};
  const s=document.createElement('script'); s.src='/sm.js'; document.body.append(s) }"""
# inyecta sm.js y devuelve los ms hasta que hay n elementos que cumplen sel (como la app tras onPageFinished)
INY_MIDE = """([sel, n]) => new Promise(res => { const t0=performance.now();
  window.__KYL_APP=1; window.KylApp={ver(){return '1.0.16'},acc(){return ''},accDone(){}};
  const s=document.createElement('script'); s.src='/sm.js'; document.body.append(s);
  const f=()=>{ if(document.querySelectorAll(sel).length>=n) res(performance.now()-t0); else requestAnimationFrame(f) }; f() })"""


def nueva(br, ancho=400, alto=890, **kw):
    ctx = br.new_context(viewport={'width': ancho, 'height': alto}, device_scale_factor=2, is_mobile=True, has_touch=True, **kw)
    pg = ctx.new_page()
    pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    return pg


def inicio(pg):
    pg.goto(f'{B}/WorkflowUI/')
    pg.evaluate(INY)
    pg.wait_for_selector('#sm')


def buscar(pg, q='12.345.678-5'):
    pg.fill('#sm input', q)
    pg.click('#sm .go')
    pg.wait_for_selector('#sm .card')


def main():
    srv = subprocess.Popen([sys.executable, str(AQUI / 'synapse_simulado.py'), str(PUERTO)])
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path=os.environ.get('KYL_CHROME') or None, headless=True)

            # (a) botón de imágenes en la cabecera: un toque, sin pedir informe
            pg = nueva(br)
            inicio(pg)
            ctl(reset=1, hist='ok', delay=0, extra=0)
            buscar(pg)
            ctl(reset=1)
            n_im = pg.locator('#sm .card .hd .im').count()
            n_cards = pg.locator('#sm .card').count()
            chk(n_im == 8 and n_cards == 8, f'cada examen con imágenes tiene botón en la cabecera ({n_im} de {n_cards})')
            m = pg.evaluate("() => { const b=document.querySelector('#sm .im').getBoundingClientRect(); return [b.width,b.height] }")
            chk(m[0] >= 44 and m[1] >= 44, f'botón de imágenes de {m[0]:.0f}×{m[1]:.0f} px')
            # (b) preparar estado: filtro CT, tarjeta con informe largo abierta, lista desplazada
            pg.locator('#sm .chip', has_text='CT').click()
            pg.locator('#sm .card[data-e="1.2.840.1"] .hd').click()
            pg.wait_for_selector('#sm .card[data-e="1.2.840.1"] .rt b')
            pg.evaluate("() => { document.querySelector('#sm .list').scrollTop=260; document.querySelector('#sm .card[data-e=\"1.2.840.1\"]').__marca=1 }")
            time.sleep(0.2)
            pg.locator('#sm .card[data-e="1.2.840.7"] .im').tap()
            pg.wait_for_url('**/ImageViewer/**')
            inf = ctl()['informes']
            chk(inf == 1, f'un toque abre el visor y no se pidió ningún informe más (informes pedidos: {inf}, el de la tarjeta abierta)')
            res = pg.evaluate("() => JSON.parse(sessionStorage.getItem('kyl_res')||'null')")
            chk(res and res['last'] == '1.2.840.7' and res['open'] == '1.2.840.1' and res['mod'] == 'CT' and res['sc'] > 0 and len(res['rows']) == 8,
                f'kyl_res guardado: último={res and res["last"]}, abierta={res and res["open"]}, filtro={res and res["mod"]}, scroll={res and res["sc"]}')
            chk('HALLAZGOS' not in json.dumps(res) and set(res['rows'][0]) <= {'instanceEUID', 'studyUID', 'patientUUID', 'dataSource', 'procedureModality', 'risStudyEUID', 'procedureDescription', 'studyImageCount', 'displayTimestamp', 'reportStatusCode', 'patientFullName', 'externalPatientID'},
                'la caché no guarda texto de informes y solo los campos de la interfaz')
            sc = res['sc']
            # volver con la búsqueda demorada 2 s
            ctl(delay=2)
            b0 = ctl()['busquedas']
            pg.go_back()
            pg.wait_for_selector('text=lista de trabajo')
            ms = pg.evaluate(INY_MIDE, ['#sm .card', 1])
            ahora = pg.evaluate("""() => ({ busc: !!document.querySelector('#sm .msg'), sc: document.querySelector('#sm .list').scrollTop,
                chip: (document.querySelector('#sm .chip.on')||{}).textContent, abierta: (document.querySelector('#sm .card.open')||{dataset:{}}).dataset.e,
                ultimo: (document.querySelector('#sm .card.last')||{dataset:{}}).dataset.e, q: document.querySelector('#sm input').value,
                rt: !!document.querySelector('#sm .card.open .rt'), borde: getComputedStyle(document.querySelector('#sm .card.last')).boxShadow !== 'none' })""")
            chk(ms < 400, f'al volver del visor la lista está pintada a los {ms:.0f} ms (con la búsqueda demorada 2 s)')
            chk(not ahora['busc'], 'sin «Buscando…» al volver')
            chk(abs(ahora['sc'] - sc) <= 1 and ahora['chip'] == 'CT' and ahora['abierta'] == '1.2.840.1' and ahora['ultimo'] == '1.2.840.7' and ahora['q'] == '12.345.678-5',
                f'misma posición ({ahora["sc"]:.0f} de {sc:.0f}), filtro {ahora["chip"]}, tarjeta abierta {ahora["abierta"]}, último examen marcado {ahora["ultimo"]} (borde {ahora["borde"]})')
            pg.evaluate("() => { document.querySelector('#sm .card[data-e=\"1.2.840.1\"]').__marca=1 }")
            time.sleep(0.6)
            pg.wait_for_selector('#sm .card.open .rt b', timeout=3000)
            chk(ctl()['informes'] == 2, 'el informe de la tarjeta abierta se vuelve a pedir una vez (no se guardó el texto)')
            time.sleep(2.3)
            d = pg.evaluate("""() => ({ sc: document.querySelector('#sm .list').scrollTop, marca: !!document.querySelector('#sm .card[data-e="1.2.840.1"]').__marca })""")
            chk(ctl()['busquedas'] > b0, 'la búsqueda real corrió en segundo plano')
            chk(abs(d['sc'] - sc) <= 1 and d['marca'], 'datos iguales: la actualización no repinta ni mueve la lista')
            # datos distintos: llega un estudio nuevo mientras se estaba en el visor
            pg.locator('#sm .card[data-e="1.2.840.7"] .im').tap()
            pg.wait_for_url('**/ImageViewer/**')
            sc2 = pg.evaluate("() => JSON.parse(sessionStorage.getItem('kyl_res')).sc")
            ctl(delay=1.2, extra=1)
            pg.go_back()
            pg.wait_for_selector('text=lista de trabajo')
            ms = pg.evaluate(INY_MIDE, ['#sm .card', 1])
            pg.wait_for_selector('#sm .card.open .rt b')
            inf0 = ctl()['informes']
            pg.evaluate("() => { document.querySelector('#sm .card[data-e=\"1.2.840.1\"]').__marca=1 }")
            pg.wait_for_function("() => /\\(9\\)/.test(document.querySelector('#sm .chip').textContent)", timeout=5000)
            d = pg.evaluate("""() => ({ sc: document.querySelector('#sm .list').scrollTop, chip: document.querySelector('#sm .chip.on').textContent,
                abierta: !!document.querySelector('#sm .card[data-e="1.2.840.1"].open'), marca: !!document.querySelector('#sm .card[data-e="1.2.840.1"]').__marca })""")
            chk(abs(d['sc'] - sc2) <= 1 and d['chip'] == 'CT' and d['abierta'] and d['marca'],
                f'datos nuevos: se repinta conservando posición ({d["sc"]:.0f} de {sc2:.0f}), filtro y tarjeta abierta, sin volver a cargar su informe')
            chk(ctl()['informes'] == inf0, 'la tarjeta abierta se reutiliza sin pedir de nuevo el informe al repintar')
            chk(not pg.errs, 'sin errores de página en el flujo ' + str(pg.errs[:2]))
            pg.context.close()

            # (c) inicio con recientes; la segunda vez desde la caché
            pg = nueva(br)
            ctl(reset=1, delay=0, extra=0, hist='ok')
            pg.goto(f'{B}/WorkflowUI/')
            ms1 = pg.evaluate(INY_MIDE, ['#sm .card', 1])
            time.sleep(0.3)
            enf = pg.evaluate("() => document.activeElement===document.querySelector('#sm input')")
            tit = pg.evaluate("() => [document.querySelector('#sm .hint')!==null, document.querySelector('#sm .pt b').textContent, document.querySelectorAll('#sm .card').length]")
            chk(tit[0] and tit[1] == 'Recientes' and tit[2] >= 3, f'el inicio muestra ayuda compacta y {tit[2]} pacientes recientes')
            chk(enf, 'el buscador conserva el foco automático')
            h1 = ctl()['historial']
            pg.goto(f'{B}/WorkflowUI/')
            ms2 = pg.evaluate(INY_MIDE, ['#sm .card', 1])
            chk(ctl()['historial'] == h1 and ms2 < 400, f'segunda vez: recientes desde la caché a los {ms2:.0f} ms (primera: {ms1:.0f} ms), sin pedirlos de nuevo')
            # tocar un reciente busca
            pg.locator('#sm .card .hd').first.click()
            pg.wait_for_selector('#sm .pt b')
            chk(pg.input_value('#sm input') != '', 'tocar un reciente lanza la búsqueda de ese paciente')
            # (d) ✕
            pg.fill('#sm input', 'abc')
            vis = pg.evaluate("() => getComputedStyle(document.querySelector('#sm .clr')).display")
            pg.tap('#sm .clr')
            time.sleep(0.4)
            d = pg.evaluate("""() => ({ v: document.querySelector('#sm input').value, f: document.activeElement===document.querySelector('#sm input'),
                clr: getComputedStyle(document.querySelector('#sm .clr')).display, rec: document.querySelector('#sm .pt b')&&document.querySelector('#sm .pt b').textContent,
                rut: sessionStorage.getItem('kyl_rut'), res: sessionStorage.getItem('kyl_res'), eh: document.querySelector('#sm input').getAttribute('enterkeyhint') })""")
            chk(vis == 'flex' and d['v'] == '' and d['f'] and d['clr'] == 'none' and d['rec'] == 'Recientes' and d['rut'] is None and d['res'] is None,
                f'✕: visible con texto, borra, enfoca, oculta y vuelve a los recientes ({d})')
            chk(d['eh'] == 'search', 'enterkeyhint="search"')
            pg.context.close()
            # carga automática fallida: queda el texto de instrucciones, sin error
            pg = nueva(br)
            ctl(hist='fail')
            pg.goto(f'{B}/WorkflowUI/')
            pg.evaluate(INY)
            time.sleep(0.8)
            t = pg.evaluate("() => ({ txt: document.querySelector('#sm .list').textContent, err: !!document.querySelector('#sm .err') })")
            chk(t['txt'].startswith('Busca por RUT') and not t['err'], 'si falla la carga de recientes queda el texto de instrucciones, sin error')
            pg.context.close()
            ctl(hist='ok')

            # (e) copiar informe y (g) XSS
            pg = nueva(br)
            pg.context.grant_permissions(['clipboard-read', 'clipboard-write'], origin=B)
            inicio(pg)
            buscar(pg)
            pg.locator('#sm .card[data-e="1.2.840.5"] .hd').click()
            time.sleep(0.3)
            sin = pg.locator('#sm .card[data-e="1.2.840.5"] .btn', has_text='Copiar informe').count()
            chk(sin == 0, 'examen sin informe: no aparece «Copiar informe»')
            pg.locator('#sm .card[data-e="1.2.840.2"] .hd').click()
            pg.wait_for_selector('#sm .card[data-e="1.2.840.2"] .btn >> text=Copiar informe')
            pg.locator('#sm .card[data-e="1.2.840.2"] .btn >> text=Copiar informe').click()
            time.sleep(0.2)
            r = pg.evaluate("""async () => { const c=document.querySelector('#sm .card[data-e="1.2.840.2"]'), rt=c.querySelector('.rt');
              return { clip: await navigator.clipboard.readText(), rt: rt.textContent, negritas: [...rt.querySelectorAll('b')].map(b=>b.textContent), imp: !!rt.querySelector('.imp') } }""")
            norm = lambda x: ''.join(x.split())
            chk(norm(r['clip']) == norm(r['rt']) and 'HALLAZGOS:' in r['clip'] and 'IMPRESIÓN:' in r['clip'] and '\n' in r['clip'] and '<' not in r['clip'],
                'con informe, «Copiar informe» copia el texto completo y plano')
            chk({'ANTECEDENTES:', 'HALLAZGOS:', 'IMPRESIÓN:'} <= set(r['negritas']) and r['imp'], f'títulos de sección en negrita {r["negritas"]} y bloque de impresión resaltado')
            for e in ('3', '4'):
                pg.locator(f'#sm .card[data-e="1.2.840.{e}"] .hd').click()
            time.sleep(0.6)
            x = pg.evaluate("() => ({ x: window.__xss, imgs: document.querySelectorAll('#sm .rep img').length, txt: document.querySelector('#sm .card[data-e=\"1.2.840.3\"] .rt').textContent })")
            chk(x['x'] is None and x['imgs'] == 0, 'un informe con <img src=x onerror=…> no ejecuta nada ni crea imágenes')
            # error de «Ver imágenes» desde la cabecera: se ve en la tarjeta y el botón sigue
            pg.evaluate("() => { window.dcm=undefined }")
            pg.locator('#sm .card[data-e="1.2.840.2"] .im').click()
            time.sleep(0.2)
            n = pg.evaluate("""() => { const c=document.querySelector('#sm .card[data-e="1.2.840.2"]'); const nt=c.querySelector('.nt'); return [nt.textContent, getComputedStyle(nt).display, !!c.querySelector('.im svg')] }""")
            chk(n[0].startswith('Abre Kylapse') and n[1] != 'none' and n[2], 'el mensaje de error se ve en la tarjeta y el botón de imágenes queda intacto')
            pg.evaluate("() => { window.__SMopen({instanceEUID:'x'}) }")  # no debe lanzar
            chk(not pg.errs, 'sin errores de página en copiar/XSS ' + str(pg.errs[:2]))
            pg.context.close()

            # (f) cabecera y zonas táctiles a 360 y 400 px
            for ancho in (360, 400):
                pg = nueva(br, ancho, 800)
                inicio(pg)
                buscar(pg)
                m = pg.evaluate("""() => { const W=innerWidth, bs=[...document.querySelectorAll('#sm .hbs button')].map(b=>{const r=b.getBoundingClientRect();return [b.textContent,Math.round(r.width),Math.round(r.height),Math.round(r.right)]});
                  const top=document.querySelector('#sm .top'), ch=[...document.querySelectorAll('#sm .chip')].map(b=>b.getBoundingClientRect().height),
                  im=document.querySelector('#sm .im').getBoundingClientRect(), br=document.querySelector('#sm .brand'), go=document.querySelector('#sm .go').getBoundingClientRect();
                  return { W, bs, desborda: top.scrollWidth>top.clientWidth+1||document.documentElement.scrollWidth>W, chip: Math.min(...ch), im:[im.width,im.height,im.right], marca: br.scrollWidth>br.clientWidth+1, go: [go.height, go.right] } }""")
                chk(len(m['bs']) == 3 and all(b[2] >= 44 and b[3] <= ancho for b in m['bs']) and not m['desborda'] and not m['marca'],
                    f'{ancho} px: botones de cabecera {m["bs"]}, desborde={m["desborda"]}, marca cortada={m["marca"]}')
                chk(m['chip'] >= 40 and m['im'][0] >= 44 and m['im'][1] >= 44 and m['im'][2] <= ancho and m['go'][1] <= ancho, f'{ancho} px: chips de {m["chip"]:.0f} px, botón de imágenes {m["im"][0]:.0f}×{m["im"][1]:.0f}, «Buscar» dentro de pantalla')
                pg.context.close()
            br.close()
    finally:
        srv.terminate()
    print('RESULTADO:', 'TODO OK' if ok else 'HAY FALLAS')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
