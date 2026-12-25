
const root=document.querySelector('#shell'), dialog=document.querySelector('#detail'), stat=document.querySelector('#status');
const escape=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>x==null?'—':new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(x);
const numeric=x=>Number(x)||0, sum=(rows,k)=>Math.round(rows.reduce((a,x)=>a+numeric(x[k]),0)*100)/100;
const now=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const monthName=m=>new Intl.DateTimeFormat('es-ES',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-15T12:00Z'));
const dateLabel=d=>d&&/^\d{4}-\d\d-\d\d/.test(d)?new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Madrid'}).format(new Date(d.length>10?d:d+'T12:00Z')):'No registrada';
const cat={empresa:'Empresa',nomina:'Nómina',fijo:'Gasto fijo',casa:'Casa',transferencia:'Traspaso',ahorro:'Ahorro',extra:'Gasto personal',variable:'Ingreso personal',cobro:'Cobro de deuda',adelanto:'Adelanto',inversion:'Inversión',ignorar:'Ignorado'};
const jobNames={mudanza:'Mudanza',montaje:'Montaje',reforma:'Reforma',pintura:'Pintura'};
const statuses={pendiente:'Pendiente',confirmado:'Confirmado',en_curso:'En curso',pendiente_revision:'En revisión',finalizado:'Terminado',cancelado:'Cancelado'};
const paths={home:'M3 11 12 3l9 8v9H3z M9 20v-6h6v6',work:'M4 8h16v12H4z M8 8V5h8v3 M4 13h16',wallet:'M3 6h18v13H3z M3 10h18 M15 15h3',menu:'M4 6h16M4 12h16M4 18h16',go:'M6 12h12m-5-5 5 5-5 5',pay:'M3 9h18M3 15h18M7 5l-4 4 4 4m10-2 4 4-4 4',cal:'M4 6h16v14H4z M4 10h16M8 3v4M16 3v4',people:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20a6 6 0 0 1 12 0m3-15a3 3 0 0 1 0 6m-1 3a5 5 0 0 1 6 6',file:'M5 3h10l4 4v14H5z M8 12h8m-8 4h8',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18 M12 3a17 17 0 0 1 0 18m0-18a17 17 0 0 0 0 18',bell:'M6 9a6 6 0 1 1 12 0c0 6 2 8 2 8H4s2-2 2-8m4 11h4',phone:'M7 2h10v20H7z M11 18h2',sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2',close:'m6 6 12 12M18 6 6 18'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[k]||paths.file)+'"/></svg>';
const menu=[['inicio','Inicio','home'],['negocio','Negocio','work'],['dinero','Dinero','wallet'],['mas','Más','menu']];
const pages={inicio:['Inicio','Tu día de un vistazo.'],negocio:['Negocio','Trabajos, agenda, clientes y equipo en un solo sitio.'],dinero:['Dinero','Elige Empresa o Personal. Todos los movimientos abren la misma ficha.'],mas:['Más herramientas','Webs, anuncios, notas, proyectos y Nova.'],trabajos:['Trabajos','Separa lo próximo de lo terminado y comprueba el importe de cada servicio.'],agenda:['Agenda','Consulta trabajos y citas por fecha.'],solicitudes:['Solicitudes','Presupuestos que entran desde tus webs.'],equipo:['Equipo','Personas y pagos del equipo.'],conciliacion:['Banco y conciliación','Lo que aún no tiene categoría o no está vinculado a un apunte.'],notas:['Notas y cerebro','Notas, tareas, ideas y enlaces.'],informes:['Informes','Lee los informes existentes sin marcar nada como leído.'],agentes:['Agentes','Consulta tu equipo de agentes.'],webs:['Webs','Tus marcas y páginas conectadas.'],proyectos:['Proyectos','Todas tus iniciativas, sin mezclar con operaciones del día.'],inversiones:['Inversiones','Consulta tus inversiones registradas.'],anuncios:['Anuncios','Desde aquí puedes entrar al panel de anuncios actual.'],nova:['Nova','Abre la conversación con Nova en la aplicación actual.']};
const groups={trabajos:'negocio',agenda:'negocio',solicitudes:'negocio',equipo:'negocio',conciliacion:'dinero',notas:'mas',informes:'mas',agentes:'mas',webs:'mas',proyectos:'mas',inversiones:'mas',anuncios:'mas',nova:'mas'};
const pagesOrig={trabajos:'#trabajos',agenda:'#calendario',solicitudes:'#solicitudes',equipo:'#equipo',conciliacion:'#banco',notas:'#cerebro',informes:'#informe',agentes:'#agentes',webs:'#webs',proyectos:'#proyectos',inversiones:'#inversiones',anuncios:'#anuncios',nova:'#directora'};
const liveSections=new Set(['notas','informes','agentes','webs','proyectos']);
let adapter,live=false,state='checking',D={},extra={},payments={rows:[]},news={rows:[]},issues={},rows=[],cap=25,query='',demo=false,token=0,shownKey='';
let device=false; if(localStorage.getItem('vista-nucleo-tema')==='oscuro')document.documentElement.classList.add('dark');
const view=()=>{const [key='',q='']=location.hash.slice(1).split('?');const p=new URLSearchParams(q);return {page:Object.hasOwn(pages,key)?key:'inicio',domain:p.get('ambito')==='empresa'?'empresa':'personal',tab:['resumen','movimientos','pagos'].includes(p.get('vista'))?p.get('vista'):'resumen',month:/^\d{4}-(0[1-9]|1[0-2])$/.test(p.get('mes')??'')?p.get('mes'):now().slice(0,7),dir:['todo','entradas','salidas','traspasos'].includes(p.get('tipo'))?p.get('tipo'):'todo',acct:p.get('cuenta')??'',scope:p.get('lista')??'',day:p.get('dia')??''}};
function url(p,o={}){const prev=view();const pms=new URLSearchParams();const v={month:prev.month,domain:prev.domain,tab:p==='dinero'?prev.tab:'resumen',...o};for(const [k,n] of Object.entries({month:'mes',domain:'ambito',tab:'vista',dir:'tipo',acct:'cuenta',scope:'lista',day:'dia'}))if(v[k])pms.set(n,v[k]);return '#'+p+'?'+pms}
const btn=(label,href,kind='')=>'<a class="btn '+kind+'" href="'+escape(href)+'">'+escape(label)+'</a>';
const hint=(t,bad=false)=>'<div class="hint'+(bad?' error':'')+'">'+escape(t)+'</div>';
const blank=t=>'<div class="empty">'+escape(t)+'</div>';
const card=(t,body,act='')=>'<section class="card"><header class="card-head"><h2 class="section-title">'+escape(t)+'</h2>'+act+'</header>'+body+'</section>';
const metrics=items=>'<div class="grid">'+items.map(([t,v,d])=>'<div class="metric"><span>'+escape(t)+'</span><strong>'+escape(v)+'</strong><small>'+escape(d)+'</small></div>').join('')+'</div>';
const shortcuts=items=>'<div class="grid two">'+items.map(([k,t,d,i])=>'<a class="shortcut" href="'+escape(url(k))+'"><span class="ico">'+icon(i)+'</span><b>'+escape(t)+'</b><span class="sub">'+escape(d)+'</span></a>').join('')+'</div>';
const hero=(k,t,d,a='')=>'<div class="hero"><small>'+escape(k)+'</small><h1>'+escape(t)+'</h1><p>'+escape(d)+'</p>'+(a?'<div class="actionrow">'+a+'</div>':'')+'</div>';
const authHTML=()=>'<main id="contenido" class="login"><div class="card"><p class="flag">Núcleo · Vista previa local</p><h1>Tu espacio de trabajo</h1><p class="sub">Entra con tu usuario habitual de Núcleo. La vista solo consulta: no añade, mueve ni borra datos.</p><form id="login"><label class="field">Usuario<input required name="user" autocomplete="username"></label><label class="field">Contraseña<input required name="pass" type="password" autocomplete="current-password"></label><button class="btn primary" type="submit">Ver mis datos</button><button class="btn" type="button" data-do="demo">Explorar con datos de ejemplo</button><p class="sub" id="login-note" role="alert"></p></form></div><a href="../">Volver a Núcleo actual</a></main>';
function feed(L,{limit=cap,pager=false}={}){if(!L.length)return blank('No hay registros con estos filtros.');const base=rows.length;rows.push(...L.slice(0,limit));const b=L.slice(0,limit).map((r,i)=>'<button class="row" data-detail="'+(base+i)+'"><span class="ico">'+icon(r.icon||'pay')+'</span><span><b>'+escape(r.title||'Sin nombre')+'</b><small>'+escape(r.meta||'')+'</small></span><span class="row-end">'+(r.value!==undefined&&r.value!==null?'<span class="amount '+(r.value<0?'negative':r.value>0?'positive':'')+'">'+escape(money(r.value))+'</span>':'')+(r.state?'<span class="tag '+(r.warn?'warn':'')+'">'+escape(r.state)+'</span>':'')+'</span></button>').join('');
return '<div class="ledger">'+b+'</div>'+(pager?'<div class="pager"><span class="sub">'+Math.min(limit,L.length)+' de '+L.length+' resultados cargados</span>'+(L.length>limit?'<button class="btn" data-do="more">Ver 25 más</button>':'')+'</div>':'')}
const dateRow=(r)=>r.fecha?.slice(0,10)||'';
const ownRows=()=>D.fin?.movs||[], bankRows=()=>D.banco?.movs||[], ready=(x)=>state==='ready'&&!issues[x];
function transformBank(x){
 const classification=x.destino||'',pending=!classification||x.clasif==='pendiente';
 const area=pending?'revision':classification==='empresa'?'empresa':classification==='transferencia'?'traspaso':'personal';
 const acc=x.banco||'Cuenta no identificada',partner=x.contraparte||'Contraparte no registrada';
 const isTransfer=area==='traspaso', amount=numeric(x.importe), linked=[x.apuntado?.fin_mov,...(Array.isArray(x.apuntado?.fin_movs)?x.apuntado.fin_movs:[])].filter(Boolean).length>0;
 return {raw:x,id:x.id,title:x.contraparte||x.concepto||'Movimiento bancario',meta:[dateLabel(x.fecha),acc,cat[classification]||x.categoria].filter(Boolean).join(' · '),when:x.fecha,account:acc,area,value:amount,state:pending?'Por clasificar':linked?'Vinculado':'En el extracto',warn:pending,from:amount<0?acc:isTransfer?'Otra cuenta (sin vincular)':partner,to:amount>0?acc:isTransfer?'Otra cuenta (sin vincular)':partner,origin:'Extracto bancario',kind:cat[classification]||x.categoria||'Sin categoría',linked,transfer:isTransfer,note:x.concepto||''};
}
function ledger(){
 const b=bankRows().filter(x=>x.destino!=='ignorar'), linked=new Set(b.flatMap(x=>[x.apuntado?.fin_mov,...(Array.isArray(x.apuntado?.fin_movs)?x.apuntado.fin_movs:[])].filter(Boolean).map(String)));
 const a=ownRows().filter(x=>['extra','variable','cobro','ahorro'].includes(x.tipo)&&!linked.has(String(x.id))).map(x=>{
 const acc=x.banco||'Cuenta no registrada',out=x.tipo==='extra'||(x.tipo==='ahorro'&&x.sub!=='Retiro'),amount=(out?-1:1)*numeric(x.monto),transfer=x.sub==='Traspaso'||x.tipo==='ahorro';
 return {raw:x,id:x.id,title:x.concepto||x.sub||cat[x.tipo]||'Apunte personal',meta:[dateLabel(x.fecha),acc,cat[x.tipo]].join(' · '),when:x.fecha,account:acc,area:transfer?'traspaso':'personal',value:amount,state:x.hecho===false?'Pendiente':(acc==='Efectivo'?'Registrado en efectivo':'Sin vincular al banco'),warn:x.hecho===false||acc!=='Efectivo',from:out?acc:transfer?'Cuenta sin confirmar':'Origen no registrado',to:out?transfer?'Cuenta sin confirmar':'Destino no registrado':acc,origin:'Apunte manual',kind:cat[x.tipo]||x.tipo,transfer,note:x.sub||''};
 });
 return [...b.map(transformBank),...a].sort((a,b)=>String(b.when||'').localeCompare(String(a.when||'')));
}
const tabBtn=(title,link,on)=>'<a class="tab" '+(on?'aria-selected="true"':'aria-selected="false"')+' role="tab" href="'+escape(link)+'">'+escape(title)+'</a>';
const select=(name,label,opts,value)=>'<label class="field">'+escape(label)+'<select data-filter="'+name+'">'+opts.map(([k,v])=>'<option value="'+escape(k)+'"'+(k===value?' selected':'')+'>'+escape(v)+'</option>').join('')+'</select></label>';
const monthInput=m=>'<label class="field">Mes<input type="month" data-filter="month" value="'+escape(m)+'"></label>';
const search=()=>'<label class="field search">Buscar<input type="search" id="q" value="'+escape(query)+'" placeholder="Concepto, fecha, cuenta o estado"></label><button type="submit" class="btn">Buscar</button>';
function matches(rows){const q=query.trim().toLocaleLowerCase('es');return q?rows.filter(x=>[x.title,x.meta,x.origin,x.from,x.to,x.state].join(' ').toLocaleLowerCase('es').includes(q)):rows}
function salaryRows(month){
 const type={adelanto:'Adelanto',salario:'Sueldo',liquidacion:'Liquidación'};
 const list=payments.rows.filter(x=>x.settlement_date?.startsWith(month)).map(x=>{
 const worker=D.profiles?.find(p=>p.id===x.employee_id)?.full_name||'Trabajador no identificado',method=x.payment_method||'',hh=(x.settlement_time||'').slice(0,5);
 return {raw:x,id:x.id,title:worker,meta:[type[x.kind]||'Pago a equipo',dateLabel(x.settlement_date),hh].filter(Boolean).join(' · '),when:x.settlement_date,clock:hh,value:-Math.abs(numeric(x.amount)),state:'Registrado en Tramo',from:x.account_from||'Cuenta no registrada',to:worker,origin:'Pagos al equipo · Tramo',kind:type[x.kind]||'Pago a equipo',area:'empresa',method,note:x.note||'',icon:'people'};
 });
 return list;
}
function moneyPage(v){
 const L=ledger(), M=L.filter(x=>String(x.when).startsWith(v.month)), group=M.filter(x=>x.area===v.domain), transfer=M.filter(x=>x.area==='traspaso'), bank=group.filter(x=>x.origin==='Extracto bancario'), p=D.fin?.meses?.[v.month], jobs=(D.jobs||[]).filter(j=>j.job_date?.startsWith(v.month)&&j.status==='finalizado');
 const sym=v.domain==='empresa'?'Empresa':'Personal';
 const seg=['empresa','personal'].map(x=>'<a class="seg" aria-pressed="'+(x===v.domain)+'" href="'+escape(url('dinero',{domain:x,tab:v.tab}))+'">'+(x==='empresa'?'Empresa':'Personal')+'</a>').join('');
 const tabs=[['resumen','Resumen'],['movimientos','Movimientos'],['pagos','Pagos']].map(([k,t])=>tabBtn(t,url('dinero',{tab:k}),v.tab===k)).join('');
 let html=hero('Finanzas','Dinero','Empresa y Personal por separado. El extracto y los apuntes conservan su origen.',btn('Banco y conciliación',url('conciliacion'))+btn('Datos completos','completa.html'+(v.domain==='empresa'?'#empresa-dinero':'#finanzas')))+'<div class="pills" aria-label="Ámbito">'+seg+'</div><div class="tabs" role="tablist" aria-label="Vistas de dinero">'+tabs+'</div>';
 if(!ready('dinero')||!D.fin)html+=hint('No se pudieron leer todos los datos de dinero. Lo que falta no se cuenta como cero.',true);
 if(v.tab==='resumen'){
 const a=bank.filter(x=>x.value>0), b=bank.filter(x=>x.value<0), unpaid=jobs.reduce((s,j)=>s+numeric(j.closed_price??j.price_amount),0);
 html+='<div class="filters">'+monthInput(v.month)+'</div>'+metrics([[sym==='Empresa'?'Entradas identificadas':'Entradas personales en extracto',D.fin?money(sum(a,'value')):'—','Movimientos del banco ya clasificados'],[sym==='Empresa'?'Salidas identificadas':'Salidas personales en extracto',D.fin?money(-sum(b,'value')):'—','Sin traspasos ni apuntes por vincular'],[sym==='Empresa'?'Trabajos terminados del mes':'Nómina apuntada del mes',sym==='Empresa'?(ready('negocio')?money(unpaid):'—'):money(p?.nomina??null),sym==='Empresa'?'Importe de trabajos; no indica cobro real':'Registro mensual; no confirma ingreso bancario']]);
 html+=card('Movimientos recientes · '+monthName(v.month),feed(group,{limit:5}),btn('Ver todos',url('dinero',{tab:'movimientos'})));
 if(v.domain==='empresa') html+=card('Pagos de equipo',payments.error?hint('No se pudieron leer los pagos del equipo.',true):feed(salaryRows(v.month),{limit:5}),btn('Ver pagos',url('dinero',{tab:'pagos'})));
 return html+hint('No se suman los apuntes manuales a los extractos: todavía no hay una conciliación completa. No se calcula un saldo disponible a partir de estas dos listas.');
 }
 if(v.tab==='movimientos'){
 const tabSource=v.domain==='empresa'?'<div class="pills" aria-label="Fuente de movimientos">'+['banco','tramo'].map(k=>'<a class="seg" aria-pressed="'+(k===(v.scope||'banco'))+'" href="'+escape(url('dinero',{tab:'movimientos',scope:k}))+'">'+(k==='banco'?'Extracto bancario':'Registros de Tramo')+'</a>').join('')+'</div>':'';
 html+=tabSource;
 if(v.domain==='empresa'&&v.scope==='tramo'){
  const operations=[...(D.expenses||[]).filter(x=>x.expense_date?.startsWith(v.month)).map(x=>({raw:x,title:x.expense_type||'Gasto del trabajo',meta:dateLabel(x.expense_date),when:x.expense_date,value:-Math.abs(numeric(x.amount)),state:'Gasto registrado',origin:'Gastos · Tramo',from:'Cuenta no registrada',to:'Destino no registrado'})),...jobs.map(j=>({...fromJob(j),state:'Terminado · cobro no verificado',origin:'Trabajos · Tramo'}))].sort((a,b)=>String(b.when||'').localeCompare(String(a.when||'')));
  return html+'<form class="filters" id="searchbar">'+monthInput(v.month)+search()+'</form>'+card('Registros de Tramo · '+monthName(v.month),ready('negocio')?feed(matches(operations),{pager:true}):hint('No se pudo leer el registro de Tramo.',true))+hint('Este registro no se suma al extracto. Un trabajo terminado no indica que el cliente haya pagado.');
 }

 const source=v.dir==='traspasos'?transfer:group;const accounts=[...new Set(source.map(x=>x.account).filter(Boolean))].sort();
 const list=matches(source.filter(x=>(!v.acct||v.acct===x.account)&&(v.dir==='entradas'?x.value>0:v.dir==='salidas'?x.value<0:true)));
 return html+'<form class="filters" id="searchbar">'+monthInput(v.month)+select('dir','Tipo',[['todo','Todos'],['entradas','Entradas'],['salidas','Salidas'],['traspasos','Traspasos (ambos ámbitos)']],v.dir)+select('acct','Cuenta',[['','Todas'],...accounts.map(x=>[x,x])],v.acct)+search()+'</form>'+card(v.dir==='traspasos'?'Traspasos · no son ingreso ni gasto':sym+' · '+monthName(v.month),feed(list,{pager:true}))+hint('El historial bancario usa el periodo disponible en Núcleo. Un registro «sin vincular» puede corresponder a una línea del extracto; no se suma dos veces en el resumen.');
 }
 html+='<div class="filters">'+monthInput(v.month)+'</div>';
 if(v.domain==='empresa'){
 const all=salaryRows(v.month), day=all.filter(x=>!v.day||x.when?.slice(0,10)===v.day);
 return html+'<div class="pills">'+btn('Todo el mes',url('dinero',{tab:'pagos'}))+btn('Cierre de hoy',url('dinero',{tab:'pagos',day:now()}))+'</div>'+card(v.day?'Cierre · '+dateLabel(v.day):'Pagos al equipo · '+monthName(v.month),payments.error?hint('No se pudieron leer los pagos reales.',true):feed(day,{pager:true}))+hint('La hora, la cuenta de origen y el medio de pago solo aparecen si están registrados. «Registrado en Tramo» no confirma una salida bancaria.');
 }
 const plan=(D.fin?.fijos||[]).filter(x=>typeof p?.pagados?.[x.id]==='number'||(x.periodicidad!=='anual'||x.proxima_fecha?.startsWith(v.month))&&(!x.desde||x.desde.slice(0,7)<=v.month)&&(!x.hasta||x.hasta.slice(0,7)>=v.month)).map(x=>({title:x.nombre||x.concepto||'Gasto fijo',meta:monthName(v.month),value:-(p?.pagados?.[x.id]??numeric(x.monto)),state:typeof p?.pagados?.[x.id]==='number'?'Marcado como pagado':'Previsto',warn:typeof p?.pagados?.[x.id]!=='number',origin:'Pagos fijos · Núcleo',kind:'Gasto fijo',from:'Cuenta no registrada',to:x.nombre||'Destino no registrado'}));
 const salary=p?.nomina!=null?[{title:'Nómina personal',value:p.nomina,meta:monthName(v.month),state:'Apuntada en Núcleo',origin:'Registro mensual',from:'Origen no registrado',to:'Cuenta no registrada'}]:[];
 return html+card('Pagos personales',feed(plan,{pager:true}))+card('Nómina personal',salary.length?feed(salary):blank('Sin nómina apuntada para este mes.'));
}
function fromJob(j){
 const addr=j.job_type==='mudanza'?[j.pickup_point,j.dropoff_point].filter(Boolean).join(' → '):j.work_point;
 return {raw:j,id:j.id,title:j.client_name||jobNames[j.job_type]||'Trabajo',meta:[jobNames[j.job_type]||j.job_type,dateLabel(j.job_date),j.start_time?.slice(0,5)].filter(Boolean).join(' · '),state:statuses[j.status]||j.status,when:j.job_date,clock:j.start_time?.slice(0,5),value:j.closed_price??j.price_amount,origin:'Trabajo · Tramo',kind:jobNames[j.job_type],from:j.pickup_point,to:j.dropoff_point,note:addr,icon:'work'};
}
function operacion(v){
 const jobs=D.jobs||[], use=jobs.filter(j=>j.status!=='cancelado'), upcoming=use.filter(j=>!['finalizado','cancelado'].includes(j.status)).sort((a,b)=>a.job_date.localeCompare(b.job_date));
 const headline=hero('Operaciones',pages[v.page][0],pages[v.page][1],v.page==='negocio'?'':btn('Ver campos y filtros originales','completa.html'+pagesOrig[v.page]));
 if(v.page==='negocio')return headline+metrics([['Por hacer',ready('negocio')?String(upcoming.length):'—','Pendientes, confirmados o en curso'],['Solicitudes nuevas',D.solOk?String((D.requests||[]).filter(x=>!x.reviewed_at).length):'—','Bandeja de las webs'],['Equipo activo',ready('negocio')?String((D.profiles||[]).filter(x=>x.is_active&&!x.deleted_at).length):'—','Perfiles de Tramo']])+shortcuts([['trabajos','Trabajos','Próximos, realizados y ficha del trabajo.','work'],['agenda','Agenda','Trabajos y citas por fecha.','cal'],['solicitudes','Solicitudes','Ver lo que llega de tus webs.','file'],['equipo','Equipo','Trabajadores y pagos registrados.','people']])+card('Próximos trabajos',feed(upcoming.map(fromJob),{limit:5}),btn('Ver todos',url('trabajos')));
 if(v.page==='trabajos'){
 const fin=v.scope==='hechos', list=fin?use.filter(j=>j.status==='finalizado'&&j.job_date?.startsWith(v.month)):upcoming;
 return headline+'<div class="tabs" role="tablist">'+tabBtn('Por hacer',url('trabajos'),!fin)+tabBtn('Terminados',url('trabajos',{scope:'hechos'}),fin)+'</div><form class="filters" id="searchbar">'+(fin?monthInput(v.month):'')+search()+'</form>'+card(fin?'Terminados del mes':'Trabajos por hacer',ready('negocio')?feed(matches(list.map(fromJob)),{pager:true}):hint('No se pudo cargar Tramo.',true));
 }
 if(v.page==='agenda'){
 const day=v.day||now(),ev=(D.eventos||[]).filter(x=>x.fecha?.slice(0,10)===day).map(x=>({title:x.titulo||'Cita',meta:[dateLabel(x.fecha),x.hora,x.lugar].filter(Boolean).join(' · '),when:x.fecha,state:'Agenda',origin:'Agenda personal',note:x.lugar,icon:'cal'}));
 return headline+'<div class="filters"><label class="field">Fecha<input type="date" data-filter="day" value="'+escape(day)+'"></label></div>'+card('Trabajos y citas · '+dateLabel(day),feed([...use.filter(j=>j.job_date===day).map(fromJob),...ev],{pager:true}))+hint('Para editar eventos o ver repeticiones del calendario entra al módulo actual.');
 }
 if(v.page==='solicitudes'){
 const L=(D.requests||[]).map(x=>({raw:x,title:x.service||'Solicitud',meta:[x.source,dateLabel(x.created_at)].filter(Boolean).join(' · '),state:x.reviewed_at?'Revisada':'Nueva',when:x.created_at,origin:'Formulario web',note:x.description,kind:x.service,icon:'file'}));
 return headline+card('Bandeja de solicitudes',D.solOk?feed(L,{pager:true}):hint('Tu sesión de Solicitudes no está activa en este navegador. Puedes abrir el módulo actual para acceder.',true));
 }
 const L=(D.profiles||[]).filter(x=>!x.deleted_at).map(x=>({raw:x,title:x.full_name,meta:[x.role,x.payment_method].filter(Boolean).join(' · '),state:x.is_active?'Activo':'No activo',origin:'Equipo · Tramo',icon:'people'}));
 return headline+card('Personas del equipo',ready('negocio')?feed(L,{pager:true}):hint('No se pudo cargar el equipo.',true),btn('Pagos de empresa',url('dinero',{domain:'empresa',tab:'pagos'})));
}
function home(){
 const jobs=D.jobs||[], today=jobs.filter(x=>x.job_date===now()&&x.status!=='cancelado'), bank=ledger().filter(x=>x.area==='revision');
 return hero('Tu centro de trabajo','Hola, Luis','Entra en lo que tienes que resolver hoy. Tu dinero personal queda separado del de empresa.',btn('Ver Dinero',url('dinero'),'primary')+btn('Abrir Negocio',url('negocio')))+metrics([['Trabajos hoy',ready('negocio')?String(today.length):'—','Confirmados y pendientes de Tramo'],['Solicitudes nuevas',D.solOk?String((D.requests||[]).filter(x=>!x.reviewed_at).length):'—','Formularios de tus marcas'],['Por clasificar',D.banco?String(bank.length):'—','Movimientos del banco']])+card('Agenda de hoy',feed(today.map(fromJob),{limit:5}),btn('Abrir agenda',url('agenda')))+card('Lo que requiere atención',feed((news.rows||[]).slice(0,5).map(x=>({title:x.titulo||'Aviso',meta:dateLabel(x.created_at),origin:'Avisos de Núcleo',when:x.created_at,note:x.detalle,icon:'bell'})),{limit:5}),btn('Revisar el banco',url('conciliacion')));
}
function misc(v){
 if(v.page==='mas')return hero('Herramientas','Más','Configuración y contenidos que no necesitas en cada operación diaria.')+
 shortcuts([['webs','Webs','Tus tres marcas y sus dominios.','globe'],['anuncios','Anuncios','Acceso al panel de campañas.','globe'],['proyectos','Proyectos','Seguimiento de iniciativas.','work'],['informes','Informes','Lectura de informes.','file'],['agentes','Agentes','Equipo de agentes y su estado.','people'],['notas','Notas y cerebro','Tus notas y el archivo de trabajo.','file'],['inversiones','Inversiones','Registro existente.','wallet'],['nova','Nova','Hablar con Nova.','bell']]);
 const old=btn('Ver datos completos','completa.html'+pagesOrig[v.page],'primary');
 if(['anuncios','nova'].includes(v.page))return hero('Herramientas',pages[v.page][0],pages[v.page][1],old)+hint('Este apartado enlaza con la función existente. La vista previa no publica ni cambia campañas ni inicia una llamada.');
 const catalog=v.page==='inversiones'?D.inversiones:extra[v.page]?.rows;
 let L=(catalog||[]).map(x=>({raw:x,title:x.titulo||x.nombre||x.concepto||x.texto||'Registro',meta:[x.tipo||x.estado||x.dominio,dateLabel(x.created_at||x.fecha)].filter(Boolean).join(' · '),state:x.estado,when:x.created_at||x.fecha,value:x.importe??x.monto,origin:pages[v.page][0]+' · Núcleo',note:x.resumen||x.descripcion||x.dominio||x.texto||'',icon:'file'}));
 let loading=live&&liveSections.has(v.page)&&!extra[v.page];
 return hero('Herramientas',pages[v.page][0],pages[v.page][1],old)+card('Registros',loading?blank('Cargando…'):extra[v.page]?.error?hint('No se pudieron consultar estos registros.',true):feed(L,{pager:true}));
}
function accountPage(v){
 const all=ledger().filter(x=>x.area==='revision');
 return hero('Finanzas','Banco y conciliación','Aquí se revisan los movimientos pendientes. Una línea del banco no se convierte dos veces en gasto.',btn('Ver extractos, importaciones y reglas','completa.html#banco'))+
 card('Por clasificar · '+all.length,D.banco?feed(all,{pager:true}):hint('No se ha podido cargar el banco.',true))+
 hint('La vista previa solo consulta. Cualquier reclasificación se realiza en el módulo actual.');
}
function render(){
 rows=[];if(state==='checking'){root.innerHTML='<main id="contenido" class="login"><div class="card"><h1>Núcleo</h1><p>Comprobando la sesión local…</p><button class="btn" data-do="demo">Abrir datos de ejemplo</button></div></main>';return}
 if(state==='login'){root.innerHTML=authHTML();return}
 const v=view(), section=groups[v.page]||v.page;
 const main=v.page==='inicio'?home():v.page==='dinero'?moneyPage(v):['negocio','trabajos','agenda','solicitudes','equipo'].includes(v.page)?operacion(v):v.page==='conciliacion'?accountPage(v):misc(v);
 const nav=(list)=>list.map(([k,t,i])=>'<a class="navlink" '+(k===section?'aria-current="page"':'')+' href="'+escape(url(k))+'">'+icon(i)+'<span>'+t+'</span></a>').join('');
 const logo='<a class="logo" href="'+escape(url('inicio'))+'"><i><img src="../movil/icono.svg" alt="" width="40" height="40"></i><span>Núcleo<small>Espacio de Luis</small></span></a>';
 root.classList.toggle('device',device);
 root.innerHTML='<div class="frame"><aside class="side">'+logo+'<nav aria-label="Principal"><div class="nav-label">Panel</div>'+nav(menu)+'<div class="nav-label">Accesos rápidos</div>'+nav([['trabajos','Trabajos','work'],['agenda','Agenda','cal'],['conciliacion','Banco y conciliación','pay'],['informes','Informes','file']])+'</nav><div class="sources">Vista previa local · Solo lectura<br><a href="../">Volver a Núcleo actual</a></div></aside><div class="work"><header class="topbar">'+logo+'<span class="flag '+(demo?'warn':'')+'">'+(state==='loading'?'Cargando datos…':demo?'Datos de ejemplo':'Sesión de Núcleo · Lectura')+'</span><div class="toptools"><button class="btn" type="button" data-do="layout" aria-label="Cambiar entre vista móvil y amplia" aria-pressed="'+device+'">'+icon('phone')+'<span class="top-tools-label">'+(device?'Vista amplia':'Vista móvil')+'</span></button><button class="btn" type="button" data-do="theme" aria-label="Cambiar tema">'+icon('sun')+'</button><button class="btn" type="button" data-do="'+(demo?'connect':'refresh')+'">'+(demo?'Ver datos reales':'Actualizar')+'</button><a class="btn" href="completa.html#finanzas">Datos completos</a></div></header><main id="contenido" class="main"><p class="crumb">'+escape(section===v.page?'Núcleo / '+pages[v.page][0]:pages[section][0]+' / '+pages[v.page][0])+'</p>'+(state==='loading'?hint('Cargando los datos reales; mientras tanto, los totales no se deben interpretar.'):demo?hint('Datos ficticios para probar el diseño. Para ver los tuyos, pulsa «Ver datos reales».'):'')+main+'<p class="footer">Vista previa local · No guarda cambios en tus datos. <a href="../">Aplicación actual</a></p></main><nav class="bottom" aria-label="Navegación móvil">'+menu.map(([k,t,i])=>'<a '+(k===section?'aria-current="page"':'')+' href="'+escape(url(k))+'">'+icon(i)+'<span>'+t+'</span></a>').join('')+'</nav></div></div>';
}

const labels={client_name:'Cliente',client_phone:'Teléfono',job_type:'Servicio',job_date:'Fecha del trabajo',start_time:'Hora de inicio',price_type:'Tipo de precio',price_amount:'Precio previsto',closed_price:'Precio de cierre',total_cost:'Importe del trabajo',pickup_point:'Recogida',dropoff_point:'Entrega',work_point:'Dirección del trabajo',details:'Detalles del trabajo',description:'Descripción',expense_type:'Tipo de gasto',expense_date:'Fecha del gasto',settlement_date:'Fecha de pago',settlement_time:'Hora de pago',amount:'Importe',banco:'Banco',fecha:'Fecha',importe:'Importe',concepto:'Concepto',contraparte:'Contraparte',categoria:'Categoría',destino:'Destino asignado',clasif:'Clasificación',nota:'Nota',note:'Nota',mes:'Mes',sub:'Subcategoría',tipo:'Tipo',monto:'Importe',hecho:'Registrado',full_name:'Nombre',hire_date:'Fecha de alta',account_status:'Estado de la cuenta',salary_type:'Tipo de sueldo',salary_rate:'Tarifa',payment_method:'Método de pago',reviewed_at:'Revisada el',created_at:'Creado el'};
const fieldsSkip=/(^id$|^uuid$|(?:^|_)id$|token|secret|password|sesion|authorization|access_key|api_key|bank_account|iban|access_token|refresh_token|^apuntado$)/i;
const pval=x=>x==null||x===''?'Sin registrar':typeof x==='boolean'?x?'Sí':'No':typeof x==='object'?JSON.stringify(x,null,2):String(x);
const recordHTML=(r)=>{if(!r.raw)return '';const f=Object.entries(r.raw).filter(([k])=>!fieldsSkip.test(k));if(!f.length)return '';return '<details class="record-fields"><summary>Campos guardados del registro</summary><dl>'+f.map(([k,v])=>'<div><dt>'+escape(labels[k]||k.replaceAll('_',' '))+'</dt><dd>'+escape(pval(v))+'</dd></div>').join('')+'</dl></details>'};

function showDetail(r){
 const pairs=[['Importe',r.value!=null?money(r.value):'No registrado'],['Estado',r.state||'No registrado'],['Fecha',r.when?dateLabel(r.when):'No registrada'],['Hora',r.clock||'No registrada'],['Desde',r.from||'No registrado'],['Hacia',r.to||'No registrado'],['Origen del dato',r.origin||'Núcleo'],['Concepto',r.kind||'No registrado'],['Medio de pago',r.method||'No registrado']];if(r.note)pairs.push(['Detalle',r.note]);
 dialog.innerHTML='<div class="detail-head"><div><p class="sub">Ficha de solo lectura</p><h2 class="section-title" id="detail-title">'+escape(r.title)+'</h2></div><button class="btn" type="button" data-do="close" aria-label="Cerrar ficha">'+icon('close')+'</button></div><dl>'+pairs.map(([k,v])=>'<div><dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd></div>').join('')+'</dl>'+recordHTML(r);dialog.showModal();
}
function example(){
 const d=now(),mo=d.slice(0,7);
 return {data:{jobs:[{id:'d1',client_name:'Mudanza de vivienda',job_type:'mudanza',job_date:d,status:'confirmado',start_time:'18:30',price_amount:420,pickup_point:'Madrid · origen de ejemplo',dropoff_point:'Madrid · destino de ejemplo'},{id:'d2',client_name:'Montaje finalizado',job_type:'montaje',job_date:d,status:'finalizado',closed_price:200}],profiles:[{id:'p1',full_name:'Trabajador de ejemplo',is_active:true,role:'Encargado'}],events:[],eventos:[],inversiones:[],errors:{},solOk:true,requests:[{service:'Pintura de un piso',source:'Obra Local Madrid',created_at:d}],fin:{meses:{[mo]:{nomina:1400,pagados:{}}},fijos:[{id:'g1',nombre:'Internet de casa',monto:35}],movs:[{id:'manual1',tipo:'extra',monto:80,hecho:true,fecha:d,banco:'Santander',concepto:'Gasto manual por verificar'}]},banco:{movs:[{id:'b1',destino:'empresa',importe:120,fecha:d,banco:'Cuenta empresa',contraparte:'Cliente · montaje'},{id:'b2',destino:'fijo',importe:-35,fecha:d,banco:'Cuenta personal',concepto:'Internet de casa'},{id:'b3',clasif:'pendiente',importe:-16.9,fecha:d,banco:'Cuenta sin clasificar',concepto:'Cargo pendiente de identificar'},{id:'b4',destino:'transferencia',importe:-100,fecha:d,banco:'Cuenta empresa',concepto:'Traspaso de ejemplo'}]}},payments:{rows:[{employee_id:'p1',settlement_date:d,settlement_time:'22:41',amount:60,kind:'liquidacion',note:'Ejemplo de cierre nocturno'}]},news:{rows:[{titulo:'Un cargo pendiente de clasificar',created_at:d}]}};
}
function loadDemo(){token++;demo=true;live=false;state='ready';const a=example();D=a.data;payments=a.payments;news=a.news;issues={};extra={notas:{rows:[{texto:'Ejemplo: revisar presupuesto de pintura',tipo:'tarea'}]},webs:{rows:[{nombre:'ArmaMuebles',dominio:'armamuebles.es'},{nombre:'Mudanzas360',dominio:'mudanzas360.es'},{nombre:'Obra Local Madrid',dominio:'obralocalmadrid.es'}]}};render()}
async function fill(force=false){
 const v=view();if(!live)return;const tag=++token;
 try{
  if(force||shownKey!==v.month){state='loading';render();const e=await adapter.fetchOwner(v.month);if(tag!==token)return;D=e.data;issues=D.error||{};payments=e.payments;news=e.news;shownKey=v.month;state='ready';render();}
  if(liveSections.has(v.page)&&(!extra[v.page]||force)){extra[v.page]=await adapter.readSection(v.page);if(tag===token)render();}
 }catch{if(tag!==token)return;live=false;state='login';render();const n=document.querySelector('#login-note');if(n)n.textContent='No pude verificar la sesión o cargar el panel. Puedes volver a iniciar sesión o usar el ejemplo.';}
}
async function connect(){
 state='checking';render();
 try{adapter=await import('./live.js');if(await adapter.session()){live=true;demo=false;shownKey='';D={};extra={};issues={};payments={rows:[]};news={rows:[]};await fill(true);}else{state='login';render();}}catch{state='login';render();const n=document.querySelector('#login-note');if(n)n.textContent='No se pudo conectar a Núcleo desde el navegador.';}
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-do], [data-detail]');if(!el)return;
 if(el.hasAttribute('data-detail')){const r=rows[Number(el.dataset.detail)];if(r)showDetail(r);return}
 const a=el.dataset.do;
 if(a==='demo')loadDemo();if(a==='connect')connect();if(a==='refresh')fill(true);if(a==='theme'){const d=document.documentElement.classList.toggle('dark');localStorage.setItem('vista-nucleo-tema',d?'oscuro':'claro');}
 if(a==='layout'){device=!device;root.classList.toggle('device',device);el.setAttribute('aria-pressed',String(device));el.querySelector('span').textContent=device?'Vista amplia':'Vista móvil';stat.textContent=device?'Vista móvil':'Vista amplia';}
 if(a==='more'){const y=window.scrollY;cap+=25;render();window.scrollTo(0,y);}
 if(a==='close')dialog.close();
});
document.addEventListener('submit',async e=>{if(e.target.id==='searchbar'){e.preventDefault();query=document.querySelector('#q')?.value||'';cap=25;render();document.querySelector('#q')?.focus();return}if(e.target.id!=='login')return;e.preventDefault();const f=new FormData(e.target),b=e.target.querySelector('button[type=submit]');b.disabled=true;const nt=document.querySelector('#login-note');nt.textContent='Comprobando…';try{if(!adapter)adapter=await import('./live.js');await adapter.login(String(f.get('user')),String(f.get('pass')));e.target.reset();live=true;demo=false;shownKey='';D={};extra={};await fill(true);}catch{nt.textContent='No pude abrir una sesión de propietario con esos datos.';b.disabled=false;}});
document.addEventListener('change',e=>{const k=e.target.dataset.filter;if(!k)return;const v=view(), value=e.target.value;if(k==='month'&&!value)return;location.hash=url(v.page,{...v,[k]:value,...(k==='dir'?{acct:''}:{} )});});
let savedPage=null,savedDomain=null,savedTab=null;
window.addEventListener('hashchange',()=>{const v=view();if(dialog.open)dialog.close();cap=25;if(v.page!==savedPage||v.domain!==savedDomain||v.tab!==savedTab){query='';window.scrollTo(0,0);}savedPage=v.page;savedDomain=v.domain;savedTab=v.tab;render();fill();});
if(new URLSearchParams(location.search).has('ejemplo'))loadDemo();else connect();

