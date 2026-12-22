/* ---- Análisis de entrenos con Claude ----
   La web guarda la petición en la tabla «analisis»; un programa privado la lee, llama a Claude y escribe el resultado.
   Usa los globales de index.html y plan-triatlon.js (sb, USER, UI, ACT, REG, tipoAct, vDetalle…). */
let ANA={}, anaT=null, anaErr="";
const AK="coach-analisis-v1", ANALIZABLE=a=>["bici","carrera","natacion"].includes(tipoAct(a));
try{ ANA=JSON.parse(localStorage.getItem(AK))||{}; }catch(_){}
const anaGuarda=()=>{ try{ localStorage.setItem(AK,JSON.stringify(ANA)); }catch(_){} };
const fechaAct=a=>{ const l=a.raw&&a.raw.start_date_local; return l?l.slice(0,10):iso(new Date(a.fecha)); };
const actDe=id=>ACT.find(a=>String(a.id)===String(id));
// Fecha que se está valorando: la del entreno abierto o la del día elegido
const fechaVista=()=>{ const a=UI.act&&actDe(UI.act); return a?fechaAct(a):iso(fecha(UI.dia)); };
const anaLista=x=>!!(x&&x.resultado&&x.resultado.titular);

async function cargarAna(){
  if(!USER) return;
  const {data,error}=await sb.from("analisis").select("*");
  if(error||!data){ console.warn("analisis",error); return; }
  const antes=JSON.stringify(ANA); ANA={}; data.forEach(x=>{ ANA[x.act_id]=x; }); anaGuarda();
  const e=document.activeElement, escribe=e&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName);
  if(antes!==JSON.stringify(ANA) && !escribe && !MP) render();
  clearTimeout(anaT); if(Object.values(ANA).some(x=>x.estado==="pendiente"&&anaMin(x)<30)) anaT=setTimeout(()=>{ if(!document.hidden) cargarAna(); },12000);
}
const anaMin=x=>(Date.now()-new Date(x.pedido))/6e4;

// Sesión del plan que corresponde a este entreno (si la hay) y clave con la que se guarda la valoración
function sesionDeAct(a){ const f=fechaAct(a), l=sesionesFecha(new Date(f+"T00:00:00")); return l[emparejar(l,actDia(f)).indexOf(a)]||null; }
const claveAct=a=>{ const s=sesionDeAct(a); return s?s.id:idAct(a); };
function parteDe(a){ const x=((REG[fechaAct(a)]||{}).fbs||{})[claveAct(a)]||{}, s=sesionDeAct(a);
  return {...(x.sens?{sens:x.sens}:{}), ...(num(x.rpe)!=null?{rpe:num(x.rpe)}:{}), ...(x.com?{com:x.com}:{}), ...(s?{previsto:{titulo:s.titulo,objetivo:s.obj||"",min:s.dur||null}}:{})}; }
// El orden de las claves cambia al pasar por la base de datos: se comparan ordenadas
const orden=o=>o&&typeof o==="object"&&!Array.isArray(o)?Object.keys(o).sort().map(k=>[k,orden(o[k])]):o;
const igual=(a,b)=>JSON.stringify(orden(a))===JSON.stringify(orden(b));

async function pedirAna(a, pregunta){
  const x=ANA[a.id], t=new Date().toISOString(), preguntas=[...((x&&x.preguntas)||[]), ...(pregunta?[{t,q:pregunta.slice(0,800)}]:[])];
  const fila={user_id:USER.id, act_id:a.id, fecha:fechaAct(a), estado:"pendiente", pedido:t, datos:pregunta&&anaLista(x)?x.datos:parteDe(a), preguntas};
  UI.anaEnvia=true; anaErr=""; render();
  const {error}=await sb.from("analisis").upsert(fila,{onConflict:"user_id,act_id"});
  UI.anaEnvia=false;
  if(error){ console.warn("analisis",error); anaErr="No se ha podido enviar. Comprueba la conexión y prueba otra vez."; render(); return false; }
  ANA[a.id]={...(x||{respuestas:{}}), ...fila}; anaGuarda(); render();
  clearTimeout(anaT); anaT=setTimeout(cargarAna,12000); return true;
}

/* ---- vistas ---- */
const ERR_ANA={limite:"Tu plan de Claude ha llegado a su límite de uso. Prueba más tarde.",acceso:"Hay que volver a conectar tu cuenta de Claude.",otro:"El análisis no ha salido bien. Prueba otra vez."};
const TEND={mejora:["📈","Mejorando","ok"],igual:["➡️","Estable",""],peor:["📉","Por debajo","up"],sin_datos:["📊","Aún sin comparación",""]};
const SENT=["","Fatal","Flojo","Normal","Bien","Muy bien"], ESF=["","Muy suave","Muy suave","Suave","Suave","Moderado","Exigente","Duro","Muy duro","Casi al máximo","Al máximo"];
const lineaAct=a=>[new Date(fechaAct(a)+"T00:00:00").toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"}),hm(a.duracion_s||0),
  a.distancia_m?(tipoAct(a)==="natacion"?Math.round(a.distancia_m)+" m":kmTxt(a.distancia_m/1000)+" km"):""].filter(Boolean).join(" · ");
function botonAna(a){ if(!ANALIZABLE(a)) return ""; const x=ANA[a.id], hay=anaLista(x), p=x&&x.estado==="pendiente";
  return `<button class="btn ${hay||p?"ghost":""}" style="margin-top:12px" data-act="${a.id}">${p?"⏳ Analizando…":hay?"🧠 Ver análisis":"🧠 Analizar"}</button>`; }
function barraAna(k,titulo,v,max,txt,a,b){
  return `<div class="barra ${v?"":"vacia"}" style="margin-top:14px"><div class="row between"><label class="f" style="margin:0">${titulo}</label><b class="barra-v">${v?v+" · "+txt[v]:"sin marcar"}</b></div>
    <input type="range" min="1" max="${max}" step="1" value="${v||Math.ceil(max/2)}" data-an="${k}" aria-label="${titulo}"><div class="row between muted small"><span>1 · ${a}</span><span>${max} · ${b}</span></div></div>`; }
function vResultado(x){
  const r=x.resultado, T=TEND[(r.tendencia||{}).estado]||TEND.sin_datos, lista=(ico,t,l)=>(l||[]).length?`<div style="margin-top:14px"><b>${ico} ${t}</b><ul class="ana">${l.map(y=>`<li>${esc(y)}</li>`).join("")}</ul></div>`:"";
  return `<div class="card nota"><div class="muted small">Análisis de Claude</div><h3 style="margin-top:2px">${esc(r.titular)}</h3><p>${esc(r.resumen)}</p>
    ${lista("✅","Ha ido bien",r.bien)}${lista("⚠️","A mejorar",r.mejorar)}${lista("🔍","Para revisar",r.revisar)}
    <div style="margin-top:14px"><b>${T[0]} ${T[1]}</b><p>${esc((r.tendencia||{}).texto)}</p></div>
    ${(r.detalles||[]).length?`<div style="margin-top:14px"><b>🔍 A fondo</b>${r.detalles.map((y,k)=>`<details class="explica" ${k?"":"open"}><summary>${esc(y.tema)}</summary><p>${esc(y.texto)}</p></details>`).join("")}</div>`:""}
    <div style="margin-top:14px"><b>👉 Y ahora</b><p>${esc(r.siguiente)}</p></div>
    ${r.pregunta?`<div style="margin-top:14px"><b>💬 Claude te pregunta</b><p>${esc(r.pregunta)}</p><p class="muted small">Contesta abajo o añádelo a tu comentario y vuelve a analizar.</p></div>`:""}</div>`; }
function vActividad(){
  const a=actDe(UI.act), x=ANA[a.id], hay=anaLista(x), pend=x&&x.estado==="pendiente", p=parteDe(a), cambia=hay&&!igual(p,x.datos), sinResp=((x&&x.preguntas)||[]).filter(q=>!(x.respuestas||{})[q.t]);
  const lento=pend&&anaMin(x)>20, err=anaErr||(x&&x.estado==="error"?ERR_ANA[(x.resultado||{}).error]||ERR_ANA.otro:"");
  return `<button class="btn ghost small" data-actx="1">← Volver</button>
  <div class="card" style="margin-top:12px"><div class="muted small">${lineaAct(a)}</div><h3>${ICO_ACT[tipoAct(a)]||"✅"} ${esc(a.nombre||a.tipo)}</h3>
    <div class="muted small" style="margin-top:4px">${[a.fc_media?Math.round(a.fc_media)+" ppm":"",a.potencia_norm?Math.round(a.potencia_norm)+" W":"",a.carga?"carga "+Math.round(a.carga):""].filter(Boolean).join(" · ")}</div></div>
  ${hay?vResultado(x):""}
  ${pend?`<div class="card"><b>⏳ ${hay&&sinResp.length?"Claude está contestando…":"Claude está analizando…"}</b><p class="muted small" style="margin:6px 0 0">${lento?"Está tardando más de lo normal. Puedes volver a pedirlo.":"Suele tardar unos minutos. Puedes cerrar la app: se guarda solo."}</p>
    ${lento?`<button class="btn ghost small" style="margin-top:10px" data-anago="1">Pedir otra vez</button>`:""}</div>`:""}
  ${hay?"":vCompleto(a)}
  ${err?`<div class="card warn"><b>⚠️ ${err}</b></div>`:""}
  ${pend||!ANALIZABLE(a)?"":`<div class="card"><h3>${hay?"Tu valoración":"¿Cómo ha ido?"}</h3>
    ${barraAna("sens","¿Cómo te has sentido?",p.sens,5,SENT,"fatal","muy bien")}${barraAna("rpe","¿Cómo de duro ha sido?",p.rpe?Math.round(p.rpe):null,10,ESF,"muy suave","al máximo")}
    <label class="f" style="margin-top:14px">Comentario (opcional)</label><textarea data-an="com" maxlength="1500" placeholder="Sensaciones, rodilla, calor, si ibas en grupo, qué comiste…">${esc(p.com||"")}</textarea>
    ${!hay||cambia||err||!x.resultado.detalles?`<button class="btn" style="margin-top:12px" data-anago="1" ${UI.anaEnvia?"disabled":""}>${UI.anaEnvia?"Enviando…":hay?"🧠 Volver a analizar":"🧠 Analizar"}</button>`:""}</div>`}
  ${hay?`<div class="card"><h3>💬 Pregúntale al coach</h3>
    ${(x.preguntas||[]).map(q=>`<div class="bit"><b>${esc(q.q)}</b><div class="${(x.respuestas||{})[q.t]?"":"muted small"}">${(x.respuestas||{})[q.t]?parrafos(x.respuestas[q.t]):"⏳ Pendiente de respuesta"}</div></div>`).join("")}
    <textarea id="ana-preg" maxlength="800" placeholder="Ej.: ¿por qué subió tanto el pulso al final?" style="margin-top:8px">${esc(UI.anaPreg||"")}</textarea>
    <button class="btn small" data-anapreg="1" style="margin-top:8px" ${UI.anaEnvia?"disabled":""}>Preguntar</button></div>`:""}
  ${hay?vCompleto(a):""}`;
}
// Portada: lo más útil del último análisis y, si hay un entreno reciente sin analizar, un acceso directo
function vAnaInicio(){
  const dias=a=>Math.round((HOYD-new Date(fechaAct(a)+"T00:00:00"))/864e5), L=ACT.filter(ANALIZABLE);
  const nuevo=[...L].reverse().find(a=>dias(a)<=3&&dias(a)>=0&&!ANA[a.id]);
  const ult=Object.values(ANA).filter(anaLista).map(x=>({x,a:actDe(x.act_id)})).filter(o=>o.a&&dias(o.a)<=7).sort((p,q)=>p.a.fecha<q.a.fecha?1:-1)[0];
  return (ult?`<div class="card nota" data-act="${ult.a.id}" style="cursor:pointer;margin-top:12px"><div class="muted small">${ICO_ACT[tipoAct(ult.a)]} Último análisis · ${lineaAct(ult.a)}</div><h3 style="margin-top:4px">${esc(ult.x.resultado.titular)}</h3>
      <p>${esc(ult.x.resultado.inicio)}</p><button class="btn ghost small" data-act="${ult.a.id}">Ver análisis</button></div>`:"")
    +(nuevo?`<div class="card row between" style="gap:10px;margin-top:12px"><span><b>${ICO_ACT[tipoAct(nuevo)]} ${esc(nuevo.nombre||nuevo.tipo)}</b><br><span class="muted small">${lineaAct(nuevo)} · sin analizar</span></span><button class="btn small" data-act="${nuevo.id}">Analizar</button></div>`:"");
}
function vMisEntrenos(){
  const L=ACT.filter(a=>ANALIZABLE(a)||["fuerza","yoga"].includes(tipoAct(a))).reverse(), n=UI.nAct||10; if(!L.length) return ""; let mes="";
  return `<div class="card" style="margin-top:14px"><h3>📋 Mis entrenos</h3><p class="muted small" style="margin:4px 0 0">Toca uno para verlo al completo y analizarlo.</p>
    ${L.slice(0,n).map(a=>{ const m=new Date(fechaAct(a)+"T00:00:00").toLocaleDateString("es-ES",{month:"long",year:"numeric"}), cab=m!==mes?`<div class="muted small" style="margin:12px 0 2px">${m[0].toUpperCase()+m.slice(1)}</div>`:""; mes=m; const x=ANA[a.id];
      return `${cab}<button class="filact" data-act="${a.id}"><span class="ico">${ICO_ACT[tipoAct(a)]}</span><span class="tx"><b>${esc(a.nombre||a.tipo)}</b><span class="muted small">${lineaAct(a)}</span></span><span class="small ${anaLista(x)?"":"muted"}">${x&&x.estado==="pendiente"?"⏳":anaLista(x)?"🧠":""} ›</span></button>`; }).join("")}
    ${L.length>n?`<button class="btn ghost small" style="margin-top:10px" data-actmas="1">Ver más</button>`:""}</div>`;
}

/* ---- acciones ---- */
const anaApp=document.getElementById("app");
function anaCampo(k,v){ const a=actDe(UI.act), f=fechaAct(a), r=REG[f]||(REG[f]={fecha:f}), id=claveAct(a); r.fbs=r.fbs||{}; const y=r.fbs[id]=r.fbs[id]||{};
  if(v===""||v==null) delete y[k]; else y[k]=k==="com"?v:k==="rpe"?String(v):+v; if(!Object.keys(y).length) delete r.fbs[id]; saveReg(f); }
anaApp.addEventListener("click",async e=>{
  const b=e.target.closest("[data-act],[data-actx],[data-actmas],[data-anago],[data-anapreg]");
  if(!b){ const el=e.target; if(el.dataset.an&&el.type==="range"&&el.isConnected&&el.closest(".barra.vacia")){ anaCampo(el.dataset.an,el.value); render(); } return; }
  const d=b.dataset;
  if(d.act){ UI.act=d.act; UI.actY=window.scrollY; UI.anaPreg=""; anaErr=""; render(); window.scrollTo(0,0); return; }
  if(d.actx){ UI.act=null; render(); window.scrollTo(0,UI.actY||0); return; }
  if(d.actmas){ UI.nAct=(UI.nAct||10)+20; render(); return; }
  const a=actDe(UI.act); if(!a||UI.anaEnvia) return;
  if(d.anago){ const t=document.querySelector('textarea[data-an="com"]'); if(t) anaCampo("com",t.value.trim()); if(await pedirAna(a)) window.scrollTo(0,0); return; }
  const q=(UI.anaPreg||"").trim(); if(!q) return; const g=UI.anaPreg; UI.anaPreg=""; if(!await pedirAna(a,q)){ UI.anaPreg=g; render(); }
});
anaApp.addEventListener("input",e=>{ const el=e.target; if(el.id==="ana-preg"){ UI.anaPreg=el.value; return; } if(!el.dataset.an||el.type!=="range") return;
  const w=el.closest(".barra"); w.classList.remove("vacia"); w.querySelector(".barra-v").textContent=el.value+" · "+(el.dataset.an==="sens"?SENT:ESF)[+el.value]; });
anaApp.addEventListener("change",e=>{ const k=e.target.dataset.an; if(!k) return; anaCampo(k,k==="com"?e.target.value.trim():e.target.value); if(k!=="com") render(); });
document.addEventListener("visibilitychange",()=>{ if(!document.hidden && USER) cargarAna(); });
