"""Visor de Synapse simulado (para pruebas/arranque.py) para probar el arranque de Kylapse (1 imagen + serie venosa + selector cerrado).

/ImageViewer/layout     visor con selector de series («barra de arriba»), menú de distribución, cuadro y
                        acciones SeriesPickerToggle / Tile1up por ViewerHost.executeActionByType
/control?picker=MODO    cómo parte el selector:
                          shown   visible con miniaturas (lo de siempre)
                          hidden  oculto (como si Synapse recordara que se cerró al salir)
                          late    visible, pero las miniaturas aparecen a los 4 s
                          reshow  visible; Synapse lo vuelve a abrir solo a los 12 s
                          lazy    cerrado y sin miniaturas en la página hasta abrirlo (como el Synapse real)
                          persist recuerda al salir (unload) si quedó abierto o cerrado, sin miniaturas mientras está cerrado
"""
import http.server
import json
import socketserver
import sys
import time
import urllib.parse
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
HERE = REPO
KB = 300  # tamaño de cada corte que entrega el wado simulado
STATE = {'picker': 'shown', 'lento': 0, 'menu': 0, 'tiles': 1}
PNG_CABEZA = bytes.fromhex('89504e470d0a1a0a')

VIEWER = r"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>IV</title>
<style>body{margin:0;font:14px sans-serif;background:#000;color:#ddd}
#picker{height:110px;background:#222;display:flex;gap:6px;padding:6px}
.SP_ThumbnailCell_L{width:90px;height:90px;background:#444}
.TileView_IV{position:absolute;top:130px;left:0;right:0;bottom:0;background:#111}
</style></head><body>
<button title="Distribución de página" id="laybtn">▦</button>
<div id="picker" class="SP_StudyContainer_L"><div class="SP_StudyRow_L" id="row"></div></div>
<div class="TileView_IV" tabindex="0"><canvas width="300" height="300"></canvas></div>__EXTRA__
<script>
var MODE='__MODE__';
window.LOG=[];window.ACTS=[];window.KEYS=[];window.__dropped=null;var dragDesc=null;
window.__aviso=function(botones,oculto){var m=document.createElement('div');m.className=oculto?'modal':'modal in';m.setAttribute('role','dialog');if(oculto)m.style.display='none';
  m.innerHTML='<div class="modal-body">Aviso de prueba</div>';botones.forEach(function(t){var b=document.createElement('button');b.textContent=t;b.onclick=function(){LOG.push('clic '+t);m.remove()};m.appendChild(b)});document.body.appendChild(m);return m};
var picker=document.getElementById('picker');
var series=['Topograma','T.A.P._SC 3mm','T.A.P._ARTERIAL 3mm','T.A.P._CC 3mm','T.A.P._CC COR 3mm','Marcadores'];
function render(){var row=document.getElementById('row');row.innerHTML='';series.forEach(function(s){
  var c=document.createElement('div');c.className='SP_ThumbnailCell_L';
  c.innerHTML='<div draggable="true" style="width:80px;height:60px;background:#666"></div><div class="SP_DescriptionText">'+s+'</div>';row.appendChild(c)})}
var LAZY=MODE==='lazy'||MODE==='persist';
// LAZY: como Synapse real, con el selector cerrado no hay miniaturas en la página; aparecen 0,8 s después de abrirlo
function setPicker(v){picker.style.display=v?'flex':'none';if(LAZY){if(v)setTimeout(render,800);else document.getElementById('row').innerHTML=''}}
if(MODE==='persist'){setPicker(localStorage.getItem('IV_selector')!=='oculto');
  // como haría un visor que recuerda su estado al salir (solo corre si «unload» está permitido)
  addEventListener('unload',function(){localStorage.setItem('IV_selector',picker.style.display==='none'?'oculto':'visible');navigator.sendBeacon('/ViewerService/api/user/settings','{}')})}
else setPicker(MODE!=='hidden'&&MODE!=='lazy');
if(MODE==='late')setTimeout(render,4000);else if(!LAZY)render();
if(MODE==='reshow')setTimeout(function(){LOG.push('synapse reabre selector');setPicker(true)},12000);
document.addEventListener('dragstart',function(e){var c=e.target.closest('.SP_ThumbnailCell_L');dragDesc=c&&c.querySelector('.SP_DescriptionText').textContent},true);
document.querySelector('.TileView_IV canvas').addEventListener('drop',function(){window.__dropped=dragDesc;window.__tDrop=performance.now();LOG.push('drop '+dragDesc)});
window.__mouse=0;window.__flecha=0;var tv=document.querySelector('.TileView_IV');
tv.addEventListener('mousedown',function(){window.__mouse++},true);
tv.addEventListener('keydown',function(e){KEYS.push(e.code);if(e.key==='ArrowDown'||e.key==='ArrowUp')window.__flecha++},true);
document.getElementById('laybtn').addEventListener('click',function(){
  if(document.getElementById('1x1'))return;var m=document.createElement('div');m.className='modal in';
  ['1x1','2x1','1x2','1x3'].forEach(function(id){var b=document.createElement('button');b.id=id;b.textContent=id;b.onclick=function(){LOG.push('layout '+id);window.__layout=id;m.remove()};m.appendChild(b)});
  document.body.appendChild(m)});
window.fujifilm={synapse:{viewer:{ViewerHost:{instance:{executeActionByType:function(a,p){LOG.push('act '+a);ACTS.push(a+(p?' '+p:''));
  if(a==='SeriesPickerToggle')setPicker(picker.style.display==='none');
  if(a==='Tile1up')window.__tile1=(window.__tile1||0)+1;return true}}}}}};
</script></body></html>"""


# Visor para la precarga: una serie con su modelo de cortes (getDicomCacheKey) y el visor pidiendo sus primeros cortes por
# WADO; window.__serie(n, cortes) cambia a otra serie (otro modelo) y pide sus primeros cortes.
PRECARGA = r"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>IV</title>
<style>body{margin:0;background:#000}.TileView_IV{position:absolute;inset:0 0 120px 0;background:#111}</style></head><body>
<div class="TileView_IV"><canvas width="300" height="300"></canvas></div>
<script>
var frame=null,LOG=[];
function serie(n,cortes){var arr=[];for(var i=0;i<cortes;i++)(function(i){arr.push({isLoaded:false,getDicomCacheKey:function(){return '1.2.840.'+n+'.'+i}})})(i);
  var fm={getImageDataArray:function(){return arr}},idx=0;
  frame={getFrameModel:function(){return fm},getStartImageIndex:function(){return idx},setStartImageIndex:function(i){idx=i}};
  for(var i=0;i<5;i++){var im=new Image();im.src='/ViewerService/api/wado?requestType=WADO&studyUID=1.2.3&seriesUID=9.'+n+'&objectUID=1.2.840.'+n+'.'+i+'&rows=512'}}
window.__serie=serie;serie(1,__N__);
window.fujifilm={synapse:{viewer:{MainViewModel:{getInstance:function(){return {getTileInFocus:function(){return {getParentFrame:function(){return frame}}}}}},
  ViewerHost:{instance:{executeActionByType:function(a){LOG.push(a);return true}}}}}};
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
        if u.path == '/ImageViewer/precarga':
            return self._send(200, PRECARGA.replace('__N__', q.get('n', ['400'])[0]))
        if u.path == '/ViewerService/api/wado':
            if STATE['lento']:
                time.sleep(STATE['lento'] / 1000)
            return self._send(200, PNG_CABEZA + b'\0' * (KB * 1024), 'image/png')
        if u.path.startswith('/ImageViewer/'):
            extra = ''
            if STATE['tiles'] > 1:  # segundo cuadro: el primero pasa a la mitad izquierda
                extra += ('<div class="TileView_IV b" tabindex="0"><canvas width="300" height="300"></canvas></div>'
                          '<style>.TileView_IV{right:50%}.TileView_IV.b{left:50%;right:0}</style>')
            if STATE['menu']:  # menú contextual de Synapse con ventanas predefinidas
                extra += ('<ul class="dropdown-context ImageArea" style="display:none">'
                          + ''.join(f'<li class="TP_{i}" action="ImgPresetSpecific" parameters="{n}"><span>{n}</span>'
                                    f'<span class="floatRight_shortcut">{i} (Num)</span></li>'
                                    for i, n in enumerate(['Cerebro', 'Hueso', 'Pulmón', 'Abdomen']))
                          + '</ul>')
            return self._send(200, VIEWER.replace('__MODE__', STATE['picker']).replace('__EXTRA__', extra), pp='unload=(self)')
        if u.path == '/control':
            if 'picker' in q:
                STATE['picker'] = q['picker'][0]
            for k in ('menu', 'tiles'):
                if k in q:
                    STATE[k] = int(q[k][0])
            if 'lento' in q:
                STATE['lento'] = int(q['lento'][0])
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
