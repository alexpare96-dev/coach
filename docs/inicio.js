/* ---- Inicio y Movilidad ----
   Inicio: cómo estás + qué toca hoy, check-in, entrenos y resumen del día. Movilidad: últimos 14 días + sesión de 10 o 15'.
   Usa los globales de index.html y plan-triatlon.js. */

/* ---------- cómo estás ---------- */
const FRESC = f => { const x=pmc().serie[f]; return x?x.ctl-x.atl:null; };
const medianaDe = a => { const b=[...a].sort((x,y)=>x-y), h=b.length>>1; return b.length%2?b[h]:(b[h-1]+b[h])/2; };
// Pulso en reposo de esa noche frente a tu normal (mediana de las noches de hace 7 a 66 días)
function reposoEstado(D){ const o=OURA[iso(D)]; if(!o||!(o.fc_reposo>0)) return null; const b=[];
  for(let k=7;k<67;k++){ const x=OURA[iso(masDias(D,-k))]; if(x&&x.fc_reposo>0) b.push(+x.fc_reposo); }
  return b.length<10?{v:+o.fc_reposo,dif:null}:{v:+o.fc_reposo,dif:o.fc_reposo-medianaDe(b)}; }
// Última noche con datos en los 10 días anteriores (si no has dormido con el reloj)
function ultimaNoche(D){ for(let k=0;k<=10;k++){ const f=iso(masDias(D,-k)), o=OURA[f]; if(o&&(o.sueno_horas!=null||o.vfc!=null)) return {f,k,o}; } return null; }
const TONO=["good","mid","bad"];
// Cada dato de 0 a 100 (100 = lo mejor para ti): da el largo de su barra y, juntos, el número de Estado
const nota = x => Math.max(4,Math.min(100,Math.round(x)));
const NOTA = { sueno:(h,score)=>nota(score>0?score:h/8*100), hrv:z=>nota(75+25*z), pulso:d=>nota(80-10*d), fresc:t=>nota(t>=-10?67+(t+10)*1.7:67+(t+10)*1.7) };
const PESO_EST={hrv:35,sueno:30,pulso:20,fresc:15};
// Sin topes: una semana buena da 70-90. Lo que no miden esos cuatro datos (síntomas, piernas, rodilla) resta puntos
function numEstado(N,sem,c={},malo=false){ if(N.hrv==null&&N.sueno==null) return null; const k=Object.keys(PESO_EST).filter(x=>N[x]!=null), q=[];
  const p=k.reduce((a,x)=>a+PESO_EST[x],0), base=Math.round(k.reduce((a,x)=>a+PESO_EST[x]*N[x],0)/p), resta=(n,t)=>q.push([n,t]);
  if(malo) resta(30,"estás malo"); else if(sem.sint&&sem.sint.nivel) resta(sem.sint.nivel===2?15:7,"tus 3 últimas noches, de media, se salen de lo normal");
  if(c.piernas&&c.piernas<=2) resta(c.piernas===1?15:8,"piernas cargadas"); if(c.rodilla>0) resta(sem.parar?25:5,"rodilla");
  return {v:Math.max(5,base-q.reduce((a,x)=>a+x[0],0)), base, q}; }
const nivEst = v => v>=70?0:v>=50?1:2;
function anillo(v,nivel){ const R=33, C=2*Math.PI*R, col=["#10B981","#F59E0B","#F43F5E"][nivel], c2=["#06B6D4","#FACC15","#FB7185"][nivel];
  return `<svg class="anillo" viewBox="0 0 80 80" role="img" aria-label="${v==null?"Estado sin datos de esta noche":`Estado ${v} de 100`}"><defs><linearGradient id="gEst" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${col}"/></linearGradient></defs>
    <circle cx="40" cy="40" r="${R}" fill="none" stroke="var(--line)" stroke-width="7"/>${v==null?"":`<circle cx="40" cy="40" r="${R}" fill="none" stroke="url(#gEst)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C*v/100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)"/>`}
    <text x="40" y="44" text-anchor="middle" class="an-v">${v==null?"–":v}</text><text x="40" y="56" text-anchor="middle" class="an-t" fill="${v==null?"var(--muted)":col}">ESTADO</text></svg>`; }
function estadoDia(i){
  const D=fecha(i), f=iso(D), u=ultimaNoche(D), hoy=!!u&&u.k===0, hv=vfcEstado(D), rp=reposoEstado(D), s=suenoDe(f), t=FRESC(f), T=[], frase=[], N={}, sco=num((OURA[f]||{}).sueno_score);
  // Cada dato: valor, palabra y tono. Los de otra noche se enseñan sin valorarlos.
  if(s.m!=null){ const n=s.m<6?2:s.m<7?1:0; N.sueno=NOTA.sueno(s.m,sco); T.push([hMin(s.m),"Sueño",["bien","justo","poco"][n]+(sco>0?` · ${Math.round(sco)}`:""),TONO[n],N.sueno]); frase.push([["has dormido bien","has dormido algo justo","has dormido poco"][n],n]); }
  else T.push([u&&u.o.sueno_horas!=null?hMin(+u.o.sueno_horas):"–","Sueño","",""]);
  if(hv){ const n=hv.z>=-.5?0:hv.z>=-1.5?1:2; N.hrv=NOTA.hrv(hv.z); T.push([hv.v7,"HRV 7 d",[hv.z>1?"alta":"normal","algo baja","muy baja"][n],TONO[n],N.hrv]); frase.push([[`tu HRV está ${hv.z>1?"por encima de lo normal":"en lo normal"}`,"tu HRV está algo baja","tu HRV está muy baja"][n],n]); }
  else T.push([u&&u.o.vfc!=null?Math.round(u.o.vfc):"–","HRV","",""]);
  if(rp&&rp.dif!=null){ const n=rp.dif>=5?2:rp.dif>=3?1:0; N.pulso=NOTA.pulso(rp.dif); T.push([Math.round(rp.v),"Pulso",["normal","algo alto","alto"][n],TONO[n],N.pulso]); if(n) frase.push([`tu pulso en reposo está ${["","algo alto","alto"][n]}`,n]); }
  else T.push([rp?Math.round(rp.v):u&&u.o.fc_reposo?Math.round(u.o.fc_reposo):"–","Pulso","",""]);
  if(t!=null&&ACT.length){ const n=t>=-10?0:t>=-30?1:2; N.fresc=NOTA.fresc(t); T.push([sig(t),"Frescura",[t>5?"alta":"normal","cargando","muy baja"][n],TONO[n],N.fresc]); frase.push([[t>5?"llegas sin fatiga acumulada":"entrenas y recuperas a la par","acumulas algo de carga","acumulas demasiada fatiga"][n],n]); }
  else T.push(["–","Frescura","",""]);
  return {T, frase, hoy, u, N, sco};
}
const unir = l => l.length<2?l.join(""):l.slice(0,-1).join(", ")+" y "+l[l.length-1];
const mayus = t => t.charAt(0).toUpperCase()+t.slice(1);

function vEstado(i, lista, sem, malo, acts){
  const f=iso(fecha(i)), futuro=i>HOY, E=futuro?null:estadoDia(i), n=malo?2:sem.nivel, cambios=[...new Set(lista.flatMap(x=>x.cambios||[]))], ck=(REG[f]||{}).checkin||{}, pas=i<HOY, reto=f===((A.reto||{}).fecha), EN=E&&numEstado(E.N,sem,(REG[f]||{}).checkin||{},malo);
  const tit=malo?(pas?"Tocaba curarse":"Hoy toca curarte"):reto&&!sem.parar?"¡Hoy es el día!":(pas?["Estabas bien para entrenar","Tocaba aflojar un poco","Tocaba recuperar"]:["Estás bien para entrenar","Entrena, pero afloja un poco","Hoy toca recuperar"])[n];
  const viejo=E&&!E.hoy, noche=viejo&&E.u?new Date(E.u.f+"T00:00:00").toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"}):"";
  const toca=lista.length?lista.map(x=>`<div class="toca dep-${x.tipo}"><span>${x.ico}</span><span class="tx"><b>${x.titulo}</b><span class="muted small">${[x.momento==="mañana"?"Mañana":x.momento?"Tarde":"",x.dur?x.dur+"'":"",x.opcional?"opcional":""].filter(Boolean).join(" · ")}</span></span>${hechaSes(f,x)?`<b class="hecho-ok">✓ Hecho</b>`:""}</div>`).join("")
    :`<div class="toca"><span>😴</span><span class="tx"><b>Día libre, no toca entreno</b><span class="muted small">${n===2?"Descansa o haz algo de movilidad":"Haz lo que quieras"}${diaLibre(fecha(i))?". Tu plan empieza el 11 de enero":""}.</span></span></div>`;
  const hechas=lista.length?[]:acts.filter(a=>a.duracion_s);
  // Una sola frase: si hay que aflojar, solo lo que manda; el resto, en «Por qué»
  const mal=E?[...(n&&ck.piernas&&ck.piernas<=2?[["tienes las piernas cargadas",2]]:[]),...E.frase.filter(x=>x[1])]:[], por=sem.motivos.filter(m=>!/^Sin HRV|^Según tu check-in/.test(m)&&(!/^HRV/.test(m)||/por debajo/.test(m))).map(m=>mayus(esc(m))).join("<br>");
  const clave1=!E?"":malo?"Descansa: hoy no hay entreno.":sem.parar?"Rodilla en 2/5 o más: hoy no se entrena.":!n?(E.frase.length?mayus(unir(E.frase.slice(0,2).map(x=>x[0])))+".":"Rellena el check-in para afinar cómo estás.")
    :sem.sint&&sem.sint.nivel===2?"Tus últimas noches se salen de lo normal: puedes estar incubando algo.":mal.length?mayus(unir(mal.map(x=>x[0])))+".":sem.motivos.length?mayus(esc(sem.motivos[sem.motivos.length-1]))+".":"";
  return `<div class="card estado ${futuro?"":["verde","ambar","rojo"][n]}">
    ${futuro?"":`<div class="est-c">${anillo(EN&&EN.v,EN&&EN.v!=null?Math.max(nivEst(EN.v),n):n)}<div class="tx"><h3>${tit}</h3><p>${clave1}</p></div></div>
    <div class="grid4 est-d">${E.T.map(([v,k,p,c,b])=>`<div class="stat ${c||""}"><span>${k}</span><b>${v}</b><u><i style="width:${b||0}%"></i></u><em class="${c}">${p||"sin dato"}</em></div>`).join("")}</div>
    <details class="explica" data-ab="por" style="margin-top:8px" ${UI.ab.por?"open":""}><summary>Ver por qué</summary>${n&&por?`<p class="small">${por}</p>`:""}<p class="small muted">${E.sco>0?`Sleep score de anoche: <b style="color:var(--text)">${Math.round(E.sco)}</b>. `:""}El Estado va de 0 a 100 y lo calcula la app: HRV (35 %), sueño (30 %), pulso (20 %) y frescura (15 %). Barra más llena, mejor.${EN&&EN.q.length?` Con esos datos salen <b style="color:var(--text)">${EN.base}</b>; hoy se restan ${EN.q.map(x=>`${x[0]} por ${x[1]}`).join(" y ")}.`:""} De 70 a 90 es una buena semana; de 50 a 69, regular; menos de 50, mal.</p>${i===HOY&&!UI.ck&&num(ck.sueno)!=null&&ck.piernas&&ck.rodilla!=null?`<div class="row between" style="gap:10px"><span class="muted small">Check-in: sueño ${hMin(num(ck.sueno))} · piernas ${6-ck.piernas}/5 · rodilla ${rod5(ck.rodilla)}/5</span><button class="btn ghost small" data-ck="1">Cambiar</button></div>`:""}</details>
    ${viejo?`<p class="muted small" style="margin:8px 0 0">${E.u?`El reloj no ha enviado la última noche: sueño, HRV y pulso son del ${noche} y no cuentan para hoy.`:"Sin noches recientes en Garmin."}${pas?"":" Duerme con el reloj y abre Garmin Connect por la mañana."}</p>`:""}`}
    <div class="tocan"><div class="muted small">${i===HOY?"Hoy te toca":pas?"Te tocaba":"Te toca"}</div>${toca}
    ${hechas.length?`<div class="small" style="margin-top:6px;color:var(--green)">✓ Ya has hecho: ${hechas.map(a=>`${esc(a.nombre||a.tipo)} (${hm(a.duracion_s)})`).join(", ")}</div>`:""}
    ${cambios.length?`<div class="small muted" style="margin-top:6px">${cambios.map(x=>"↳ "+x).join("<br>")}</div>`:""}</div></div>`;
}

function vCheckin(i,f,c){
  if(i>HOY) return "";
  const y=num(c.sueno), hecho=y!=null&&c.piernas&&c.rodilla!=null;
  if(hecho&&!UI.ck&&i===HOY) return "";   // hoy, ya hecho: desaparece (se corrige desde «Ver por qué»)
  if(hecho&&!UI.ck) return `<div class="card row between" style="gap:10px"><span><b>✓ Check-in hecho</b><br><span class="muted small">Sueño ${hMin(y)} · piernas ${6-c.piernas}/5 · rodilla ${rod5(c.rodilla)}/5</span></span><button class="btn ghost small" data-ck="1">Cambiar</button></div>`;
  if(!hecho&&!UI.ck&&y==null&&!c.piernas&&c.rodilla==null) return `<div class="card row between" style="gap:10px"><span><b>¿Cómo estás ${i===HOY?"hoy":"el "+diaLargo(i)}?</b><br><span class="muted small">Sueño, piernas y rodilla</span></span><button class="btn small" data-ck="1">Check-in</button></div>`;
  return `<div class="card"><div class="row between"><h3>¿Cómo estás ${i===HOY?"hoy":"el "+diaLargo(i)}?</h3></div>
    <p class="muted small" style="margin:4px 0 0">Ajusta tu estado y, si hace falta, el entreno del día.</p>${escalas(c)}<button class="btn" style="margin-top:14px;width:100%" data-ck="0">Guardar</button></div>`;
}

function vResumenDia(lista, r, f){
  const fb=r.feedback, fin=lista.some(x=>x.tipo==="fuerza")&&!r.terminada, ops=lista.length?[["menos","Menos"],["plan","Según plan"],["mas","Más duro"]]:[["menos","Suave"],["plan","Normal"],["mas","Muy duro"]];
  return plegable("res"+f,"📝 Resumen del día",fb?"✓ Guardado":"Cómo ha ido y comentario",`
    <div class="seg" style="margin-top:10px">${ops.map(([k,t])=>`<button data-cu="${k}" class="${(fb&&fb.cumpl||"plan")===k?"on":""}">${t}</button>`).join("")}</div>
    <textarea id="com" style="margin-top:10px" placeholder="Comentario: sensaciones, molestias, cansancio…">${esc(fb?fb.com:"")}</textarea>
    <button class="btn" style="margin-top:10px" id="guardar">${fin?"Guardar y terminar sesión":fb?"Actualizar":"Guardar"}</button>
    <p class="muted small" style="margin:8px 0 0">Si marcas ${lista.length?"«Más duro»":"«Muy duro»"} o hablas de dolor o mucho cansancio, mañana se afloja solo. Claude también lo lee al analizar tus entrenos.</p>`,fin);
}

/* ---------- movilidad ---------- */
const MINS_MOV=[10,15], minsMov = () => MINS_MOV.includes(UI.movV)?UI.movV:10, movZ = () => MOV_ZONA[UI.movZ]?UI.movZ:"full";
function vMov14(){
  const D=[]; for(let k=13;k>=0;k--){ const d=masDias(HOYD,-k); D.push({d,m:minMov(iso(d))}); }
  let antes=0; for(let k=14;k<28;k++) if(minMov(iso(masDias(HOYD,-k)))) antes++;
  const dias=D.filter(x=>x.m).length, min=D.reduce((t,x)=>t+x.m,0), mx=Math.max(15,...D.map(x=>x.m));
  let racha=0; for(let k=D[13].m?0:1;;k++){ if(k>400||!minMov(iso(masDias(HOYD,-k)))) break; racha++; }
  const sel=UI.mv14??null, s=sel!=null?D[sel]:null, dif=dias-antes;
  return `<div class="card"><div class="row between" style="align-items:flex-end"><div><div class="muted small">Últimos 14 días</div><div class="mv-n"><b>${dias}</b> de 14 días</div></div>
      <div class="small" style="text-align:right">${racha>1?`<b>🔥 ${racha} días seguidos</b><br>`:""}<span class="muted">${min}' en total</span></div></div>
    <div class="mv14" role="group" aria-label="Minutos de movilidad de los últimos 14 días">${D.map((x,k)=>`<button data-mv14="${k}" class="${x.m?"si":""} ${k===13?"hoy":""} ${sel===k?"sel":""}" aria-label="${x.d.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"})}: ${x.m?x.m+" minutos":"nada"}"><span class="col"><i style="height:${x.m?Math.max(14,Math.round(x.m/mx*100)):0}%"></i></span><em>${"DLMXJVS"[x.d.getDay()]}</em></button>`).join("")}</div>
    <p class="muted small" style="margin:8px 0 0">${s?`<b style="color:var(--text)">${mayus(s.d.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"}))}:</b> ${s.m?s.m+"' de movilidad":"sin movilidad"}`
      :dias||antes?(dif>0?`${dif} ${dif===1?"día":"días"} más que las 2 semanas anteriores.`:dif<0?`${-dif} ${dif===-1?"día":"días"} menos que las 2 semanas anteriores.`:"Igual que las 2 semanas anteriores."):"Haz tu primera sesión y aquí verás tu constancia."}</p></div>`;
}
function vMovilidad(){
  const f=iso(HOYD), v=minsMov(), z=movZ(), F=flujoMov(f,v,z), h=(movDe(f)||{}).hechos||{}, lado=MOV_LADO(), hoy=minMov(f);
  return `${header()}
  <div class="card"><h3>${hoy?`✓ Hoy llevas ${hoy}'`:"Sesión de hoy"}</h3>
    <div class="seg" style="margin-top:10px">${MINS_MOV.map(x=>`<button data-movv="${x}" class="${v===x?"on":""}">${x} minutos</button>`).join("")}</div>
    <div class="seg" style="margin-top:8px">${Object.entries(MOV_ZONA).map(([k,x])=>`<button data-movz="${k}" class="${z===k?"on":""}">${x[0]}</button>`).join("")}</div>
    <button class="btn" style="margin-top:10px" data-movgo="1">▶️ Empezar</button>
    <p class="muted small" style="margin:8px 0 0">${F.ids.length} ejercicios sin material${F.rep.length?", algunos dos veces":""}: ${MOV_ZONA[z][1]}${z!=="full"||F.focos[0]==="descanso"?"":`, con más de lo que cargas hoy (${unir(F.focos.map(k=>MOV_FOCO[k].t))})`}.</p></div>
  ${vMov14()}
  <div class="gtit"><h2>Ejercicios</h2><button class="btn ghost small" data-movvar="1">🔀 Cambiar</button></div>
  ${F.ids.map(id=>{ const e=MOV[id], seg=e.l===2?`${e.s}" por lado`:`${e.s}"`, dos=F.rep.includes(id)?" · 2 veces":"";
    return `<div class="card movej ${h[id]?"hecho":""}"><div class="movrow">${movMini(id)}
      <div style="flex:1;min-width:0"><b>${e.n}</b><div class="muted small">${seg}${dos}${e.l===2&&lado&&/^t_|^c_/.test(id)?` · ${lado==="der"?"derecho":"izquierdo"} +50 %`:""}</div>
        <ul class="claves">${e.k.map(x=>`<li>${x}</li>`).join("")}</ul></div>
      <button class="chk ${h[id]?"done":""}" data-movchk="${id}" aria-label="Hecho">${h[id]?"✓":""}</button></div>
      <div class="movvid" id="mv-${id}"></div></div>`; }).join("")}
  <p class="muted small">Toca la figura para verla moverse y arrástrala de lado para girarla. En rojo, lo que se estira y hacia dónde. Tensión agradable, nunca dolor; en la rodilla, rango cómodo y sin rebotes.</p>`;
}
document.getElementById("app").addEventListener("click",e=>{ const b=e.target.closest("[data-ck],[data-mv14]"); if(!b) return;
  if(b.dataset.ck!==undefined) { UI.ck=b.dataset.ck==="1"; if(!UI.ck) document.querySelectorAll("#app [data-rg]").forEach(guardaBarra); } else { const k=+b.dataset.mv14; UI.mv14=UI.mv14===k?null:k; }
  render(); });
