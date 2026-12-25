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
const kmP = (n,km,lo,hi,z,seg) => ({...cp(n,1,Math.max(1,Math.round(km*seg/60)),lo,hi,z,seg),m:Math.round(km*1000)});
function carrera(id,titulo,obj,int,pasos,mas={}){ return {id, ico:"🏃", tipo:"carrera", momento:"tarde", titulo, obj, int, pasos, dur:durPasos(pasos), sub:`${kmTxt(kmPasos(pasos))} km aprox.`, ...mas}; }
function rodillo(id,titulo,sub,obj,int,pasos,mas={}){ return {id, ico:"🚴", tipo:"bici", momento:"tarde", fuenteW:"Kickr", titulo:"Rodillo: "+titulo, sub, obj, int, pasos, dur:durPasos(pasos), ...mas}; }
const CAL = () => bp("Calentamiento progresivo",1,12,120,165,2), FIN = m => bp("Vuelta a la calma",1,m||8,100,130,1);

/* ---- tiradas largas del domingo, en Z2 ----
   LARGAS[bloque][semana] = km. Esas semanas el umbral y el brick a pie se acortan para no pasar del tope semanal. */
const LARGAS={1:{1:12,2:14,3:16},2:{1:18},3:{1:16,3:18,5:16}};
/* Tras un parón largo (v = semanas desde la vuelta, ver semanasDesdeParon): la primera es suave y, en Específico, las tiradas se cuentan desde el regreso. */
const LARGAS_V={1:12,2:16,3:18};
const kmLarga=(k,desc,sem,v)=>v===1?(k===3?12:0):desc?0:v&&k===3?LARGAS_V[v]||0:(LARGAS[k]||{})[sem]||0;
/* ---- carrera de calidad: umbral como base, velocidad 1 de cada 4 semanas ---- */
function serieCarrera(k,c,desc,sem,v){
  const wu=()=>cp("Calentamiento suave",1,10,125,148,2,325), cd=()=>cp("Vuelta a la calma",1,8,125,150,2,330);
  const U=(r,m,rec)=>carrera("r1",`Carrera: umbral ${r>1?r+" × ":""}${m}'`,"Umbral controlado, no velocidad: busca 170 ppm y no pases de 178. Si llegas al techo, baja el ritmo aunque te sientas bien.","alta",
    [wu(),cp("Umbral",r,m,168,176,4,252,rec),cd()]);
  if(k===4) return sem===1?U(3,8,2):sem===2?U(3,5,2):carrera("r1","Carrera: activación","Soltar piernas y llegar fresco. Nada más.","baja",[cp("Trote suave",1,20,125,145,2,330),cp("Ritmo de carrera",4,1,150,165,3,268,1)]);
  if(desc) return U(3,6,2);
  if(k===0) return carrera("r1","Trote por gusto","Moverte sin mirar el reloj.","baja",[cp("Suave",1,40,130,150,2,325)],{momento:null,opcional:true});
  const l=kmLarga(k,desc,sem,v); if(l>=18) return U(3,6,2);
  if(k===1) return sem===2?U(3,10,2):U(3,8,2);
  if(k===2) return c===1?U(2,15,3):c===2?carrera("r1","Carrera: 6 × 1 km","El día de velocidad del ciclo: a 3:50-3:55, iguales de la primera a la última.","alta",
      [wu(),{...cp("Rápido",6,3.9,172,185,5,233,1.5),m:1000},cd()]):U(3,12,2);
  return l?U(3,8,2):sem===2||v?U(1,35):sem>=6?U(1,40):U(2,15,3);
}
/* ---- brick del sábado y tirada del domingo ---- */
function pasosBrick(km,k){ const ini=Math.min(3,km/2), fin=km-ini;
  return k<=1 ? [kmP("Suave, soltando piernas",km,135,150,2,312)]
    : [kmP("Suave: frena aunque vayas sobrado",ini,135,150,2,306), kmP("Ritmo de carrera",fin,148,162,3,k>=3?268:277)]; }
function brickCarrera(k,c,desc,sem,v){
  const l=kmLarga(k,desc,sem,v);
  const km = v===1?4 : k===4?[5,3,0][Math.min(sem,3)-1] : k===0?0 : desc?[4,5,6][k-1] : l>=18?3 : l>=14?4 : k===1?5 : k===2?(c===1?7:8) : 10;
  if(!km) return null; if(v===1) k=1;
  return carrera("brk",`Brick: ${km} km a pie`, k<=1?"Acostumbrar las piernas a correr después de la bici. Suave: el esfuerzo del fin de semana es la suma."
    :"Ritmo de Mallorca con piernas cansadas. Los 3 primeros km, frena: ahí se decide la carrera.", k<=1?"baja":"media", pasosBrick(km,k), {momento:"mañana", km, k});
}
function tirada(k,c,desc,sem,v){
  if(k===4) return null;
  const l=kmLarga(k,desc,sem,v), km = k===0?10 : l||(desc?8:k===1?10:k===2?(sem===2?11:9):sem>=6?7:8);
  return carrera("lr",l>=14?`Tirada larga: ${km} km`:`Tirada suave: ${km} km`,l>=14?"Aguantar mucho rato corriendo, que es lo que te pedirá Mallorca. Z2 de principio a fin, sin final rápido.":"Volumen fácil: conversación cómoda y menos de 150 ppm de principio a fin. Aquí no hay final rápido.","baja",
    [kmP("Z2 cómoda",km,135,150,2,325)], {momento:"mañana", km, opcional:k===0||(k>=3&&!l),
      nota:l>=14?"Lleva agua y un gel cada 30-40'. Por la rodilla: terreno llano y, si molesta, paras y vuelves andando.":k>=3&&!l?"Este domingo es descanso salvo que te apetezca y la rodilla esté a 0.":""});
}
function salida(k,c,desc,sem,v){
  if(k===0) return {id:"larga", ico:"🚴", tipo:"bici", fuenteW:"SRAM", momento:null, opcional:true, titulo:"Bici si te apetece", sub:"Suave, sin objetivo", dur:90, int:"baja", obj:"Disfrutar de la salida.", pasos:[bp("Rodaje suave",1,90,130,170,2)]};
  const Z=(n,m)=>bp(n,1,m,140,175,2), min = k===4?[120,75,0][Math.min(sem,3)-1] : k<=1?(desc?105:sem===1?90:sem===2?135:150) : k===2?(desc?120:[150,165,180][Math.min(c,3)-1]||150) : (desc?120:v===2?165:v?195:sem===2?210:sem>=6?195:180);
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
/* ---- natación ----
   Vuelta tras meses sin nadar: en Base solo técnica y series de 100-200 m, sin ritmo. En Construcción se alarga a 300-600 m.
   Nadar mucho seguido, solo desde Específico. AGUA[bloque][semana] = [día de técnica, día de series]; cada parte: [repeticiones, metros, descanso]. */
const AGUA={
  1:[[[3,100,30],[4,100,30]], [[5,100,30],[3,200,40]], [[6,100,25],[4,200,40]], [[3,100,30],[2,200,40]]],
  2:[[[8,100,20],[3,300,40]], [[8,100,20],[3,400,45]], [[10,100,20],[2,600,60]], [[6,100,20],[4,200,30]]],
  3:[[[8,100,20],[2,800,60]], [[8,100,20],[1,1200,0]], [[10,100,20],[1,1500,0]], [[6,100,20],[1,800,0]], [[10,100,20],[1,1900,0]], [[8,100,20],[1,1900,0]]],
  4:[[[8,100,20],[1,1200,0]], [[6,100,20],[1,1000,0]], [[4,100,20],[1,600,0]]]};
const TEC=[["punto muerto","una mano espera delante a que llegue la otra. 25 m así y 25 m normal"],["puños cerrados","nota el agua con el antebrazo. 25 m así y 25 m normal"],["contar brazadas","intenta hacer una menos por largo, sin correr"]];
function agua(id,k,c,desc,sem){
  const k1=Math.max(k,1), W=AGUA[k1], [reps,m,des]=W[Math.min(Math.max(sem||1,1),W.length)-1][id==="na"?0:1], base1=k1===1, i=Math.max(sem||1,1)-1;
  const T=(n,reps,m,des,tipo,lo,hi,como)=>({n,reps,m,...(des?{des}:{}),tipo,...(lo?{lo,hi}:{}),...(como?{como}:{})});   // tramos para el reloj: metros, descanso y segundos por 100 m
  const tec=(j,r)=>{ const [n,como]=TEC[(i+j)%3]; return T("Técnica: "+n,r,50,base1?30:20,"t",0,0,como); };
  const nado = id==="na"
    ? [T("Suave",1,200,0,"s"),tec(0,4),tec(1,4),base1?T("Cómodo",reps,m,des,"s"):T("Ritmo",reps,m,des,"r",120,130),T("Suave",1,100,0,"s")]
    : [T("Suave",1,m>=1000?300:200,0,"s"),...(m>=1000?[]:[tec(2,base1?6:4)]),base1?T("Cómodo",reps,m,des,"s"):T(reps>1?"Ritmo":"Seguido",reps,m,des,"r",125,135),T("Suave",1,m>=1000?200:100,0,"s")];
  const total=nado.reduce((a,p)=>a+p.reps*p.m,0), pausa=nado.reduce((a,p)=>a+(p.des||0)*p.reps,0)/60;
  return {id, ico:"🏊", tipo:"natacion", momento:"mañana", int:"baja", nado, sub:`~${total} m`, dur:Math.round((total*2.2/100+pausa+4)/5)*5, opcional:id==="nb"&&base1,
    titulo: id==="na"?"Natación: técnica":reps>1?`Natación: ${reps} × ${m} m`:`Natación: ${m} m seguidos`, texto:"",
    obj: base1?"Recuperar la técnica y las sensaciones. El ritmo no importa todavía.":id==="na"?"Mantener el codo alto cuando aparece el cansancio.":reps>1?"Alargar las series sin perder la técnica.":"Nadar seguido con la respiración controlada. Es lo que te pedirá el mar.",
    nota: base1?(id==="na"?"Si la técnica se rompe, descansa más o corta la serie. Poca patada, para evitar los calambres.":"Segundo día de agua, solo si te cuadra.")
      :id==="na"?"En cada pared, empieza de cero: codo alto y ritmo tranquilo. Poca patada, para evitar los calambres.":k>=3?"Si puedes, en aguas abiertas y con neopreno, siempre acompañado.":""};
}
/* ---- gimnasio del atleta: 2 días, con pierna ligera a una pierna en los dos ----
   Lunes push + pierna · miércoles pull + hombro + pierna (sin cardio) · jueves yoga opcional.
   pir: pirámide 12/10/8/6 subiendo peso; kg = el de la última serie. main: el sistema propone subir o bajar según la carita.
   Pesos de partida: perfil.pesosIni {ejercicio: kg}, nunca aquí. */
const PIR=[.7,.8,.9,1], repsPir=e=>String(e.r).split("/").slice(-e.s);
const ej=(n,q,s,r,d,nota,mas={})=>({n,q,s,r,kg:(A.pesosIni||{})[n]??null,d,nota,pideKg:true,sinAprox:true,...mas});
const pir=(n,q,d,nota,mas={})=>ej(n,q,4,"12/10/8/6",d,nota,{pir:true,...mas}), SK={pideKg:false};
function escalera(e,W){ if(!e.pir) return ""; const R=repsPir(e);
  return `<div class="aprox">${W==null?`Sube peso en cada serie: <b>${R.join(" → ")}</b> reps`:R.map((r,i)=>`<b>${fmtKg(r25(W*PIR[i+4-R.length]))}</b>×${r}`).join(" → ")}</div>`; }
function gimnasio(id,k,sem){
  if(k===4&&sem>=3) return id==="fa"?{...SUAVE_DEF,id,momento:"mañana"}:null;
  const b={id, ico:"🏋️", tipo:"fuerza", momento:k===0?null:"mañana", opcional:k===0, int:"media"}, M={main:true};
  const PIERNA="Empieza por la pierna débil. La otra copia su peso y sus repeticiones, aunque le sobre.";
  if(id==="fc") return {id, ico:"🧘", tipo:"yoga", momento:b.momento, opcional:true, int:"baja", titulo:"Yoga o libre", sub:"Solo si te apetece", dur:45, obj:"Soltar cadera, lumbar y espalda. Por la tarde hay series de bici.", texto:"Clase de yoga, la rutina de movilidad de 15' o descanso."};
  const B=sem%2===0;   // una semana unos accesorios y la siguiente otros: así entran todos sus ejercicios sin alargar el día
  const p3=(n,r,q,d,nota,mas={})=>ej(n,q,3,r,d,nota,{pir:true,...mas});
  if(id==="fb") return {...b, gy:true, titulo:"Gimnasio: pecho, tríceps y pierna", sub:"Pecho y tríceps fuertes, pierna ligera", dur:65, obj:"Pecho y tríceps subiendo peso en cada serie. Pierna suave: mañana hay series de carrera.",
    calentamiento:["Movilidad de hombro · 3'","Press con la barra vacía · 15 repeticiones"],
    ej:[pir("Press de banca","max","2'","",M), p3("Press inclinado con mancuernas","12/10/8","max","2'","",M), B?ej("Press en máquina","hip",3,"10","1'30",""):ej("Aperturas en polea","hip",3,"12","1'","Pecho abierto, sin tirar del hombro."),
      ej(B?"Tríceps a una mano":"Tríceps con cuerda","hip",3,"12","1'","Codo quieto."), ej("Fondos","hip",3,"10","1'30","Si molesta el hombro, baja menos."),
      ej("Prensa a una pierna","ten",3,"12","1'","Por pierna. "+PIERNA), ej("Extensión de cuádriceps a una pierna","ten",3,"12","1'","Por pierna. Baja en 3\", solo donde no duela la rodilla.")]};
  return {...b, gy:true, titulo:"Gimnasio: espalda, bíceps, hombro y pierna", sub:"Tirón y hombro fuertes, pierna ligera", dur:70, obj:"Espalda y hombro para nadar y aguantar en el acople, y otra dosis de pierna para igualar la derecha. Nada al fallo.",
    calentamiento:["Movilidad de hombro y espalda alta · 3'"],
    ej:[ej("Dominadas","hip",4,"10","1'30","Estrictas. Si no salen 10 limpias, para antes."), B?ej("Remo con pecho apoyado","max",3,"10","1'30","",M):p3("Jalón al pecho","12/10/8","max","1'30","",M), B?ej("Remo con mancuerna","hip",3,"10","1'","Por brazo. Espalda recta."):ej("Remo sentado en polea","max",3,"10","1'30","Pecho alto y lumbar quieta."),
      p3("Press militar","10/8/6","max","2'","Glúteo apretado, sin arquear la lumbar.",M), ej("Elevaciones laterales","hip",3,"12","1'",""), ej(B?"Curl martillo":"Curl inclinado con mancuernas","hip",3,"10","1'",""),
      ej("Bajada desde cajón a una pierna","ten",3,"8","1'","Por pierna. Despacio y con la rodilla alineada. Si molesta, cajón más bajo."), ej("Gemelo a una pierna","ten",2,"15","45\"","Por pierna. Pausa arriba y baja en 3\"."), ej("Plancha lateral","core",2,"30","30\"","Por lado. Protege la lumbar en la bici.")]};
}
/* ---- todas las sesiones de una semana ---- */
const _tri={};
function sesTri(L){
  const b=bloqueDe(L), k=Math.min(b.k,4), c=b.ciclo||1, d=b.descarga&&k!==4&&k!==0, s=b.sem, v=b.vuelta||0, x=d||v===1, w=v&&k===3?Math.max(1,s-1):s, key=[k,c,d,s,v].join();   // v: vuelta de un parón; la natación retrocede una semana
  if(!_tri[key]){ const o={fa:gimnasio("fa",k,s), fb:gimnasio("fb",k,s), fc:gimnasio("fc",k,s), na:agua("na",k,c,x,w), nb:agua("nb",k,c,x,w),
      r1:serieCarrera(k,c,x,s,v), s1:vo2(k,c,x,s), s2:sweet(k,c,x,s), larga:salida(k,c,x,s,v), brk:brickCarrera(k,c,x,s,v), lr:tirada(k,c,x,s,v)};
    if(v===1) Object.values(o).forEach(q=>{ if(q&&(q.tipo==="carrera"||q.tipo==="bici")) q.nota="Primera semana de vuelta: manda el pulso, no el ritmo ni los vatios."+(q.nota?" "+q.nota:""); });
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
  if(t.id==="lr"&&t.km>12&&f>=iso(HOYD)&&f<iso(masDias(LUNES,7))){   // si hace semanas que no corres largo, no se salta de golpe
    const max=Math.max(0,...actsEntre(masDias(HOYD,-42),HOYD).filter(esCorrer).map(a=>(a.distancia_m||0)/1000)), n=Math.max(12,Math.floor(max)+4);
    if(n<t.km){ t.cambios.push(`${t.km} → ${n} km: tu carrera más larga de las últimas 6 semanas es de ${kmTxt(max)} km`); t.pasos=[kmP("Z2 cómoda",n,135,150,2,325)]; t.titulo=t.titulo.replace(/\d+ km/,`${n} km`); t.km=n; t.dur=durPasos(t.pasos); t.sub=`${n} km`; } }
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
    <div><b>${p.reps>1?p.reps+" × ":""}${p.m?kmTxt(p.m/1000)+" km":durTxt(p.min)} ${p.n.toLowerCase().replace(/\bz(?=\d)/g,"Z")}</b><div class="muted small">~${ritmoTxt(p.seg)}/km${p.rec?` · ${durTxt(p.rec)} trotando entre series`:""}</div></div>
    <div class="w"><b>${p.lo}-${p.hi}</b><div class="muted small">ppm</div></div></div>`).join("")
    + (conBoton?envioGarmin(f,true):"");
}
function vsCarrera(s,a){
  const km=(a.distancia_m||0)/1000, pk=kmPlan(s), fc=a.fc_media, suave=s.int==="baja", v=[], seg=km?(a.duracion_s||0)/km:null, techo=Math.max(...s.pasos.map(p=>p.hi));
  if(suave && fc>techo) v.push(`<b class="up">⚠️ Era un día suave:</b> pulso medio ${Math.round(fc)}, por encima de ${techo}. Lo contamos como sesión exigente.`);
  if(pk && km>pk*1.15) v.push(`<b class="up">⚠️ Más larga:</b> ${kmTxt(km)} km en vez de ${kmTxt(pk)}.`);
  return `<div class="cmp"><b>📊 Previsto vs hecho</b><table><tr><td></td><td class="muted small">Previsto</td><td class="muted small">Hecho</td></tr>
    <tr><td>Distancia</td><td class="muted">${kmTxt(pk)} km</td><td>${kmTxt(km)} km</td></tr>${seg?`<tr><td>Ritmo medio</td><td class="muted">—</td><td>${ritmoTxt(seg)}/km</td></tr>`:""}
    ${fc?`<tr><td>Pulso medio</td><td class="muted">${suave?"≤ "+techo:"—"}</td><td>${Math.round(fc)} ppm</td></tr>`:""}</table><div style="margin-top:6px">${v.join("<br>")||`<b class="ok">✅ Según lo previsto.</b>`}</div></div>${vDetalle(a)}`;
}
/* ---- qué tal ha ido: un toque por entreno (también los que no estaban en el plan); RPE y comentario, opcionales ---- */
const SENS=[["😫","Fatal"],["😕","Flojo"],["😐","Normal"],["🙂","Bien"],["💪","Muy bien"]];
const rpeFb = x => num((x||{}).rpe) ?? ({1:9.5,2:9,3:8,4:8,5:7}[(x||{}).sens] ?? null);   // sin RPE escrito, se estima con la cara
function vSens(id,r,gym){ const x=(r.fbs||{})[id]||{};
  return `<div style="margin-top:12px"><div class="muted small" style="margin-bottom:6px">¿Qué tal ha ido?</div>
    <div class="scale">${SENS.map(([c,t],k)=>`<button data-sens="${esc(id)}" data-v="${k+1}" class="${x.sens===k+1?"on":""}" aria-label="${t}" style="padding:8px 0"><span style="font-size:22px">${c}</span><br><span style="font-size:11px;font-weight:600">${t}</span></button>`).join("")}</div>
    ${x.sens||x.rpe||x.com?`${gym?"":`<div class="peso" style="margin-top:8px"><label>Esfuerzo</label><input data-sf="${esc(id)}:rpe" inputmode="decimal" placeholder="1-10 (opcional)" value="${esc(x.rpe)}"></div>`}
    <input data-sf="${esc(id)}:com" placeholder="Comentario (opcional)" value="${esc(x.com)}" style="margin-top:8px;width:100%">`:""}</div>`; }
const vFbSesion = (s,r) => s.dur ? vSens(s.id,r,s.tipo==="fuerza") : "";
const idAct = a => "act-"+String(a.id??a.fecha).replace(/\W/g,"");
const ICO_ACT={bici:"🚴",carrera:"🏃",natacion:"🏊",fuerza:"🏋️",yoga:"🧘"};
/* ---- detalle de cada entreno (sync/detalle.py): bloques o tramos, pulso por zonas y desacople ---- */
const r100 = v => ritmoTxt(100/v)+"/100 m", durSeg = x => x<90 ? Math.round(x)+'"' : ritmoTxt(x);
function zonasPulso(z){ const T=z.reduce((t,x)=>t+x,0), C=["#64748B","#3B82F6","#10B981","#F59E0B","#F43F5E"]; if(T<300) return "";
  return `<div style="margin-top:10px"><div class="muted small">Minutos en cada zona de pulso</div>
    <div style="display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden;margin:6px 0 4px">${z.map((x,k)=>x/T>.01?`<i style="flex:${x};background:${C[k]}"></i>`:"").join("")}</div>
    <div class="small" style="display:flex;flex-wrap:wrap;gap:2px 12px">${z.map((x,k)=>x>=30?`<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${C[k]}"></i> Z${k+1} ${Math.round(x/60)}'</span>`:"").join("")}</div></div>`; }
/* Técnica que mide el reloj (sync/garmin.py): última línea de datos del detalle */
function vTecnica(a){
  const x=(a.raw&&a.raw.tecnica)||{}, t=tipoAct(a), n=v=>String(v).replace(".",","), l=[];
  if(t==="carrera"&&x.cadencia>=120){ l.push(["Cadencia",x.cadencia+" pasos/min"]); if(x.zancada) l.push(["Zancada",n(x.zancada)+" m"]); if(x.contacto) l.push(["Contacto con el suelo",x.contacto+" ms"]);
    if(x.oscilacion) l.push(["Rebote",n(Math.round(x.oscilacion)/10)+" cm"]); if(x.equilibrio) l.push(["Reparto izq. / der.",`${n(x.equilibrio)} / ${n(Math.round((100-x.equilibrio)*10)/10)} %`]); }
  if(t==="bici"&&x.cadencia) l.push(["Cadencia",Math.round(x.cadencia)+" rpm"]);
  if(l.length&&x.temp) l.push(["Temperatura",Math.round(x.temp)+" °C"]);
  return l.length?`<table style="margin-top:10px">${l.map(([k,v])=>`<tr><td class="muted small">${k}</td><td style="text-align:right">${v}</td></tr>`).join("")}</table>`:"";
}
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
  const tec=vTecnica(a);
  if(!filas.length && !v.length && !zonas && !tec) return "";
  return `<div class="cmp"><details class="det"><summary style="margin:0"><b>🔍 Ver detalle</b></summary>
    ${filas.length?`<table><tr><td class="muted small">${que}</td><td class="muted small">${bici?"Vatios":"Ritmo"}</td><td class="muted small">Pulso${series?" medio → final":""}</td></tr>${filas.slice(0,MAX).map(fila).join("")}</table>
      ${filas.length>MAX?`<div class="muted small" style="margin-top:4px">Y ${filas.length-MAX} más.</div>`:""}`:""}
    ${zonas}${tec}${v.map(x=>`<div style="margin-top:8px">${x}</div>`).join("")}</details></div>`;
}
/* Actividades de Garmin del día que no son ninguna sesión prevista: se enseñan y se valoran igual */
function vExtras(acts, lista, f, r){
  const gym=lista.find(x=>x.tipo==="fuerza"), extra=acts.filter(a=>!(gym && tipoAct(a)==="fuerza") && !lista.some(x=>x.tipo==="yoga"&&tipoAct(a)==="yoga"));
  const falta=lista.filter(x=>x.dur&&!x.opcional&&!hechaSes(f,x));
  return extra.map((a,k)=>`<div class="card"><div class="row between"><div><div class="muted small">${k===0&&falta.length?`Hiciste esto · sin hacer: ${falta.map(x=>x.titulo).join(", ")}`:diaLibre(new Date(f+"T00:00:00"))?"Por tu cuenta":"Fuera del plan"}</div>
      <h3>${ICO_ACT[tipoAct(a)]||"✅"} ${esc(a.nombre||a.tipo)}</h3></div><b>${hm(a.duracion_s||0)}</b></div>
    <div class="muted small" style="margin-top:4px">${[a.distancia_m?(tipoAct(a)==="natacion"?Math.round(a.distancia_m)+" m":kmTxt(a.distancia_m/1000)+" km"):"",a.fc_media?Math.round(a.fc_media)+" ppm":"",a.potencia_norm?Math.round(a.potencia_norm)+" W":"",a.carga?"carga "+Math.round(a.carga):""].filter(Boolean).join(" · ")}</div>
    ${vDetalle(a)}${tipoAct(a)==="fuerza"?(gymListo(a)?vSens(claveGym(f),r,true):""):vSens(idAct(a),r)}${botonAna(a)}</div>`).join("");
}
function vPreguntas(){
  const todas=Object.values(REG).flatMap(r=>r.preguntas||[]).sort((a,b)=>a.t<b.t?1:-1).slice(0,4), R=A.respuestas||{};
  const u=todas[0], rec=u&&(Date.now()-new Date(u.t))<2*864e5;
  return plegable("preg","💬 Pregunta a tu coach",rec?(R[u.t]?"Tienes una respuesta":"Pendiente de respuesta"):"",`
    <textarea id="preg" placeholder="Ej.: mañana tengo cena, ¿muevo las series?" style="margin-top:8px">${esc(UI.preg)}</textarea>
    <button class="btn small" id="enviar-preg" style="margin-top:8px">Enviar</button>
    ${todas.map(q=>`<div class="bit"><b>${esc(q.q)}</b><div class="${R[q.t]?"":"muted small"}">${R[q.t]?esc(R[q.t]):"⏳ Pendiente de respuesta"}</div></div>`).join("")}`,!!UI.preg||!!(rec&&R[u.t]));
}

/* ---- movilidad: fuera lo que dobla o retuerce la rodilla a fondo ---- */
const MOV_NO = new Set(["c_couch","c_sent","c_rana","c_cossack","t_dedos","c_shinbox",
  // con material: Alex los hace en el gimnasio o después de correr, no por la noche en casa
  "t_foam","t_foamtib","p_foamglu","p_foamisq","p_foamcua","p_foamlat","e_foamtor","h_foamdor","h_colgado","h_pasos","t_pelota","t_escalon","t_goma","t_kb"]);
/* Pausa para colocarse entre posturas (s): cambio de lado o de ejercicio. Cuenta en la duración que se enseña. */
const pausaMov = (a,b) => 3;   // segundos para cambiar de lado o de postura
const segMov = F => F.seg + F.pasos.slice(1).reduce((t,p,i)=>t+pausaMov(F.pasos[i],p),0);
