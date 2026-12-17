"""Visor de Synapse simulado (para pruebas/arranque.py) para probar el arranque de Kylapse (1 imagen + serie venosa + selector cerrado).

/ImageViewer/layout     visor con selector de series («barra de arriba»), menú de distribución, cuadro y
                        acciones SeriesPickerToggle / Tile1up por ViewerHost.executeActionByType
/control?picker=MODO    cómo parte el selector:
                          shown   visible con miniaturas (lo de siempre)
                          hidden  oculto (como si Synapse recordara que se cerró al salir)
                          late    visible, pero las miniaturas aparecen a los 4 s
                          reshow  visible; Synapse lo vuelve a abrir solo a los 12 s
                          persist recuerda al salir (unload) si quedó abierto o cerrado, como sospechamos de Synapse
"""
import http.server
import json
import socketserver
import sys
import urllib.parse
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
HERE = REPO
STATE = {'picker': 'shown'}

VIEWER = r"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>IV</title>
<style>body{margin:0;font:14px sans-serif;background:#000;color:#ddd}
#picker{height:110px;background:#222;display:flex;gap:6px;padding:6px}
.SP_ThumbnailCell_L{width:90px;height:90px;background:#444}
.TileView_IV{position:absolute;top:130px;left:0;right:0;bottom:0;background:#111}
</style></head><body>
<button title="Distribución de página" id="laybtn">▦</button>
<div id="picker" class="SP_StudyContainer_L"><div class="SP_StudyRow_L" id="row"></div></div>
<div class="TileView_IV" tabindex="0"><canvas width="300" height="300"></canvas></div>
<script>
var MODE='__MODE__';
window.LOG=[];window.__dropped=null;var dragDesc=null;
var picker=document.getElementById('picker');
var series=['Topograma','T.A.P._SC 3mm','T.A.P._ARTERIAL 3mm','T.A.P._CC 3mm','T.A.P._CC COR 3mm','Marcadores'];
function render(){var row=document.getElementById('row');row.innerHTML='';series.forEach(function(s){
  var c=document.createElement('div');c.className='SP_ThumbnailCell_L';
  c.innerHTML='<div draggable="true" style="width:80px;height:60px;background:#666"></div><div class="SP_DescriptionText">'+s+'</div>';row.appendChild(c)})}
function setPicker(v){picker.style.display=v?'flex':'none'}
if(MODE==='persist'){setPicker(localStorage.getItem('IV_selector')!=='oculto');
  // como haría un visor que recuerda su estado al salir (solo corre si «unload» está permitido)
  addEventListener('unload',function(){localStorage.setItem('IV_selector',picker.style.display==='none'?'oculto':'visible');navigator.sendBeacon('/ViewerService/api/user/settings','{}')})}
else setPicker(MODE!=='hidden');
if(MODE==='late')setTimeout(render,4000);else render();
if(MODE==='reshow')setTimeout(function(){LOG.push('synapse reabre selector');setPicker(true)},12000);
document.addEventListener('dragstart',function(e){var c=e.target.closest('.SP_ThumbnailCell_L');dragDesc=c&&c.querySelector('.SP_DescriptionText').textContent},true);
document.querySelector('.TileView_IV canvas').addEventListener('drop',function(){window.__dropped=dragDesc;LOG.push('drop '+dragDesc)});
document.getElementById('laybtn').addEventListener('click',function(){
  if(document.getElementById('1x1'))return;var m=document.createElement('div');m.className='modal in';
  ['1x1','2x1','1x2','1x3'].forEach(function(id){var b=document.createElement('button');b.id=id;b.textContent=id;b.onclick=function(){LOG.push('layout '+id);window.__layout=id;m.remove()};m.appendChild(b)});
  document.body.appendChild(m)});
window.fujifilm={synapse:{viewer:{ViewerHost:{instance:{executeActionByType:function(a){LOG.push('act '+a);
  if(a==='SeriesPickerToggle')setPicker(picker.style.display==='none');
  if(a==='Tile1up')window.__tile1=(window.__tile1||0)+1;return true}}}}}};
</script></body></html>"""


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(HERE), **k)

    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype='text/html; charset=utf-8', pp=None):
        body = body.encode() if isinstance(body, str) else body
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        if pp:
            self.send_header('Permissions-Policy', pp)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(u.query)
        if u.path.startswith('/ImageViewer/'):
            return self._send(200, VIEWER.replace('__MODE__', STATE['picker']), pp='unload=(self)')
        if u.path == '/control':
            STATE['picker'] = q['picker'][0]
            return self._send(200, json.dumps(STATE), 'application/json')
        if u.path == '/sm.js':
            return self._send(200, (REPO / 'sm.js').read_bytes(), 'application/javascript')
        if u.path == '/other':
            return self._send(200, '<!DOCTYPE html><body>otra</body>')
        return super().do_GET()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8767
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(('127.0.0.1', port), H) as s:
        s.serve_forever()
