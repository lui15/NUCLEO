import {esc,hoy} from './datos.js';
import {hhmm,diaDe} from './tiempos.js?v=1';
const paths={check:'M4 13l5 5L20 6',quote:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',follow:'M5 8a8 8 0 1 1-1 7M5 3v5h5M12 8v5l3 2',sea:'M2 9q3-4 6 0t6 0t7 0M2 15q3-4 6 0t6 0t7 0',tree:'M12 2L5 12h3l-5 6h18l-5-6h3zM12 18v4',rain:'M5 13a4 4 0 1 1 2-8 6 6 0 0 1 11 3 3 3 0 0 1 0 6M8 15l-2 5m7-5-2 5m7-4-2 5',wind:'M2 8h11a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M3 16h10a3 3 0 1 1-3 3',lake:'M2 13h20M6 17h12m-9 4h6M6 12a6 6 0 1 1 12 0',note:'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3',fire:'M12 2c0 6-7 7-7 12a7 7 0 1 0 14 0c0-4-3-6-3-6 0 2-2 3-2 3s1-5-2-9z',leaf:'M3 21 15 9M6 17C0 5 15 6 21 2c0 12-3 20-13 17',clock:'M12 3a9 9 0 1 0 .1 0 M12 7v5l4 2',bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2v1',gear:'M12 2l2 3 4-1 2 3-1 3 3 2-2 4-3 1-1 4h-7l-1-4-4-1-2-5 3-2-1-3 4-2 2 1zM12 9a3 3 0 1 0 .1 0',control:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',inbox:'M4 4h16v13H9l-5 4zM8 10h.2m3.8 0h.2m3.8 0h.2',chat:'M21 11a9 8 0 1 0-15 6l-2 4 7-2a9 8 0 0 0 10-8M8 11h8',volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q6 7 0 14',wave:'M3 11v3m4-8v13m5-16v18m5-14v10m4-7v4',play:'M6 4v16l13-8z',pause:'M8 5v14M16 5v14',sun:'M12 7a5 5 0 1 0 .1 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12',search:'M10 3a7 7 0 1 0 .1 0M15 15l6 6',plus:'M4 12h16M12 4v16',back:'M14 5l-7 7 7 7',more:'M4 12h1m6 0h1m6 0h1',send:'M3 3l18 9-18 9 3-9zM6 12h15',calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',wa:'M4 17a9 9 0 1 1 4 3l-5 1zM8 8l2 3-1 1 3 3 2-1 3 2q-2 4-8-2t-1-6',wp:'M12 6C7-1 0 9 6 12c-6 6 4 11 6 6 5 7 12-2 6-6 7-5-2-12-6-6zM9 10l1 4 2-3 2 3 1-4',x:'M5 5l14 14M19 5 5 19',edit:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4'}
const I=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='more'||k==='pause'?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'

const lake=`<svg viewBox="0 0 300 110" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#364764"/><stop offset=".52" stop-color="#efac85"/><stop offset="1" stop-color="#20465e"/></linearGradient><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#031923" stop-opacity="0"/><stop offset="1" stop-color="#06121d"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h300v110H0z"/><circle cx="185" cy="36" r="13" fill="#ffebba"/><path fill="#435065" d="M0 30 55 15 100 46 134 26 180 56 220 32 235 38 282 10 300 13V65H0"/><path fill="#233f4c" d="M0 20 70 47 130 63 187 65 235 49 300 32V68H0"/><path stroke="#fcdcaa" opacity=".7" d="M173 69h28m-31 4h21m-5 5h16m-29 3h13"/><path fill="#0b242e" d="M0 30 46 61 119 74 66 84 0 110M300 29 247 61 215 68 300 85"/><path fill="url(#fade)" d="M0 45h300v65H0z"/></svg>`;
export function header(tab,online){
if(tab!=='control')return '';
return `<header class="nx top"><div class="line"><b>${I('control')} Mando remoto</b><small class="push">${online?'🟢 En línea':'Sin conexión'}</small><a href="#ajustes" aria-label="Ajustes">${I('gear')}</a></div></header>`;
}
export function controls({p,alarm,m,playing,sounds,times,online,n,selected,mode,rest}){
const active=n?.sola, where=active?(n.donde==='todo'?['whatsapp','wallapop','anuncios']:String(n.donde).split('+')):selected;
return `<div class="nx clocks"><div><small>${I('clock')}Hora actual</small><strong data-reloj>${hhmm(Date.now())}</strong><small>${new Date().toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'})}</small></div>
<button data-nx="alarms"><small>${I('bell')}Próxima alarma</small><strong>${online&&p?hhmm(p):'—'}</strong><small>${online?alarm:'Sin conexión'}</small></button></div>
<section class="nx box"><div class="line"><b>Revisiones</b><small class="push">${!online?'Sin conexión':active?'En marcha':'En pausa'}</small></div>
${['whatsapp','wallapop','anuncios'].filter(k=>k!=='anuncios'||where.includes(k)).map((k,i)=>`<button class="line channel" role="switch" aria-checked="${where.includes(k)}" data-nx="switch" data-channel="${k}" ${!online?'disabled':''}><i class="${i?'wp':'wa'}">${I(['wa','wp','quote'][i])}</i><span>${['WhatsApp','Wallapop','Anuncios'][i]}<small>${!online?'Desconectado':!where.includes(k)?'Inactivo':active?'Activo':'Seleccionado'}</small></span><u></u></button>`).join('')}
<button class="wide" data-ctl="${active?'nparar':'ncomenzar'}" ${online?'':'disabled'}>${I(active?'pause':'play')}${active?'Pausar':'Iniciar'} supervisión</button></section>
<section class="nx box"><div class="line"><b>Sonidos de descanso</b><i class="push">${I('wave')}</i></div>
<button class="lake" data-ctl="${playing?'parar':'poner'}">${lake}<span>${esc(sounds.find(([k])=>k===m.cual)?.[1]||'Vídeo')}<small>${playing?'Toca para parar':'Toca para escuchar'}</small></span><i>${I(playing?'pause':'play')}</i></button>
<div class="line volume">${I('volume')}<input id="vol" type="range" min="0" max="100" step="5" aria-label="Volumen" value="${m.volumen}"><small id="volN">${m.volumen} %</small></div>
<div class="sounds">${sounds.map(([k,t])=>`<button data-ctl="cual:${esc(k)}" aria-pressed="${m.cual===k}">${I(({lago:'lake',mar:'sea',bosque:'tree',lluvia:'rain',fuego:'fire',viento:'wind',zinc:'wave',handpan:'sun'})[k]||'note')}${esc(t)}</button>`).join('')}</div>
<label class="line duration">Duración<select id="nxMin">${times.map(([v,t])=>`<option value="${v}" ${v===m.minutos?'selected':''}>${t}</option>`).join('')}</select></label>
${rest?'':'<button class="wide green" data-hj="dormir">'+I('moon')+'Descansar</button>'}</section>
<div class="nx modes"><nav>${['dia','noche'].map((k,i)=>`<button data-ctl="${k}" aria-pressed="${online&&mode===k}">${I(i?'moon':'sun')}Modo ${i?'descanso':'activo'}</button>`).join('')}</nav></div>`;
}
export const chatHead=`<div class="nx line assistant"><img width="44" height="44" src="agente.png" alt=""><button data-manus aria-label="Abrir conversación con Manus">Manus ↗</button><button class="push" data-history aria-label="Historial de esta sesión">${I('follow')}</button><button data-act="nueva" aria-label="Nuevo chat">${I('edit')}</button></div>`;
export const hello=`<div class="nx hello"><button data-a="vivo" aria-label="Hablar en directo"><img src="agente.png" alt=""><i>${I("wave")}</i></button><strong>Hola, Luis</strong><small>Toca para hablar o escribe abajo.</small></div>`;

const labels=['Confirmados','Presupuestos','Seguimiento','Cancelados'];
let mes='',filter=-1,search='',showSearch=false,opened=null;
export function inbox(n,questions,decision){
const now=hoy().slice(0,7),month=mes||now, map=new Map();
function row(x){
 const key=JSON.stringify([x.lugar,x.cuenta,x.chatId||x.cliente]);
 if(!map.has(key))map.set(key,{key,name:x.cliente||'Sin nombre',channel:x.lugar||'',replies:[],asks:[],status:-1});
 const r=map.get(key);
 if(r.status===-1)r.status=['confirmado','presupuesto','seguimiento','cancelado'].indexOf(x.estado);
 return r;
}
for(const p of questions)if((p.t?diaDe(p.t).slice(0,7):now)===month)row(p).asks.push(p);
for(const x of n?.contestado||[])if(diaDe(x.t).slice(0,7)===month)row(x).replies.push(x);
const all=[...map.values()], live=all.filter(r=>r.status!==3||r.asks.length),pending=live.filter(r=>r.asks.length);
const list=(filter===4?pending:filter<0?live:all.filter(r=>r.status===filter)).filter(r=>[r.name,r.channel,...r.asks.map(p=>p.resumen||p.texto),...r.replies.map(x=>x.dice+' '+x.texto)].join(' ').toLowerCase().includes(search.toLowerCase()));
function group(title,rows){
 return !rows.length?'':`<h3>${title}</h3>`+rows.map(r=>{
 const x=r.replies[0],p=r.asks[0],wp=r.channel.toLowerCase().includes('wallapop'),tag=p?({precio:'Precio',visita:'Horario',cierre:'Cierre'}[p.tipo]||'Revisar'):['Confirmado','Presupuesto','Seguimiento','Cancelado'][r.status]||'Respondido';
 return `<button class="line client" data-nx="open" data-key="${esc(r.key)}" aria-expanded="${opened===r.key}"><i>${esc(r.name.split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase())}<i aria-label="${esc(r.channel)}" class="${wp?'wp':'wa'}">${I(wp?'wp':'wa')}</i></i><span>${esc(r.name)}<small>${esc(p?.resumen||p?.texto||x?.dice||x?.texto||'')}</small></span><aside><small>${x?hhmm(x.t):''}</small><em class="c${p?2:r.status}">${tag}</em></aside></button>`+
 (opened===r.key?`<div class="detail"><small>${esc(r.channel)}</small>${r.replies.slice().reverse().map(v=>`<p>${esc(v.dice||'')}</p><p>Compay · ${esc(v.texto)}</p>`).join('')}${r.asks.map(decision).join('')}</div>`:'')
 }).join('');
}
return `<section class="nx box inbox"><div class="line"><strong>Mensajes</strong><input aria-label="Mes" type="month" max="${now}" value="${month}" id="nxMonth"><button data-nx="search" aria-label="Buscar">${I('search')}</button></div>
${showSearch?`<input id="nxSearch" type="search" aria-label="Buscar conversación" placeholder="Nombre o mensaje" value="${esc(search)}">`:''}
<div class="stats">${labels.map((t,i)=>`<button class="c${i}" data-nx="${i}" aria-pressed="${filter===i}"><span>${I(['check','send','follow','x'][i])}${all.filter(r=>r.status===i).length}</span>${t}</button>`).join('')}</div>
<nav><button data-nx="-1" aria-pressed="${filter===-1}">Todos · ${live.length}</button><button data-nx="4" aria-pressed="${filter===4}">${I('bell')}Pendientes · ${pending.length}</button></nav>
${group('Necesitan tu decisión',list.filter(r=>r.asks.length))}${group('Resto de conversaciones',list.filter(r=>!r.asks.length))}
${list.length?'':'<p>'+(n?'Sin resultados en esta vista.':'Sin conexión con Compay.')+'</p>'}
<small>Solo respuestas recientes y decisiones disponibles. Los contadores incluyen los estados que comunica Compay.</small>
<div class="line foot"><button data-nx="3">Archivados · ${all.filter(r=>r.status===3).length}</button><button class="green push" data-ctl="nllegado" aria-label="Pedir a Compay que revise mensajes">${I('plus')}</button></div></section>`;
}
export function navAction(key,b){
 if(key==='search'){showSearch=!showSearch;search=''}
 else if(key==='open')opened=opened===b.dataset.key?null:b.dataset.key;
 else if(key==='month'){mes=b.value;opened=null}
 else if(key==='query')search=b.value;
 else if(Number.isInteger(Number(key))){filter=filter===+key?-1:+key;opened=null}
}
