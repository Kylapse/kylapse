"""Prueba del arranque del visor de Kylapse contra un visor de Synapse simulado (visor_simulado.py).

Comprueba que, parta como parta el selector de series, el visor queda en 1 imagen, con la serie venosa axial (TC)
y con el selector cerrado; y que eso se mantiene cuando Synapse recuerda al salir que el selector quedó cerrado.

    pip install playwright && python -m playwright install chromium
    python pruebas/arranque.py            (usa sm.js del repo; KYL_CHROME=/ruta/a/chrome para otro navegador)
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

AQUI = Path(__file__).resolve().parent
PUERTO = 8767
B = f'http://127.0.0.1:{PUERTO}'
CTX = {'t': 0, 'kv': {'currentStudyData': json.dumps({'modality': 'CT'}),
                      'currentStudyUuid': json.dumps({'studyInstanceId': '1.2.3'}), 'currentStudyUid': '9'}}
SERIE = 'T.A.P._CC 3mm'
ok = True


def chk(cond, msg):
    global ok
    ok &= bool(cond)
    print(('OK   ' if cond else 'FALLA') + ' ' + msg)


def abrir_visor(pg, espera):
    pg.evaluate(f"() => {{ const c={json.dumps(CTX)}; c.t=Date.now(); localStorage.setItem('kyl_ctx', JSON.stringify(c)) }}")
    pg.goto(f'{B}/ImageViewer/layout')
    time.sleep(0.5)  # la app inyecta sm.js al terminar de cargar la página
    pg.evaluate("() => { window.__KYL_APP=1; window.__tIny=performance.now(); const s=document.createElement('script'); s.src='/sm.js'; document.body.append(s) }")
    time.sleep(espera)
    return pg.evaluate("""() => ({serie: window.__dropped, distribucion: window.__layout, tile1: window.__tile1||0,
        selector: getComputedStyle(document.getElementById('picker')).display, pasos: (window.__KYL_INI||{}).pasos||[],
        seg: window.__tDrop ? (window.__tDrop-window.__tIny)/1000 : null})""")


def main():
    srv = subprocess.Popen([sys.executable, str(AQUI / 'visor_simulado.py'), str(PUERTO)])
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path=os.environ.get('KYL_CHROME') or None, headless=True)
            for modo in ['shown', 'hidden', 'lazy', 'late', 'reshow']:
                pg = br.new_context(viewport={'width': 420, 'height': 860}).new_page()
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.request.get(f'{B}/control?picker={modo}')
                pg.goto(f'{B}/other')
                r = abrir_visor(pg, 20 if modo == 'reshow' else 16)
                rapido = r['seg'] is not None and r['seg'] < (7 if modo == 'late' else 5)
                chk(r['serie'] == SERIE and r['distribucion'] == '1x1' and r['tile1'] >= 1 and r['selector'] == 'none' and rapido and not errs,
                    f'selector «{modo}» al partir: serie={r["serie"]!r} a los {r["seg"] and round(r["seg"],1)} s · selector final={r["selector"]} · {" → ".join(r["pasos"])}')
                pg.context.close()
            # Synapse recuerda el selector al salir (unload): el 2.º visor parte con el selector cerrado
            pg = br.new_context(viewport={'width': 420, 'height': 860}).new_page()
            pg.request.get(f'{B}/control?picker=persist')
            pg.goto(f'{B}/other')
            pg.evaluate('() => localStorage.clear()')
            r1 = abrir_visor(pg, 12)
            r2 = abrir_visor(pg, 12)
            chk(r1['serie'] == SERIE and r2['serie'] == SERIE and r2['selector'] == 'none' and r2['seg'] is not None and r2['seg'] < 5,
                f'dos visores seguidos con estado recordado: {r2["pasos"][0] if r2["pasos"] else "-"} → serie={r2["serie"]!r} a los {r2["seg"] and round(r2["seg"],1)} s')
            eje = pg.get_by_text('Eje ▾')
            for _ in range(5):
                eje.click()
                time.sleep(0.12)
            txt = pg.evaluate("() => document.getElementById('smvser').innerText")
            chk(any(l.startswith('al salir de ImageViewer') and 'IV_selector' in l for l in txt.splitlines()),
                'el panel de tiempos muestra qué guardó Synapse al salir')
            br.close()
    finally:
        srv.terminate()
    print('RESULTADO:', 'TODO OK' if ok else 'HAY FALLAS')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
