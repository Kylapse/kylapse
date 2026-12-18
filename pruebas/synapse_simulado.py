"""Synapse simulado para probar la lista de Kylapse (solo datos ficticios).

    python pruebas/synapse_simulado.py PUERTO

Rutas de control (GET /control?...): delay=SEGUNDOS (demora de la búsqueda), extra=1 (agrega un estudio nuevo a la lista),
hist=fail|ok, reset=1 (contadores a cero). Sin parámetros devuelve los contadores: informes, busquedas, historial.
"""
import http.server, json, socketserver, sys, time, urllib.parse
from pathlib import Path
REPO = Path(__file__).resolve().parents[1]
def rec(i, mod, desc, ts, n, st=30, name='PÉREZ SOTO, MARÍA ELENA', rut='12345678-5', pu='p1'):
    return dict(instanceEUID=f'1.2.840.{i}', studyUID=str(1000+i), patientUUID=pu, dataSource='SJDPACS', procedureModality=mod,
                risStudyEUID=f'44261{i:05d}', procedureDescription=desc, studyImageCount=n, displayTimestamp=ts, reportStatusCode=st,
                patientFullName=name, externalPatientID=rut, last_display_timestamp=ts)
RECS = [rec(1,'CT','TAC ABDOMEN Y PELVIS C/CONTRASTE','2026-12-17T15:20:00',1240),
        rec(2,'CR','RX TORAX AP PORTATIL','2026-12-16T08:05:00',1),
        rec(3,'US','ECOTOMOGRAFIA ABDOMINAL','2026-12-10T11:40:00',34),
        rec(4,'CT','ANGIOTAC DE TORAX (PROTOCOLO TEP) CON RECONSTRUCCIONES MULTIPLANARES','2026-11-02T22:10:00',860),
        rec(5,'MR','RM DE ABDOMEN (COLANGIORESONANCIA)','2026-09-21T09:00:00',420,st=10),
        rec(6,'CR','RX TORAX PA Y LATERAL','2026-06-03T10:15:00',2),
        rec(7,'CT','TAC DE CEREBRO S/CONTRASTE','2025-12-30T03:45:00',180),
        rec(8,'MG','MAMOGRAFIA BILATERAL','2025-08-14T12:30:00',4)]
MANY = [rec(20+i,'CT','TAC ABDOMEN','2026-10-0%dT10:00:00'%(i+1),300,name=n,rut=r,pu='q%d'%i) for i,(n,r) in enumerate([
    ('PÉREZ SOTO, MARÍA ELENA','12345678-5'),('PÉREZ SOTO, MARIO ANDRÉS','9876543-3'),('PÉREZ SOTOMAYOR, LUISA','7654321-6')])]
LARGO = ''.join('\nPárrafo %d: hallazgo descriptivo largo para probar el desplazamiento del informe, sin alteraciones relevantes en esta región.' % i for i in range(1, 40))
REPORT = """<html><body>Nombre: X\nSexo :\n F \n<p>TAC DE ABDOMEN Y PELVIS CON CONTRASTE</p>\n<p>ANTECEDENTES: Dolor abdominal en estudio.</p>
<p>HALLAZGOS:\nHígado de tamaño y morfología normales, sin lesiones focales. Vía biliar de calibre normal. Vesícula sin litiasis.\n
Páncreas, bazo y suprarrenales sin alteraciones. Riñones de tamaño normal, sin hidronefrosis.\nAsas intestinales de calibre normal. Apéndice de aspecto normal.\nSin líquido libre ni adenopatías.</p>
<p>IMPRESIÓN:\nEstudio sin hallazgos patológicos agudos.</p></body></html>"""
WL = """<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WL</title><script>
window.dcm={cc:{beginTransaction(){},endTransaction(){},setValue(k,v){localStorage.setItem('cc_'+k,v)},getValue(k){return localStorage.getItem('cc_'+k)}},clinicalContext:{DefaultKeys:{}}};
window.SynapseSignOn={Session:{UserName:'DEMO'}};</script></head><body style="background:#fff"><div>lista de trabajo</div></body></html>"""
IV = r"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IV</title><style>
body{margin:0;background:#000;color:#9fe;font:15px Roboto,Arial,sans-serif}#tb{height:44px;background:#1c2526;display:flex;gap:14px;align-items:center;padding:0 10px;color:#aaa}
.TileView_IV{position:absolute;top:44px;left:0;right:0;bottom:0;background:#000;border:1px dashed #cc6}.ov{position:absolute;padding:4px;line-height:1.35}
#picker{position:absolute;top:44px;left:0;right:0;height:96px;background:#222;display:none;gap:6px;padding:6px;z-index:3}
.SP_ThumbnailCell_L{width:84px;height:84px;background:#444;font-size:10px;color:#ddd;overflow:hidden}</style></head><body>
<div id="tb"><span>‹</span><span>◷</span><span>›</span><span>☰</span><span style="margin-left:40px">🎤</span><span>✓</span><span>⏭</span><span>▤ ▥ ▦</span><button title="Distribución de página" id="laybtn" style="margin-left:auto">▾</button></div>
<div id="picker" class="SP_StudyContainer_L"><div class="SP_StudyRow_L" id="row" style="display:flex;gap:6px"></div></div>
<div class="TileView_IV" tabindex="0"><canvas id="cv" width="800" height="1700" style="width:100%;height:100%"></canvas>
<div class="ov" style="left:0;top:0">Pérez Soto, María Elena<br>12345678-5<br>01/11/1953<br>73A<br>F</div>
<div class="ov" style="right:0;top:0;text-align:right">Hospital San Juan de Dios CT3<br>TAC ABDOMEN C/CONTRASTE<br>Venoso 3.0 I31f<br>12/17/2026, 3:20:35 PM<br>4426100001<br>---<br>LOC: -36.90<br>THK: 3 SP: ---<br>HFS</div>
<div class="ov" style="left:0;bottom:230px">Im: 148/412<br>W: 400 L: 40<br>RD: 388</div><div class="ov" style="right:0;bottom:230px;text-align:right">120 kV<br>212 mA<br>CTAWP95429</div></div>
<script>
var c=document.getElementById('cv'),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,800,1700);
g.save();g.translate(400,760);g.fillStyle='#3a3a3a';g.beginPath();g.ellipse(0,0,330,240,0,0,7);g.fill();g.fillStyle='#777';g.beginPath();g.ellipse(-130,-20,150,120,0.2,0,7);g.fill();
g.fillStyle='#999';g.beginPath();g.ellipse(190,40,60,80,0,0,7);g.fill();g.fillStyle='#eee';g.beginPath();g.ellipse(0,150,45,40,0,0,7);g.fill();g.fillStyle='#bbb';g.beginPath();g.arc(20,40,26,0,7);g.fill();g.restore();
var series=['Topograma','T.A.P._SC 3mm','Arterial 3.0 I31f','Venoso 3.0 I31f','Venoso COR 3mm','Venoso SAG 3mm','Pulmón 1.5 Br60','Marcadores'];
var picker=document.getElementById('picker'),row=document.getElementById('row');
function render(){row.innerHTML='';series.forEach(function(s){var d=document.createElement('div');d.className='SP_ThumbnailCell_L';d.innerHTML='<div draggable="true" style="width:80px;height:56px;background:#666"></div><div class="SP_DescriptionText">'+s+'</div>';row.appendChild(d)})}
function setPicker(v){picker.style.display=v?'flex':'none';if(v)setTimeout(render,300);else row.innerHTML=''}
document.getElementById('laybtn').onclick=function(){if(document.getElementById('1x1'))return;var m=document.createElement('div');m.className='modal in';m.style.display='none';['1x1','2x1','1x2','1x3'].forEach(function(id){var b=document.createElement('button');b.id=id;b.onclick=function(){m.remove()};m.appendChild(b)});document.body.appendChild(m)};
window.fujifilm={synapse:{viewer:{ViewerHost:{instance:{executeActionByType:function(a){if(a==='SeriesPickerToggle')setPicker(picker.style.display==='none');return true}}}}}};
</script></body></html>"""
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def _s(self,body,ct='text/html; charset=utf-8'):
        b=body.encode() if isinstance(body,str) else body
        self.send_response(200);self.send_header('Content-Type',ct);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
    def do_POST(self):
        n=int(self.headers.get('Content-Length') or 0);body=json.loads(self.rfile.read(n) or b'{}');u=urllib.parse.urlparse(self.path)
        if 'MyHistory' in u.query:
            if u.path.endswith('/Query'): self.server.st['historial'] += 1
            if self.server.st['hist'] == 'fail':
                self.send_response(500); self.send_header('Content-Length', '0'); self.end_headers(); return
            return self._s(json.dumps({'Succeeded':True,'NumResults':len(RECS)+3,'SessionID':'h','Records':RECS[:2]+MANY}),'application/json')
        f=(body.get('Filters') or [{}])[0] if body.get('Filters') else {}
        col,val=f.get('Column',''),str(f.get('Value',''))
        if u.path.endswith('/Query'):
            self.server.st['busquedas'] += 1
            time.sleep(self.server.st['delay'])
            self.server.last=(col,val)
            recs=self.pick(col,val)
            return self._s(json.dumps({'Succeeded':True,'NumResults':len(recs),'SessionID':'s'}),'application/json')
        if u.path.endswith('/Retrieve'):
            col,val=getattr(self.server,'last',(col,val)) if not col else (col,val)
            return self._s(json.dumps({'Records':self.pick(col,val)}),'application/json')
        return self._s('{}','application/json')
    def pick(self,col,val):
        if col=='patientFullName': return MANY if val.upper().startswith('PEREZ') or val.upper().startswith('PÉREZ') else []
        if col=='externalPatientID':
            if val not in ('12345678',): return []
            return ([rec(9,'US','ECOTOMOGRAFIA TIROIDEA','2026-12-18T09:00:00',12)] + RECS) if self.server.st['extra'] else RECS
        return []
    def do_GET(self):
        u=urllib.parse.urlparse(self.path)
        if u.path.startswith('/WorkflowUI/Worklist/Print'):
            self.server.st['informes'] += 1
            iu = urllib.parse.parse_qs(u.query).get('studyIuid', [''])[0]
            if iu.endswith('.1'): return self._s(REPORT.replace('<p>IMPRESIÓN', '<p>' + LARGO + '</p>\n<p>IMPRESIÓN'))
            if iu.endswith('.3'): return self._s(REPORT.replace('Dolor abdominal en estudio.', '&lt;img src=x onerror="window.__xss=1"&gt; texto'))
            if iu.endswith('.4'): return self._s(REPORT.replace('Dolor abdominal en estudio.', '<img src=x onerror="window.__xss=2"> texto'))
            return self._s(REPORT)
        if u.path == '/control':
            q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
            st = self.server.st
            if q.get('reset'): st.update(informes=0, busquedas=0, historial=0)
            if 'delay' in q: st['delay'] = float(q['delay'])
            if 'extra' in q: st['extra'] = q['extra'] == '1'
            if 'hist' in q: st['hist'] = q['hist']
            return self._s(json.dumps({k: st[k] for k in ('informes', 'busquedas', 'historial')}), 'application/json')
        if u.path.startswith('/WorkflowUI'): return self._s(WL)
        if u.path.startswith('/ImageViewer/'): return self._s(IV)
        if u.path=='/sm.js': return self._s((REPO/'sm.js').read_bytes(),'application/javascript')
        return self._s('')
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',int(sys.argv[1])),H)
srv.daemon_threads=True
srv.st=dict(informes=0,busquedas=0,historial=0,delay=0.0,extra=False,hist='ok')
srv.serve_forever()
