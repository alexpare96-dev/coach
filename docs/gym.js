/* ---- GIMNASIO: ejercicios, series detectadas por Garmin, registro de pesos, progresión y lectura ----
   Se guarda en registros.datos.gym = {ses, act, ej:[{n, g, s:[{r, kg, h, o}]}], fin}  (r reps · kg · h hecha · o reps previstas · g lo que dijo Garmin).
   Un registro por día. Aquí no van pesos de nadie: los de partida están en perfil.pesosIni. Usa los globales de index.html y plan-triatlon.js. */
const GYM_G={pecho:"Pecho",triceps:"Tríceps",espalda:"Espalda",biceps:"Bíceps",hombro:"Hombro",pierna:"Pierna",core:"Core"};
// nombre: [grupo, unidad, pista]. Unidad: b barra (total) · m mancuerna (cada una) · p máquina o polea · c peso corporal · t segundos
const EJG={
  "Press de banca":["pecho","b","Con barra, contando la barra"], "Press inclinado con mancuernas":["pecho","m","Banco inclinado"], "Press en máquina":["pecho","p","Sentado, empujas hacia delante"],
  "Aperturas en polea":["pecho","p","Abrir y cerrar los brazos"], "Press de banca con mancuernas":["pecho","m","Banco plano"], "Flexiones":["pecho","c",""],
  "Tríceps con cuerda":["triceps","p","Polea alta, separas la cuerda abajo"], "Tríceps a una mano":["triceps","p","Polea alta, un brazo"], "Fondos":["triceps","c","Dips"],
  "Dominadas":["espalda","c","Strict pull-ups"], "Jalón al pecho":["espalda","p","Sentado, tiras hacia abajo"], "Remo sentado en polea":["espalda","p","Pies apoyados, tiras hacia ti"], "Remo con pecho apoyado":["espalda","p","Máquina, pecho en el respaldo"],
  "Remo con mancuerna":["espalda","m","Un brazo, la otra mano apoyada"], "Peso muerto rumano":["espalda","b","Piernas casi estiradas"],
  "Curl inclinado con mancuernas":["biceps","m","Banco a 45°, los dos brazos a la vez"], "Curl martillo":["biceps","m","De pie, palmas enfrentadas"], "Curl en banco Scott":["biceps","b","Codos apoyados, barra ondulada"], "Curl en máquina":["biceps","p",""], "Curl con barra":["biceps","b",""],
  "Press militar":["hombro","b","Con barra, contando la barra"], "Press de hombro en máquina":["hombro","p",""], "Elevaciones laterales":["hombro","m",""], "Pájaros":["hombro","m","Deltoide posterior"],
  "Prensa a una pierna":["pierna","p",""], "Extensión de cuádriceps a una pierna":["pierna","p",""], "Gemelo a una pierna":["pierna","p",""], "Bajada desde cajón a una pierna":["pierna","c","Tocas el suelo con el otro talón"], "Curl femoral":["pierna","p",""], "Sentadilla":["pierna","b",""], "Zancadas":["pierna","m",""],
  "Plancha lateral":["core","t",""], "Plancha":["core","t",""], "Abdominales":["core","c",""]
};
const uniG=n=>(EJG[n]||[])[1]||"p", GYM_U={b:"kg",m:"kg por mano",p:"kg",c:"",t:""}, conKg=n=>!["c","t"].includes(uniG(n));
// Lo que dice el reloj → tus ejercicios, por orden de aparición
const GAR={"Press de banca":["Press de banca","Press inclinado con mancuernas","Press en máquina","Aperturas en polea"], "Flexiones":["Fondos","Tríceps con cuerda","Tríceps a una mano"], "Tríceps":["Tríceps con cuerda","Tríceps a una mano","Fondos"], "Aperturas":["Aperturas en polea","Press en máquina"],
  "Dominadas o jalón":["Dominadas","Jalón al pecho"], "Remo":["Remo sentado en polea","Remo con pecho apoyado","Remo con mancuerna"], "Peso muerto":["Peso muerto rumano"], "Curl de bíceps":["Curl inclinado con mancuernas","Curl martillo","Curl en banco Scott"],
  "Press de hombro":["Press militar","Press de hombro en máquina"], "Elevación lateral":["Elevaciones laterales","Pájaros"], "Gemelos":["Gemelo a una pierna"], "Sentadilla":["Prensa a una pierna","Extensión de cuádriceps a una pierna"], "Zancadas":["Zancadas"], "Curl femoral":["Curl femoral"], "Elevación de piernas":["Extensión de cuádriceps a una pierna"],
  "Abdominales":["Abdominales"], "Core":["Plancha"], "Plancha":["Plancha"]};
// Sesiones de siempre, para un día por libre: [ejercicio, reps de cada serie]
const GYM_T={
  "Pecho y tríceps":[["Press de banca","12/10/8/6"],["Press inclinado con mancuernas","12/10/8/6"],["Press en máquina","10/10/10"],["Aperturas en polea","12/12/12"],["Tríceps con cuerda","12/12/12"],["Tríceps a una mano","12/12/12"],["Fondos","10/10/10/10"]],
  "Espalda y bíceps":[["Dominadas","10/10/10/10"],["Jalón al pecho","12/10/8"],["Remo sentado en polea","12/10/8"],["Remo con pecho apoyado","10/10/10"],["Curl inclinado con mancuernas","10/10/10"],["Curl martillo","10/10/10"]],
  "Hombro y pierna":[["Press militar","12/10/8/6"],["Elevaciones laterales","12/12/12"],["Press de hombro en máquina","10/10/10"],["Prensa a una pierna","12/12/12"],["Extensión de cuádriceps a una pierna","12/12/12"],["Gemelo a una pierna","15/15/15"],["Bajada desde cajón a una pierna","8/8/8"]]};

/* ---- cuentas ---- */
const hechasDe=e=>(e.s||[]).filter(x=>x.h), gymHechas=g=>g?(g.ej||[]).reduce((t,e)=>t+hechasDe(e).length,0):0;
const rmDe=(kg,r)=>!kg||!r?null:r===1?kg:kg*36/(37-Math.min(r,12));   // máximo estimado a una repetición (Brzycki)
const topeSerie=l=>l.filter(x=>num(x.kg)!=null).sort((a,b)=>rmDe(num(b.kg),b.r)-rmDe(num(a.kg),a.r))[0]||null;
// Con qué se mide cada ejercicio: máximo estimado si lleva kilos; repeticiones o segundos en total si no
function marcaG(n,l){ if(!l.length) return null; if(conKg(n)){ const t=topeSerie(l); return t?{v:rmDe(num(t.kg),t.r),txt:`${fmtKg(num(t.kg))} kg × ${t.r}`}:null; }
  const v=l.reduce((t,x)=>t+(+x.r||0),0); return v?{v,txt:uniG(n)==="t"?`${v} s en total`:`${v} reps en total`}:null; }
function caraGym(r){ const F=r.fbs||{}, g=r.gym||{}, x=F[g.ses]||F.gym||Object.entries(F).filter(([k])=>k==="act-"+g.act).map(y=>y[1])[0]; return x?x.sens:null; }
function gymHist(n,antes){ return Object.keys(REG).filter(f=>f<antes&&REG[f].gym).sort().reverse().map(f=>{ const l=REG[f].gym.ej.filter(e=>e.n===n).flatMap(hechasDe); return l.length?{f,l,m:marcaG(n,l),cara:caraGym(REG[f]),desc:!!bloqueDe(lunesDe(new Date(f+"T00:00:00"))).descarga}:null; }).filter(Boolean); }
// Cómo llegabas ese día: frescura de la víspera, sueño y piernas
const _ctx={};
function comoLlegaba(f){ const k=f+ACT.length; if(_ctx[k]) return _ctx[k]; const S=pmc().serie[iso(masDias(new Date(f+"T00:00:00"),-1))], fr=S?S.ctl-S.atl:null, h=num((OURA[f]||{}).sueno_horas), c=(REG[f]||{}).checkin||{}, por=[];
  if(fr!=null&&fr<=-12) por.push("mucha carga esos días"); if(h!=null&&h<6) por.push(`solo ${hMin(h)} de sueño`); if(c.piernas&&c.piernas<=2) por.push("piernas cargadas"); if((ausenciaDe(f)||{}).tipo==="enfermo") por.push("enfermedad");
  const o={fr,h,cargado:por.length>0,fresco:!por.length&&fr!=null&&fr>=0,por}; if(ACT.length) _ctx[k]=o; return o; }
// Salto de peso: barra 2,5; mancuernas 2 (2,5 desde 20 kg); máquina, el menor salto que hayas usado tú
function saltoG(n,kg){ const u=uniG(n); if(u==="b") return 2.5; if(u==="m") return kg<20?2:2.5;
  const v=[...new Set(Object.values(REG).flatMap(r=>r.gym?r.gym.ej.filter(e=>e.n===n).flatMap(e=>e.s.map(x=>num(x.kg))):[]).filter(x=>x!=null))].sort((a,b)=>a-b), d=v.slice(1).map((x,i)=>x-v[i]).filter(x=>x>=1); return d.length?Math.min(5,...d):2; }
const alSalto=(n,x,top)=>{ const p=saltoG(n,top); return Math.max(p,Math.round((top-Math.round((top-x)/p)*p)*10)/10); };
// Serie que manda para el próximo peso: la más pesada si estaba prevista; si no, la más pesada con repeticiones parecidas
const guiaG=(l,rep)=>{ const L=l.filter(x=>num(x.kg)!=null).sort((a,b)=>num(b.kg)-num(a.kg)||b.r-a.r); return L[0]&&L[0].o?L[0]:L.find(x=>Math.abs(x.r-rep)<=3)||topeSerie(l); };
/* Peso de la serie más fuerte para la próxima vez. «rep»: repeticiones de esa serie. «fijo»: solo recuerda el peso (pierna). */
function proximoG(n,f,rep,fijo){
  if(!conKg(n)) return {kg:null,por:null};
  const H=gymHist(n,f).filter(h=>h.m), h=H.find(x=>!x.desc)||H[0];
  if(!h){ const P=A.pesosIni||{}, k=num(P[n]); return {kg:k,por:null}; }
  const top=guiaG(h.l,rep), kg=num(top.kg), R=top.r, dm=new Date(h.f+"T00:00:00").toLocaleDateString("es-ES",{day:"numeric",month:"short"}), base=`El ${dm}: ${fmtKg(kg)} kg × ${R}`;
  if(R>rep+3||(R<rep&&!top.o)){ const x=alSalto(n,rmDe(kg,R)*(37-Math.min(rep,12))/36*(R>rep?.97:1),kg); return {kg:x,por:`${base}. Para ${rep} repeticiones, ${fmtKg(x)} kg`}; }
  if(fijo) return {kg,por:base};
  const p=saltoG(n,kg), sube=t=>({kg:kg+p,por:`${base}, ${t} → +${fmtKg(p)} kg`}), baja=t=>({kg:Math.max(p,kg-p),por:`${base}, ${t} → −${fmtKg(p)} kg`}), ctx=comoLlegaba(h.f), falta=(top.o||rep)-R;
  if(h.cara===1) return ctx.cargado?{kg,por:`${base} y fue mal, pero venías con ${ctx.por[0]} → mismo peso`}:baja("fue mal");
  if(falta>0) return falta>=3&&!ctx.cargado?baja(`te faltaron ${falta} reps`):{kg,por:`${base}, ${falta===1?"te faltó 1 rep":`te faltaron ${falta} reps`}${ctx.cargado?` con ${ctx.por[0]}`:""} → mismo peso`};
  if(h.cara===5) return sube("muy bien"); if(R>=rep+2) return sube("te sobraron repeticiones");
  const h2=H.filter(x=>!x.desc)[1], t2=h2&&guiaG(h2.l,rep); if(t2&&num(t2.kg)===kg&&t2.r>=rep&&(h.cara||3)>=3) return sube("completado dos veces");
  return {kg,por:`${base} → mismo peso`};
}
// Las series de un ejercicio a partir de sus repeticiones y del peso de la más fuerte. Pirámide: 10 kg menos por serie en barra; en lo demás, en proporción
function seriesG(n,R,top){ const pir=R.length>2&&R[0]>R[R.length-1], u=R.length;
  return R.map((r,i)=>({r,kg:top==null||!conKg(n)?null:!pir?top:uniG(n)==="b"&&top>=60?top-10*(u-1-i):alSalto(n,top*[.625,.75,.875,1][i+4-u],top),h:0,o:r})); }
const repsObj=e=>e.pir?repsPir(e).map(Number):Array.from({length:e.s},()=>parseInt(e.r)||10);
// Pesos del día dentro de una sesión del plan (lo llama ajustar)
function pesosGym(t,sem,f,b){ t.ej.forEach(e=>{
    const x=proximoG(e.n,f,repsObj(e).pop(),e.q==="ten"); let k=x.kg; e.por=x.por;
    if(b.descarga||sem.nivel===1){ e.s=Math.max(2,e.s-1); if(e.main&&k!=null) k=alSalto(e.n,k*(b.descarga?.9:1)*(sem.nivel===1?.95:1),k);  if(e.por) e.por=e.por.split(/, | → |\. Para | y fue/)[0]+(e.main?". Toca más ligero":""); }
    e.kg=k; }); }
const planG=s=>s.ej.filter(e=>!e.off).map(e=>({n:e.n,s:seriesG(e.n,repsObj(e),e.kg)}));

/* ---- series del reloj → ejercicios ---- */
function detectaG(series,f){
  const L=(series||[]).filter(x=>x.reps>=3).map(x=>({r:x.reps,kg:x.kg??null,c:GAR[x.ejercicio]?x.ejercicio:null}));
  L.forEach((x,i)=>{ if(!x.c){ const a=i&&L[i-1].c, b=(L.slice(i+1).find(y=>y.c)||{}).c; x.c=a||b||null; if(!i&&b) x.fuera=true; } });   // lo primero sin nombre suele ser calentar
  L.forEach((x,i)=>{ const a=L[i-1],b=L[i+1]; if(a&&b&&a.c===b.c&&x.c!==a.c) x.c=a.c; });              // una serie suelta en medio es un despiste del reloj
  const G=[]; L.filter(x=>!x.fuera&&x.c).forEach(x=>{ const g=G[G.length-1], u=g&&g.s[g.s.length-1];
    if(!g||g.c!==x.c||g.s.length>=6||(g.s.length>=3&&x.r>=u.r+3)) G.push({c:x.c,s:[x]}); else g.s.push(x); });
  for(let i=G.length-1;i>0;i--) if(G[i].c===G[i-1].c&&(G[i].s.length===1||G[i-1].s.length===1)&&G[i].s.length+G[i-1].s.length<=7) G[i-1].s.push(...G.splice(i,1)[0].s);   // una serie sola no es un ejercicio nuevo
  // Lo que tú corregiste otras veces manda sobre la lista de partida
  const uso={}; Object.keys(REG).filter(d=>d<f&&REG[d].gym).sort().slice(-12).forEach(d=>{ const v={}; REG[d].gym.ej.forEach(e=>{ if(!e.g) return; const k=e.g+"#"+(v[e.g]=(v[e.g]||0)+1); (uso[k]=uso[k]||{})[e.n]=(uso[k][e.n]||0)+1; }); });
  const cu={}, ya=new Set();
  return G.map(g=>{ const k=cu[g.c]=(cu[g.c]||0)+1, u=Object.entries(uso[g.c+"#"+k]||{}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]), n=[...u,...GAR[g.c]].find(x=>!ya.has(x))||GAR[g.c][0]; ya.add(n);
    return {n,g:g.c,s:g.s.map(x=>({r:x.r,kg:x.kg,h:1}))}; }).filter(e=>e.s.length>1||conKg(e.n)); }

/* ---- estado de la pantalla ---- */
const GCX={};   // fecha → {s: sesión del plan, a: actividad de Garmin}
const gymLog=f=>(REG[f]||{}).gym||null;
const gymListo=a=>gymHechas(gymLog(fechaAct(a)))>0;
function gymDe(f){ const g=gymLog(f), {s,a}=GCX[f]||{}; if(g) return g; if(s) return {ses:s.id,ej:planG(s)};
  const d=a&&DET[a.id]; return {act:a?a.id:null,ej:d?detectaG(d.series,f):[]}; }
function gymCambia(f,fn){ const r=REG[f]||(REG[f]={fecha:f}), {s,a}=GCX[f]||{}, g=clone(gymDe(f)); if(s) g.ses=s.id; if(a) g.act=a.id; fn(g); r.gym=g; if(s) r.ses=s.id; saveReg(f); render(); }
const pideG=e=>conKg(e.n)&&e.s.some(x=>x.h&&num(x.kg)==null), listoG=e=>e.s.length>0&&e.s.every(x=>x.h)&&!pideG(e);
const gymAbierto=(f,g)=>{ const x=UI.gx&&UI.gx.f===f?UI.gx.k:null; return x!=null?x:g.ej.findIndex(e=>!listoG(e)); };
function resG(e){ const u=uniG(e.n), kg=e.s.map(x=>num(x.kg)), ig=e.s.every(x=>x.r===e.s[0].r&&num(x.kg)===kg[0]); if(!e.s.length) return "Sin series";
  if(!conKg(e.n)) return ig?`${e.s.length} × ${e.s[0].r}${u==="t"?" s":""}`:e.s.map(x=>x.r).join(" · ")+(u==="t"?" s":" reps");
  if(kg.every(x=>x==null)) return (ig?`${e.s.length} × ${e.s[0].r}`:e.s.map(x=>x.r).join(" · "))+" reps";
  return (ig?`${e.s.length} × ${e.s[0].r} con ${fmtKg(kg[0])}`:e.s.map(x=>`${num(x.kg)==null?"–":fmtKg(num(x.kg))}×${x.r}`).join(" · "))+(u==="m"?" kg por mano":" kg"); }
function vGym(f,ctx){
  GCX[f]=ctx; const {s,a}=ctx, g=gymDe(f), guard=!!gymLog(f), ab=gymAbierto(f,g), hoy=iso(HOYD), N=g.ej.reduce((t,e)=>t+e.s.length,0), H=gymHechas(g), info={}; ((s&&s.ej)||[]).forEach(e=>{ info[e.n]=e; });
  if(!g.ej.length) return `<div data-gf="${f}">${a&&DET[a.id]===undefined?`<p class="muted small" id="gym-carga">Buscando las series de Garmin…</p>`:""}<p class="small" style="margin:0 0 4px">¿Qué has entrenado? Te pongo tus ejercicios de siempre y tú corriges.</p>
    ${Object.keys(GYM_T).map(t=>`<button class="ausop" data-gt="${t}"><b>${t}</b></button>`).join("")}<button class="btn ghost" style="margin-top:10px" data-gadd="1">+ Añadir ejercicio</button></div>`;
  const det=!s&&a&&!guard;
  return `<div data-gf="${f}">${s&&s.calentamiento&&!guard?`<div class="warm"><b>🔥 Calentamiento</b><ul>${s.calentamiento.map(x=>`<li>${x}</li>`).join("")}</ul></div>`:""}
    ${det?`<div class="obj" style="margin-top:0">⌚ <b>Garmin ha detectado ${N} series.</b> El reloj no sabe los kilos y a veces confunde el ejercicio: corrígelo y pon tus pesos.</div>`:""}
    ${g.ej.map((e,k)=>{ const o=k===ab, i=info[e.n]||{}, u=uniG(e.n), h=hechasDe(e).length, pend=det||pideG(e), sug=!s&&conKg(e.n)&&e.s.some(x=>num(x.kg)==null)?proximoG(e.n,f,(e.s[e.s.length-1]||{}).r||10,true):null;
      return `<div class="gx ${o?"on":""}"><button class="gxh" data-gx="${k}" aria-expanded="${o}"><span class="gxn ${listoG(e)&&!det?"ok":""}">${listoG(e)&&!det?"✓":h&&!det&&!pideG(e)?`${h}/${e.s.length}`:k+1}</span><span class="tx"><b>${esc(e.n)}</b><span class="muted small">${resG(e)}${pideG(e)?` · <i>faltan los kilos</i>`:""}</span></span></button>
      ${!o?"":`<div class="gxb">${i.por?`<p class="small gxp">📈 ${i.por}</p>`:sug&&sug.kg!=null&&sug.por?`<p class="small gxp">${sug.por}</p>`:""}${i.nota||i.d?`<p class="muted small gxp">${[i.d?`Descanso ${i.d}`:"",i.nota].filter(Boolean).join(" · ")}</p>`:""}
        <div class="gs gsc"><span></span><span>${u==="t"?"Segundos":"Reps"}</span><span>${u==="c"?"Lastre (kg)":u==="t"?"":u==="m"?"Kg por mano":"Kilos"}</span><span>Hecha</span></div>
        ${e.s.map((x,j)=>`<div class="gs"><span class="muted">${j+1}</span><input data-gi="${k}:${j}:r" inputmode="numeric" value="${esc(x.r??"")}" aria-label="Repeticiones, serie ${j+1}">${u==="t"?"<span></span>":`<input data-gi="${k}:${j}:kg" inputmode="decimal" placeholder="${u==="c"?"–":"kg"}" value="${num(x.kg)!=null?fmtKg(num(x.kg)):""}" aria-label="Kilos, serie ${j+1}">`}<button class="chk ${x.h?"done":""}" data-gh="${k}:${j}" aria-label="Serie ${j+1} hecha" aria-pressed="${!!x.h}">${x.h?"✓":""}</button></div>`).join("")}
        <div class="gxa"><button data-gs="${k}:1">+ Serie</button>${e.s.length>1?`<button data-gs="${k}:-1">− Serie</button>`:""}<button data-gc="${k}">Cambiar</button><button data-gq="${k}">Quitar</button></div></div>`}</div>`; }).join("")}
    <button class="btn ghost" style="margin-top:12px" data-gadd="1">+ Añadir ejercicio</button>
    ${det?`<button class="btn" style="margin-top:10px" data-gok="1">Guardar entreno</button>`:H<N&&f<=hoy?`<button class="btn ${H?"ghost":""}" style="margin-top:10px" data-gall="1">${H?"Marcar el resto como hecho":s?"Todo hecho según lo previsto":"Marcar todo como hecho"}</button>`:""}
    ${guard&&H?vLectura(f,g):""}</div>`;
}
// Plan de un día futuro: solo lectura
const vPlanGym=s=>s.ej.filter(e=>!e.off).map(e=>{ const x={n:e.n,s:seriesG(e.n,repsObj(e),e.kg)};
  return `<div class="step"><div><b>${e.n}</b><div class="small">${resG(x)}${conKg(e.n)&&e.kg==null?` · <span class="muted">el peso, el primer día</span>`:""}</div><div class="muted small">${[e.d?`Descanso ${e.d}`:"",e.por].filter(Boolean).join(" · ")}</div></div></div>`; }).join("");

/* ---- qué dice el entreno: cada ejercicio frente a la última vez, y cómo llegabas ---- */
function comparaG(f,g){ const ya=new Set(); return g.ej.filter(e=>!ya.has(e.n)&&ya.add(e.n)).map(e=>{ const m=marcaG(e.n,g.ej.filter(x=>x.n===e.n).flatMap(hechasDe)); if(!m) return null; const p=gymHist(e.n,f).find(h=>h.m); return {n:e.n,m,p,c:p?m.v/p.m.v-1:null}; }).filter(Boolean); }
function lecturaG(f,g){ const L=comparaG(f,g), C=L.filter(x=>x.c!=null), ctx=comoLlegaba(f);
  if(!L.length) return null; if(!C.length) return {L,t:"Primer registro",x:"Desde la próxima vez verás aquí si subes o bajas en cada ejercicio."};
  const md=C.reduce((t,x)=>t+Math.max(-.2,Math.min(.2,x.c)),0)/C.length, q=ctx.por.join(" y ");
  return {L,...(md>.015?ctx.cargado?{t:"Más fuerte, y venías con carga",x:`Has subido incluso con ${q}. Es mejora de verdad.`}:{t:"Vas a más",x:"Has rendido más que la última vez."}
    :md<-.015?ctx.cargado?{t:"Algo menos, pero es normal",x:`Venías con ${q}. No es pérdida de fuerza: mantén el peso.`}:{t:"Un poco por debajo",x:ctx.fresco?"Venías con descanso, así que mira cómo va la próxima vez. Un día suelto no dice nada.":"Un día suelto no dice nada. Si se repite, bajaremos un poco el peso."}
    :ctx.cargado?{t:"Mantienes la fuerza con cansancio",x:`Mismo nivel con ${q}: buena señal.`}:{t:"Al mismo nivel",x:"Igual que la última vez."})}; }
const chipG=c=>c==null?`<span class="muted">nuevo</span>`:Math.abs(c)<.01?`<span class="muted">igual</span>`:`<b style="color:var(--${c>0?"green":"amber"})">${c>0?"▲ +":"▼ −"}${fmtKg(Math.abs(Math.round(c*1000)/10))} %</b>`;
function vLectura(f,g){ const x=lecturaG(f,g); if(!x) return "";
  return `<div class="cmp" style="margin-top:14px"><b style="font-size:15px">${x.t}</b><div>${x.x}</div><table>${x.L.map(y=>`<tr><td>${esc(y.n)}</td><td>${y.m.txt}<div>${chipG(y.c)}</div></td></tr>`).join("")}</table></div>`; }

/* ---- elegir ejercicio ---- */
function vElige(){ const {f,k}=UI.gp, g=gymDe(f), uso={}; Object.values(REG).forEach(r=>r.gym&&r.gym.ej.forEach(e=>{ uso[e.n]=(uso[e.n]||0)+1; }));
  const act=k!=null&&g.ej[k], gr=UI.gp.gr||(act&&(EJG[act.n]||[])[0])||(g.ej.length&&(EJG[g.ej[g.ej.length-1].n]||[])[0])||"pecho";
  const mios=Object.keys(uso).filter(n=>!EJG[n]), L=gr==="otros"?mios:Object.keys(EJG).filter(n=>EJG[n][0]===gr);
  return `<button class="btn ghost small" data-gpx="1">← Volver</button><h2 style="margin:14px 2px 10px">${act?`Cambiar «${esc(act.n)}»`:"Añadir ejercicio"}</h2>
    <div class="gchips">${[...Object.entries(GYM_G),...(mios.length?[["otros","Otros"]]:[])].map(([q,t])=>`<button data-gg="${q}" class="${q===gr?"on":""}">${t}</button>`).join("")}</div>
    <div class="card" style="padding:4px 14px">${L.map(n=>`<button class="gel" data-ge="${esc(n)}"><b>${esc(n)}</b>${EJG[n]&&EJG[n][2]?`<span class="muted small">${EJG[n][2]}</span>`:""}</button>`).join("")}</div>
    <div class="card"><label class="f">¿No está? Escríbelo</label><div class="row"><input id="gotro" maxlength="50" placeholder="Nombre del ejercicio"><button class="btn small" data-gotro="1">Añadir</button></div></div>`; }
// Un gimnasio por libre, aún sin actividad de Garmin
function vGymLibre(){ const f=UI.gym, D=new Date(f+"T00:00:00"), a=actDia(f).find(x=>tipoAct(x)==="fuerza");
  return `<button class="btn ghost small" data-gfin="1">← Volver</button><h2 style="margin:14px 2px 12px">🏋️ Gimnasio · ${D.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"})}</h2>
    <div class="card">${vGym(f,{a})}</div>${gymHechas(gymLog(f))?`<div class="card">${vSens("gym",REG[f]||{},true)}</div><button class="btn" data-gfin="1">Listo</button>`:""}${gymLog(f)?vBorraG(f):""}`; }
const vBorraG=f=>`<button class="btn ghost small" style="margin:12px 0;color:var(--red)" data-gdel="${f}">Borrar lo apuntado</button>`;
const botonGym=f=>`<button class="btn ghost" style="margin-bottom:12px" data-gnew="${f}">🏋️ ${gymHechas(gymLog(f))?"Ver el gimnasio apuntado":"Apuntar un gimnasio"}</button>`;
const claveGym=f=>{ const F=(REG[f]||{}).fbs||{}, a=actDia(f).find(x=>tipoAct(x)==="fuerza"&&F[idAct(x)]); return F.gym||!a?"gym":idAct(a); };
// Lo que recibe Claude al analizar
const gymTexto=f=>{ const g=gymLog(f); return g?g.ej.filter(e=>hechasDe(e).length).map(e=>({ejercicio:e.n,unidad:{b:"kg totales",m:"kg por mano",p:"kg de la máquina",c:"peso corporal",t:"segundos"}[uniG(e.n)],series:hechasDe(e).map(x=>({reps:x.r,...(num(x.kg)!=null?{kg:num(x.kg)}:{}),...(x.o?{previstas:x.o}:{})}))})):null; };

/* ---- Progreso ---- */
function vFuerzaProg(){
  const man=iso(masDias(HOYD,1)), N=[...new Set(Object.values(REG).flatMap(r=>r.gym?r.gym.ej.map(e=>e.n):[]))], E=N.map(n=>({n,h:gymHist(n,man).filter(x=>x.m).reverse()})).filter(x=>x.h.length).sort((a,b)=>b.h.length-a.h.length||(a.n<b.n?-1:1));
  if(!E.length) return `<div class="gtit"><h2>Fuerza</h2></div><div class="card"><p class="concluye" style="margin:0"><b>Aún sin pesos</b>Apunta tu próximo gimnasio y aquí verás si ganas fuerza en cada ejercicio.</p></div>`;
  const md=l=>l.reduce((t,x)=>t+x.m.v,0)/l.length; E.forEach(x=>{ const d=x.h.filter(y=>!y.desc), h=d.length>1?d:x.h, u=h.slice(-2), p=h.slice(-5,-2); x.c=h.length<2?null:p.length?md(u)/md(p)-1:h[1].m.v/h[0].m.v-1; });
  const C=E.filter(x=>x.c!=null), up=C.filter(x=>x.c>=.01).length, dn=C.filter(x=>x.c<=-.01).length, s=E.find(x=>x.n===UI.gsel)||E[0], ctx=comoLlegaba(iso(HOYD));
  const con=!C.length?["Primeros pesos guardados","Con otra sesión de cada ejercicio verás la tendencia."]:up>dn?["Ganas fuerza",`Subes en ${up} de ${C.length} ejercicios.`]:dn>up?[ctx.cargado?"Baja algo, con mucha carga":"Bajas un poco",ctx.cargado?"Estás con cansancio acumulado: es normal. No subas pesos esta semana.":`Bajas en ${dn} de ${C.length} ejercicios. Cuida el descanso y repite pesos.`]:["Mantienes la fuerza","En pleno plan de triatlón, mantener ya es buen resultado."];
  const V=E.length>6&&!UI.gtodos?E.slice(0,6).concat(E.indexOf(s)>5?[s]:[]):E;
  return `<div class="gtit"><h2>Fuerza</h2></div><div class="card"><p class="concluye"><b>${con[0]}</b>${con[1]}</p>${s.h.length>1?graficaG(s):""}
    ${V.map(x=>`<button class="gel gfila ${x===s?"on":""}" data-gsel="${esc(x.n)}"><span class="tx"><b>${esc(x.n)}</b><span class="muted small">${x.h[x.h.length-1].m.txt}${conKg(x.n)?` · máximo aprox. ${Math.round(x.h[x.h.length-1].m.v)} kg`:""}</span></span><span class="small">${chipG(x.c)}</span></button>`).join("")}
    ${E.length>6?`<button class="btn ghost small" style="margin-top:10px" data-gtodos="1">${UI.gtodos?"Ver menos":"Ver todos"}</button>`:""}
    <p class="muted small" style="margin:10px 0 0">Máximo aproximado: lo que podrías levantar una sola vez, calculado con tu mejor serie.</p></div>`; }
function graficaG(s){ const H=s.h.slice(-20), W=340, x0=34,x1=328,y0=14,y1=118, v=H.map(x=>x.m.v), lo0=Math.min(...v), hi0=Math.max(...v), mg=Math.max((hi0-lo0)*.25,hi0*.03), lo=lo0-mg, hi=hi0+mg, t=H.map(x=>+new Date(x.f+"T00:00:00")), X=i=>x0+(x1-x0)*(t[i]-t[0])/Math.max(1,t[t.length-1]-t[0]), Y=q=>y1-(y1-y0)*(q-lo)/(hi-lo), dm=f=>new Date(f+"T00:00:00").toLocaleDateString("es-ES",{day:"numeric",month:"short"}), un=conKg(s.n)?" kg":"";
  const k=UI.gpt&&UI.gpt.n===s.n&&H[UI.gpt.k]?UI.gpt.k:H.length-1;
  return `<div class="small"><b>${esc(s.n)}</b> · <span class="muted">${dm(H[k].f)}: ${H[k].m.txt}${conKg(s.n)?` (máximo aprox. ${Math.round(v[k])} kg)`:""}</span></div>
    <svg class="graf" viewBox="0 0 ${W} 140" role="img" aria-label="Evolución de ${esc(s.n)}">${[lo0,hi0].filter((q,i,a)=>!i||Math.round(q)!==Math.round(a[0])).map(q=>`<line x1="${x0}" x2="${x1}" y1="${Y(q)}" y2="${Y(q)}" class="rej"/><text x="${x0-6}" y="${Y(q)+3.5}" text-anchor="end">${Math.round(q)}${un}</text>`).join("")}
    <path d="${H.map((x,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(v[i]).toFixed(1)).join("")}" fill="none" stroke="var(--gym)" stroke-width="2.2" stroke-linejoin="round"/>
    ${H.map((x,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(v[i]).toFixed(1)}" r="${i===k?6:4}" fill="var(--gym)" stroke="var(--card)" stroke-width="2"/><rect data-gpt="${i}" x="${(X(i)-14).toFixed(1)}" y="0" width="28" height="126" fill="transparent"/>`).join("")}
    <text x="${x0}" y="136">${dm(H[0].f)}</text><text x="${x1}" y="136" text-anchor="end">${dm(H[H.length-1].f)}</text></svg>`; }

/* ---- acciones ---- */
const gApp=document.getElementById("app"), gNum=v=>{ const x=num(String(v).trim().replace(/\s*kg$/i,"")); return x!=null&&x>=0&&x<1000?x:null; };
function eligeG(n){ const {f,k}=UI.gp; UI.gp=null; gymCambia(f,g=>{
    if(k!=null){ const e=g.ej[k], antes=conKg(e.n); e.n=n; if(antes!==conKg(n)) e.s.forEach(x=>{ x.kg=null; }); UI.gx={f,k}; }
    else { const h=gymHist(n,f)[0], R=h?h.l.map(x=>x.r):[10,10,10], hecho=!!(g.act&&!g.ses); g.ej.push({n,s:seriesG(n,R,proximoG(n,f,R[R.length-1],true).kg).map(({o,...x})=>({...x,h:hecho?1:0}))}); UI.gx={f,k:g.ej.length-1}; } });
  window.scrollTo(0,UI.gpY||0); }
gApp.addEventListener("click",e=>{
  const pt=e.target.closest("[data-gpt]"); if(pt){ const s=pt.closest(".card").querySelector(".gfila.on"); UI.gpt={n:s.dataset.gsel,k:+pt.dataset.gpt}; render(); return; }
  const b=e.target.closest("button"); if(!b) return; const d=b.dataset, c=b.closest("[data-gf]"), f=c&&c.dataset.gf, par=x=>x.split(":").map(Number);
  if(d.gx!==undefined){ const k=+d.gx; UI.gx={f,k:gymAbierto(f,gymDe(f))===k?-1:k}; render(); return; }
  if(d.gh){ const [k,j]=par(d.gh); gymCambia(f,g=>{ const E=g.ej[k], x=E.s[j]; x.h=x.h?0:1; if(listoG(E)) UI.gx=null; else UI.gx={f,k}; }); return; }
  if(d.gs){ const [k,m]=par(d.gs); gymCambia(f,g=>{ const S=g.ej[k].s; if(m<0) S.pop(); else { const {o,...u}=S[S.length-1]||{r:10,kg:null,h:0}; S.push({...u}); } UI.gx={f,k}; }); return; }
  if(d.gq!==undefined){ gymCambia(f,g=>{ g.ej.splice(+d.gq,1); UI.gx=null; }); return; }
  if(d.gc!==undefined||d.gadd){ UI.gp={f,k:d.gadd?null:+d.gc}; UI.gpY=window.scrollY; render(); window.scrollTo(0,0); return; }
  if(d.gg){ UI.gp.gr=d.gg; render(); return; }
  if(d.ge){ eligeG(d.ge); return; }
  if(d.gotro){ const n=document.getElementById("gotro").value.trim(); if(n) eligeG(Object.keys(EJG).find(x=>x.toLowerCase()===n.toLowerCase())||mayus(n)); return; }
  if(d.gt){ gymCambia(f,g=>{ g.ej=GYM_T[d.gt].map(([n,R])=>{ R=R.split("/").map(Number); return {n,s:seriesG(n,R,proximoG(n,f,R[R.length-1],EJG[n][0]==="pierna").kg)}; }); }); return; }
  if(d.gall){ gymCambia(f,g=>{ g.ej.forEach(x=>x.s.forEach(y=>{ y.h=1; })); g.fin=true; UI.gx=null; }); toast("Guardado"); return; }
  if(d.gok){ gymCambia(f,g=>{ g.fin=true; }); toast("Entreno guardado"); return; }
  if(d.gdel){ if(!confirm("¿Borrar los ejercicios apuntados ese día?")) return; delete REG[d.gdel].gym; UI.gx=null; saveReg(d.gdel); render(); return; }
  if(d.gnew){ UI.gym=d.gnew; UI.gymY=window.scrollY; render(); window.scrollTo(0,0); return; }
  if(d.gfin||d.gpx){ atras(); return; }
  if(d.gsel){ UI.gsel=d.gsel; UI.gpt=null; render(); return; }
  if(d.gtodos){ UI.gtodos=!UI.gtodos; render(); }
});
gApp.addEventListener("change",e=>{ const v=e.target.dataset.gi; if(!v) return; const f=e.target.closest("[data-gf]").dataset.gf, [k,j,q]=v.split(":"), x=gNum(e.target.value);
  if(x==null&&e.target.value.trim()){ toast("Escribe solo un número"); return; }
  // Se guarda sin repintar entre casilla y casilla: así no se cierra el teclado
  const ant=clone(gymDe(f)), S=ant.ej[+k].s, y=S[+j], viejo=num(y.kg), r=REG[f]||(REG[f]={fecha:f}), {s,a}=GCX[f]||{}; UI.gx={f,k:+k};
  if(q==="r") y.r=x==null?y.r:Math.round(x); else { y.kg=x;   // si las siguientes llevaban el mismo peso, lo copian
    let sigue=true; S.slice(+j+1).forEach((z,i)=>{ sigue=sigue&&num(z.kg)===viejo&&(viejo!=null||Math.abs(z.r-y.r)<=1)&&(!z.h||viejo==null); if(sigue){ z.kg=x; const el=document.querySelector(`[data-gi="${k}:${+j+1+i}:kg"]`); if(el) el.value=x==null?"":fmtKg(x); } }); }
  if(s) ant.ses=s.id; if(a) ant.act=a.id; r.gym=ant; if(s) r.ses=s.id; saveReg(f); renderPend=true; });
gApp.addEventListener("focusin",e=>{ if(e.target.dataset.gi) e.target.select(); });
