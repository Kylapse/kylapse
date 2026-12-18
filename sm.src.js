(()=>{
// Súbela en cada publicación (la app guarda sm.js con esta versión). Generar sm.js: npx terser sm.src.js -c -m -o sm.js
window.__KYL_VER='2026.12.18.1';const VERSION=window.__KYL_VER;
// Tiempos locales (performance.mark/measure): solo en memoria y en la consola (nivel detallado). Nunca se envían ni se guardan.
// Debe bastarse a sí misma: se copia como texto a la pestaña del visor.
function timing(){if(window.__KYL_T)return window.__KYL_T;
 const P=window.performance,now=()=>P&&P.now?P.now():Date.now(),st={},log=[],cuts=[];
 const out=(n,ms,x)=>{const e={n,ms:Math.round(ms),x:x||''};log.push(e);if(log.length>30)log.shift();try{console.debug('[kylapse] '+n+': '+e.ms+' ms'+(x?' · '+x:''))}catch(_){}};
 const T={
  mark:n=>{st[n]=now();try{P.mark('kyl:'+n)}catch(_){}},
  // desde la marca 'from' (o desde que empezó a cargar la página) hasta ahora
  measure:(n,from,x)=>{const end=now(),s=from&&st[from]!=null?st[from]:0;try{P.measure('kyl:'+n,{start:s,end})}catch(_){}out(n,end-s,x)},
  // un corte: desde el pedido hasta el siguiente cuadro pintado
  cut:t0=>{try{requestAnimationFrame(()=>{const d=now()-t0;cuts.push(d);if(cuts.length>300)cuts.shift();try{P.measure('kyl:corte',{start:t0,end:t0+d});if(cuts.length%100==0)P.clearMeasures('kyl:corte')}catch(_){}})}catch(_){}},
  rows:()=>{const r=['Kylapse '+(window.__KYL_VER||'?')+(window.__KYL_CACHED?' (guardado en la app)':''),...log.map(e=>e.n+': '+e.ms+' ms'+(e.x?' · '+e.x:''))];
   if(cuts.length){const s=[...cuts].sort((a,b)=>a-b),q=p=>Math.round(s[Math.min(s.length-1,Math.floor(p*s.length))]);r.push('cortes ('+s.length+'): mediana '+q(.5)+' ms · p95 '+q(.95)+' ms · máx '+Math.round(s[s.length-1])+' ms')}return r},
  show:()=>{const r=T.rows();try{console.info('[kylapse] tiempos\n'+r.join('\n'))}catch(_){}return r}};
 return window.__KYL_T=T}
// Desde Chrome 155 (oct. 2026) el navegador ya no ejecuta los handlers de «unload» salvo que el sitio lo pida (eso es lo
// que reactivaba el parche de TIMED, la política ForcePermissionPolicyUnloadDefaultEnabled). Synapse limpia ahí el examen
// que deja; sin esa limpieza, el visor siguiente puede abrir el examen anterior. Si el navegador bloquea «unload», este
// puente corre esos handlers en «pagehide», que sí se dispara al navegar, recargar o cerrar. Si «unload» funciona (WebView,
// PC con el parche) no hace nada. Instalado antes que Synapse los recupera todos; instalado tarde, los de jQuery y los que
// se registren después. Debe bastarse a sí misma: se copia como texto a la pestaña del visor y la app la pone al inicio.
function unloadBridge(){const W=window,D=document;if(W.__KYL_UL)return W.__KYL_UL;
 const st={on:false,temprano:D.readyState=='loading',jq:0,attr:0,ran:0,hecho:false,err:''};W.__KYL_UL=st;
 try{const p=D.permissionsPolicy||D.featurePolicy;st.on=!!(p&&typeof p.allowsFeature=='function'&&!p.allowsFeature('unload'))}catch(e){}
 // líneas para los paneles de tiempos (como método: terser cambia los nombres de las funciones sueltas)
 st.info=()=>{if(!st.on)return ['unload: el navegador lo ejecuta (no hace falta el puente)'];let f=[];try{f=st.firmas()}catch(e){}
  return ['unload: bloqueado por el navegador · puente '+(st.temprano?'puesto mientras la página cargaba':'puesto después de cargar (recupera jQuery y los posteriores)')+' · '+f.length+' handler(s) de Synapse'+(st.err?' · error: '+st.err:''),...f.slice(0,5).map(x=>'  · '+x)]};
 if(!st.on)return st;
 const fns=new Set(),ET=EventTarget.prototype,add=ET.addEventListener,rem=ET.removeEventListener,esU=(t,ty)=>t===W&&String(ty).toLowerCase()=='unload';
 ET.addEventListener=function(ty,f){if(f&&esU(this,ty))fns.add(f);return add.apply(this,arguments)};
 ET.removeEventListener=function(ty,f){if(f&&esU(this,ty))fns.delete(f);return rem.apply(this,arguments)};
 // window.onunload = f: con «unload» bloqueado el navegador lo descarta; se guarda aquí (solo si se alcanza a enganchar antes)
 let attr=null;try{const d=Object.getOwnPropertyDescriptor(W,'onunload');if(d&&d.configurable&&d.set)Object.defineProperty(W,'onunload',{configurable:true,enumerable:d.enumerable,get(){return attr},set(v){attr=typeof v=='function'?v:null;try{d.set.call(W,v)}catch(e){}}})}catch(e){}
 const jqH=()=>{try{const J=W.jQuery,d=J&&J._data&&J._data(W),h=d&&d.events&&d.events.unload;return h&&h.length&&!(d.handle&&fns.has(d.handle))?h:null}catch(e){return null}};
 const firma=f=>{let s='';try{const g=typeof f=='function'?f:f&&f.handleEvent;s=(g&&g.name?g.name+': ':'')+Function.prototype.toString.call(g).replace(/\s+/g,' ').slice(0,70)}catch(e){}return s.replace(/\d{3,}/g,'#')};
 st.firmas=()=>{const o=[];let jd=null;try{jd=W.jQuery&&W.jQuery._data&&W.jQuery._data(W)}catch(e){}
  fns.forEach(f=>{if(jd&&f===jd.handle)((jd.events&&jd.events.unload)||[]).forEach(x=>o.push('jQuery '+firma(x.handler)));else o.push(firma(f))});
  const h=jqH();if(h)h.forEach(x=>o.push('jQuery '+firma(x.handler)));if(attr)o.push('onunload '+firma(attr));return o};
 const run=()=>{if(st.hecho)return;st.hecho=true;const ev=new Event('unload');
  const call=f=>{try{typeof f=='function'?f.call(W,ev):f.handleEvent(ev);st.ran++}catch(x){st.err=String(x&&x.message||x).slice(0,80)}};
  [...fns].forEach(call);
  // jQuery guarda sus handlers aunque el navegador haya ignorado su addEventListener('unload'); triggerHandler los corre (y también onunload)
  let viaJq=false;const h=jqH();if(h){st.jq=h.length;try{W.jQuery(W).triggerHandler('unload');viaJq=true}catch(x){st.err=String(x&&x.message||x).slice(0,80)}}
  if(!viaJq&&attr){st.attr=1;call(attr)}};
 st.run=run;
 add.call(W,'pagehide',run);
 // si la página vuelve desde la caché atrás/adelante ya «descargada», se recarga para que Synapse parta limpio
 add.call(W,'pageshow',e=>{if(e.persisted&&st.hecho)location.reload()});
 return st}
// Qué hace Synapse al salir de una página (pagehide/unload): nombres de las claves que guarda o borra y rutas que llama,
// sin valores. Quedan las 3 últimas salidas en sessionStorage y las muestra el panel de tiempos de la página siguiente:
// sirve para ver qué recuerda Synapse de un visor al siguiente. Debe bastarse a sí misma (se copia a la pestaña del visor).
function salidaSynapse(){const W=window;if(W.__KYL_SAL)return W.__KYL_SAL;let on=false,cur=null;
 const K='kyl_sal',ss=W.sessionStorage,S=Storage.prototype,si=S.setItem,gi=S.getItem;
 const leer=()=>{try{return JSON.parse(gi.call(ss,K)||'[]')}catch(e){return []}};
 const put=x=>{if(!on||!cur||cur.log.length>=14)return;cur.log.push(x);try{const h=leer().filter(e=>e.t!==cur.t);h.push(cur);si.call(ss,K,JSON.stringify(h.slice(-3)))}catch(e){}};
 const ruta=u=>{try{return new URL(String(u&&u.url||u),location.href).pathname.replace(/[0-9a-f-]{16,}|\d{4,}/gi,'#')}catch(e){return '?'}};
 const cual=t=>t===ss?'s':'l';
 try{const ri=S.removeItem,cl=S.clear;
  S.setItem=function(k){if(k!==K)put(cual(this)+' guarda '+k);return si.apply(this,arguments)};
  S.removeItem=function(k){put(cual(this)+' borra '+k);return ri.apply(this,arguments)};
  S.clear=function(){put(cual(this)+' borra todo');return cl.apply(this,arguments)}}catch(e){}
 try{const sb=navigator.sendBeacon;if(sb)navigator.sendBeacon=function(u){put('beacon '+ruta(u));return sb.apply(this,arguments)}}catch(e){}
 try{const f=W.fetch;if(f)W.fetch=function(u,o){put('fetch '+((o&&o.method)||'GET')+' '+ruta(u));return f.apply(this,arguments)}}catch(e){}
 try{const op=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){put('xhr '+m+' '+ruta(u));return op.apply(this,arguments)}}catch(e){}
 addEventListener('pagehide',()=>{on=true;cur={t:Date.now(),de:location.pathname.split('/')[1]||'?',log:[]};put('salida')},true);
 return W.__KYL_SAL={lineas:()=>{const h=leer();if(!h.length)return ['al salir: sin registro todavía (aparece desde la segunda página)'];
  return h.slice().reverse().map(e=>'al salir de '+e.de+' (hace '+Math.round((Date.now()-e.t)/1000)+' s): '+(e.log.filter(x=>x!='salida').join(' · ')||'no guardó ni llamó nada'))}}}
function viewerTools(){
 if(window.__SMV){window.__SMV.show();return}
 const T=window.__KYL_T,tm=f=>{try{if(T)f(T)}catch(e){}},pnow=()=>window.performance&&performance.now?performance.now():Date.now();
 const D=document,calcS=()=>{const sw=(screen&&screen.width)||0,sh=(screen&&screen.height)||0,m=sw&&sh?Math.min(sw,sh):0;return Math.max(1,Math.min(3,m?Math.min(innerWidth,innerHeight)/m:1))};let S=calcS();
 let tile=null;const errs=[];const _ep=errs.push;errs.push=function(){const r=_ep.apply(errs,arguments);if(errs.length>40)errs.splice(0,errs.length-40);return r};
 addEventListener('error',e=>{const t=e.target,u=t&&t!==window&&String(t.src||'');if(u&&/\/ImageViewer\/[^?]*\.js/i.test(u)){let n=0;try{n=+sessionStorage.getItem('kyl_rl')||0}catch(x){}
  if(n<3){try{sessionStorage.setItem('kyl_rl',n+1)}catch(x){}setTimeout(()=>{try{panel.replaceChildren();const h=D.createElement('div');h.className='h';h.textContent='Se cortó la descarga del visor. Reintentando ('+(n+1)+'/3)…';panel.append(h);panel.style.display='flex'}catch(x){}setTimeout(()=>location.reload(),1200)},300)}}},true);
 addEventListener('error',e=>{const t=e.target;errs.push(t&&t!==window&&(t.src||t.href)?'recurso '+String(t.src||t.href).split('?')[0].split('/').slice(-2).join('/'):(e.message||'')+' '+String(e.filename||'').split('?')[0].split('/').pop()+':'+e.lineno+(e.error&&e.error.stack?' ['+fr(e.error.stack)+']':''))},true);
 const fr=st=>String(st||'').split('\n').filter(l=>/\bat\b/.test(l)).slice(0,4).map(l=>l.trim().replace(/^at /,'').replace(/https?:\/\/[^\s)]*\//g,'').replace(/\?[^:)\s]*/g,'')).join(' < ');
 try{const LMp=fujifilm.synapse.viewer.LayoutManager.prototype;if(LMp.initiallyOpenPowerJacket)LMp.initiallyOpenPowerJacket=function(){}}catch(e){}
 try{const wo=window.open;window.open=function(u){if(/powerjacket/i.test(String(u||'')))return null;return wo.apply(this,arguments)}}catch(e){}
 let subs=0;try{const kc=JSON.parse(localStorage.getItem('kyl_ctx')||'null');if(kc&&kc.kv&&Date.now()-kc.t<15*60e3&&window.dcm&&dcm.cc){const P=Object.getPrototypeOf(dcm.cc),g0=P.getValue;
  P.getValue=function(k){const v=g0.apply(this,arguments);if((v==null||v==='')&&kc.kv[k]!=null){subs++;return kc.kv[k]}return v}}}catch(e){}
 const miss=[];try{const gi=Storage.prototype.getItem;Storage.prototype.getItem=function(k){const v=gi.call(this,k);if(v==null||v===''){miss.push((this===sessionStorage?'s:':'l:')+k);if(miss.length>8)miss.shift()}return v}}catch(e){}
 try{const cc=window.dcm&&dcm.cc,gv=cc&&cc.getValue;if(gv)cc.getValue=function(k){const v=gv.apply(this,arguments);if(v==null||v===''){miss.push('dcm:'+k);if(miss.length>8)miss.shift()}return v}}catch(e){}
 const _jp=JSON.parse;JSON.parse=function(t,r){try{return _jp.call(this,t,r)}catch(x){const st=new Error().stack;errs.push('JSON('+(t==null?'null':String(t).length)+') '+fr(st)+' vacias:'+miss.slice(-4).join(','));
  if((t==null||t==='')&&/finishInitializeViewer/.test(st)){errs.push('parche aplicado');return {}}throw x}};
 addEventListener('unhandledrejection',e=>errs.push('promesa '+String(e.reason&&e.reason.message||e.reason).slice(0,90)));
 D.addEventListener('pointerdown',e=>{const t=e.target.closest&&e.target.closest('.TileView_IV');if(t)tile=t},true);
 const vis=t=>t&&t.isConnected&&t.offsetWidth>0;
 const getTile=()=>{if(vis(tile))return tile;const a=D.activeElement&&D.activeElement.closest&&D.activeElement.closest('.TileView_IV');if(vis(a))return a;return [...D.querySelectorAll('.TileView_IV')].find(vis)};
 const key=(code,k,kc)=>{const t=getTile();if(!t)return;try{t.focus({preventScroll:true})}catch(e){}for(const ty of['keydown','keyup']){const e=new KeyboardEvent(ty,{key:k,code,location:code.indexOf('Numpad')==0?3:0,bubbles:true,cancelable:true});Object.defineProperty(e,'keyCode',{get:()=>kc});Object.defineProperty(e,'which',{get:()=>kc});t.dispatchEvent(e)}};
 const dbl=()=>{const t=getTile();if(!t)return;const r=t.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,el=D.elementFromPoint(x,y)||t,o={bubbles:true,cancelable:true,clientX:x,clientY:y,view:window,button:0};for(const ty of['mousedown','mouseup','click','mousedown','mouseup','click'])el.dispatchEvent(new MouseEvent(ty,o));el.dispatchEvent(new MouseEvent('dblclick',Object.assign({detail:2},o)));tile=null};
 const layout=async id=>{tile=null;let b=D.getElementById(id);
  if(!b){const lb=[...D.querySelectorAll('[title]')].find(e=>/distribuci[oó]n de p[aá]gina/i.test(e.title));if(!lb)return;lb.click();for(let i=0;i<30&&!(b=D.getElementById(id));i++)await new Promise(r=>setTimeout(r,100))}
  if(!b)return;b.click();await new Promise(r=>setTimeout(r,300));
  const m=D.querySelector('.modal.in');if(m){const x=m.querySelector('[data-dismiss]');if(x)x.click()}};
 const dropSeries=cell=>{const t=getTile(),src=cell.querySelector('[draggable=true]');if(!t||!src)return;
  const cv=[...t.querySelectorAll('canvas')].sort((a,b)=>b.offsetWidth*b.offsetHeight-a.offsetWidth*a.offsetHeight)[0]||t;
  const r=t.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,sr=src.getBoundingClientRect(),dt=new DataTransfer();
  const ev=(el,ty,cx,cy)=>el.dispatchEvent(new DragEvent(ty,{bubbles:true,cancelable:true,view:window,clientX:cx,clientY:cy,dataTransfer:dt}));
  ev(src,'dragstart',sr.left+sr.width/2,sr.top+sr.height/2);setTimeout(()=>{ev(cv,'dragenter',x,y);ev(cv,'dragover',x,y);setTimeout(()=>{ev(cv,'drop',x,y);ev(src,'dragend',x,y)},40)},40)};
 const panel=D.createElement('div');panel.id='smvser';
  const act=(a,p)=>{try{fujifilm.synapse.viewer.ViewerHost.instance.executeActionByType(a,p);return true}catch(e){return false}};
  const hideP=()=>{panel.style.display='none';panel.dataset.k=''};
  const land=()=>innerWidth>innerHeight;
  // vertical: el panel sobre la barra; horizontal: junto a la barra (a la izquierda), con el CSS
  const place=()=>{panel.style.bottom=land()?'':(bar.offsetHeight+8)+'px'};
  const showP=()=>{place();panel.style.display='flex'};
  const winRow=D.createElement('div');winRow.id='smvwin';let winB=null,lastWin='';
  const hideW=()=>{if(winRow.style.display=='flex'){winRow.style.display='none';if(winB)winB.classList.remove('on')}};
  const placeW=()=>{winRow.style.bottom=land()?'':(bar.offsetHeight+6)+'px'};
  const multi=()=>{let n=0;for(const t of D.querySelectorAll('.TileView_IV'))if(vis(t)&&++n>1)return true;return false};
  const pick=(k,items)=>{if(panel.style.display=='flex'&&panel.dataset.k==k){hideP();return}hideW();panel.replaceChildren();panel.dataset.k=k;
   items.forEach(([t,fn,ic,col])=>{if(!fn){const h=D.createElement('div');h.className='h';h.textContent=t;panel.append(h);return}
    const b=D.createElement('button');if(ic)b.innerHTML=ic;b.append(t);if(col)b.style.color=col;b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();hideP();fn()});panel.append(b)});showP()};
  const svg=r=>'<svg viewBox="0 0 22 16" width="1.4em" height="1em" style="vertical-align:-.15em;margin-right:.5em" fill="none" stroke="currentColor" stroke-width="1.8">'+r+'</svg>';
  const I1=svg('<rect x="1" y="1" width="20" height="14" rx="1.5"/>'),I2=svg('<rect x="1" y="1" width="20" height="14" rx="1.5"/><path d="M1 8h20"/>'),I3=svg('<rect x="1" y="1" width="20" height="14" rx="1.5"/><path d="M11 1v14"/>');
  const plane=a=>{if(!act(a))pick('eje',[['Esta versión de Synapse no permite cambiar el eje desde Kylapse']])};
  const I4=svg('<rect x="1" y="1" width="20" height="14" rx="1.5"/><path d="M1 5.7h20M1 10.3h20"/>'),I5=svg('<rect x="1" y="1" width="20" height="14" rx="1.5"/><path d="M7.7 1v14M14.3 1v14"/>');
  const openLayout=()=>pick('lay',[['1 imagen',()=>layout('1x1').then(()=>setTimeout(()=>act('Tile1up'),400)),I1],['2 imágenes, una sobre otra',()=>layout('2x1'),I2],['2 imágenes, lado a lado',()=>layout('1x2'),I3],['3 imágenes, lado a lado',()=>layout('1x3'),I5]]);
  const KEYS=[['Bone','Numpad0','0',96],['Abdomen','Numpad1','1',97],['Lung','Numpad2','2',98]];
  const openWin=()=>{if(winRow.style.display=='flex'){hideW();return}hideP();const m=D.querySelector('ul.dropdown-context.ImageArea');let api=false;try{api=!!fujifilm.synapse.viewer.ViewerHost.instance}catch(e){}
   const items=[];if(m&&api){const seen=new Set();m.querySelectorAll('li[class^=TP_]').forEach(li=>{const a=li.getAttribute('action'),p=li.getAttribute('parameters');if(a!='ImgPresetSpecific'||!p)return;
     const sp=[...li.querySelectorAll('span')].filter(x=>!/cm-icon|shortcut/.test(x.className)).map(x=>x.textContent.trim()).find(Boolean);const sc=li.querySelector('.floatRight_shortcut');
     const n=(sp||li.textContent).replace(/\s+/g,' ').trim();if(!n||seen.has(n))return;seen.add(n);items.push([n+(sc&&/\d/.test(sc.textContent)?'  ·  '+sc.textContent.trim().split(' ')[0]:''),()=>act(a,p)])})}
   if(!items.length)KEYS.forEach(([n,c,k,kc])=>items.push([n,()=>key(c,k,kc)]));
   items.push(['Inicial',()=>{if(!(api&&act('Revert')))key('Numpad9','9',105)}]);
   // fila horizontal que queda abierta: cada toque aplica la ventana y deja marcada la última
   winRow.replaceChildren();if(multi()){const h=D.createElement('div');h.className='h';h.textContent='Toca primero la imagen que quieres cambiar';winRow.append(h)}
   items.forEach(([t,fn])=>{const b=D.createElement('button');b.textContent=t;if(t===lastWin)b.className='on';
    b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const o=winRow.querySelector('button.on');if(o)o.classList.remove('on');b.classList.add('on');lastWin=t;fn()});winRow.append(b)});
   winRow.style.display='flex';winRow.scrollLeft=0;placeW();if(winB)winB.classList.add('on')};
  const goStudy=it=>{try{if(window.opener&&!window.opener.closed&&window.opener.__SMopen){window.opener.__SMopen(it);return}}catch(e){}
   // en la pestaña del visor (marcador) studyCtx llega como window.__KYL_SC: sm.js minificado le cambia el nombre
   const sc=window.__KYL_SC||(typeof studyCtx=='function'?studyCtx:null);
   if(!sc){pick('exa',[['No pude cambiar de examen desde aquí. Vuelve a la lista de Kylapse.']]);return}
   sc(it).then(()=>{location.href='/ImageViewer/layout'})};
  const openExams=()=>{let l=null;try{l=JSON.parse(localStorage.getItem('kyl_list')||'null')}catch(e){}
   if(!l||!l.items||!l.items.length){pick('exa',[['No tengo la lista de exámenes de este paciente. Ábrelo desde la búsqueda de Kylapse.']]);return}
   pick('exa',[[(l.name||'Paciente')+' · '+l.items.length+' examen(es) con imágenes'],...l.items.map(it=>[(it.instanceEUID==l.cur?'● ':'')+it.fecha+' · '+(it.procedureModality||'')+' · '+(it.procedureDescription||'')+' ('+it.studyImageCount+')',()=>{if(it.instanceEUID!=l.cur)goStudy(it)},0,it.instanceEUID==l.cur?'#E9E4A6':0])])};
  const openAxis=()=>pick('eje',[...(multi()?[['Toca primero la imagen que quieres cambiar']]:[]),['Axial',()=>plane('Axial')],['Sagital',()=>plane('Sagittal')],['Coronal',()=>plane('Coronal')]]);
  const pickerShown=()=>[...D.querySelectorAll('.SP_ThumbnailCell_L')].some(c=>c.offsetParent);let pickTemp=false;
  const showPicker=async()=>{if(pickerShown())return false;act('SeriesPickerToggle');for(let i=0;i<20&&!pickerShown();i++)await new Promise(r=>setTimeout(r,150));return true};
  const hidePicker=()=>{if(pickerShown())act('SeriesPickerToggle')};
  let lastSer=null; // última serie que Kylapse puso: {d: descripción, g: grupo de estudio, i: posición en el grupo}; Synapse no dice cuál hay en pantalla
  const openSeries=async()=>{if(panel.style.display=='flex'&&panel.dataset.k=='ser'){hideP();if(pickTemp){pickTemp=false;hidePicker()}return}hideW();panel.dataset.k='ser';
  if(await showPicker())pickTemp=true;
  const all=[...D.querySelectorAll('.SP_ThumbnailCell_L')].filter(c=>c.offsetParent&&c.querySelector('[draggable=true]')&&c.querySelector('.SP_DescriptionText'));
  const groups=new Map();all.forEach(c=>{const g=c.closest('.SP_StudyRow_L,.SP_StudyContainer_L')||D.body;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(c)});
  const rows=[...groups.keys()];panel.replaceChildren();
  rows.forEach((row,ri)=>{const cells=groups.get(row);if(!cells.length)return;
   if(rows.length>1){const h=D.createElement('div');h.className='h';h.textContent=ri==0?'Estudio actual':'Estudio previo '+ri;panel.append(h)}
   cells.forEach((c,ci)=>{const d=c.querySelector('.SP_DescriptionText').textContent.trim();if(/^Marcadores$/i.test(d))return;const b=D.createElement('button');
    const es=lastSer&&lastSer.g==ri&&lastSer.d==d&&(lastSer.i==ci||cells.filter(x=>x.querySelector('.SP_DescriptionText').textContent.trim()==d).length==1);
    b.textContent=(es?'● ':'')+d;if(es)b.style.color='#E9E4A6';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();hideP();lastSer={d,g:ri,i:ci};dropSeries(c);if(pickTemp){pickTemp=false;setTimeout(hidePicker,1500)}});panel.append(b)})});
  if(!panel.children.length){const h=D.createElement('div');h.className='h';h.textContent='No encontré series';panel.append(h)}
  showP()};
 const SAFE=/^(cerrar|aceptar|ok|close|entendido)$/i,RISKY=/^(cancelar|no|s[ií]|si|guardar|eliminar|borrar|descartar|reintentar|salir|cerrar sesi[oó]n|yes)$/i;
 const DLG=/modal|dialog|popup|messagebox|msgbox|alert|notif|toast|bootbox/i;
 const dlgRoot=b=>{let p=b.parentElement;for(let i=0;i<10&&p&&p!==D.body;i++,p=p.parentElement){const c=String(p.className||'')+' '+(p.getAttribute('role')||'');if(DLG.test(c))return p}return null};
 const closeDlgs=()=>{for(const b of D.querySelectorAll('button,input[type=button],a.btn,.btn')){if(!b.offsetParent||b.closest('#smv,#smvser,#smvwin,#smvpill,#smvcut,#sm'))continue;const t=(b.textContent||b.value||'').trim();if(!SAFE.test(t))continue;
   let r=dlgRoot(b);if(!r){let p=b.parentElement;for(let i=0;i<6&&p&&!/zoom/i.test(p.textContent);i++)p=p.parentElement;if(p&&/zoom/i.test(p.textContent))r=p}if(!r)continue;
   if([...r.querySelectorAll('button,input[type=button],a.btn,.btn')].some(x=>x!==b&&x.offsetParent&&RISKY.test((x.textContent||x.value||'').trim())))continue;
   const cb=[...r.querySelectorAll('input[type=checkbox]')].find(x=>!x.checked&&/no (volver a )?mostrar|don.t show/i.test((x.parentElement&&x.parentElement.textContent)||''));if(cb)cb.click();
   b.click()}};
 // Se revisa cuando aparece un botón o cambia algo con cara de aviso (antes, cada 0,6 s se recorrían todos los botones,
 // lo que obliga al navegador a recalcular la pantalla mientras se pasan cortes), y además cada 3 s por si un aviso
 // aparece solo con CSS.
 let tDlg=0;const revisarDlgs=()=>{if(!tDlg)tDlg=setTimeout(()=>{tDlg=0;try{closeDlgs()}catch(e){}},120)};
 const esNuestro=n=>n.closest&&n.closest('#smv,#smvser,#smvwin,#smvpill,#smvcut,#sm'),BTN='button,input[type=button],a.btn,.btn';
 // lo barato primero: con una revisión ya agendada no se mira nada; texto y estilos de cualquier cosa que no sea aviso se saltan
 try{new MutationObserver(ms=>{if(tDlg)return;for(let j=0;j<ms.length;j++){const m=ms[j];
   if(m.type=='childList'){const a=m.addedNodes;for(let i=0;i<a.length;i++){const n=a[i];if(n.nodeType!==1)continue;
     const tg=n.tagName;if((tg=='BUTTON'||tg=='INPUT'||(n.firstElementChild&&n.querySelector(BTN)))&&!esNuestro(n)){revisarDlgs();return}}}
   else{const t=m.target,c=t.getAttribute('class');if(((c&&DLG.test(c))||t.tagName=='BUTTON')&&!esNuestro(t)){revisarDlgs();return}}}})
  .observe(D.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']})}catch(e){}
 closeDlgs();setInterval(closeDlgs,3000);
 const px=v=>Math.round(v*S)+'px';
 const st=D.createElement('style');
 const css=()=>`#smv{position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:rgba(13,26,25,.95);border-top:2px solid #76D7B5;padding:${px(6)};display:flex;flex-direction:column;gap:${px(6)};font-family:Roboto,Arial,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#smv .r{display:flex;gap:${px(6)}}
#smv button{flex:1 1 0;min-width:0;min-height:${px(44)};white-space:nowrap;overflow:hidden;font-size:${px(14)};font-weight:700;padding:${px(8)} 0;border-radius:${px(9)};border:1px solid #2E4140;background:#1B2929;color:#E6EEEC;touch-action:manipulation}
#smv button.p{color:#76D7B5;border-color:#76D7B5}
#smv button:active,#smv button.on{background:#2E7D5B;color:#FFFFFF;border-color:#76D7B5}
#smvser{position:fixed;left:${px(6)};right:${px(6)};bottom:${px(196)};max-height:55vh;overflow-y:auto;z-index:2147483647;background:rgba(13,26,25,.97);border:2px solid #76D7B5;border-radius:${px(12)};padding:${px(8)};display:none;flex-direction:column;gap:${px(6)};font-family:Roboto,Arial,sans-serif}
#smvser .h{color:#9AB0AB;font-size:${px(13)};padding:${px(4)} ${px(2)} 0}
#smvser button{font-size:${px(15)};font-weight:600;text-align:left;padding:${px(12)};border-radius:${px(9)};border:1px solid #2E4140;background:#1B2929;color:#E6EEEC}
#smvwin{position:fixed;left:${px(6)};right:${px(6)};bottom:${px(114)};height:${px(52)};box-sizing:border-box;z-index:2147483647;background:rgba(13,26,25,.97);border:1px solid #76D7B5;border-radius:${px(12)};padding:0 ${px(6)};display:none;align-items:center;gap:${px(6)};overflow-x:auto;overflow-y:hidden;scrollbar-width:none;touch-action:pan-x;font-family:Roboto,Arial,sans-serif}
#smvwin::-webkit-scrollbar{display:none}
#smvwin .h{flex:0 0 auto;max-width:${px(112)};color:#9AB0AB;font-size:${px(11)};line-height:1.15}
#smvwin button{flex:0 0 auto;height:${px(40)};padding:0 ${px(12)};font-size:${px(14)};font-weight:600;white-space:nowrap;border-radius:${px(9)};border:1px solid #2E4140;background:#1B2929;color:#E6EEEC}
#smvwin button.on{background:#2E7D5B;color:#FFFFFF;border-color:#76D7B5}
#smvpill{position:fixed;right:${px(8)};bottom:${px(8)};z-index:2147483647;font:700 ${px(15)} Roboto,Arial,sans-serif;padding:${px(10)} ${px(14)};border-radius:${px(20)};border:0;background:#2E7D5B;color:#FFFFFF;display:none}
@media (orientation:landscape){
#smv{right:auto;top:0;box-sizing:border-box;width:${px(148)};border-top:0;border-right:2px solid #76D7B5;padding:${px(6)} ${px(6)} ${px(6)} max(${px(6)},env(safe-area-inset-left));display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(5,minmax(${px(44)},1fr));gap:${px(6)}}
#smv .r{display:contents}
#smv button{font-size:${px(12)};padding:0 ${px(1)}}
#smv .r:last-child button:last-child{grid-column:1/-1}
#smvser{left:${px(158)};right:auto;width:min(${px(360)},60vw);bottom:${px(6)};max-height:calc(100vh - ${px(12)})}
#smvwin{left:${px(158)};right:15vw;bottom:${px(6)}}
#smvpill{right:auto;left:${px(8)}}}`;
 st.textContent=css();
 D.head.append(st);
 const bar=D.createElement('div');bar.id='smv';
 const pill=D.createElement('button');pill.id='smvpill';pill.textContent='Herramientas';
 const mk=(txt,cls,down,hold)=>{const b=D.createElement('button');b.textContent=txt;if(cls)b.className=cls;let t1,t2;const stop=()=>{clearTimeout(t1);clearInterval(t2)};
  b.addEventListener('pointerdown',e=>{e.preventDefault();down();if(hold){t1=setTimeout(()=>{t2=setInterval(()=>{down();down()},22)},300)}});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,stop));b.addEventListener('click',e=>e.preventDefault());return b};
 const row=(...b)=>{const r=D.createElement('div');r.className='r';r.append(...b);return r};
 const lay=mk('',0,openLayout);lay.innerHTML=svg('<rect x="1" y="1" width="9" height="14" rx="1.5"/><rect x="12" y="1" width="9" height="14" rx="1.5"/>').replace('margin-right:.5em','margin-right:.15em')+'▾';lay.setAttribute('aria-label','Distribución');
 let tool=null,tgt=null;const TOOLS={roi:['AnnEllipse','KeyE','e',69],rul:['AnnRuler','KeyR','r',82]};
 const setTool=k=>{const was=tool;tool=null;medB.classList.remove('on');medB.textContent='Medir ▾';if(was){act('DefaultCLM')}
  if(!k||was===k)return;const T=TOOLS[k];if(!act(T[0]))key(T[1],T[2],T[3]);tool=k;medB.classList.add('on');medB.textContent=(k=='roi'?'ROI':'Regla')+' ●'};
 const openMed=()=>pick('med',[['Elige, toca la imagen y arrastra el dedo. Queda encendido hasta que lo apagues; mientras, los cortes se cambian con ▲▼.'],[(tool=='roi'?'● ':'')+'ROI',()=>setTool(tool=='roi'?null:'roi'),0,tool=='roi'?'#E9E4A6':0],[(tool=='rul'?'● ':'')+'Regla',()=>setTool(tool=='rul'?null:'rul'),0,tool=='rul'?'#E9E4A6':0],...(tool?[['Apagar',()=>setTool(null)]]:[])]);
 const medB=mk('Medir ▾','p',openMed);
 let lp=null;const fire=(ty,t,el)=>{const x=t.clientX,y=t.clientY;if(ty=='mousedown'||!lp)lp={x,y};const o={bubbles:true,cancelable:true,view:window,clientX:x,clientY:y,screenX:t.screenX==null?x:t.screenX,screenY:t.screenY==null?y:t.screenY,button:0,buttons:ty=='mouseup'||ty=='click'?0:1,detail:1,movementX:x-lp.x,movementY:y-lp.y};lp={x,y};(el||D.elementFromPoint(x,y)||D.body).dispatchEvent(new MouseEvent(ty,o))};
 const onTile=(x,y)=>{const el=D.elementFromPoint(x,y);return el&&!el.closest('#smv,#smvser,#smvwin,#smvpill,#smvcut')&&el.closest('.TileView_IV')?el:null};
 const delAt=(x,y,el)=>{try{navigator.vibrate&&navigator.vibrate(35)}catch(e){}const was=tool;if(was)key('Escape','Escape',27);
  setTimeout(()=>{const p={clientX:x,clientY:y};fire('mousemove',p,el);fire('mousedown',p,el);fire('mouseup',p,el);fire('click',p,el);
   setTimeout(()=>{key('Delete','Delete',46);if(was)setTimeout(()=>act(TOOLS[was][0]),80)},80)},60)};
 // borde derecho: deslizar arriba/abajo cambia de corte (con ROI o Regla encendida no: se mide en toda la imagen y los cortes van con ▲▼)
 let sc=null;
 const curFrame=()=>{try{const f=fujifilm.synapse.viewer.MainViewModel.getInstance().getTileInFocus().getParentFrame();const n=f.getFrameModel().getImageDataArray().length;return n>1?{f,n}:null}catch(e){return null}};
 // Indicador de corte: franja fina en el borde derecho de la imagen con un marcador y la etiqueta «148/412» (solo mientras cambia).
 // Vive en un shadow root: sus cambios no pasan por los observadores de la página. No lee el diseño al actualizar: el alto útil se
 // mide al arrancar, al girar/cambiar tamaño, al ocultar/mostrar la barra y al empezar un deslizamiento; actualizar es solo transform + texto.
 const cu={off:1,i:-1,n:0,on:0,T:-1,H:0,mh:0,y:-1,v:0,until:0,tm:0,raf:0,hs:null,hl:null};
 const cuBuild=()=>{try{const h=D.createElement('div');h.id='smvcut';h.style.cssText='position:fixed;right:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483646';
  const r=h.attachShadow({mode:'open'}),sy=D.createElement('style');
  const cuCss=()=>`#s{position:fixed;right:0;top:0;width:${px(4)};height:0;display:none;pointer-events:none;background:rgba(118,215,181,.3);border-radius:${px(2)} 0 0 ${px(2)}}
#m{position:absolute;right:0;top:0;width:${px(8)};height:${px(18)};border-radius:${px(4)} 0 0 ${px(4)};background:rgba(118,215,181,.92);will-change:transform;pointer-events:none}
#l{position:absolute;right:100%;top:50%;margin-right:${px(6)};transform:translateY(-50%);padding:${px(2)} ${px(7)};border-radius:${px(8)};background:rgba(13,26,25,.9);color:#E6EEEC;font:700 ${px(12)} Roboto,Arial,sans-serif;white-space:nowrap;opacity:0;transition:opacity .25s;pointer-events:none}
#s.v #l{opacity:1}`;sy.textContent=cuCss();cu.css=cuCss;
  r.innerHTML='<div id=s><div id=m><div id=l></div></div></div>';r.prepend(sy);
  cu.hs=r.getElementById('s');cu.hm=r.getElementById('m');cu.hl=r.getElementById('l');cu.sy=sy;cu.mh=Math.round(18*S);D.body.append(h);cu.off=0}catch(e){cu.off=1}};
 const cuPos=()=>{if(!cu.on)return;const y=cu.n>1?Math.round(cu.i/(cu.n-1)*Math.max(0,cu.H-cu.mh)):0;if(y!==cu.y){cu.y=y;cu.hm.style.transform='translateY('+y+'px)'}};
 const cuMide=()=>{if(cu.off)return;let a=1e9,z=0,k=0;for(const t of D.querySelectorAll('.TileView_IV')){if(!vis(t))continue;const r=t.getBoundingClientRect();a=Math.min(a,r.top);z=Math.max(z,r.bottom);k++}
  if(!k){a=0;z=0}else if(!land()&&bar.style.display!='none')z=Math.min(z,bar.getBoundingClientRect().top);
  a=Math.max(0,Math.round(a));z=Math.min(innerHeight,Math.round(z));const H=Math.max(0,z-a);cu.mh=Math.round(18*S);
  if(a!==cu.T||H!==cu.H){cu.T=a;cu.H=H;cu.hs.style.top=a+'px';cu.hs.style.height=H+'px';cu.y=-1}
  cu.hs.style.display=cu.on&&H>cu.mh*2?'block':'none';cuPos()};
 const cuLb=()=>{cu.tm=0;const r=cu.until-pnow();if(r>30){cu.tm=setTimeout(cuLb,r);return}if(cu.v){cu.v=0;cu.hs.classList.remove('v')}};
 const cuSet=(i,n,quiet)=>{if(cu.off||(cu.on&&i===cu.i&&n===cu.n))return;cu.i=i;cu.n=n;
  if(!cu.on){cu.on=1;cu.T=-1;cuMide()}cuPos();cu.hl.textContent=(i+1)+'/'+n;
  if(!quiet){cu.until=pnow()+1200;if(!cu.v){cu.v=1;cu.hs.classList.add('v')}if(!cu.tm)cu.tm=setTimeout(cuLb,1200)}};
 const cuLee=()=>{if(cu.off||D.hidden)return;const f=curFrame();
  if(!f){if(cu.on){cu.on=0;cu.i=-1;cu.n=0;cu.hs.style.display='none'}return}
  let i;try{i=f.f.getStartImageIndex()}catch(e){return}cuSet(i,f.n,!cu.on)};
 const cuYa=()=>{if(!cu.raf)cu.raf=requestAnimationFrame(()=>{cu.raf=0;cuLee()})};
 const jump=()=>{sc.raf=0;if(!sc.fr)return;const per=Math.max(0.4,Math.min(2,innerHeight*0.7/sc.fr.n));const tgt=Math.max(0,Math.min(sc.fr.n-1,sc.i0+Math.round((sc.y-sc.y0)/per)));
  if(tgt!==sc.last){sc.last=tgt;const t0=pnow();try{sc.fr.f.setStartImageIndex(tgt,true);cuSet(tgt,sc.fr.n)}catch(e){sc.fr=null}tm(T=>T.cut(t0))}};
 addEventListener('touchstart',e=>{if(tool||e.touches.length!=1)return;const t=e.touches[0];if(t.clientX<innerWidth*0.86||!onTile(t.clientX,t.clientY))return;
  e.preventDefault();e.stopImmediatePropagation();const fr=curFrame();let i0=0;try{i0=fr?fr.f.getStartImageIndex():0}catch(x){}if(fr)cuMide();sc={y0:t.clientY,y:t.clientY,acc:0,fr,i0,last:i0,raf:0}},{capture:true,passive:false});
 addEventListener('touchmove',e=>{if(!sc)return;e.preventDefault();e.stopImmediatePropagation();const y=e.touches[0].clientY;
  if(sc.fr){sc.y=y;if(!sc.raf)sc.raf=requestAnimationFrame(jump);return}
  sc.acc+=y-sc.y;sc.y=y;while(sc.acc>=1.2){key('ArrowDown','ArrowDown',40);sc.acc-=1.2}while(sc.acc<=-1.2){key('ArrowUp','ArrowUp',38);sc.acc+=1.2}},{capture:true,passive:false});
 const scEnd=e=>{if(!sc)return;e.preventDefault();e.stopImmediatePropagation();if(!e.touches.length)sc=null};
 addEventListener('touchend',scEnd,{capture:true,passive:false});addEventListener('touchcancel',scEnd,{capture:true,passive:false});
 // Precarga de la serie. El visor pide cada corte como imagen (img /ViewerService/api/wado) recién al mostrarlo, y eso se ve
 // como «descargando» al deslizar. Se aprende la forma de la dirección de los pedidos que el visor ya hizo, se busca en los
 // cortes de la serie la propiedad cuyo valor es el parámetro que cambia entre cortes, y se bajan todos (4 a la vez, desde el
 // corte actual hacia afuera) a la memoria de esta pestaña; cuando el visor pide un corte ya bajado, recibe esa copia.
 // Nada se guarda en el teléfono: vive en memoria mientras el visor está abierto. Tope según la memoria del teléfono
 // (navigator.deviceMemory, en GB): 60 MB con 2 GB o menos, 120 MB con 4, 200 MB con 8. Al pasarlo salen primero los cortes
 // de otras series (los usados hace más tiempo); si la serie actual sola no cabe, se deja de bajar y quedan los cortes más
 // cercanos al actual, que son los primeros que se bajan (antes se botaban esos mismos para hacer espacio).
 // Chrome guarda solo 250 pedidos en performance (comprobado: después de 250 no anota más). El visor pide cientos de
 // cortes, y la precarga y el chequeo del examen leen los últimos: sin esto, desde la segunda o tercera serie la precarga
 // ya no encuentra pedidos nuevos. Se agranda y, si igual se llena, se vacía para que entren los nuevos.
 try{performance.setResourceTimingBufferSize(3000);performance.addEventListener('resourcetimingbufferfull',()=>{try{performance.clearResourceTimings()}catch(e){}})}catch(e){}
 const MB=1048576,dmem=+navigator.deviceMemory||4,TOPE=(dmem>=8?200:dmem>=4?120:60)*MB;
 const PRE={arranque:false,sid:0,map:new Map(),bytes:0,ok:0,tot:0,t0:0,ms:0,hits:0,why:'esperando',fm:null,busy:false,done:false,param:'',vol:new Set()};
 const WADO=/\/ViewerService\/api\/wado\?/i;
 const aUrl=u=>{try{return new URL(String(u),location.href)}catch(e){return null}};
 const clave=u=>{const x=aUrl(u);if(!x)return null;const p=new URLSearchParams(x.search);PRE.vol.forEach(k=>p.delete(k));p.sort();return x.pathname.toLowerCase()+'?'+p};
 const nombres=d=>{const s=new Set();let p=d;for(let k=0;p&&k<4&&p!==Object.prototype;k++,p=Object.getPrototypeOf(p))Object.getOwnPropertyNames(p).forEach(m=>s.add(m));return [...s]};
 const leer=(d,m)=>{try{return d[m]}catch(e){return undefined}};
 const listo=d=>{const v=leer(d,'isLoaded');try{return typeof v=='function'?!!v.call(d):v===true}catch(e){return false}};
 const pareceAzar=vs=>vs.every(v=>/^\d{10,}$|^[0-9a-f-]{16,}$/i.test(v||''));
 // Cómo sacar de un corte el valor del parámetro de la dirección: una propiedad de texto, un método sin argumentos cuyo nombre
 // habla de uid/clave (p. ej. getDicomCacheKey()), o una propiedad de un objeto anidado; si el valor viene dentro de un texto
 // más largo, se toma la pieza (separada por lo que no es número ni punto) en la misma posición.
 const SUG=/uid|key|instance|sop|object|clave/i;
 const candidatos=d=>{const o=[];for(const n of nombres(d)){const x=leer(d,n);
   if(typeof x=='string')o.push([n,dd=>leer(dd,n)]);
   else if(typeof x=='function'&&x.length===0&&/^get/.test(n)&&SUG.test(n))o.push([n+'()',dd=>{try{return dd[n]()}catch(e){return undefined}}]);
   else if(x&&typeof x=='object'&&!Array.isArray(x)&&SUG.test(n))for(const m of nombres(x).slice(0,60)){if(typeof leer(x,m)=='string')o.push([n+'.'+m,dd=>{const y=leer(dd,n);return y&&leer(y,m)}])}}
  return o};
 const extractor=(d,v)=>{for(const [,get] of candidatos(d)){const x=get(d);if(typeof x!='string')continue;if(x===v)return get;
   if(x.includes(v)){const p=x.split(/[^0-9.]+/),i=p.indexOf(v);if(i>=0)return dd=>{const y=get(dd);return typeof y=='string'?y.split(/[^0-9.]+/)[i]:undefined}}}
  return null};
 const pistas=d=>{if(!d)return '-';return candidatos(d).filter(([n])=>SUG.test(n)).slice(0,6).map(([n,get])=>{const x=get(d);return n+'='+(typeof x=='string'?x.replace(/\d+/g,'#').slice(0,40):typeof x)}).join(' ')||'ninguna'};
 function aprender(arr){
  const us=performance.getEntriesByType('resource').filter(r=>r.initiatorType=='img'&&WADO.test(r.name)).slice(-150).map(r=>aUrl(r.name)).filter(Boolean);
  if(!us.length)return {why:'esperando pedidos del visor'};
  const muestra=arr.slice(0,Math.min(arr.length,400));
  // la clave del corte: un parámetro cuyo valor sale de un corte de ESTA serie y es distinto en cada corte
  let param=null,prop=null;
  buscar:for(let n=us.length-1;n>=0;n--){const u=us[n];for(const [k,v] of u.searchParams){if(!v||v.length<6)continue;
    for(const d of muestra){const f=extractor(d,v);if(!f)continue;
     const vs=new Set(muestra.map(dd=>{try{return f(dd)}catch(e){return undefined}}).filter(x=>typeof x=='string'&&x));
     if(vs.size>=Math.max(2,Math.floor(muestra.length*0.9))){param=k;prop=f;break buscar}}}}
  if(!param)return {why:'sin clave del corte (parámetros: '+[...us[us.length-1].searchParams.keys()].join(',')+'; pistas: '+pistas(muestra[0])+')'};
  // solo los pedidos de esta serie; el último es el molde (ventana y tamaño de ahora)
  const vs=new Set(arr.map(d=>{try{return prop(d)}catch(e){return undefined}}));
  const mios=us.filter(u=>vs.has(u.searchParams.get(param)));
  const tpl=mios[mios.length-1];
  const vol=new Set();for(const k of new URLSearchParams(tpl.search).keys()){if(k===param)continue;const vals=[...new Set(mios.map(u=>u.searchParams.get(k)))];if(vals.length>1&&pareceAzar(vals))vol.add(k)}
  return {tpl,param,prop,vol};
 }
 const guardar=(k,url,n)=>{PRE.map.set(k,{url,n,t:Date.now(),s:PRE.sid});PRE.bytes+=n;if(PRE.bytes<=TOPE)return true;
  const vs=[...PRE.map.entries()].filter(([,e])=>e.s!==PRE.sid).sort((a,b)=>a[1].t-b[1].t);
  for(const [kk,e] of vs){if(PRE.bytes<=TOPE*0.8)break;try{URL.revokeObjectURL(e.url)}catch(x){}PRE.map.delete(kk);PRE.bytes-=e.n}
  if(PRE.bytes<=TOPE)return true;try{URL.revokeObjectURL(url)}catch(x){}PRE.map.delete(k);PRE.bytes-=n;return false};
 // el visor recibe la copia en memoria; si lee .src de vuelta, ve la dirección que pidió
 try{const ds=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
  const cambiar=(img,v)=>{const s=String(v);if(WADO.test(s)){const e=PRE.map.get(clave(s));if(e){PRE.hits++;e.t=Date.now();img.__kylSrc=s;return e.url}}img.__kylSrc=null;return v};
  Object.defineProperty(HTMLImageElement.prototype,'src',{configurable:true,enumerable:ds.enumerable,get(){return this.__kylSrc||ds.get.call(this)},set(v){ds.set.call(this,cambiar(this,v))}});
  const sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){if(this instanceof HTMLImageElement&&String(n).toLowerCase()=='src')v=cambiar(this,v);return sa.call(this,n,v)};
 }catch(e){PRE.why='sin intercepción: '+String(e&&e.message||e).slice(0,60)}
 // Si cambió la serie mientras bajaba la anterior, se corta esa (sus obreros miran PRE.fm) para empezar la nueva enseguida.
 async function precargar(){if(!PRE.arranque)return;const fr=curFrame();
  if(PRE.busy){try{if(fr&&fr.f.getFrameModel()!==PRE.fm){PRE.fm=null;PRE.why='cambió la serie'}}catch(e){}return}
  if(!fr)return;let fm,arr;try{fm=fr.f.getFrameModel();arr=fm.getImageDataArray()}catch(e){return}
  if(PRE.fm===fm&&PRE.done)return;
  const a=aprender(arr);if(a.why){PRE.why=a.why;return}
  if(PRE.fm!==fm)PRE.sid++;PRE.busy=true;PRE.fm=fm;PRE.done=false;PRE.param=a.param;PRE.vol=a.vol;PRE.why='';PRE.ok=0;PRE.t0=pnow();tm(T=>T.mark('precarga'));
  let i0=0;try{i0=fr.f.getStartImageIndex()}catch(e){}
  const orden=[];for(let s=0;orden.length<arr.length&&s<arr.length;s++){if(i0+s<arr.length)orden.push(i0+s);if(s&&i0-s>=0)orden.push(i0-s)}
  const cola=[];for(const i of orden){const d=arr[i];if(listo(d))continue;const v=a.prop(d);if(typeof v!='string'||!v)continue;
   const u=new URL(a.tpl.href);u.searchParams.set(a.param,v);const k=clave(u.href);const e=PRE.map.get(k);if(e)e.s=PRE.sid;else cola.push([u.href,k])}
  PRE.tot=cola.length;let corte=false,lleno=false;
  const obrero=async()=>{while(cola.length&&!corte&&!lleno&&PRE.fm===fm){const [u,k]=cola.shift();
   try{const r=await fetch(u,{credentials:'same-origin',priority:'low'});if(!r.ok){PRE.why='HTTP '+r.status;corte=true;break}const b=await r.blob();if(guardar(k,URL.createObjectURL(b),b.size))PRE.ok++;else if(!lleno){lleno=true;PRE.why='memoria: tope '+Math.round(TOPE/MB)+' MB, quedan los cortes más cercanos'}}catch(e){PRE.why='red: '+String(e&&e.message||e).slice(0,40);corte=true}}};
  try{await Promise.all([obrero(),obrero(),obrero(),obrero()])}finally{PRE.ms=Math.round(pnow()-PRE.t0);PRE.busy=false;PRE.done=(lleno||!corte)&&PRE.fm===fm;tm(T=>T.measure('precarga','precarga',PRE.ok+'/'+PRE.tot+' cortes'))}}
 // prioridad baja: los cortes que pide el visor (los que se están mirando) pasan primero
 setInterval(()=>{precargar().catch(()=>{PRE.busy=false})},1000);
 // ¿El visor abrió el examen que se pidió? Pedido: el contexto que Kylapse dejó justo antes de abrir esta página. En pantalla:
 // el identificador de estudio que más se repite en los pedidos de cortes (la serie a la vista pide decenas). Solo se avisa
 // con evidencia clara de otro examen; si los pedidos no traen el estudio, no se dice nada.
 const EST={pedido:null,visto:null,ok:null};
 try{const kc=JSON.parse(localStorage.getItem('kyl_ctx')||'null'),t0=performance.timeOrigin||0;
  if(kc&&kc.kv&&kc.t<=t0+3000&&t0-kc.t<120e3){const kv=kc.kv,j=k=>{try{return JSON.parse(kv[k])||{}}catch(e){return {}}};
   // lo necesario para volver a pedirlo con studyCtx aunque no esté en la lista guardada (p. ej. si vino por N.º de acceso)
   EST.pedido={iu:String(j('currentStudyUuid').studyInstanceId||'').trim(),su:String(kv.currentStudyUid||'').trim(),
    r:{instanceEUID:j('currentStudyUuid').studyInstanceId,studyUID:kv.currentStudyUid,patientUUID:j('currentPatientUuid').patientUuid,dataSource:kv.CurrentDataSource,procedureModality:j('currentStudyData').modality,risStudyEUID:kv.accessionNumber}}}}catch(e){}
 const SK=/^study(instance)?(uid|iuid|id)$/i;
 const estudioVisto=()=>{const n=new Map();try{performance.getEntriesByType('resource').forEach(r=>{if(!WADO.test(r.name))return;const u=aUrl(r.name);if(!u)return;for(const [k,v] of u.searchParams)if(SK.test(k)&&v){n.set(v.trim(),(n.get(v.trim())||0)+1);break}})}catch(e){}
  let v=null,c=0;n.forEach((x,k)=>{if(x>c){c=x;v=k}});return v?{v,n:c,distintos:n.size}:null};
 const corto=v=>v?'…'+String(v).slice(-6):'-',ulInfo=()=>{const u=window.__KYL_UL;return u&&u.info?u.info():['unload: sin puente']},salInfo=()=>{const x=window.__KYL_SAL;return x&&x.lineas?x.lineas():[]};
 const estInfo=()=>{if(!EST.pedido)return 'estudio: sin pedido reciente de Kylapse';const e=EST.visto||estudioVisto();
  return 'estudio: pedido '+corto(EST.pedido.iu)+(e?' · en pantalla '+corto(e.v)+' ('+e.n+' cortes) · '+((e.v==EST.pedido.iu||e.v==EST.pedido.su)?'coincide':'NO coincide'):' · los pedidos de cortes no traen el estudio')};
 const reabrir=()=>{const p=EST.pedido;let it=null;try{const l=JSON.parse(localStorage.getItem('kyl_list')||'null');it=l&&l.items&&l.items.find(x=>x.instanceEUID==p.iu)}catch(e){}
  try{sessionStorage.setItem('kyl_reab',p.iu)}catch(e){}goStudy(it||p.r)};
 (async()=>{if(!EST.pedido||!EST.pedido.iu)return;const p=EST.pedido;
  for(let i=0;i<600&&![...D.querySelectorAll('.TileView_IV')].some(vis);i++)await new Promise(r=>setTimeout(r,100));
  for(const s of [5,10,20]){await new Promise(r=>setTimeout(r,s*1000));const e=estudioVisto();if(!e||e.n<3)continue;EST.visto=e;EST.ok=e.v==p.iu||e.v==p.su;
   tm(T=>T.measure('visor: examen '+(EST.ok?'correcto':'distinto del pedido')));if(EST.ok){try{sessionStorage.removeItem('kyl_reab')}catch(x){}return}
   let otra=false;try{otra=sessionStorage.getItem('kyl_reab')==p.iu}catch(x){}
   pick('estudio',otra?[['Synapse vuelve a mostrar un examen distinto del que elegiste.'],['Vuelve a la lista y ábrelo de nuevo. Si se repite, manda una captura de esto a Alberto.'],...ulInfo().map(t=>[t]),['Cerrar',()=>{}]]
    :[['El visor abrió un examen distinto del que elegiste (Synapse no alcanzó a cerrar el anterior).'],['Abrir el que elegí',reabrir],['Seguir con este',()=>{}]]);return}})();
 // ROI / Regla: el dedo dibuja; mantener apretado sin mover borra la medida
 let pend=null,lpT=0;
 addEventListener('touchstart',e=>{if(!tool||e.touches.length!=1)return;const t=e.touches[0],el=onTile(t.clientX,t.clientY);if(!el)return;
  e.preventDefault();e.stopImmediatePropagation();pend={x:t.clientX,y:t.clientY,el};clearTimeout(lpT);lpT=setTimeout(()=>{if(pend&&!tgt){const p=pend;pend=null;delAt(p.x,p.y,p.el)}},600)},{capture:true,passive:false});
 addEventListener('touchmove',e=>{if(!pend&&!tgt)return;e.preventDefault();e.stopImmediatePropagation();const t=e.touches[0];
  if(pend&&!tgt){if(Math.hypot(t.clientX-pend.x,t.clientY-pend.y)<7)return;clearTimeout(lpT);tgt=pend.el;const p0={clientX:pend.x,clientY:pend.y};pend=null;fire('mousemove',p0,tgt);fire('mousedown',p0,tgt)}
  fire('mousemove',t,tgt)},{capture:true,passive:false});
 const endT=e=>{if(!pend&&!tgt)return;e.preventDefault();e.stopImmediatePropagation();clearTimeout(lpT);pend=null;if(!tgt)return;const t=e.changedTouches[0];fire('mouseup',t,tgt);fire('click',t,tgt);tgt=null};
 addEventListener('touchend',endT,{capture:true,passive:false});addEventListener('touchcancel',endT,{capture:true,passive:false});
 // sin herramienta: mantener apretado sobre una medida la borra (no interfiere con los gestos de Synapse)
 let lp2=null;
 addEventListener('touchstart',e=>{clearTimeout(lp2&&lp2.t);lp2=null;if(tool||e.touches.length!=1)return;const t=e.touches[0],el=onTile(t.clientX,t.clientY);if(!el)return;
  lp2={x:t.clientX,y:t.clientY,el,t:setTimeout(()=>{if(lp2){const p=lp2;lp2=null;delAt(p.x,p.y,p.el)}},700)}},{capture:true,passive:true});
 addEventListener('touchmove',e=>{if(!lp2)return;const t=e.touches[0];if(e.touches.length!=1||Math.hypot(t.clientX-lp2.x,t.clientY-lp2.y)>10){clearTimeout(lp2.t);lp2=null}},{capture:true,passive:true});
 addEventListener('touchend',()=>{if(lp2){clearTimeout(lp2.t);lp2=null}},{capture:true,passive:true});
 try{let mv=D.querySelector('meta[name=viewport]');if(!mv){mv=D.createElement('meta');mv.name='viewport';D.head.append(mv)}mv.content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'}catch(e){}
 {const st=D.createElement('style');st.textContent='html,body{touch-action:pan-x pan-y}.MainView_IV,.TileView_IV,.TileView_IV *{touch-action:none}';D.head.append(st)}
 // dos dedos: pellizco = zoom (MAYÚS+Z), arrastre paralelo = encuadre (MAYÚS+X)
 let pz=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),mid=t=>({x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
 addEventListener('touchstart',e=>{if(e.touches.length!=2)return;const m=mid(e.touches),el=onTile(m.x,m.y);if(!el)return;e.preventDefault();e.stopImmediatePropagation();
  if(lp2){clearTimeout(lp2.t);lp2=null}clearTimeout(lpT);pend=null;sc=null;if(tgt){fire('mouseup',e.touches[0],tgt);tgt=null}
  pz={d0:dist(e.touches),m0:m,el,mode:null}},{capture:true,passive:false});
 addEventListener('touchmove',e=>{if(!pz)return;e.preventDefault();e.stopImmediatePropagation();if(e.touches.length<2)return;const d=dist(e.touches),m=mid(e.touches);
  if(!pz.mode){const dd=Math.abs(d-pz.d0),dm=Math.hypot(m.x-pz.m0.x,m.y-pz.m0.y);if(Math.max(dd,dm)<14)return;
   pz.mode=dm>dd?'pan':'zoom';if(!act(pz.mode=='pan'?'IntPanMode':'IntZoomMode')){pz.mode='x';return}const p0={clientX:pz.m0.x,clientY:pz.m0.y};fire('mousemove',p0,pz.el);fire('mousedown',p0,pz.el);pz.d0=d}
  if(pz.mode=='zoom')fire('mousemove',{clientX:pz.m0.x,clientY:pz.m0.y-(d-pz.d0)*0.8},pz.el);else if(pz.mode=='pan')fire('mousemove',{clientX:m.x,clientY:m.y},pz.el)},{capture:true,passive:false});
 const pzEnd=e=>{if(!pz)return;e.preventDefault();if(e.touches.length){e.stopImmediatePropagation();return}
  if(pz.mode=='zoom'||pz.mode=='pan'){fire('mouseup',{clientX:lp?lp.x:pz.m0.x,clientY:lp?lp.y:pz.m0.y},pz.el);if(tool){const T=TOOLS[tool];setTimeout(()=>act(T[0]),50)}}pz=null};
 addEventListener('touchend',pzEnd,{capture:true,passive:false});addEventListener('touchcancel',pzEnd,{capture:true,passive:false});
 // tiempos ocultos: cinco toques rápidos en «Eje ▾» los muestran
 // Carga de cortes (para hacer la precarga): solo nombres, conteos y tiempos; los números de las direcciones van tapados.
 const carga=()=>{const o=[];const tap=u=>String(u).split('?')[0].replace(/^https?:\/\/[^/]+/,'').replace(/[0-9a-f]{8,}|\d+/gi,'#').slice(-90);
  try{const fr=curFrame();if(!fr){o.push('carga: sin serie')}else{const arr=fr.f.getFrameModel().getImageDataArray(),x=arr[0];
   const fn=new Set();let p=x;for(let k=0;p&&k<4;k++,p=Object.getPrototypeOf(p))Object.getOwnPropertyNames(p).forEach(m=>{try{if(/load|cach|fetch|pixel|ready|status|request|decod|prog/i.test(m))fn.add(m+(typeof x[m]=='function'?'()':''))}catch(e){}});
   const lc=arr.filter(listo).length;
   o.push('carga: '+lc+'/'+arr.length+' cortes','métodos: '+([...fn].slice(0,30).join(' ')||'-'))}}catch(e){o.push('carga: '+String(e&&e.message||e).slice(0,80))}
  o.push('precarga: '+PRE.ok+'/'+PRE.tot+' cortes'+(PRE.ms?' en '+PRE.ms+' ms':PRE.busy?' (bajando)':'')+' · '+Math.round(PRE.bytes/MB)+' de '+Math.round(TOPE/MB)+' MB · usados '+PRE.hits+(PRE.param?' · clave '+PRE.param:'')+(PRE.why?' · '+PRE.why:''));
  try{const rs=performance.getEntriesByType('resource').filter(r=>/xmlhttprequest|fetch|img|other/.test(r.initiatorType)&&/view|image|pixel|frame|dicom|wado|render|tile/i.test(r.name));
   const ds=rs.map(r=>r.duration).sort((a,b)=>a-b),q=f=>ds.length?Math.round(ds[Math.min(ds.length-1,Math.floor(f*ds.length))]):0,kb=rs.reduce((t,r)=>t+(r.transferSize||0),0)/1024;
   o.push('pedidos de imagen: '+rs.length+' · mediana '+q(.5)+' ms · p95 '+q(.95)+' ms · '+Math.round(kb)+' KB');
   [...new Set(rs.slice(-40).map(r=>r.initiatorType+' '+tap(r.name)))].slice(-4).forEach(u=>o.push('forma: '+u))}catch(e){}
  try{const V=fujifilm.synapse.viewer,ks=[];for(const nm of Object.keys(V))if(/action/i.test(nm)&&V[nm]&&typeof V[nm]=='object')Object.keys(V[nm]).forEach(k=>{if(/load|cine|cach|fetch|prel|stack/i.test(k))ks.push(k)});o.push('acciones: '+(ks.slice(0,20).join(' ')||'-'))}catch(e){}
  return o};
 const showTimes=()=>pick('tiempos',[['Tiempos de esta pantalla. Quedan solo en este teléfono mientras está abierta; no se envían.'],...(T?T.show():['Sin medición']).map(t=>[t]),...carga().map(t=>[t]),[estInfo()],['inicio: '+(INI.pasos.join(' → ')||'-')],['selector: '+miniaturas().length+' miniaturas ('+miniaturas(true).length+' a la vista) · barra '+(spVisible()?'a la vista':'oculta')],...ulInfo().map(t=>[t]),...salInfo().map(t=>[t]),['Cerrar',()=>{}]]);
 let nTap=0,tTap=0;const ejeTap=()=>{const n=Date.now();nTap=n-tTap<700?nTap+1:1;tTap=n;if(nTap>=5){nTap=0;showTimes();return}openAxis()};
 (async()=>{for(let i=0;i<900;i++){if([...D.querySelectorAll('.TileView_IV')].some(vis)){tm(T=>T.measure('visor: primer cuadro'));return}await new Promise(r=>setTimeout(r,100))}})();
 // Al abrir: una sola imagen, en TC la serie venosa axial y, al final, el selector de series (la barra de arriba) cerrado.
 // No se supone cómo parte el selector: con «unload» funcionando otra vez, Synapse puede recordar que quedó cerrado (o
 // abrirlo de nuevo al terminar de cargar). Si hace falta se abre para elegir la serie, se cierra al final revisando que
 // quede cerrado, y durante 30 s se vuelve a cerrar si Synapse lo reabre (salvo que el usuario toque fuera de la imagen).
 const INI=window.__KYL_INI={selector:'',serie:'',pasos:[]},paso=x=>{INI.pasos.push(x);if(INI.pasos.length>12)INI.pasos.shift()};
 const zz=ms=>new Promise(r=>setTimeout(r,ms));
 const miniaturas=soloVisibles=>[...D.querySelectorAll('.SP_ThumbnailCell_L')].filter(c=>c.querySelector('[draggable=true]')&&c.querySelector('.SP_DescriptionText')&&(!soloVisibles||c.offsetParent));
 // barra del selector a la vista (elementos con clase SP_…), aunque todavía no tenga miniaturas
 const spVisible=()=>[...D.querySelectorAll('[class^="SP_"],[class*=" SP_"]')].some(e=>e.offsetParent&&e.offsetHeight>0);
 // Con el selector cerrado Synapse no dibuja las miniaturas: no sirve esperar a que aparezcan solas (eso dejaba la serie
 // venosa para después de 15 s, o nunca). Se abre si está cerrado y se esperan; si no aparecen y la barra quedó cerrada (quizá
 // estaba abierta cargando y se cerró), se vuelve a abrir y se espera otro poco.
 const abrirSelector=async yaPedido=>{if(miniaturas(true).length)return true;
  if(!yaPedido&&!spVisible()){act('SeriesPickerToggle');paso('abrí el selector')}
  for(let i=0;i<40&&!miniaturas(true).length;i++)await zz(150);
  if(!miniaturas(true).length&&!spVisible()){act('SeriesPickerToggle');paso('lo abrí de nuevo');for(let i=0;i<40&&!miniaturas(true).length;i++)await zz(150)}
  return miniaturas(true).length>0};
 const cerrarSelector=async()=>{for(let k=0;k<2&&pickerShown();k++){act('SeriesPickerToggle');for(let i=0;i<20&&pickerShown();i++)await zz(150)}paso(pickerShown()?'selector sigue abierto':'selector cerrado')};
 const modalidad=()=>{let mod='';try{mod=JSON.parse(JSON.parse(localStorage.getItem('kyl_ctx')).kv.currentStudyData).modality||''}catch(e){}
  if(!mod)try{mod=JSON.parse(dcm.cc.getValue('currentStudyData')).modality||''}catch(e){}
  if(!mod)try{const l=JSON.parse(localStorage.getItem('kyl_list'));mod=(l.items.find(x=>x.instanceEUID==l.cur)||{}).procedureModality||''}catch(e){}
  return mod};
 const fmFoco=()=>{try{return fujifilm.synapse.viewer.MainViewModel.getInstance().getTileInFocus().getParentFrame().getFrameModel()}catch(e){return null}};
 const elegirSerie=async(mod,yaPedido)=>{
  if(!await abrirSelector(yaPedido)){paso('sin miniaturas de series');return}
  const cells=miniaturas(true);
  const g0=cells[0].closest('.SP_StudyRow_L,.SP_StudyContainer_L');const mine=cells.filter(c=>!g0||c.closest('.SP_StudyRow_L,.SP_StudyContainer_L')===g0);
  const desc=c=>c.querySelector('.SP_DescriptionText').textContent;
  const score=d=>{if(/topo|locali|scout|\bcor\b|cor |sag|mip|mpr|3d|\bvr\b|minip|dose|todas|marcador/i.test(d))return -99;let s=0;
   if(/venos|portal|\bvp\b/i.test(d))s+=10;if(/_cc\b|_cc |\bcc\b|c\/c|con contraste|contrast/i.test(d))s+=6;if(/arterial|tard|delay|excret|sin contraste|_sc\b|_sc |\bsc\b/i.test(d))s-=8;
   if(/br4|b3\d|soft|standard|blanda/i.test(d))s+=2;if(/br6|bl6|b6\d|bone|lung|pulm|hueso|oseo/i.test(d))s-=2;if(/\b3[,.]0|\b3 ?mm/i.test(d))s+=1;return s};
  const best=mine.map(c=>[score(desc(c)),c]).filter(x=>x[0]>-99).sort((x,y)=>y[0]-x[0])[0];
  // en TC; si no se sabe la modalidad, solo si la serie dice venosa/portal
  if(!best||!(/CT/i.test(mod)||(!mod&&best[0]>=10))){paso('sin serie venosa ('+(mod||'modalidad desconocida')+')');return}
  // se suelta la serie, se cierra el selector mientras carga y se pone 1 imagen apenas el cuadro cambia de serie (no 1 s fijo)
  INI.serie=desc(best[1]).trim();lastSer={d:INI.serie,g:0,i:mine.indexOf(best[1])};const fm0=fmFoco();await zz(100);dropSeries(best[1]);paso('serie '+INI.serie);await cerrarSelector();
  if(fm0){for(let i=0;i<20;i++){const f=fmFoco();if(f&&f!==fm0)break;await zz(75)}}else await zz(800);
  act('Tile1up');tm(T=>T.measure('visor: serie elegida'))};
 // la precarga parte cuando terminó el arranque (no baja la serie que se va a reemplazar ni compite con la venosa); 12 s máximo
 setTimeout(()=>{PRE.arranque=true},12000);
 (async()=>{for(let i=0;i<600&&![...D.querySelectorAll('.TileView_IV')].some(vis);i++)await zz(100);
  if(![...D.querySelectorAll('.TileView_IV')].some(vis)){PRE.arranque=true;return}
  // un momento para que Synapse dibuje lo suyo si el selector parte abierto (máximo 2 s); si a los 0,6 s la barra ni se ve,
  // está cerrada y no se espera más
  for(let i=0;i<10&&!miniaturas(true).length&&!(i>=3&&!spVisible());i++)await zz(200);
  INI.selector=miniaturas(true).length?'abierto':spVisible()?'abierto sin miniaturas aún':miniaturas().length?'cerrado (miniaturas ocultas)':'cerrado';
  paso('selector '+INI.selector+' al partir');tm(T=>T.measure('visor: cuadro y series'));
  // En TC (o si no se sabe), si el selector está cerrado se abre ya: sus miniaturas se dibujan mientras se pone 1 imagen.
  // Con otra modalidad no se toca el selector.
  const mod=modalidad(),buscar=!mod||/CT/i.test(mod);let pedido=false;
  if(buscar&&!miniaturas(true).length&&!spVisible()){act('SeriesPickerToggle');pedido=true;paso('abrí el selector')}
  try{await layout('1x1')}catch(e){}await zz(120);act('Tile1up');paso('1 imagen');
  if(buscar){try{await elegirSerie(mod,pedido)}catch(e){paso('error al elegir serie: '+String(e&&e.message||e).slice(0,60))}}else paso('sin serie venosa ('+mod+')');
  if(pickerShown())await cerrarSelector();PRE.arranque=true;
  let usuario=false;D.addEventListener('pointerdown',e=>{const t=e.target;if(t&&t.closest&&!t.closest('.TileView_IV,#smv,#smvser,#smvwin,#smvpill'))usuario=true},true);
  for(let i=0;i<30&&!usuario;i++){await zz(1000);if(!usuario&&!pickTemp&&panel.dataset.k!='ser'&&pickerShown()){paso('Synapse reabrió el selector');await cerrarSelector()}}})();
 const showBar=()=>{bar.style.display='';pill.style.display='none';cuMide()};
 const hideBar=()=>{setTool(null);bar.style.display='none';hideP();hideW();pill.style.display='block';pill.dataset.t=Date.now();cuMide()};
 const tapCut=()=>cuYa();
 bar.append(
  row(mk('Exámenes','p',openExams),winB=mk('Ventana ▾','p',openWin),mk('Series','p',openSeries),medB),
  row(mk('▲',0,()=>{const t0=pnow();key('ArrowUp','ArrowUp',38);tm(T=>T.cut(t0));tapCut()},1),mk('▼',0,()=>{const t0=pnow();key('ArrowDown','ArrowDown',40);tm(T=>T.cut(t0));tapCut()},1),lay,mk('Eje ▾',0,ejeTap),mk('Ocultar',0,hideBar)));
 pill.addEventListener('click',()=>{if(Date.now()-(+pill.dataset.t||0)<700)return;showBar()});
 D.body.append(panel,winRow,bar,pill);cuBuild();
 window.__SMV={show:showBar};
 // al girar el teléfono o cambiar el tamaño (una sola vez, sin repetirse mientras cambia): medidas, panel abierto y alto del indicador
 let tRs=0;addEventListener('resize',()=>{if(tRs)return;tRs=setTimeout(()=>{tRs=0;const s2=calcS();if(Math.abs(s2-S)>.02){S=s2;st.textContent=css();if(cu.sy)cu.sy.textContent=cu.css()}
  if(panel.style.display=='flex')place();if(winRow.style.display=='flex')placeW();cuMide()},400)});
 setInterval(cuLee,500);setTimeout(cuLee,300);
  const diag=()=>{let api='no',mvm='-';try{api=fujifilm.synapse.viewer.ViewerHost?'si':'parcial';mvm=fujifilm.synapse.viewer.MainViewModel.getInstance()?'si':'no'}catch(e){}
   const c=D.createElement('canvas');const gl=(c.getContext('webgl2')?'gl2':c.getContext('webgl')?'gl1':'sin webgl');
   const rs=performance.getEntriesByType('resource');const bad=rs.filter(r=>r.responseStatus>=400).map(r=>r.responseStatus+' '+r.name.split('?')[0].split('/').slice(-2).join('/'));
   const ctx=Object.keys(localStorage).filter(k=>/currentStudyUid|currentPatientUuid|currentStudyData/i.test(k)).length;
   const ul=window.__KYL_UL;
   return ['api:'+api,'mvm:'+mvm,'ul:'+(ul?(ul.on?'puente'+(ul.temprano?'0':'1'):'ok'):'-'),'el:'+D.getElementsByTagName('*').length,'cv:'+D.querySelectorAll('canvas').length,'tiles:'+D.querySelectorAll('.TileView_IV').length,gl,'ctx:'+ctx,'res:'+rs.length,'fallas:'+(bad.slice(-5).join(', ')||'0'),'sust:'+subs,'err:'+(errs.slice(-4).map(x=>x.slice(0,360)).join(' / ')||'0'),innerWidth+'x'+innerHeight,/Mobile/.test(navigator.userAgent)?'movil':'escritorio'].join(' | ')};
  setTimeout(()=>{if([...D.querySelectorAll('.TileView_IV')].some(vis)){try{sessionStorage.removeItem('kyl_rl')}catch(x){}return}const mob=/Mobile/.test(navigator.userAgent);
   pick('diag',[['El visor no cargó imágenes.'+(mob?' Synapse ve este navegador como celular: en Chrome activa "Sitio de escritorio" (menú ⋮) y vuelve a abrir el examen.':' Mándale una captura de esto a Alberto.')],['Si estás con datos móviles, el visor de Synapse pesa varios MB y puede cortarse: prueba con WiFi o toca Reintentar.'],['Datos: '+diag()],['Reintentar',()=>{try{sessionStorage.removeItem('kyl_rl')}catch(x){}location.reload()}],['Cerrar',()=>{}]])},25000);
}
const T=timing();
unloadBridge();
salidaSynapse();
if(/^\/ImageViewer\//i.test(location.pathname)){viewerTools();return}
if(window.__SM){window.__SM.open();return}
const USER=(window.SynapseSignOn&&SynapseSignOn.Session&&SynapseSignOn.Session.UserName)||'BECADO3',ID=encodeURIComponent('/Synapse/All Studies');
const $=(t,a={},...k)=>{const e=document.createElement(t);for(const[x,v]of Object.entries(a)){if(x=='on')for(const[ev,f]of Object.entries(v))e.addEventListener(ev,f);else if(x=='html')e.innerHTML=v;else e.setAttribute(x,v)}k.flat().forEach(c=>c!=null&&e.append(c));return e};
const css=`
#sm{position:fixed;inset:0;z-index:2147483600;background:#122221;color:#E6EEEC;font:16px/1.45 -apple-system,Roboto,"Segoe UI",sans-serif;display:flex;flex-direction:column}
#sm,#sm *{box-sizing:border-box;-webkit-text-size-adjust:100%;text-size-adjust:100%}
#sm .top{background:#0D1A19;padding:10px 12px;border-bottom:1px solid #2E4140;flex:none}
#sm .row{display:flex;gap:8px;align-items:center}
#sm .brand{font-weight:300;color:#FFFFFF;font-size:18px;letter-spacing:2.5px;line-height:1.15;flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden}
@media(max-width:380px){#sm .brand{font-size:16px;letter-spacing:2px}}
#sm .brand .hs{display:block;color:#9AB0AB;font-size:11px;letter-spacing:1px;font-weight:400}
#sm .x{background:none;border:0;color:#9AB0AB;font-size:26px;padding:0 6px;line-height:1}
#sm input{flex:1 1 auto;width:100%;min-width:0;font-size:20px;padding:11px 12px;border-radius:10px;border:1px solid #2E4140;background:#1B2929;color:#fff;outline:none}
#sm input:focus{border-color:#76D7B5}
#sm .go{font-size:17px;font-weight:700;padding:12px 16px;min-height:48px;border-radius:10px;border:0;background:#2E7D5B;color:#FFFFFF;flex:0 0 auto;width:auto}
#sm .iw{position:relative;flex:1 1 auto;min-width:0;display:flex}
#sm .iw.has input{padding-right:46px}
#sm .clr{position:absolute;right:0;top:0;bottom:0;width:46px;display:none;align-items:center;justify-content:center;background:none;border:0;color:#9AB0AB;font-size:20px;padding:0}
#sm .iw.has .clr{display:flex}
#sm .chips{display:flex;gap:6px;overflow-x:auto;padding-top:9px;scrollbar-width:none}
#sm .chips::-webkit-scrollbar{display:none}
#sm .chip{flex:none;min-height:40px;padding:0 14px;border-radius:20px;border:1px solid #2E4140;background:#1B2929;color:#9AB0AB;font-size:14px}
#sm .chip.on{background:#2E7D5B;color:#FFFFFF;border-color:#76D7B5;font-weight:700}
#sm .list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px 10px 40px}
#sm .pt{padding:4px 4px 10px;color:#9AB0AB;font-size:14px}
#sm .pt b{color:#fff;font-size:17px;display:block}
#sm .card{background:#1B2929;border:1px solid #2E4140;border-radius:12px;margin-bottom:9px;overflow:hidden}
#sm .hd{padding:12px;display:flex;gap:10px;align-items:flex-start}
#sm .hd>div:nth-child(2){flex:1 1 auto;min-width:0}
#sm .card.last{box-shadow:inset 4px 0 0 #76D7B5}
#sm .im{flex:none;width:44px;height:44px;margin:-6px -6px -6px 0;border-radius:10px;border:0;background:#2E7D5B;color:#FFFFFF;display:flex;align-items:center;justify-content:center;padding:0}
#sm .im svg{width:24px;height:24px}
#sm .nt{color:#E8837A;font-size:13px;margin-top:2px}
#sm .hint{padding:2px 4px 10px;color:#9AB0AB;font-size:13px}
#sm .mod{flex:none;min-width:44px;text-align:center;font-weight:700;font-size:13px;padding:4px 6px;border-radius:7px;background:#122221;color:#76D7B5;border:1px solid #76D7B5}
#sm .desc{font-weight:600;font-size:16px}
#sm .meta{color:#9AB0AB;font-size:13px;margin-top:2px}
#sm .mt{display:flex;flex-wrap:wrap;column-gap:10px}
#sm .meta .ok{color:#76D7B5}#sm .meta .no{color:#D7DB83}
#sm .rep{display:none;border-top:1px solid #2E4140;padding:12px;font-size:15px;line-height:1.5;background:#162625}
#sm .rt{white-space:pre-wrap;overflow-wrap:anywhere}
#sm .rt b{color:#fff}
#sm .rt .bl{height:.6em}
#sm .rt .imp{margin:6px -4px;padding:6px 8px;border-left:3px solid #76D7B5;background:#1E3532;border-radius:0 8px 8px 0}
#sm .card.open .rep{display:block}
#sm .acts{display:flex;gap:8px;margin-top:12px}
#sm .btn{flex:1;font-size:15px;font-weight:600;padding:12px 10px;border-radius:9px;border:1px solid #76D7B5;background:none;color:#76D7B5}
#sm .btn.img{background:#2E7D5B;color:#FFFFFF}
#sm .hb{background:none;border:1px solid #2E4140;color:#B9CAC6;border-radius:10px;font-size:13px;min-height:44px;padding:0 9px;white-space:nowrap}
#sm .hbs{display:flex;gap:6px;flex:0 0 auto}
#sm .upd{background:none;border:1px solid #2E4140;color:#9AB0AB;border-radius:8px;font-size:12px;padding:4px 8px}
#sm .msg{text-align:center;color:#9AB0AB;padding:40px 16px}
#sm .err{color:#E05A4E}
#sm .tm{position:absolute;left:10px;right:10px;bottom:10px;z-index:2;max-height:50vh;overflow-y:auto;background:#0D1A19;border:1px solid #76D7B5;border-radius:12px;padding:12px;font-size:13px;color:#E6EEEC}
#sm .tm b{display:block;margin-bottom:6px;color:#9AB0AB}
#sm .updapp{margin-top:9px;padding:9px 11px;border:1px solid #D7DB83;border-radius:10px;background:#1B2929;color:#E6EEEC;font-size:14px;line-height:1.4}
#sm .updapp a{color:#D7DB83;font-weight:700}
#sm .updapp .upd{margin-left:6px}
`;
const norm=s=>String(s||'').toUpperCase().replace(/[^0-9K]/g,'').replace(/^0+/,'');
function dv(b){let s=0,m=2;for(let i=b.length-1;i>=0;i--){s+=+b[i]*m;m=m==7?2:m+1}const r=11-s%11;return r==11?'0':r==10?'K':String(r)}
const post=(p,b)=>fetch('/api/WorkflowEngine/Worklist/'+p+'?identifier='+ID,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
const mk=(v,col)=>({Filters:[{Column:col||'externalPatientID',Operator:'begins-with',Value:v,Group:1,DataType:'string',SecondValue:null}],Sorts:[{Column:'displayTimestamp',Direction:-1}],Culture:'es-ES',UserLogin:USER,WorklistType:0,TargetDataSources:[]});
async function qName(v){const r=await post('Query',Object.assign({ForceRefresh:true},mk(v,'patientFullName')));if(!r.Succeeded)throw new Error('Hay demasiados pacientes con ese nombre. Escribe los dos apellidos y el nombre, por ejemplo: Muñoz Pérez, Juan.');const o=[];for(let off=0;off<Math.min(r.NumResults,1000);off+=500){const d=await post('Retrieve',Object.assign({Length:500,Offset:off,SessionID:r.SessionID},mk(v,'patientFullName')));o.push(...d.Records)}return o}
const isRut=v=>/^\d{6,9}[\dkK]?$/.test(v.replace(/[\s.\-]/g,''));
async function searchName(raw){
 let v=raw.trim().replace(/\s+/g,' ').replace(/\s*,\s*/g,', ');
 let res=await qName(v);
 const w=v.split(' ');
 if(!res.length&&!v.includes(',')&&w.length>=3)res=await qName(w[0]+' '+w[1]+', '+w.slice(2).join(' '));
 const seen=new Map();res.forEach(x=>{if(!seen.has(x.instanceEUID))seen.set(x.instanceEUID,x)});
 return [...seen.values()].sort((a,b)=>String(b.displayTimestamp).localeCompare(a.displayTimestamp));
}
async function q(v){const r=await post('Query',Object.assign({ForceRefresh:true},mk(v)));if(!r.Succeeded)return[];const o=[];for(let off=0;off<r.NumResults;off+=500){const d=await post('Retrieve',Object.assign({Length:500,Offset:off,SessionID:r.SessionID},mk(v)));o.push(...d.Records)}return o}
async function search(raw){
 const n=norm(raw);if(n.length<2)throw new Error('RUT incompleto');
 let body=n.slice(0,-1),d=n.slice(-1);
 if(dv(body)!==d){body=n;d=dv(n)} // si escribieron el RUT sin dígito verificador
 const full=body+d,pad=full.padStart(9,'0');
 const vars=[...new Set([body,pad,'0'+body])];
 const res=(await Promise.all(vars.map(q))).flat();
 const seen=new Map();
 res.forEach(x=>{const k=norm(x.externalPatientID);if((k==full||k==body)&&!seen.has(x.instanceEUID))seen.set(x.instanceEUID,x)});
 return [...seen.values()].sort((a,b)=>String(b.displayTimestamp).localeCompare(a.displayTimestamp));
}
// N.º de acceso: mismo Query/Retrieve de la lista de trabajo, filtro risStudyEUID «equals» (la columna que el visor recibe como
// accessionNumber). Se confirma en el teléfono que cada fila traiga ese mismo acceso.
const ACC_RE=/^[A-Za-z0-9]{1,32}$/;
const accOk=v=>{v=String(v==null?'':v).trim();return ACC_RE.test(v)?v:null};
async function searchAcc(a){
 const b=()=>{const x=mk(a,'risStudyEUID');x.Filters[0].Operator='equals';return x};
 const r=await post('Query',Object.assign({ForceRefresh:true},b()));if(!r.Succeeded)return[];
 if(r.NumResults>50)throw new Error('Synapse devolvió demasiados estudios para ese número de acceso.');
 // Retrieve va con Filters vacío (el filtro ya quedó en la sesión del Query): con el filtro «equals» repetido, Synapse responde 500.
 const d=r.NumResults>0?await post('Retrieve',Object.assign({Length:50,Offset:0,SessionID:r.SessionID},b(),{Filters:[]})):{Records:[]};
 const A=a.toUpperCase(),seen=new Map();
 (d.Records||[]).forEach(x=>{if(String(x.risStudyEUID||'').toUpperCase().split(/[,;\s]+/).includes(A)&&!seen.has(x.instanceEUID))seen.set(x.instanceEUID,x)});
 return [...seen.values()].sort((a,b)=>String(b.displayTimestamp).localeCompare(a.displayTimestamp));
}
// Entrada desde fuera: la app (kylapse://estudio?acceso=N, vía KylApp) o la URL de Synapse con #kylapse-acceso=N (marcador)
function takeAcc(){let a=null;
 try{if(window.KylApp&&KylApp.acc)a=KylApp.acc()||null}catch(e){}
 try{const h=location.hash||'',m=/(?:^#|&)kylapse-acceso=([^&]*)/.exec(h);if(m){if(a==null){try{a=decodeURIComponent(m[1])}catch(e){a=m[1]}}
  const r=h.replace(/(^#|&)kylapse-acceso=[^&]*/,'$1').replace(/^#&/,'#');history.replaceState(history.state,'',location.pathname+location.search+(r=='#'?'':r))}}catch(e){}
 return a}
const accDone=()=>{try{window.KylApp&&KylApp.accDone&&KylApp.accDone()}catch(e){}};
async function report(iuid,ds){
 const h=await (await fetch('/WorkflowUI/Worklist/Print?printWidget=reports&studyIuid='+encodeURIComponent(iuid)+'&datasource='+encodeURIComponent(ds||'SJDPACS'))).text();
 if(h.includes('An error occurred'))throw new Error('No se pudo leer el informe');
 const doc=new DOMParser().parseFromString(h,'text/html');let t=doc.body.innerText||doc.body.textContent||'';
 const m=t.match(/Sexo\s*:\s*\n\s*\S*[ \t]*\n/);if(m)t=t.slice(m.index+m[0].length);
 // DOMParser no carga imágenes ni corre atributos on…: un div del documento sí lo haría con texto como <img onerror=…>
 const tmp=new DOMParser().parseFromString('<!DOCTYPE html><body>'+t.replace(/<br\s*\/?>/gi,'\n').replace(/<\/p>/gi,'\n').replace(/<(?!br|\/p)[^>]+>/gi,''),'text/html').body;
 return (tmp.textContent||'').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n\n').trim()||'(Informe vacío)';
}
const fdate=s=>{const d=new Date(s);if(isNaN(d))return s||'';const p=n=>String(n).padStart(2,'0');return p(d.getDate())+'-'+p(d.getMonth()+1)+'-'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())};
// ---------- UI ----------
let rows=[],modSel='Todas',openE='',lastEUID='',curQ='',view='',gen=0,ini=0;const cards=new Map();
// tiempos ocultos: cinco toques rápidos en KYLAPSE
let nTap=0,tTap=0;
function brandTap(){const n=Date.now();nTap=n-tTap<700?nTap+1:1;tTap=n;if(nTap<5)return;nTap=0;
 const box=$('div',{class:'tm'},$('b',{},'Tiempos (solo en este teléfono, no se envían)'),...T.show().map(t=>$('div',{},t)),...((window.__KYL_UL&&window.__KYL_UL.info)?window.__KYL_UL.info():['unload: sin puente']).map(t=>$('div',{},t)),...((window.__KYL_SAL&&window.__KYL_SAL.lineas)?window.__KYL_SAL.lineas():[]).map(t=>$('div',{},t)),$('button',{class:'upd',style:'margin-top:8px',on:{click:()=>box.remove()}},'Cerrar'));root.append(box)}
const inp=$('input',{type:'text',inputmode:'text',enterkeyhint:'search',autocomplete:'off',autocapitalize:'words',spellcheck:'false',placeholder:'RUT o Apellidos, Nombre'});
const goBtn=$('button',{class:'go'},'Buscar');
const chips=$('div',{class:'chips'});
const HELP='Busca por RUT (con o sin puntos y guion) o por nombre: Apellido Paterno Apellido Materno, Nombres. Por número de acceso, con # delante: #123456.';
const list=$('div',{class:'list'},$('div',{class:'msg'},HELP));
const clr=$('button',{class:'clr','aria-label':'Borrar búsqueda',on:{mousedown:e=>e.preventDefault(),click:()=>{inp.value='';sx();inp.focus();startView()}}},'✕');
const iw=$('div',{class:'iw'},inp,clr),sx=()=>iw.classList.toggle('has',!!inp.value),setQ=v=>{inp.value=v;sx()};
inp.addEventListener('input',sx);
const root=$('div',{id:'sm'},$('style',{},css),
 $('div',{class:'top'},
  $('div',{class:'row',style:'margin-bottom:9px'},$('div',{class:'brand',on:{click:brandTap}},'KYL',$('span',{style:'color:#ED1A3A'},'A'),'PSE',$('span',{class:'hs'},(/^sjdpacs\./.test(location.host)?'HSJD':/^smnpacs/.test(location.host)?'SSMN':location.host.split('.')[0].toUpperCase()))),$('div',{class:'hbs'},$('button',{class:'hb',on:{click:()=>histShow(false)}},'Historial'),$('button',{class:'hb',on:{click:()=>changeUser()}},'Cerrar sesión'),window.__KYL_APP?$('button',{class:'hb',on:{click:()=>{location.href='kylapse://hospital'}}},'Hospital'):null)),
  $('div',{class:'row'},iw,goBtn),chips),list);
async function changeUser(){
 if(!confirm('¿Cerrar la sesión de Synapse para entrar con otro usuario?'))return;
 msg('Cerrando sesión…');
 try{sessionStorage.removeItem('kyl_rut');sessionStorage.removeItem('kyl_res');sessionStorage.removeItem('kyl_hist');localStorage.removeItem('kyl_list');localStorage.removeItem('kyl_ctx')}catch(e){}
 const go=()=>{location.href='/WorkflowUI/?u='+Date.now()};
 try{const S=SynapseSignOn.SessionManager;const url=S._location_authority+S._end_session_endpoint+'?'+(S._token_identity?'id_token_hint='+encodeURIComponent(S._token_identity)+'&':'')+'post_logout_redirect_uri='+encodeURIComponent(S._location_authority+S._logged_off_endpoint+'?keepopen=true');
  try{S.clearClientVariables()}catch(e){}
  const f=document.createElement('iframe');f.style.display='none';f.src=url;let n=0;f.onload=()=>{if(++n>=2||/logout/i.test((()=>{try{return f.contentWindow.location.pathname}catch(e){return ''}})()))setTimeout(go,400)};document.body.append(f);setTimeout(go,6000)}
 catch(e){try{await fetch('/SynapseSignOn/Logout.aspx?keepopen=true',{credentials:'include'})}catch(x){}go()}
}
// Recientes: la lista de pacientes del historial de Synapse. Se guarda 10 min en sessionStorage (solo los campos que se usan).
const HF=['patientUUID','externalPatientID','patientFullName','last_display_timestamp','displayTimestamp','procedureDescription','procedureModality'];
const RF=['instanceEUID','studyUID','patientUUID','dataSource','procedureModality','risStudyEUID','procedureDescription','studyImageCount','displayTimestamp','reportStatusCode','patientFullName','externalPatientID'];
const slim=(r,F)=>{const o={};F.forEach(k=>{if(r[k]!==undefined)o[k]=r[k]});return o};
function histCache(){try{const c=JSON.parse(sessionStorage.getItem('kyl_hist')||'null');if(c&&c.u===USER&&Date.now()-c.t<6e5&&Array.isArray(c.recs)&&c.recs.length)return c.recs}catch(e){}return null}
async function histFetch(){
 const b={ForceRefresh:true,Sorts:[{Column:'last_display_timestamp',Direction:-1}],Culture:'es-ES',UserLogin:USER,WorklistType:1,TargetDataSources:[]};
 const P=(p,body)=>fetch('/api/WorkflowEngine/Worklist/'+p+'?identifier=MyHistory&global=true',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
 const r=await P('Query',b);if(!r.Succeeded)throw new Error('Synapse no entregó el historial.');
 const recs=(r.NumResults>0?(await P('Retrieve',Object.assign({Length:300,Offset:0,SessionID:r.SessionID},b))).Records||[]:[]).map(x=>slim(x,HF));
 if(recs.length)try{sessionStorage.setItem('kyl_hist',JSON.stringify({t:Date.now(),u:USER,recs}))}catch(e){}
 return recs}
const hint=()=>$('div',{class:'hint'},'RUT (con o sin puntos y guion), «Apellidos, Nombres» o #N.º de acceso.');
function paintHist(recs,auto){
 const g=new Map();recs.forEach(x=>{const k=pkey(x);if(!g.has(k))g.set(k,[]);g.get(k).push(x)});view='h';
 list.replaceChildren(auto?hint():null,$('div',{class:'pt'},$('b',{},auto?'Recientes':'Tu historial'),'Pacientes que abriste en Synapse'+(auto?'':', del más reciente al más antiguo')),...[...g.values()].map(rs=>{const x=rs[0];
  return $('div',{class:'card'},$('div',{class:'hd',on:{click:()=>{setQ(x.externalPatientID||x.patientFullName||'');run()}}},
   $('div',{},$('div',{class:'desc'},x.patientFullName||'(sin nombre)'),$('div',{class:'meta'},(x.externalPatientID?x.externalPatientID+' · ':'')+'visto '+fdate(x.last_display_timestamp||x.displayTimestamp).split(' ')[0]+' · '+(x.procedureDescription||x.procedureModality||'')))))}));
 list.scrollTop=0}
// auto: inicio sin búsqueda. Con caché fresca se pinta al instante y no se pide nada; si falla queda el texto de ayuda, sin error.
async function histShow(auto){
 const g=++gen;chips.replaceChildren();const c=histCache();
 if(c)paintHist(c,auto);else{view='';if(auto)list.replaceChildren($('div',{class:'msg'},HELP));else msg('Cargando tu historial…')}
 if(c&&auto)return;
 try{const recs=await histFetch();if(g!=gen)return;
  if(!recs.length){if(!auto)msg('Tu historial en Synapse está vacío.');return}
  paintHist(recs,auto)}
 catch(e){if(g!=gen||auto||c)return;msg(/JSON|HTTP 40/.test(e.message)?'La sesión de Synapse expiró. Vuelve a iniciar sesión y abre Kylapse de nuevo.':e.message,true)}
}
function startView(){gen++;allRows=[];rows=[];curQ='';openE='';cards.clear();try{sessionStorage.removeItem('kyl_rut');sessionStorage.removeItem('kyl_res')}catch(e){}histShow(true)}
function msg(t,err){view='';list.replaceChildren($('div',{class:'msg'+(err?' err':'')},t))}
function renderChips(){const mods=['Todas',...new Set(rows.map(r=>r.procedureModality||'?'))];chips.replaceChildren(...mods.map(m=>$('button',{class:'chip'+(m==modSel?' on':''),on:{click:()=>{modSel=m;renderChips();renderList()}}},m+(m=='Todas'?' ('+rows.length+')':''))))}
let allRows=[];
const pkey=r=>r.patientUUID||r.externalPatientID||r.patientFullName;
function renderPatients(){
 const g=new Map();allRows.forEach(r=>{const k=pkey(r);if(!g.has(k))g.set(k,[]);g.get(k).push(r)});
 chips.replaceChildren();view='p';openE='';
 list.replaceChildren($('div',{class:'pt'},$('b',{},g.size+' pacientes'),'Elige uno'),...[...g.values()].map(rs=>{const r=rs[0];
  return $('div',{class:'card'},$('div',{class:'hd',on:{click:()=>{rows=rs;modSel='Todas';renderChips();renderList()}}},
   $('div',{},$('div',{class:'desc'},r.patientFullName||'(sin nombre)'),$('div',{class:'meta'},(r.externalPatientID||'')+' · '+rs.length+' estudio(s) · último '+fdate(r.displayTimestamp).split(' ')[0]))))}));
 list.scrollTop=0;
}
function renderList(){
 const sel=rows.filter(r=>modSel=='Todas'||r.procedureModality==modSel);
 const p=rows[0];view='s';
 const multi=new Set(allRows.map(pkey)).size>1;
 list.replaceChildren(...(multi?[$('button',{class:'chip',style:'margin:0 4px 8px',on:{click:renderPatients}},'← Pacientes')]:[]),$('div',{class:'pt'},$('b',{},p.patientFullName||''),(p.externalPatientID?p.externalPatientID+' · ':'')+sel.length+' estudio(s)'),...sel.map(card));
 list.scrollTop=0;{const oc=list.querySelector('.card.open');openE=oc?oc.dataset.e:''}
}
// Estado de la vista (para volver del visor sin esperar): sessionStorage kyl_res, 30 min, ≤300 filas, sin texto de informes.
const openH=()=>{const c=openE&&[...list.querySelectorAll('.card.open')].find(x=>x.dataset.e==openE);return c?c.querySelector('.rep').offsetHeight:0};
function saveRes(){
 try{if(!curQ||(view!='p'&&view!='s')||!allRows.length||allRows.length>300){sessionStorage.removeItem('kyl_res');return}
  sessionStorage.setItem('kyl_res',JSON.stringify({t:Date.now(),u:USER,q:curQ,rows:allRows.map(r=>slim(r,RF)),v:view,pk:view=='s'&&rows[0]?pkey(rows[0]):'',mod:modSel,sc:list.scrollTop,open:openE||'',rh:openH(),last:lastEUID||''}))}catch(e){}
}
const sigOf=a=>a.map(r=>r.instanceEUID+':'+r.reportStatusCode+':'+r.studyImageCount).join('|');
function paint(S){
 const sub=S.v=='s'?allRows.filter(r=>pkey(r)==S.pk):[];
 if(sub.length||new Set(allRows.map(pkey)).size<2){rows=sub.length?sub:allRows;modSel=S.mod&&(S.mod=='Todas'||rows.some(r=>r.procedureModality==S.mod))?S.mod:'Todas';renderChips();renderList()}
 else{rows=allRows;renderPatients()}
 list.scrollTop=S.sc||0;
 if(S.open){const c=[...list.querySelectorAll('.card')].find(x=>x.dataset.e==S.open);if(c){if(!c.classList.contains('open')){if(S.rh)c.querySelector('.rep').style.minHeight=S.rh+'px';c.querySelector('.hd').click()}openE=S.open;list.scrollTop=S.sc||0}}
}
const getRows=q=>{if(/^#/.test(q)){const a=accOk(q.slice(1));return a?searchAcc(a):Promise.resolve([])}return isRut(q)?search(q):searchName(q)};
// Búsqueda real tras pintar desde la caché: solo repinta si cambió algo, conservando posición, filtro y tarjeta abierta.
async function bgRefresh(q){const g=gen;
 try{const nr=await getRows(q);if(g!=gen||sigOf(nr)==sigOf(allRows))return;
  const S={v:view,pk:view=='s'&&rows[0]?pkey(rows[0]):'',mod:modSel,sc:list.scrollTop,open:openE};
  allRows=nr;if(!nr.length){chips.replaceChildren();msg('Sin estudios para esa búsqueda.');return}
  paint(S);saveRes()}catch(e){}}
function restore(q){
 let c;try{c=JSON.parse(sessionStorage.getItem('kyl_res')||'null')}catch(e){return false}
 if(!c||c.u!==USER||c.q!==q||!(Date.now()-c.t<18e5)||!Array.isArray(c.rows)||!c.rows.length||c.rows.length>300)return false;
 try{T.mark('cache');curQ=q;setQ(q);allRows=c.rows;lastEUID=c.last||'';
  paint({v:c.v,pk:c.pk,mod:c.mod,sc:c.sc,open:c.open,rh:c.rh});T.measure('lista desde la caché','cache',allRows.length+' estudio(s)')}
 catch(e){return false}
 bgRefresh(q);return true}
const ico=()=>{const N='http://www.w3.org/2000/svg',s=document.createElementNS(N,'svg');[['viewBox','0 0 24 24'],['fill','none'],['stroke','currentColor'],['stroke-width','2'],['stroke-linecap','round'],['stroke-linejoin','round']].forEach(([k,v])=>s.setAttribute(k,v));
 [['rect',{x:3,y:4,width:18,height:16,rx:2}],['circle',{cx:9,cy:10,r:1.8}],['path',{d:'M21 16l-5-5-8 9'}]].forEach(([t,a])=>{const e=document.createElementNS(N,t);for(const k in a)e.setAttribute(k,a[k]);s.append(e)});return s};
function note(c,t){const n=c.querySelector('.nt');n.textContent=t;n.style.display=t?'':'none';clearTimeout(n._t);if(t)n._t=setTimeout(()=>note(c,''),7000)}
function markLast(e){lastEUID=e;list.querySelectorAll('.card').forEach(c=>c.classList.toggle('last',c.dataset.e==e))}
// Informe: títulos de sección («HALLAZGOS:») en negrita y bloque de IMPRESIÓN/CONCLUSIÓN resaltado; todo como nodos de texto.
const SEC=/^([A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ0-9 \/().,\-]{2,48}:)(.*)$/,IMP=/^(IMPRESI[OÓ]N|CONCLUSI[OÓ]N|CONCLUSIONES)/;
function fmt(t){const root=$('div',{class:'rt'});let cur=root;
 t.split('\n').forEach(l=>{const m=SEC.exec(l);if(m){cur=root;if(IMP.test(m[1])){cur=$('div',{class:'imp'});root.append(cur)}}
  cur.append(l.trim()?$('div',{},...(m?[$('b',{},m[1]),m[2]]:[l])):$('div',{class:'bl'}))});
 return root}
function card(r){
 const k=r.instanceEUID+'|'+r.reportStatusCode+'|'+r.studyImageCount;let c=cards.get(k);
 if(c){c.classList.toggle('last',r.instanceEUID==lastEUID);return c}
 const rep=$('div',{class:'rep'});let loaded=false;
 const informed=r.reportStatusCode==30,nf={set textContent(t){note(c,t)}};
 c=$('div',{class:'card'+(r.instanceEUID==lastEUID?' last':''),'data-e':r.instanceEUID},
  $('div',{class:'hd',on:{click:async()=>{c.classList.toggle('open');const op=c.classList.contains('open');if(op)openE=r.instanceEUID;else if(openE==r.instanceEUID)openE='';
   if(op&&!loaded){loaded=true;if(!informed){rep.replaceChildren($('div',{class:'rt'},'Sin informe todavía.'),acts(r,null,nf));return}
    rep.replaceChildren($('div',{class:'rt'},'Cargando informe…'));
    try{const t=await report(r.instanceEUID,r.dataSource);rep.replaceChildren(fmt(t),acts(r,t,nf))}catch(e){loaded=false;rep.replaceChildren($('span',{class:'err'},e.message))}rep.style.minHeight=''}}}},
   $('div',{class:'mod'},r.procedureModality||'?'),
   $('div',{},$('div',{class:'desc'},r.procedureDescription||'(sin descripción)'),
    $('div',{class:'meta mt'},$('span',{},fdate(r.displayTimestamp)),$('span',{},(r.studyImageCount||0)+((r.studyImageCount||0)==1?' imagen':' imágenes')),$('span',{class:informed?'ok':'no'},informed?'Informado':'Sin informe')),
    $('div',{class:'nt',style:'display:none'})),
   (r.studyImageCount||0)>0?$('button',{class:'im','aria-label':'Ver imágenes',on:{click:e=>{e.stopPropagation();openImgs(r,nf)}}},ico()):null),
  rep);
 cards.set(k,c);return c;
}
function studyCtx(r){
 const ds=r.dataSource||'SJDPACS',LID='/Synapse/All Studies',N='_NO_BROADCAST';
 const ctx=fetch('/api/WorkflowEngine/Worklist/PatientContext?identifier='+encodeURIComponent(LID)+'&global=true',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({AutoCompare:null,OnlyQR:false,Prefetch:true,Culture:'es-ES',Identifier:'AllStudiesGroupedByPatientUuid',PatientUUID:r.patientUUID,DataSource:ds,StudyUid:+r.studyUID||0,StudyInstanceUid:r.instanceEUID,TargetDataSources:[ds],FetchFastDs:true,Modality:r.procedureModality,Comparisons:null,CompareAll:true})}).catch(()=>{});
 const DK=(window.dcm&&dcm.clinicalContext&&dcm.clinicalContext.DefaultKeys)||{},pid=JSON.stringify({patientUuid:r.patientUUID,dataSource:ds});
 const kv={uiReloadState:JSON.stringify({concurrencyDisplayed:true,pjOpener:0}),currentStudyData:JSON.stringify({modality:r.procedureModality,status:'Finalizado',studyRowIdentifier:null,updateWlHeaderStyle:true,workflowType:-1}),
  currentWorklistSourceId:'0',inFavorites:'false',currentStudyUid:String(r.studyUID),accessionNumber:String(r.risStudyEUID||''),isGlobal:'false',listIdentifier:LID,isvna:'false',
  CurrentDataSource:ds,currentStudyBaseIdentifier:LID,blockF8F9:'false',currentPatientUuid:pid};
 if(DK.CURRENTPATIENTID)kv[DK.CURRENTPATIENTID]=pid;
 const su=JSON.stringify({studyInstanceId:r.instanceEUID,dataSource:ds});
 try{localStorage.setItem('kyl_ctx',JSON.stringify({t:Date.now(),kv:Object.assign({currentStudyUuid:su},kv)}))}catch(e){}
 try{const l=JSON.parse(localStorage.getItem('kyl_list')||'null');if(l){l.cur=r.instanceEUID;localStorage.setItem('kyl_list',JSON.stringify(l))}}catch(e){}
 try{const cc=dcm.cc;cc.beginTransaction();
  for(const k in kv)cc.setValue(k,kv[k],N);
  cc.setValue('currentStudyUuid',su,'StudyChange');
  cc.endTransaction()}catch(e){}
 fetch('/ViewerService/api/study/prefetch?studyUid='+encodeURIComponent(r.instanceEUID)+'&dataSource='+encodeURIComponent(ds)).catch(()=>{});
 return ctx;
}
function saveList(r){
 try{const k=pkey(r);const items=allRows.filter(x=>pkey(x)==k&&(x.studyImageCount||0)>0).sort((a,b)=>String(b.displayTimestamp).localeCompare(String(a.displayTimestamp)))
  .map(x=>({instanceEUID:x.instanceEUID,studyUID:x.studyUID,patientUUID:x.patientUUID,dataSource:x.dataSource,procedureModality:x.procedureModality,risStudyEUID:x.risStudyEUID,procedureDescription:x.procedureDescription,studyImageCount:x.studyImageCount,fecha:(typeof fdate=='function'?fdate(x.displayTimestamp).split(' ')[0]:String(x.displayTimestamp||'').slice(0,10))}));
  localStorage.setItem('kyl_list',JSON.stringify({name:r.patientFullName||'',cur:r.instanceEUID,items}))}catch(e){}
}
function openImgs(r,btn){
 if(!window.dcm||!dcm.cc){btn.textContent='Abre Kylapse desde la lista de trabajo';return}
 T.mark('abrir');
 const w=window.__KYL_APP?null:window.open('about:blank','smviewer');
 if(!window.__KYL_APP&&!w){btn.textContent='Chrome bloqueó la pestaña: permite ventanas emergentes';return}
 markLast(r.instanceEUID);
 if(allRows.some(x=>x.instanceEUID==r.instanceEUID))saveList(r);
 const sp=studyCtx(r);saveRes();
 sp.then(()=>{T.measure('abrir: contexto del estudio','abrir');
  if(window.__KYL_APP){location.href='/ImageViewer/layout';return}
  const d0=w.document;w.location.href='/ImageViewer/layout';
  // El puente de «unload» va apenas aparece el documento nuevo del visor (antes que Synapse registre sus handlers, si se
  // alcanza); el resto de Kylapse, cuando ya hay imagen. Con la pestaña de la lista en segundo plano Chrome espacia esto a 1 s.
  const ub='('+unloadBridge+')()',tu=Date.now();
  const iu=setInterval(()=>{try{if(w.closed||Date.now()-tu>60e3){clearInterval(iu);return}const d=w.document;if(d===d0||w.location.pathname.indexOf('/ImageViewer/')!=0)return;
   if(!w.__KYL_UL){if(!d.documentElement)return;const s=d.createElement('script');s.textContent=ub;(d.head||d.documentElement).append(s);s.remove()}clearInterval(iu)}catch(e){}},40);
  const code='('+timing+')();window.__KYL_VER='+JSON.stringify(VERSION)+';('+unloadBridge+')();('+salidaSynapse+')();window.__KYL_SC='+studyCtx+';('+viewerTools+')()';let k=0;
  const iv=setInterval(()=>{k++;try{if(w.closed||k>240){clearInterval(iv);return}const d=w.document;if(d.body&&d.querySelector('.TileView_IV')&&!w.__SMV&&w.location.pathname.indexOf('/ImageViewer/')==0){const s=d.createElement('script');s.textContent=code;d.body.append(s);s.remove();clearInterval(iv)}}catch(e){}},500);
 });
}
function acts(r,t,nf){
 const b=[];
 if((r.studyImageCount||0)>0)b.push($('button',{class:'btn img',on:{click:e=>{e.stopPropagation();openImgs(r,nf)}}},'Ver imágenes'));
 if(t&&t!='(Informe vacío)')b.push($('button',{class:'btn',on:{click:e=>{e.stopPropagation();navigator.clipboard&&navigator.clipboard.writeText(t);e.target.textContent='Copiado'}}},'Copiar informe'));
 return $('div',{class:'acts'},b)}
async function run(){
 const v=inp.value.trim();if(!v)return;if(/^#/.test(v))return runAcc(v.slice(1),false);const g=++gen;inp.blur();msg('Buscando…');curQ=v;cards.clear();openE='';try{sessionStorage.setItem('kyl_rut',v)}catch(e){}T.mark('buscar');
 try{const byRut=isRut(v),nr=byRut?await search(v):await searchName(v);if(g!=gen)return;allRows=nr;rows=allRows;modSel='Todas';T.measure('lista','buscar',(byRut?'RUT':'nombre')+' · '+rows.length+' estudio(s)');
  if(!rows.length){chips.replaceChildren();msg(byRut?'Sin estudios para ese RUT.':'Sin pacientes con ese nombre. Escríbelo como Apellido Paterno Apellido Materno, Nombres.');return}
  if(new Set(allRows.map(pkey)).size>1)renderPatients();else{renderChips();renderList()}
  saveRes()}
 catch(e){if(g!=gen)return;chips.replaceChildren();msg(/JSON|HTTP 40/.test(e.message)?'La sesión de Synapse expiró. Vuelve a iniciar sesión y abre Kylapse de nuevo.':e.message,true)}
}
async function runAcc(raw,auto){
 const a=accOk(raw);
 if(!a){accDone();chips.replaceChildren();msg('Número de acceso no válido: solo letras y dígitos, hasta 32.',true);return}
 const g=++gen;setQ('#'+a);curQ='#'+a;cards.clear();openE='';inp.blur();msg('Buscando el N.º de acceso '+a+'…');try{sessionStorage.setItem('kyl_rut','#'+a)}catch(e){}T.mark('buscar');
 try{const nr=await searchAcc(a);accDone();if(g!=gen)return;allRows=nr;rows=allRows;modSel='Todas';T.measure('lista','buscar','acceso · '+rows.length+' estudio(s)');
  if(!rows.length){chips.replaceChildren();msg('Sin estudios con el N.º de acceso '+a+'.');return}
  if(new Set(allRows.map(pkey)).size>1)renderPatients();else{renderChips();renderList();saveRes();if(auto&&rows.length==1)openOne(rows[0])}
  if(view=='p')saveRes()}
 catch(e){const ses=/JSON|HTTP 40/.test(e.message);if(!ses)accDone();if(g!=gen)return;chips.replaceChildren();msg(ses?'La sesión de Synapse expiró. Vuelve a iniciar sesión y abre Kylapse de nuevo.':e.message,true)}
}
// Un solo estudio: en la app abre el visor directo; en el navegador (marcador) abre su tarjeta, porque Chrome bloquea
// una pestaña nueva que no sale de un toque: queda a un toque de «Ver imágenes».
async function openOne(r){
 if(window.__KYL_APP&&(r.studyImageCount||0)>0){for(let i=0;i<75&&!(window.dcm&&dcm.cc);i++)await new Promise(z=>setTimeout(z,200));
  msg('Abriendo el estudio…');openImgs(r,{set textContent(t){if(t)msg(t,true)}});return}
 const h=list.querySelector('.card .hd');if(h)h.click()}
function checkAcc(){const a=takeAcc();if(a==null)return false;runAcc(a,true);return true}
addEventListener('hashchange',()=>{if(!/kylapse-acceso=/.test(location.hash))return;if(!root.isConnected)open();else checkAcc()});
goBtn.onclick=run;inp.addEventListener('keydown',e=>{if(e.key=='Enter')run()});
let vp=document.querySelector('meta[name=viewport]'),vpOld=vp&&vp.content;
const reo=$('button',{style:'position:fixed;right:12px;bottom:14px;z-index:2147483600;font:300 15px Roboto,Arial,sans-serif;letter-spacing:2px;padding:10px 16px;border-radius:20px;border:0;background:#2E7D5B;color:#FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,.4)',on:{click:()=>{reo.remove();open()}}},'KYL',$('span',{style:'color:#ED1A3A;font-weight:700'},'A'),'PSE');
let entered=0;
function fit(){const sw=(screen&&screen.width)||innerWidth,z=innerWidth/sw;root.style.zoom=z>1.15?String(z):''}
addEventListener('resize',()=>{if(root.isConnected)fit()});
// App instalada antes del arreglo del examen anterior (no trae KylApp.ver ni el puente al inicio de la página): si este
// WebView bloquea «unload», avisa, como mucho una vez al día, que baje la app nueva. sm.js llega solo; el APK no.
const APK='https://github.com/Kylapse/kylapse/releases/download/android-latest/kylapse.apk';
function avisoApp(){if(root.querySelector('.updapp'))return;
 try{if(!window.__KYL_APP||!window.__KYL_UL||!window.__KYL_UL.on||(window.KylApp&&typeof KylApp.ver=='function'))return;
  if(Date.now()-(+localStorage.getItem('kyl_upd_t')||0)<20*3600e3)return}catch(e){return}
 const tarde=()=>{try{localStorage.setItem('kyl_upd_t',String(Date.now()))}catch(e){}box.remove()};
 const box=$('div',{class:'updapp'},'Hay una versión nueva de la app de Kylapse que evita que al abrir un examen aparezca el anterior. Bájala e instálala encima de esta: ',
  $('a',{href:APK,on:{click:tarde}},'Descargar'),$('button',{class:'upd',on:{click:tarde}},'Más tarde'));
 root.querySelector('.top').append(box)}
function open(){reo.remove();if(!vp){vp=$('meta',{name:'viewport'});document.head.append(vp)}vp.content='width=device-width,initial-scale=1,maximum-scale=1';document.documentElement.style.overflow='hidden';document.body.append(root);fit();if(!entered){entered=1;T.measure('entrar: página → buscador')}avisoApp();if(checkAcc())return;let last='';try{last=sessionStorage.getItem('kyl_rut')||''}catch(e){}if(last&&!rows.length){if(!restore(last)){setQ(last);run()}}else{if(!last&&!rows.length&&!ini){ini=1;startView()}setTimeout(()=>inp.focus(),50)}}
function close(){root.remove();document.documentElement.style.overflow='';if(vpOld!=null)vp.content=vpOld;if(window.__KYL_APP)document.body.append(reo)}
window.__SM={open,close,search,acc:()=>{if(!root.isConnected)open();else checkAcc()}};window.__SMopen=r=>openImgs(r,{textContent:''});open();
})();
