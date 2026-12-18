"""Pruebas de la barra de herramientas del visor: orientación, fila de Ventana, serie marcada, indicador de corte,
«Ocultar» y panel de tiempos, contra el visor simulado (visor_simulado.py, puerto 8771).

    python3 -I pruebas/barra.py           (usa sm.js del repo; KYL_CHROME=/ruta/a/chrome para otro navegador)
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
PUERTO = 8771
B = f'http://127.0.0.1:{PUERTO}'


def ctx_ct(mod='CT'):
    return {'t': 0, 'kv': {'currentStudyData': json.dumps({'modality': mod}),
                           'currentStudyUuid': json.dumps({'studyInstanceId': '1.2.3'}), 'currentStudyUid': '9'}}


ok = True


def chk(cond, msg):
    global ok
    ok &= bool(cond)
    print(('OK   ' if cond else 'FALLA') + ' ' + msg)


def nueva(br, w, h):
    return br.new_context(viewport={'width': w, 'height': h}, has_touch=True).new_page()


def abrir(pg, ruta='/ImageViewer/layout', mod='CT', espera_boot=True):
    pg.goto(f'{B}/other')
    pg.evaluate(f"() => {{ const c={json.dumps(ctx_ct(mod))}; c.t=Date.now(); localStorage.setItem('kyl_ctx', JSON.stringify(c)) }}")
    pg.goto(f'{B}{ruta}')
    time.sleep(0.5)
    pg.evaluate("() => { window.__KYL_APP=1; const s=document.createElement('script'); s.src='/sm.js'; document.body.append(s) }")
    pg.wait_for_function('() => !!document.getElementById("smv")', timeout=15000)
    if espera_boot:
        for _ in range(60):
            p = pg.evaluate("() => ((window.__KYL_INI||{}).pasos||[]).join('|')")
            if 'selector cerrado' in p or 'selector sigue abierto' in p or 'sin serie venosa' in p:
                break
            time.sleep(0.5)
        time.sleep(0.5)


def rect(pg, sel):
    return pg.evaluate("""(s) => { const e=document.querySelector(s); if(!e) return null; const cs=getComputedStyle(e);
      const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,d:cs.display} }""", sel)


def dentro(r, W, H):
    return r and r['l'] >= -0.5 and r['t'] >= -0.5 and r['r'] <= W + 0.5 and r['b'] <= H + 0.5 and r['w'] > 0 and r['h'] > 0


def cruzan(a, b):
    return not (a['r'] <= b['l'] or b['r'] <= a['l'] or a['b'] <= b['t'] or b['b'] <= a['t'])


def botones(pg):
    return pg.evaluate("""() => [...document.querySelectorAll('#smv button')].map(b => { const r=b.getBoundingClientRect();
      return {t:b.textContent, l:r.left, t2:r.top, r:r.right, b:r.bottom, w:r.width, h:r.height} })""")


def sombra(pg):
    return pg.evaluate("""() => { const h=document.getElementById('smvcut'); if(!h||!h.shadowRoot) return null; const r=h.shadowRoot;
      const s=r.getElementById('s'),m=r.getElementById('m'),l=r.getElementById('l'); const sr=s.getBoundingClientRect();
      return {disp:getComputedStyle(s).display, tr:m.style.transform, txt:l.textContent, v:s.classList.contains('v'), top:sr.top, h:sr.height, w:sr.width} }""")


def main():
    srv = subprocess.Popen([sys.executable, str(AQUI / 'visor_simulado.py'), str(PUERTO)])
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path=os.environ.get('KYL_CHROME') or None, headless=True)
            B_ = lambda q: br.new_context().request.get(f'{B}/control?{q}')
            B_('menu=0&tiles=1&picker=shown&lento=0')

            # --- (a) orientación ---
            pg = nueva(br, 890, 400)
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            abrir(pg)
            bar = rect(pg, '#smv')
            bs = botones(pg)
            chk(bar and bar['l'] <= 0.5 and bar['w'] <= 150 and bar['t'] <= 0.5 and bar['b'] >= 399,
                f'horizontal: barra pegada a la izquierda, alto completo y ancho {bar and round(bar["w"])} px (≤150)')
            chk(bar and bar['b'] - bar['t'] >= 399 and not any(b['b'] > 400.5 or b['t2'] < -0.5 for b in bs) and len(bs) == 9,
                f'horizontal: 9 botones todos dentro de la pantalla, ninguna franja inferior ({len(bs)})')
            chk(all(b['h'] >= 44 - 0.5 and b['w'] >= 40 for b in bs) and all(b['r'] <= bar['r'] for b in bs),
                'horizontal: botones de ≥44 px de alto: ' + ', '.join(f'{b["t"]}={round(b["w"])}×{round(b["h"])}' for b in bs))
            chk(rect(pg, '.TileView_IV')['b'] >= 399, 'horizontal: la imagen conserva todo el alto (nada en la franja inferior)')
            pg.get_by_text('Ocultar', exact=True).click()
            time.sleep(0.3)
            pl = rect(pg, '#smvpill')
            chk(pl and dentro(pl, 890, 400) and pl['d'] != 'none' and pl['l'] < 100, 'horizontal: la píldora «Herramientas» queda visible a la izquierda')
            time.sleep(0.6)
            pg.get_by_text('Herramientas', exact=True).click()
            chk(rect(pg, '#smv')['d'] != 'none', 'horizontal: la píldora devuelve la barra')
            chk(not errs, f'sin errores de página en horizontal {errs}')
            pg.context.close()

            pg = nueva(br, 400, 890)
            abrir(pg)
            bar = rect(pg, '#smv')
            chk(bar and bar['b'] >= 889 and bar['l'] <= 0.5 and bar['w'] >= 399 and bar['h'] <= 112,
                f'vertical: barra abajo, ancho completo y {bar and round(bar["h"])} px de alto (≤112)')
            bs = botones(pg)
            chk(len(bs) == 9 and all(b['h'] >= 43.5 for b in bs) and all(b['b'] <= 890 and b['r'] <= 400.5 for b in bs),
                'vertical: botones de ≥44 px de alto y dentro de la pantalla')
            chk(pg.get_by_text('✕').count() == 0 and pg.get_by_text('Ocultar', exact=True).count() == 1, 'la ✕ se cambió por «Ocultar»')

            # cambiar de vertical a horizontal con un panel abierto
            pg.get_by_text('Series', exact=True).click()
            time.sleep(1.2)
            pn = rect(pg, '#smvser')
            chk(pn and pn['d'] == 'flex' and pn['b'] <= bar['t'] + 0.5, 'vertical: el panel Series queda sobre la barra')
            pg.set_viewport_size({'width': 890, 'height': 400})
            time.sleep(1.0)
            bar2, pn2 = rect(pg, '#smv'), rect(pg, '#smvser')
            chk(pn2['d'] == 'flex' and dentro(pn2, 890, 400) and not cruzan(pn2, bar2) and pn2['l'] >= bar2['r'] - 0.5 and bar2['w'] <= 150,
                f'giro con el panel abierto: panel dentro de la pantalla y junto a la barra (panel {round(pn2["l"])}-{round(pn2["r"])} × {round(pn2["t"])}-{round(pn2["b"])}, barra hasta {round(bar2["r"])})')
            pg.set_viewport_size({'width': 400, 'height': 890})
            time.sleep(1.0)
            bar3, pn3 = rect(pg, '#smv'), rect(pg, '#smvser')
            chk(dentro(pn3, 400, 890) and not cruzan(pn3, bar3) and bar3['h'] <= 112 and bar3['b'] >= 889, 'de vuelta en vertical: panel sobre la barra y barra abajo')
            pg.get_by_text('Series', exact=True).click()  # cerrar
            time.sleep(2)

            # --- (b) fila de Ventana (sin menú de Synapse: teclas) ---
            pg.evaluate('() => { KEYS.length=0 }')
            pg.get_by_text('Ventana ▾').click()
            time.sleep(0.3)
            w = rect(pg, '#smvwin')
            chk(w and w['d'] == 'flex' and w['h'] <= 52.5 and w['b'] <= rect(pg, '#smv')['t'] + 0.5 and dentro(w, 400, 890),
                f'Ventana: fila horizontal de {w and round(w["h"])} px de alto pegada sobre la barra')
            txt = pg.evaluate("() => [...document.querySelectorAll('#smvwin button')].map(b=>b.textContent)")
            chk(txt == ['Bone', 'Abdomen', 'Lung', 'Inicial'], f'Ventana: botones {txt}')
            pg.locator('#smvwin button', has_text='Bone').click()
            pg.locator('#smvwin button', has_text='Lung').click()
            time.sleep(0.2)
            ks = pg.evaluate('() => KEYS')
            on = pg.evaluate("() => [...document.querySelectorAll('#smvwin button.on')].map(b=>b.textContent)")
            chk(rect(pg, '#smvwin')['d'] == 'flex' and 'Numpad0' in ks and 'Numpad2' in ks, f'Ventana: queda abierta y cada toque se aplica ({ks})')
            chk(on == ['Lung'], f'Ventana: resalta solo el último elegido {on}')
            col = pg.evaluate("() => getComputedStyle(document.querySelector('#smvwin button.on')).backgroundColor")
            chk(col == 'rgb(46, 125, 91)', f'Ventana: resaltado con #2E7D5B ({col})')
            pg.get_by_text('Ventana ▾').click()
            time.sleep(0.2)
            chk(rect(pg, '#smvwin')['d'] == 'none', 'Ventana: «Ventana ▾» otra vez la cierra')
            pg.get_by_text('Ventana ▾').click()
            pg.get_by_text('Eje ▾').click()
            time.sleep(0.2)
            chk(rect(pg, '#smvwin')['d'] == 'none' and rect(pg, '#smvser')['d'] == 'flex', 'Ventana: abrir otro panel la cierra')
            pg.get_by_text('Eje ▾').click()
            pg.get_by_text('Ventana ▾').click()
            pg.get_by_text('Ocultar', exact=True).click()
            time.sleep(0.2)
            chk(rect(pg, '#smvwin')['d'] == 'none', 'Ventana: ocultar la barra la cierra')
            time.sleep(0.6)
            pg.get_by_text('Herramientas', exact=True).click()

            # horizontal con la fila abierta
            pg.get_by_text('Ventana ▾').click()
            pg.set_viewport_size({'width': 890, 'height': 400})
            time.sleep(1.0)
            w2, bar2 = rect(pg, '#smvwin'), rect(pg, '#smv')
            chk(w2['d'] == 'flex' and dentro(w2, 890, 400) and not cruzan(w2, bar2) and w2['h'] <= 52.5 and w2['r'] <= 890 * 0.86,
                f'giro con la fila de Ventana abierta: junto a la barra, sin tapar la zona de cortes ({round(w2["l"])}-{round(w2["r"])})')
            pg.get_by_text('Ventana ▾').click()
            pg.context.close()

            # presets desde el menú contextual de Synapse
            B_('menu=1')
            pg = nueva(br, 400, 890)
            abrir(pg)
            pg.get_by_text('Ventana ▾').click()
            txt = pg.evaluate("() => [...document.querySelectorAll('#smvwin button')].map(b=>b.textContent)")
            chk(len(txt) == 5 and txt[0].startswith('Cerebro') and txt[-1] == 'Inicial', f'Ventana con menú de Synapse: {txt}')
            pg.locator('#smvwin button', has_text='Hueso').click()
            pg.locator('#smvwin button', has_text='Pulmón').click()
            acts = pg.evaluate('() => ACTS')
            chk('ImgPresetSpecific Hueso' in acts and 'ImgPresetSpecific Pulmón' in acts and rect(pg, '#smvwin')['d'] == 'flex',
                f'Ventana con menú: cada toque aplica su preset ({[a for a in acts if "Preset" in a]})')
            pg.context.close()
            B_('menu=0')

            # --- (c) ayuda «Toca primero…» solo con varios cuadros ---
            pg = nueva(br, 400, 890)
            abrir(pg)
            pg.get_by_text('Ventana ▾').click()
            t1 = pg.evaluate("() => document.getElementById('smvwin').innerText")
            pg.get_by_text('Ventana ▾').click()
            pg.get_by_text('Eje ▾').click()
            t2 = pg.evaluate("() => document.getElementById('smvser').innerText")
            chk('Toca primero' not in t1 and 'Toca primero' not in t2, 'con un solo cuadro no aparece «Toca primero la imagen…» (Ventana ni Eje)')
            pg.context.close()
            B_('tiles=2')
            pg = nueva(br, 400, 890)
            abrir(pg)
            pg.get_by_text('Ventana ▾').click()
            t1 = pg.evaluate("() => document.getElementById('smvwin').innerText")
            pg.get_by_text('Ventana ▾').click()
            pg.get_by_text('Eje ▾').click()
            t2 = pg.evaluate("() => document.getElementById('smvser').innerText")
            chk('Toca primero' in t1 and 'Toca primero' in t2, 'con dos cuadros sí aparece la ayuda (Ventana y Eje)')
            pg.context.close()
            B_('tiles=1')

            # --- (d) serie marcada ---
            pg = nueva(br, 400, 890)
            abrir(pg)
            pg.get_by_text('Series', exact=True).click()
            time.sleep(1.5)
            bt = pg.evaluate("() => [...document.querySelectorAll('#smvser button')].map(b=>b.textContent)")
            chk([t for t in bt if t.startswith('● ')] == ['● T.A.P._CC 3mm'], f'Series: marca la serie puesta por el arranque {bt}')
            col = pg.evaluate("() => { const b=[...document.querySelectorAll('#smvser button')].find(b=>b.textContent.startsWith('● ')); return b&&getComputedStyle(b).color }")
            chk(col == 'rgb(233, 228, 166)', f'Series: marca con color #E9E4A6 ({col})')
            pg.locator('#smvser button', has_text='T.A.P._SC 3mm').click()
            time.sleep(2.2)
            pg.get_by_text('Series', exact=True).click()
            time.sleep(1.5)
            bt = pg.evaluate("() => [...document.querySelectorAll('#smvser button')].map(b=>b.textContent)")
            chk([t for t in bt if t.startswith('● ')] == ['● T.A.P._SC 3mm'], f'Series: tras elegir otra, marca esa {bt}')
            pg.context.close()
            pg = nueva(br, 400, 890)
            abrir(pg, mod='MR')
            pg.get_by_text('Series', exact=True).click()
            time.sleep(1.5)
            bt = pg.evaluate("() => [...document.querySelectorAll('#smvser button')].map(b=>b.textContent)")
            chk(len(bt) >= 4 and not any(t.startswith('● ') for t in bt), f'Series: si Kylapse no puso ninguna, no marca ninguna {bt}')
            pg.context.close()

            # --- (e) indicador de corte ---
            pg = nueva(br, 400, 890)
            abrir(pg, espera_boot=False)
            time.sleep(1.0)
            sh = sombra(pg)
            chk(sh and sh['disp'] == 'none', f'indicador: oculto con una sola imagen ({sh and sh["disp"]})')
            pg.context.close()

            pg = nueva(br, 400, 890)
            abrir(pg, '/ImageViewer/precarga?n=400', espera_boot=False)
            time.sleep(1.2)
            sh = sombra(pg)
            chk(sh and sh['disp'] == 'block' and 3 <= sh['w'] <= 4.5 and sh['txt'] == '1/400' and not sh['v'] and sh['tr'] in ('translateY(0px)', ''),
                f'indicador: visible, franja de {sh and sh["w"]} px, marcador arriba, etiqueta oculta ({sh})')
            tile = rect(pg, '.TileView_IV')
            bar = rect(pg, '#smv')
            chk(sh and abs(sh['top'] - tile['t']) <= 1 and sh['top'] + sh['h'] <= bar['t'] + 1, 'indicador: ocupa el alto de la imagen sin pasar bajo la barra')
            # que no escriba nada si el corte no cambió
            pg.evaluate("""() => { window.__mut=0; const r=document.getElementById('smvcut').shadowRoot;
              new MutationObserver(m=>{window.__mut+=m.length}).observe(r,{subtree:true,attributes:true,characterData:true,childList:true}) }""")
            time.sleep(2.2)
            chk(pg.evaluate('() => window.__mut') == 0, 'indicador: el sondeo no escribe nada si el corte no cambió')
            pg.evaluate('() => frame.setStartImageIndex(199)')
            time.sleep(0.9)
            sh = sombra(pg)
            y = float(sh['tr'].replace('translateY(', '').replace('px)', '')) if sh['tr'] else -1
            esp = (sh['h'] - 18) / 2
            chk(sh['txt'] == '200/400' and sh['v'] and abs(y - esp) <= 8, f'indicador: tras cambiar el corte (sondeo) muestra 200/400, marcador a la mitad y etiqueta visible ({sh}, esperado y≈{esp:.0f})')
            chk(pg.evaluate('() => window.__mut') > 0, 'indicador: al cambiar el corte sí escribe')
            time.sleep(1.8)
            chk(not sombra(pg)['v'], 'indicador: la etiqueta se desvanece ~1,2 s después')
            # elementFromPoint sobre la franja
            hit = pg.evaluate("""() => { const t=document.querySelector('.TileView_IV').getBoundingClientRect(); const out=[];
              for (const x of [innerWidth-1, innerWidth-2, innerWidth-4, innerWidth-8]) { const e=document.elementFromPoint(x, t.top+t.height/2);
                out.push(!!e && !!e.closest('.TileView_IV') && e.id!=='smvcut') } return out }""")
            chk(all(hit), f'indicador: elementFromPoint sobre la franja devuelve el cuadro de imagen {hit}')
            # con el gesto del borde derecho
            pg.evaluate('() => frame.setStartImageIndex(0)')
            time.sleep(0.8)
            pg.evaluate("""async () => {
              const tv=document.querySelector('.TileView_IV'),r=tv.getBoundingClientRect(),x=innerWidth*0.95,y=r.top+r.height/2;
              const el=document.elementFromPoint(x,y);const T=(yy)=>new Touch({identifier:1,target:el,clientX:x,clientY:yy,pageX:x,pageY:yy});
              const ev=(ty,yy,lista)=>el.dispatchEvent(new TouchEvent(ty,{bubbles:true,cancelable:true,touches:lista?[T(yy)]:[],targetTouches:lista?[T(yy)]:[],changedTouches:[T(yy)]}));
              ev('touchstart',y,true);for(let i=1;i<=6;i++){await new Promise(r=>setTimeout(r,30));ev('touchmove',y+i*10,true)}
              window.__enGesto=document.getElementById('smvcut').shadowRoot.getElementById('l').textContent;
              ev('touchend',y+60,false);await new Promise(r=>setTimeout(r,100))}""")
            idx = pg.evaluate('() => frame.getStartImageIndex()')
            sh = sombra(pg)
            chk(idx > 5 and sh['txt'] == f'{idx + 1}/400' and sh['v'], f'indicador: el deslizamiento por el borde lo actualiza (corte {idx + 1}, etiqueta {sh["txt"]})')
            # ▲▼
            pg.evaluate('() => { frame.setStartImageIndex(10); document.querySelector(".TileView_IV").addEventListener("keydown", e => { if (e.key === "ArrowDown") frame.setStartImageIndex(frame.getStartImageIndex() + 1) }) }')
            time.sleep(0.9)
            pg.get_by_text('▼', exact=True).click()
            time.sleep(0.15)  # antes del sondeo de 500 ms: lo actualiza el propio botón
            chk(sombra(pg)['txt'] == '12/400', f'indicador: ▼ lo actualiza al instante ({sombra(pg)["txt"]})')
            pg.context.close()

            # --- (f) Ocultar y píldora ---
            pg = nueva(br, 400, 890)
            abrir(pg)
            pg.get_by_text('Ocultar', exact=True).click()
            time.sleep(0.3)
            chk(rect(pg, '#smv')['d'] == 'none' and rect(pg, '#smvpill')['d'] != 'none', '«Ocultar» esconde la barra y aparece la píldora')
            time.sleep(0.6)
            pg.get_by_text('Herramientas', exact=True).click()
            time.sleep(0.2)
            chk(rect(pg, '#smv')['d'] != 'none' and rect(pg, '#smvpill')['d'] == 'none', 'la píldora devuelve la barra')
            colp = pg.evaluate("() => getComputedStyle(document.getElementById('smvpill')).backgroundColor")
            chk(colp == 'rgb(46, 125, 91)', f'píldora con #2E7D5B ({colp})')
            # ROI
            pg.get_by_text('Medir ▾').click()
            pg.get_by_text('ROI', exact=True).click()
            time.sleep(0.2)
            r = pg.evaluate("() => { const b=[...document.querySelectorAll('#smv button')].find(b=>b.textContent=='ROI ●'); return b&&[b.className, getComputedStyle(b).backgroundColor] }")
            chk(r and 'on' in r[0] and r[1] == 'rgb(46, 125, 91)', f'ROI encendida: botón «ROI ●» con clase on y #2E7D5B ({r})')
            pg.get_by_text('ROI ●').click()
            pg.get_by_text('Apagar', exact=True).click()

            # --- (g) cinco toques en Eje ---
            eje = pg.get_by_text('Eje ▾')
            for _ in range(5):
                eje.click()
                time.sleep(0.12)
            txt = pg.evaluate("() => document.getElementById('smvser').innerText")
            chk('Tiempos de esta pantalla' in txt, 'cinco toques en «Eje ▾» abren el panel de tiempos')
            pg.context.close()
            br.close()
    finally:
        srv.terminate()
    print('RESULTADO:', 'TODO OK' if ok else 'HAY FALLAS')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
