/* PLAN DE TRIATLÓN · sesiones, progresión y tope de carrera.
   Mañana: gimnasio, yoga y natación. Tarde (entre semana): bici y carrera. Fin de semana: bici y carrera por la mañana. Usa los globales de index.html (A, REG, ACT…).
   Vatios de rodillo en unidades del Kickr; los de la calle, del potenciómetro (lee ~18 W más). */
const SEMANA_TIPO = [["fb","s2"],["na","r1"],["fa"],["fc","s1"],["nb"],["larga","brk"],["lr"]];
const SEMANA_VAC = [[],[],[],[],[],[],[]];   // hasta el 11 de enero, sin plan: entrena por su cuenta
const TOPE = () => A.topeCarrera || 30;
const esCorrer = a => /run/i.test(a.tipo||""), esNadar = a => /swim/i.test(a.tipo||"");
const ritmoTxt = x => { const s=Math.round(x); return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; };
const durPasos = ps => Math.round(ps.reduce((a,p)=>a+p.reps*p.min+(p.rec?(p.reps-1)*p.rec:0),0));
const kmPasos = ps => ps.reduce((a,p)=>a+p.reps*p.min*60/p.seg+(p.rec?(p.reps-1)*p.rec*60/345:0),0);
const kmTxt = k => fmtKg(Math.round(k*10)/10);

/* ---- piezas ---- */
const bp = (n,reps,min,lo,hi,z,rec,recW) => ({n,reps,min,lo,hi,z,...(rec?{rec,recW}:{})});           // bici: vatios
const cp = (n,reps,min,lo,hi,z,seg,rec) => ({n,reps,min,lo,hi,z,seg,...(rec?{rec}:{})});            // carrera: pulso + ritmo orientativo (s/km)
const kmP = (n,km,lo,hi,z,seg) => cp(n,1,Math.max(1,Math.round(km*seg/60)),lo,hi,z,seg);
function carrera(id,titulo,obj,int,pasos,mas={}){ return {id, ico:"🏃", tipo:"carrera", momento:"tarde", titulo, obj, int, pasos, dur:durPasos(pasos), sub:`${kmTxt(kmPasos(pasos))} km aprox.`, ...mas}; }
function rodillo(id,titulo,sub,obj,int,pasos,mas={}){ return {id, ico:"🚴", tipo:"bici", momento:"tarde", fuenteW:"Kickr", titulo:"Rodillo: "+titulo, sub, obj, int, pasos, dur:durPasos(pasos), ...mas}; }
const CAL = () => bp("Calentamiento progresivo",1,12,120,165,2), FIN = m => bp("Vuelta a la calma",1,m||8,100,130,1);

/* ---- carrera de calidad: umbral como base, velocidad 1 de cada 4 semanas ---- */
function serieCarrera(k,c,desc,sem){
  const wu=()=>cp("Calentamiento suave",1,10,125,148,2,325), cd=()=>cp("Vuelta a la calma",1,8,125,150,2,330);
  const U=(r,m,rec)=>carrera("r1",`Carrera: umbral ${r>1?r+" × ":""}${m}'`,"Umbral controlado, no velocidad: busca 170 ppm y no pases de 178. Si llegas al techo, baja el ritmo aunque te sientas bien.","alta",
    [wu(),cp("Umbral",r,m,168,176,4,252,rec),cd()]);
  if(k===4) return sem===1?U(3,8,2):sem===2?U(3,5,2):carrera("r1","Carrera: activación","Soltar piernas y llegar fresco. Nada más.","baja",[cp("Trote suave",1,20,125,145,2,330),cp("Ritmo de carrera",4,1,150,165,3,268,1)]);
  if(desc) return U(3,6,2);
  if(k===0) return carrera("r1","Trote por gusto","Moverte sin mirar el reloj.","baja",[cp("Suave",1,40,130,150,2,325)],{momento:null,opcional:true});
  if(k===1) return sem===1?U(3,8,2):U(3,10,2);
  if(k===2) return c===1?U(2,15,3):c===2?carrera("r1","Carrera: 6 × 1 km","El día de velocidad del ciclo: a 3:50-3:55, iguales de la primera a la última.","alta",
      [wu(),cp("1 km rápido",6,3.9,172,185,5,233,1.5),cd()]):U(3,12,2);
  return c===1?U(1,sem>4?40:35):U(2,15,3);
}
/* ---- brick del sábado y tirada del domingo ---- */
function pasosBrick(km,k){ const ini=Math.min(3,km/2), fin=km-ini;
  return k<=1 ? [kmP("Suave, soltando piernas",km,135,150,2,312)]
    : [kmP("Suave: frena aunque vayas sobrado",ini,135,150,2,306), kmP("Ritmo de carrera",fin,148,162,3,k>=3?268:277)]; }
function brickCarrera(k,c,desc,sem){
  const km = k===4?[5,3,0][Math.min(sem,3)-1] : k===0?0 : k===1?(desc?4:sem===1?5:6) : k===2?(desc?5:c===1?7:8) : (desc?6:[8,9,10][Math.min(c,3)-1]||8);
  if(!km) return null;
  return carrera("brk",`Brick: ${km} km a pie`, k<=1?"Acostumbrar las piernas a correr después de la bici. Suave: el esfuerzo del fin de semana es la suma."
    :"Ritmo de Mallorca con piernas cansadas. Los 3 primeros km, frena: ahí se decide la carrera.", k<=1?"baja":"media", pasosBrick(km,k), {momento:"mañana", km, k});
}
function tirada(k,c,desc,sem){
  if(k===4) return null;
  const km = k===0?10 : k===1?(desc?8:[10,11,12][Math.min(sem,3)-1]) : k===2?(desc?8:[10,11,12][Math.min(c,3)-1]||10) : 8;
  return carrera("lr",`Tirada suave: ${km} km`,"Volumen fácil: conversación cómoda y menos de 150 ppm de principio a fin. Aquí no hay final rápido.","baja",
    [kmP("Z2 cómoda",km,135,150,2,325)], {momento:"mañana", km, opcional:k===0||k>=3, nota:k>=3?"Desde marzo, el domingo es descanso salvo que te apetezca y la rodilla esté a 0.":""});
}
function salida(k,c,desc,sem){
  if(k===0) return {id:"larga", ico:"🚴", tipo:"bici", fuenteW:"SRAM", momento:null, opcional:true, titulo:"Bici si te apetece", sub:"Suave, sin objetivo", dur:90, int:"baja", obj:"Disfrutar de la salida.", pasos:[bp("Rodaje suave",1,90,130,170,2)]};
  const Z=(n,m)=>bp(n,1,m,140,175,2), min = k===4?[120,75,0][Math.min(sem,3)-1] : k<=1?(desc?105:sem===1?90:sem===2?135:150) : k===2?(desc?120:[150,165,180][Math.min(c,3)-1]||150) : (desc?120:[180,195,210][Math.min(c,3)-1]||180);
  if(!min) return null;
  const bl = k===2&&!desc?[3,15,175,190] : k===3&&!desc?[4,15,180,195] : k===4&&sem===1?[2,15,175,185] : null;
  let pasos;
  if(bl){ const cen=bl[0]*bl[1]+(bl[0]-1)*5; pasos=[Z("Rodaje Z2",30), bp("Ritmo de carrera",bl[0],bl[1],bl[2],bl[3],3,5,150), Z("Rodaje Z2",min-30-cen)]; }
  else pasos=[Z("Rodaje Z2",min)];
  return {id:"larga", ico:"🚴", tipo:"bici", fuenteW:"SRAM", momento:"mañana", titulo:"Brick: salida en bici", sub:`~${Math.round(min*28/60/5)*5} km · calle`, dur:min, int:"media", pasos,
    obj:bl?"Base larga con bloques a ritmo de Mallorca: vatios constantes, sin picos al empezar a subir.":"Base aeróbica en Z2. Si vas en grupo, que no se convierta en carrera.",
    nota:"Come desde el minuto 30: 60-78 g de hidratos por hora, sin pasar de 80. Bloques en acople de 15-20' cuando la carretera lo permita. Si llueve: 90' de rodillo, con 18 W menos."};
}
/* ---- rodillo ---- */
function sweet(k,c,desc,sem){
  const S=(r,m,lo,hi)=>rodillo("s2",`sweet spot ${r} × ${m}'`,"Fuerte pero sostenible","Subir el ritmo que puedes sostener. Pulso estable: si se dispara en la última, 5 W menos.","media",[CAL(),bp("Sweet spot",r,m,lo,hi,3,4,130),FIN()]);
  if(k===4) return sem===1?S(2,12,205,212):sem===2?S(2,10,200,208):null;
  if(desc) return S(2,12,200,206);
  if(k<=1) return sem===1?S(3,10,195,203):sem===2?S(3,12,203,210):S(3,12,208,214);
  if(k===2) return c===1?S(2,20,206,212):c===2?S(3,15,208,214):S(2,20,210,216);
  return S(3,15,208,215);
}
function vo2(k,c,desc,sem){
  const V=(t,sub,ps,obj)=>rodillo("s1","VO2 "+t,sub,obj||"Subir tu techo. Todas las repeticiones iguales, sentado y a 90-100 rpm: sin tirones de fuerza, por la rodilla.","alta",[CAL(),...ps,FIN(10)]);
  const uno=(r,hi)=>V(`${r} × 1'`,"1' fuerte / 1' suave",[bp("Fuerte",r,1,hi-10,hi,5,1,120)]);
  const treinta=(s,r)=>V("30/30",`${s} bloques de ${r} × 30"`,Array.from({length:s}).flatMap((_,i)=>[bp("Series cortas",r,.5,300,318,5,.5,140),...(i<s-1?[bp("Recupera",1,4,110,125,1)]:[])]));
  const largas=(r,m,lo,hi)=>V(`${r} × ${m}'`,"Series largas",[bp("VO2",r,m,lo,hi,5,3,110)]);
  if(k===4) return sem===1?uno(8,272):sem===2?uno(6,270):rodillo("s1","activación","Muy suave con 4 toques","Despertar las piernas, nada más.","baja",[bp("Rodaje suave",1,25,115,140,2),bp("Toque",4,.5,240,260,5,1.5,120),bp("Suave",1,8,100,120,1)]);
  if(desc) return uno(8,270);
  if(k<=1) return sem===1?uno(8,268):sem===2?treinta(2,12):largas(4,3,250,260);
  return c===1?largas(5,3,253,263):c===2?treinta(3,10):largas(4,4,248,256);
}
/* ---- natación ---- */
function agua(id,k,c,desc,sem){
  const cont = k===4?[1200,1000,600][Math.min(sem,3)-1] : k<=1?(desc?800:[600,800,1000][Math.min(sem,3)-1]) : k===2?(desc?1200:[1300,1500,1700][Math.min(c,3)-1]||1300) : (desc?1500:1900);
  const base={id, ico:"🏊", tipo:"natacion", momento:"mañana", int:"baja"};
  return id==="na" ? {...base, titulo:"Natación: técnica", sub:"~1.500 m", dur:45, obj:"Mantener el codo alto cuando aparece el cansancio.",
      texto:"300 m suave<br><b>6 × 50 técnica</b>: el codo sale primero, la mano mira abajo<br><b>8 × 100 a ~2:05</b>, 20\" de descanso, contando brazadas en el primer y el último largo<br>100 m suave", nota:"En cada pared, empieza de cero: codo alto y ritmo tranquilo. Pies sueltos y poca patada, para evitar los calambres."}
    : {...base, titulo:`Natación: ${cont} m seguidos`, sub:`~${cont+500} m`, dur:Math.round((cont+500)*2.2/100)+10, opcional:k<=1, obj:"Nadar seguido con la respiración controlada. Es lo que te pedirá el mar.",
      texto:`300 m suave<br><b>${cont} m sin parar</b> a ~2:05-2:15, controlando la respiración<br>200 m suave`, nota:k<=1?"En enero, con un día de agua por semana es suficiente. Este es el segundo, si te cuadra.":k>=3?"Si puedes, en aguas abiertas y con neopreno, siempre acompañado.":""};
}
/* ---- gimnasio del atleta: 2 días, con pierna ligera a una pierna en los dos ----
   Lunes push + pierna · miércoles pull + hombro + pierna (sin cardio) · jueves yoga opcional.
   pir: pirámide 12/10/8/6 subiendo peso; kg = el de la última serie. main: el sistema propone subir o bajar según el RPE.
   Pesos de partida: perfil.pesosIni {ejercicio: kg}, nunca aquí. */
const PIR=[.7,.8,.9,1], repsPir=e=>String(e.r).split("/").slice(0,e.s);
const ej=(n,q,s,r,d,nota,mas={})=>({n,q,s,r,kg:(A.pesosIni||{})[n]??null,d,nota,pideKg:true,sinAprox:true,...mas});
const pir=(n,q,d,nota,mas={})=>ej(n,q,4,"12/10/8/6",d,nota,{pir:true,...mas}), SK={pideKg:false};
function escalera(e,W){ if(!e.pir) return ""; const R=repsPir(e);
  return `<div class="aprox">${W==null?`Sube peso en cada serie: <b>${R.join(" → ")}</b> reps`:R.map((r,i)=>`<b>${fmtKg(r25(W*PIR[i+4-R.length]))}</b>×${r}`).join(" → ")}</div>`; }
function gimnasio(id,k,sem){
  if(k===4&&sem>=3) return id==="fa"?{...SUAVE_DEF,id,momento:"mañana"}:null;
  const b={id, ico:"🏋️", tipo:"fuerza", momento:k===0?null:"mañana", opcional:k===0, int:"media"}, M={main:true};
  const PIERNA="Empieza por la pierna débil. La otra copia su peso y sus repeticiones, aunque le sobre.";
  if(id==="fc") return {id, ico:"🧘", tipo:"yoga", momento:b.momento, opcional:true, int:"baja", titulo:"Yoga o libre", sub:"Solo si te apetece", dur:45, obj:"Soltar cadera, lumbar y espalda. Por la tarde hay series de bici.", texto:"Clase de yoga, la rutina de movilidad de 15' o descanso."};
  if(id==="fb") return {...b, titulo:"Gimnasio: push + pierna", sub:"Pecho, tríceps y pierna ligera", dur:60, obj:"Pecho y tríceps subiendo peso en cada serie. Pierna suave (RPE 6-7): mañana hay series de carrera.",
    calentamiento:["Movilidad de hombro · 3'","Press con barra vacía · 15"],
    ej:[pir("Press de banca","max","2'","Kilos con la barra incluida.",M), pir("Press inclinado con mancuernas","max","2'","Kilos de cada mancuerna.",M), pir("Aperturas en polea","hip","1'","Pecho abierto, sin tirar del hombro."), pir("Tríceps en polea","hip","1'","Codos quietos."),
      ej("Prensa a una pierna","ten",3,"12/pierna","1'",PIERNA), ej("Extensión de cuádriceps a una pierna","ten",3,"12/pierna","1'","Baja en 3\". Solo en el recorrido sin dolor de rodilla.")]};
  return {...b, titulo:"Gimnasio: pull + hombro + pierna", sub:"Espalda, bíceps, hombro y pierna ligera", dur:65, obj:"Espalda y hombro para nadar y aguantar acoplado, y otra dosis de pierna para igualar la derecha. Nada al fallo.",
    calentamiento:["Movilidad de hombro y espalda alta · 3'"],
    ej:[ej("Dominadas estrictas","hip",4,"10","1'30","Tu calentamiento de siempre. Si no salen 10 limpias, para antes.",SK), pir("Remo sentado en polea","max","1'30","Pecho alto y lumbar quieta.",M), pir("Press militar","max","2'","Glúteo apretado, sin arquear la lumbar.",M), ej("Elevaciones laterales","hip",3,"12","1'",""), ej("Curl con barra","hip",3,"10","1'",""),
      ej("Bajada desde cajón a una pierna","ten",3,"8/pierna","1'","Empieza por la pierna débil. Toca el suelo con el otro talón, despacio y con la rodilla alineada. Si molesta, cajón más bajo.",SK), ej("Gemelo a una pierna","ten",3,"15/pierna","45\"","Pausa arriba y baja en 3\"."), ej("Plancha lateral","core",2,"30\"/lado","30\"","Protege la lumbar en la bici.",SK)]};
}
/* ---- todas las sesiones de una semana ---- */
const _tri={};
function sesTri(L){
  const b=bloqueDe(L), k=Math.min(b.k,4), c=b.ciclo||1, d=b.descarga&&k!==4&&k!==0, s=b.sem, key=[k,c,d,s].join();
  if(!_tri[key]){ const o={fa:gimnasio("fa",k,s), fb:gimnasio("fb",k,s), fc:gimnasio("fc",k,s), na:agua("na",k,c,d,s), nb:agua("nb",k,c,d,s),
      r1:serieCarrera(k,c,d,s), s1:vo2(k,c,d,s), s2:sweet(k,c,d,s), larga:salida(k,c,d,s), brk:brickCarrera(k,c,d,s), lr:tirada(k,c,d,s)};
    Object.keys(o).forEach(x=>{ if(!o[x]) delete o[x]; }); _tri[key]=o; }
  return _tri[key];
}
const diaCarrera = () => ({id:"reto", ico:"🏁", tipo:"activo", titulo:A.reto.nombre, sub:"1,9 km + 90 km + 21,1 km", dur:0, int:"alta", obj:"Disfrutar lo que has construido. Los 5 primeros km a pie, conscientemente lentos.",
  texto:"Bici: vatios constantes, sin picos al empezar a subir, y nunca más de 80 g de hidratos por hora. A pie: gel siempre con agua."});

/* ---- kilómetros de carrera y tope semanal ---- */
const kmHechos = f => actDia(f).filter(esCorrer).reduce((t,a)=>t+(a.distancia_m||0)/1000,0);
const kmPlan = s => s&&s.tipo==="carrera" ? (s.km ?? kmPasos(s.pasos)) : 0;
function kmSemana(L, hasta){   // hecho + lo que queda por hacer (antes del día "hasta", si se indica)
  let hecho=0, queda=0; const hoy=iso(HOYD);
  for(let d=0;d<7;d++){ const D=masDias(L,d), f=iso(D); if(hasta && f>=hasta) break;
    const h=kmHechos(f); hecho+=h; if(f>hoy || (f===hoy && !h)) sesionesFecha(D).filter(s=>!s.opcional).forEach(s=>{ queda+=kmPlan(s); }); }
  return {hecho, queda, total:hecho+queda};
}
function limitarCarrera(t, f){
  if(kmHechos(f)>0) return t;                                    // ya hecha: no se toca
  const L=lunesDe(new Date(f+"T00:00:00")), usado=kmSemana(L,f).total, disp=TOPE()-usado, km=kmPlan(t);
  if(km<=disp+.5) return t;
  if(t.id==="r1"){ t.cambios.push(`Ojo: con esta sesión pasas de ${TOPE()} km de carrera esta semana`); return t; }
  const n=Math.floor(disp);
  if(n<(t.id==="lr"?6:2)) return {id:t.id+"-tope", ico:"🦵", tipo:"activo", titulo:t.id==="lr"?"Domingo de descanso":"Hoy sin carrera", sub:"Tope semanal de carrera", dur:0, int:"baja", opcional:t.opcional,
    obj:"Proteger la rodilla.", texto:`Llevas ${kmTxt(usado)} km y tu tope es ${TOPE()}. Descansa o camina.`, cambios:[`Quitada la carrera: ya llegas a tu tope de ${TOPE()} km`]};
  t.pasos = t.id==="brk" ? pasosBrick(n,t.k) : [kmP("Z2 cómoda",n,135,150,2,325)];
  t.km=n; t.dur=durPasos(t.pasos); t.sub=`${n} km`; t.titulo=t.titulo.replace(/\d+ km/,`${n} km`);
  t.cambios.push(`${km} → ${n} km para no pasar de ${TOPE()} km de carrera esta semana`); return t;
}
function ajustarCarrera(t, sem, f){
  if(sem.nivel===2 || (sem.vuelta && t.int==="alta")){
    t.pasos=[cp("Trote muy suave o caminar",1,t.id==="lr"?35:20,120,142,1,345)]; t.dur=durPasos(t.pasos); t.km=null; t.titulo="Trote muy suave"; t.sub="En lugar de la sesión prevista"; t.int="baja";
    t.obj="Recuperar. Si no te apetece, descansa sin culpa."; t.cambios.push("Hoy solo trote suave: el cuerpo necesita recuperar");
  } else if(sem.nivel===1){
    const p=t.pasos.find(x=>x.reps>1);
    if(p){ p.reps-=1; t.cambios.push("Una repetición menos corriendo"); t.dur=durPasos(t.pasos); t.sub=`${kmTxt(kmPasos(t.pasos))} km aprox.`; }
    else if(t.km){ const n=Math.max(2,Math.round(t.km*.75)); t.pasos=t.id==="brk"?pasosBrick(n,t.k):[kmP("Z2 cómoda",n,135,150,2,325)]; t.titulo=t.titulo.replace(/\d+ km/,`${n} km`); t.cambios.push(`Carrera recortada a ${n} km`); t.km=n; t.dur=durPasos(t.pasos); t.sub=`${n} km`; }
    else { t.pasos.forEach(x=>{ if(x.z>=4) x.min=Math.round(x.min*.75); }); t.dur=durPasos(t.pasos); t.cambios.push("25 % menos de umbral"); }
  }
  return limitarCarrera(t, f);
}

/* ---- vistas ---- */
function vCarrera(s,f,conBoton){
  return s.pasos.map(p=>`<div class="step"><div class="zbar" style="background:${ZCOL[p.z]}"></div>
    <div><b>${p.reps>1?p.reps+" × "+durTxt(p.min):durTxt(p.min)} ${p.n}</b><div class="muted small">~${ritmoTxt(p.seg)}/km${p.rec?` · trota ${durTxt(p.rec)}`:""}</div></div>
    <div class="w"><b>${p.lo}-${p.hi}</b><div class="muted small">ppm</div></div></div>`).join("")
    + (conBoton?`<button class="btn ghost" style="margin-top:10px" data-garmin="1">⌚ Enviar a Garmin</button>`:"");
}
function vsCarrera(s,a){
  const km=(a.distancia_m||0)/1000, pk=kmPlan(s), fc=a.fc_media, suave=s.int==="baja", v=[], seg=km?(a.duracion_s||0)/km:null, techo=Math.max(...s.pasos.map(p=>p.hi));
  if(suave && fc>techo) v.push(`<b class="up">⚠️ Era un día suave:</b> pulso medio ${Math.round(fc)}, por encima de ${techo}. Lo contamos como sesión exigente.`);
  if(pk && km>pk*1.15) v.push(`<b class="up">⚠️ Más larga:</b> ${kmTxt(km)} km en vez de ${kmTxt(pk)}.`);
  return `<div class="cmp"><b>📊 Previsto vs hecho</b><table><tr><td></td><td class="muted small">Previsto</td><td class="muted small">Hecho</td></tr>
    <tr><td>Distancia</td><td class="muted">${kmTxt(pk)} km</td><td>${kmTxt(km)} km</td></tr>${seg?`<tr><td>Ritmo medio</td><td class="muted">—</td><td>${ritmoTxt(seg)}/km</td></tr>`:""}
    ${fc?`<tr><td>Pulso medio</td><td class="muted">${suave?"≤ "+techo:"—"}</td><td>${Math.round(fc)} ppm</td></tr>`:""}</table><div style="margin-top:6px">${v.join("<br>")||`<b class="ok">✅ Según lo previsto.</b>`}</div></div>${vDetalle(a)}`;
}
function vTope(L){ const k=kmSemana(L), T=TOPE(), p=x=>Math.min(100,x/T*100);
  return `<div class="card"><div class="row between"><b>🏃 Carrera esta semana</b><span>${kmTxt(k.hecho)} de ${T} km</span></div>
    <div class="bar" style="margin-top:8px"><i style="width:${p(k.hecho)}%;${k.hecho>T?"background:var(--red)":k.hecho>=T-5?"background:var(--amber)":""}"></i></div>
    <div class="muted small" style="margin-top:4px">${k.hecho>T?"Por encima de tu tope: no corras más esta semana.":k.queda<.05&&diaLibre(L)?"Vas por tu cuenta. Este es tu tope semanal, para cuidar la rodilla.":`Quedan ${kmTxt(k.queda)} km previstos. Total: ${kmTxt(k.total)} km, con el brick.`}</div></div>`; }
/* ---- qué tal ha ido: un toque por entreno (también los que no estaban en el plan); RPE y comentario, opcionales ---- */
const SENS=[["😫","Fatal"],["😕","Flojo"],["😐","Normal"],["🙂","Bien"],["💪","Muy bien"]];
const rpeFb = x => num((x||{}).rpe) ?? ({1:9.5,2:9,3:8,4:8,5:7}[(x||{}).sens] ?? null);   // sin RPE escrito, se estima con la cara
function vSens(id,r){ const x=(r.fbs||{})[id]||{};
  return `<div style="margin-top:12px"><div class="muted small" style="margin-bottom:6px">¿Qué tal ha ido?</div>
    <div class="scale">${SENS.map(([c,t],k)=>`<button data-sens="${esc(id)}" data-v="${k+1}" class="${x.sens===k+1?"on":""}" aria-label="${t}" style="padding:8px 0"><span style="font-size:22px">${c}</span><br><span style="font-size:11px;font-weight:600">${t}</span></button>`).join("")}</div>
    ${x.sens||x.rpe||x.com?`<div class="peso" style="margin-top:8px"><label>Esfuerzo</label><input data-sf="${esc(id)}:rpe" inputmode="decimal" placeholder="1-10 (opcional)" value="${esc(x.rpe)}"></div>
    <input data-sf="${esc(id)}:com" placeholder="Comentario (opcional)" value="${esc(x.com)}" style="margin-top:8px;width:100%">`:""}</div>`; }
const vFbSesion = (s,r) => s.dur ? vSens(s.id,r) : "";
const idAct = a => "act-"+String(a.id??a.fecha).replace(/\W/g,"");
const ICO_ACT={bici:"🚴",carrera:"🏃",natacion:"🏊",fuerza:"🏋️",yoga:"🧘"};
/* ---- detalle de cada entreno (sync/detalle.py): bloques o tramos, pulso por zonas y desacople ---- */
const r100 = v => ritmoTxt(100/v)+"/100 m", durSeg = x => x<90 ? Math.round(x)+'"' : ritmoTxt(x);
function zonasPulso(z){ const T=z.reduce((t,x)=>t+x,0), C=["#6b7280","#3b82f6","#22c55e","#f59e0b","#ef4444"]; if(T<300) return "";
  return `<div style="margin-top:10px"><div class="muted small">Minutos en cada zona de pulso</div>
    <div style="display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden;margin:6px 0 4px">${z.map((x,k)=>x/T>.01?`<i style="flex:${x};background:${C[k]}"></i>`:"").join("")}</div>
    <div class="small" style="display:flex;flex-wrap:wrap;gap:2px 12px">${z.map((x,k)=>x>=30?`<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${C[k]}"></i> Z${k+1} ${Math.round(x/60)}'</span>`:"").join("")}</div></div>`; }
function vDetalle(a){
  const d=a.raw&&a.raw.detalle, t=tipoAct(a); if(!d) return "";
  const nado=t==="natacion", bici=t==="bici", series=(d.bloques||[]).length>1 && d.desacople==null;
  let filas, que;
  if(series){ que="Bloque"; filas=d.bloques; }
  else if(nado){ que="Tramo"; filas=(d.tramos||[]).filter(x=>x.trabajo&&x.m); }
  else if((d.km||[]).length>1){ que="Km"; filas=d.km.map(x=>({...x,v:1000/x.s})); }
  else { que="Tramo"; filas=(d.tramos||[]).filter(x=>x.s>=60); if(filas.length<2) filas=[]; }
  const val=x=>bici?(x.w?x.w+" W":"–"):x.v?(nado?r100(x.v):ritmoTxt(1000/x.v)+"/km"):"–", MAX=12;
  const dur=x=>que==="Km"?"":nado?`${x.m} m · `:`${x.reps>1?x.reps+" × "+durSeg(x.s/x.reps):durSeg(x.s)} · `;
  const fila=(x,k)=>`<tr><td>${k+1}</td><td>${dur(x)}${val(x)}</td><td>${x.fc?x.fc+(series&&x.fc_fin?" → "+x.fc_fin:"")+" ppm":"–"}</td></tr>`;
  const v=[];
  if(d.desacople!=null){ const x=d.desacople, n=fmtKg(Math.abs(x));
    v.push(x<=-5?`<b>🫀 Desacople −${n} %:</b> fuiste mejor en la segunda mitad. Suele pasar si empiezas suave, hay cuestas o cambias de ritmo.`
      : x<5?`<b class="ok">🫀 Desacople ${x<0?"−":""}${n} %:</b> pulso estable de principio a fin. Buena base.`
      : x<=8?`<b class="up">🫀 Desacople ${n} %:</b> el pulso subió un poco para el mismo ${bici?"esfuerzo":"ritmo"}. Normal en sesiones largas.`
      : `<b class="up">🫀 Desacople ${n} %:</b> el pulso subió bastante para el mismo ${bici?"esfuerzo":"ritmo"}: calor, poca comida o bebida, cuestas o cansancio.`); }
  if(!d.con_pulso) v.push(`<b class="up">⚠️ Sin pulso:</b> este entreno no tiene pulso, así que no se ve cuánto te costó.`);
  const zonas=d.zonas_fc?zonasPulso(d.zonas_fc):"";
  if(!filas.length && !v.length && !zonas) return "";
  return `<div class="cmp"><details class="det"><summary style="margin:0"><b>🔍 Ver detalle</b></summary>
    ${filas.length?`<table><tr><td class="muted small">${que}</td><td class="muted small">${bici?"Vatios":"Ritmo"}</td><td class="muted small">Pulso${series?" medio → final":""}</td></tr>${filas.slice(0,MAX).map(fila).join("")}</table>
      ${filas.length>MAX?`<div class="muted small" style="margin-top:4px">Y ${filas.length-MAX} más.</div>`:""}`:""}
    ${zonas}${v.map(x=>`<div style="margin-top:8px">${x}</div>`).join("")}</details></div>`;
}
/* Actividades de Garmin del día que no son ninguna sesión prevista: se enseñan y se valoran igual */
function vExtras(acts, lista, f, r){
  const gym=lista.find(x=>x.tipo==="fuerza"), extra=acts.filter(a=>!(gym && tipoAct(a)==="fuerza") && !lista.some(x=>x.tipo==="yoga"&&tipoAct(a)==="yoga"));
  const falta=lista.filter(x=>x.dur&&!x.opcional&&!hechaSes(f,x));
  return extra.map((a,k)=>`<div class="card"><div class="row between"><div><div class="muted small">${k===0&&falta.length?`Hiciste esto · sin hacer: ${falta.map(x=>x.titulo).join(", ")}`:diaLibre(new Date(f+"T00:00:00"))?"Por tu cuenta":"Fuera del plan"}</div>
      <h3>${ICO_ACT[tipoAct(a)]||"✅"} ${esc(a.nombre||a.tipo)}</h3></div><b>${hm(a.duracion_s||0)}</b></div>
    <div class="muted small" style="margin-top:4px">${[a.distancia_m?(tipoAct(a)==="natacion"?Math.round(a.distancia_m)+" m":kmTxt(a.distancia_m/1000)+" km"):"",a.fc_media?Math.round(a.fc_media)+" ppm":"",a.potencia_norm?Math.round(a.potencia_norm)+" W":"",a.carga?"carga "+Math.round(a.carga):""].filter(Boolean).join(" · ")}</div>
    ${vDetalle(a)}${vSens(idAct(a),r)}</div>`).join("");
}
function vPreguntas(){
  const todas=Object.values(REG).flatMap(r=>r.preguntas||[]).sort((a,b)=>a.t<b.t?1:-1).slice(0,4), R=A.respuestas||{};
  return `<div class="card"><h3>💬 Pregunta a tu coach</h3>
    <textarea id="preg" placeholder="Ej.: mañana tengo cena, ¿muevo las series?" style="margin-top:8px">${esc(UI.preg)}</textarea>
    <button class="btn small" id="enviar-preg" style="margin-top:8px">Enviar</button>
    ${todas.map(q=>`<div class="bit"><b>${esc(q.q)}</b><div class="${R[q.t]?"":"muted small"}">${R[q.t]?esc(R[q.t]):"⏳ Pendiente de respuesta"}</div></div>`).join("")}</div>`;
}

/* ---- movilidad: fuera lo que dobla o retuerce la rodilla a fondo ---- */
const MOV_NO = new Set(["c_couch","c_sent","c_rana","c_cossack","t_dedos","c_paloma","e_nino","c_shinbox"]);
/* Pausa para colocarse entre posturas (s): cambio de lado o de ejercicio. Cuenta en la duración que se enseña. */
const pausaMov = (a,b) => a.id===b.id ? 5 : 8;
const segMov = F => F.seg + F.pasos.slice(1).reduce((t,p,i)=>t+pausaMov(F.pasos[i],p),0);
/* ---- 🌙 noche: 10' de cuerpo entero para triatlón. De pie → rodillas → tumbado → respirar, para moverse poco. Dos versiones alternas ---- */
const NOCHE = [
  [["t_gemelo",30],["c_flexor",40],["e_thread",30],["e_gato",35],["p_isquio",35],["c_fig4",35],["c_rotint",40],["e_rodpecho",30],["r_90",60]],
  [["t_soleo",30],["h_pec",30],["c_flexor",40],["e_gato",35],["e_cobra",30],["e_libro",30],["p_isquio",35],["c_fig4",35],["r_90",60]]];
const nocheDe = f => (REG[f]||{}).noche || null;
function flujoNoche(f){
  const l=NOCHE[Math.round(new Date(f+"T12:00:00")/864e5)%2];
  const pasos=l.flatMap(([id,s])=>MOV[id].l===2?[{id,lado:"derecho",s},{id,lado:"izquierdo",s}]:[{id,s}]);
  return {focos:[], ids:l.map(x=>x[0]), pasos, seg:pasos.reduce((a,p)=>a+p.s,0)};
}
function vNoche(f, detalle){
  const F=flujoNoche(f), n=nocheDe(f), L=lunesDe(new Date(f+"T00:00:00")); let dias=0; for(let k=0;k<7;k++) if((nocheDe(iso(masDias(L,k)))||{}).fin) dias++;
  return `<div class="card"><div class="row between" style="gap:10px"><span>🌙 <b>Estirar antes de dormir</b><br><span class="muted small">${n&&n.fin?"✓ Hecho":`${Math.round(segMov(F)/60)}' · piernas, cadera, lumbar y espalda`} · ${dias} de 7 noches</span></span>
    <button class="btn small" data-noche="1">${n&&n.fin?"Repetir":"▶️ Empezar"}</button></div>
    ${detalle?`<details style="margin-top:8px"><summary class="small">Ver los ${F.ids.length} ejercicios</summary><ul class="claves">${F.ids.map(id=>{ const p=F.pasos.find(x=>x.id===id); return `<li>${MOV[id].n} · ${p.s}"${p.lado?" por lado":""}</li>`; }).join("")}</ul></details>
    <p class="small" style="margin:8px 0 0">Pulsa Empezar y sigue el vídeo: el tiempo y los cambios van solos. Un pitido suave avisa de cada cambio y tienes unos segundos para colocarte.</p>
    <p class="muted small" style="margin:8px 0 0">Suave y respirando lento: tensión agradable, nunca dolor. En el flexor de cadera, pon un cojín bajo la rodilla; si molesta, sáltatelo.</p>`:""}</div>`;
}
