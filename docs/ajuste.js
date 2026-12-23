/* AJUSTE POR PROGRESO · al acabar cada semana de descarga compara lo hecho con lo previsto y propone subir, mantener o bajar.
   Nada cambia hasta que se acepta. Se guarda en perfil.nivel: [{semana, desde, estado:"si"|"no", w (% de vatios), seg (s/km), min (bici larga), km (factor de carrera), texto}].
   Los valores son acumulados: manda el último aceptado con «desde» en esa fecha o antes. Usa los globales de index.html y plan-triatlon.js. */
const NIV0={w:0,seg:0,min:0,km:1}, NIV_MAX={w:8,seg:15,min:30};
const nivelEn=(f,sin)=>[...(A.nivel||[])].filter(x=>x.estado==="si"&&x.desde<=f&&x.semana!==sin).sort((a,b)=>a.desde<b.desde?-1:1).pop()||NIV0;
const tope1=(v,m)=>Math.max(-m,Math.min(m,v));
/* Aplica el nivel a una sesión del plan (series y ritmo de carrera; lo suave no se toca) */
function conNivel(s,f){
  const N=nivelEn(f); if(!s||N===NIV0||PROPIO()) return s;
  const t=clone(s);
  if(t.tipo==="bici"){
    t.pasos.forEach(p=>{ if(p.z>=3){ p.lo=Math.round(p.lo*(1+N.w/100)); p.hi=Math.round(p.hi*(1+N.w/100)); } });
    if(t.id==="larga"&&N.min&&t.dur>=150){ const u=t.pasos[t.pasos.length-1]; if(u.z===2&&u.min+N.min>=15){ u.min+=N.min; t.dur+=N.min; t.sub=`~${Math.round(t.dur*28/60/5)*5} km · calle`; } }
  }
  if(t.tipo==="carrera"){
    if((t.id==="brk"||t.id==="lr")&&t.km&&N.km<1){ const n=Math.max(2,Math.round(t.km*N.km)); if(n<t.km){ t.pasos=t.id==="brk"?pasosBrick(n,t.k):[kmP("Z2 cómoda",n,135,150,2,325)]; t.titulo=t.titulo.replace(/\d+ km/,`${n} km`); t.km=n; t.sub=`${n} km`; } }
    if(N.seg){ t.pasos.forEach(p=>{ if(p.z>=3){ p.seg+=N.seg; if(p.m) p.min=p.m/1000*p.seg/60; } });
      t.obj=(t.obj||"").replace(/\b(\d):(\d\d)\b/g,(_,m,x)=>ritmoTxt(+m*60+ +x+N.seg)); }
    t.dur=durPasos(t.pasos);
  }
  return t;
}
/* ---- medir ---- */
const mediana=v=>{ const o=[...v].sort((a,b)=>a-b), n=o.length; return n?(n%2?o[(n-1)/2]:(o[n/2-1]+o[n/2])/2):null; };
const tramosDe=a=>((a.raw||{}).detalle||{}).tramos||[];
function actsEntre(D0,D1){ const x=iso(D0), y=iso(D1); return ACT.filter(a=>{ const f=a.fecha.slice(0,10); return f>=x&&f<=y; }); }
/* Carrera: ritmo al que sale el umbral, llevado siempre a 172 ppm para poder comparar */
function medirCarrera(D0,D1){
  const ses=[]; actsEntre(D0,D1).filter(esCorrer).forEach(a=>{
    const v=tramosDe(a).filter(t=>t.trabajo&&t.s>=240&&t.v&&t.fc>=164&&t.fc<=182).map(t=>1000/t.v*t.fc/172);
    if(v.length>=2||(v.length&&tramosDe(a).some(t=>t.trabajo&&t.s>=1200))) ses.push(mediana(v)); });
  return {n:ses.length, seg:ses.length?Math.round(mediana(ses)):null};
}
/* Bici: cada rodillo se compara con la sesión de series de esa semana que tiene repeticiones de la misma duración */
function medirBici(D0,D1){
  const o={n:0,bien:0,mal:0,alto:0};
  actsEntre(D0,D1).filter(a=>a.tipo==="VirtualRide").forEach(a=>{
    const T=tramosDe(a).filter(t=>t.w&&t.s>=20), f=a.fecha.slice(0,10), S=sesTri(lunesDe(new Date(f+"T00:00:00"))); let mejor=null;
    ["s1","s2"].forEach(id=>{ const s=S[id]&&conNivel(S[id],f); if(!s) return;
      const p=s.pasos.filter(x=>x.reps>1&&x.z>=3), reps=p.reduce((n,x)=>n+x.reps,0); if(!reps) return; const q=p[0];
      const r=T.filter(t=>t.s>=q.min*60*.85&&t.s<=q.min*60*1.2&&t.w>=q.lo*.9);   // se intentó; si llegó a los vatios se mira después
      if(r.length>=Math.min(2,reps)&&(!mejor||r.length/reps>mejor.r.length/mejor.reps)) mejor={r,reps,q}; });
    if(!mejor) return; o.n++;
    const c=fcBici(mejor.q), ok=mejor.r.filter(t=>t.w>=mejor.q.lo*.97).length/mejor.reps, ult=mejor.r[mejor.r.length-1];
    const alto=!!(c&&ult.fc&&ult.fc>c.tope); if(alto) o.alto++;
    if(ok>=.9&&!alto) o.bien++; else if(ok<.7||alto) o.mal++;
  });
  return o;
}
function estadoPeriodo(D0,D1){
  let rod=0, malo=0; for(let D=new Date(D0);D<=D1&&D<=HOYD;D=masDias(D,1)){ const f=iso(D), c=(REG[f]||{}).checkin||{};
    if(D>=masDias(D1,-13)) rod=Math.max(rod,c.rodilla||0); if((ausenciaDe(f)||{}).tipo==="enfermo") malo++; }
  const idx={}; ACT.forEach(a=>{ const k=a.fecha.slice(0,10); (idx[k]=idx[k]||[]).push(a); });
  const H=minutosEntre(D0,D1,idx), P={bici:0,carrera:0};
  for(let D=new Date(D0);D<=D1&&D<=HOYD;D=masDias(D,1)) sesionesFecha(D).filter(s=>!s.opcional&&s.tipo in P).forEach(s=>{ P[s.tipo]+=s.dur||0; });
  if(H.bici<1) P.bici=0;   // rodillo sin conectar: sin datos de bici no se juzga la bici
  const p=P.bici+P.carrera, hecho=p?(H.bici+H.carrera)/p:null, S=pmc().serie, x=S[iso(D1<HOYD?D1:HOYD)], y=S[iso(masDias(D0,-1))], hv=vfcEstado(HOYD);
  return {rod, malo, hecho, bici:H.bici>=1, paron:!!(hecho!=null&&hecho<.6&&x&&y&&y.ctl>=20&&x.ctl<y.ctl*.78), hrv:!!(hv&&hv.z<-.5)};
}
/* ---- propuesta para la semana de descarga que empieza en L ---- */
function propuestaNivel(L){
  const D0=masDias(L,-21), ini=new Date(iniPlan()+"T00:00:00"), D1=masDias(L,6), desde=D0<ini?ini:D0, N={...nivelEn(iso(masDias(L,7)),iso(L))};
  const E=estadoPeriodo(desde,D1), C=medirCarrera(desde,D1), B=medirBici(desde,D1), n={w:N.w,seg:N.seg,min:N.min,km:N.km}, filas=[];
  const freno=E.malo?"has estado malo":E.rod>0?"la rodilla ha molestado":E.hrv?"tu HRV está baja":E.hecho!=null&&E.hecho<.6?"has entrenado menos de lo previsto":null, T=252+N.seg;
  const pon=(ico,nom,dir,que,por)=>filas.push({ico,nom,dir,que,por});
  // vatios
  if(E.paron){ n.w=tope1(N.w-3,NIV_MAX.w); pon("🚴","Vatios",-1,"3 % menos en las series","Vuelves de un parón: mejor empezar cómodo."); }
  else if(B.n<2) pon("🚴","Vatios",0,"Sin cambios",B.n?"Solo me ha llegado un rodillo con series: no basta para decidir.":"No me han llegado rodillos con series: no puedo compararlos.");
  else if(B.mal>=2&&B.mal>B.bien){ n.w=tope1(N.w-2,NIV_MAX.w); pon("🚴","Vatios",-1,"2 % menos en las series (unos 5 W)",B.alto>=2?`En ${B.alto} de ${B.n} rodillos acabaste con el pulso por encima del tope.`:`En ${B.mal} de ${B.n} rodillos no llegaste a los vatios.`); }
  else if(B.bien/B.n>=.75){
    if(freno&&freno!=="la rodilla ha molestado") pon("🚴","Vatios",0,"Sin cambios",`Los rodillos van bien, pero ${freno}. Subimos en la próxima revisión.`);
    else if(E.rod>2) pon("🚴","Vatios",0,"Sin cambios","Primero, la rodilla.");
    else if(N.w>=NIV_MAX.w) pon("🚴","Vatios",0,"Sin cambios","Ya has subido mucho: toca medir tu FTP de nuevo.");
    else { n.w=tope1(N.w+2,NIV_MAX.w); pon("🚴","Vatios",1,"2 % más en las series (unos 5 W)",`Completaste ${B.bien} de ${B.n} rodillos con el pulso controlado.`); } }
  else pon("🚴","Vatios",0,"Sin cambios",`${B.bien} de ${B.n} rodillos salieron redondos: todavía te cuestan lo justo.`);
  // ritmo
  if(E.paron){ n.seg=tope1(N.seg+5,NIV_MAX.seg); pon("🏃","Ritmo de umbral",-1,`De ${ritmoTxt(T)} a ${ritmoTxt(252+n.seg)}/km`,"Vuelves de un parón: manda el pulso, no el ritmo."); }
  else if(C.n<2) pon("🏃","Ritmo de umbral",0,`Sigue en ${ritmoTxt(T)}/km`,C.n?"Solo me ha llegado un umbral completo: no basta para decidir.":"No me han llegado umbrales completos.");
  else if(C.seg<=T-4){
    if(freno) pon("🏃","Ritmo de umbral",0,`Sigue en ${ritmoTxt(T)}/km`,`Vas más rápido al mismo pulso, pero ${freno}. No subo todavía.`);
    else { n.seg=tope1(N.seg-Math.min(5,T-C.seg),NIV_MAX.seg); if(n.seg===N.seg) pon("🏃","Ritmo de umbral",0,`Sigue en ${ritmoTxt(T)}/km`,"Ya has subido mucho: más rápido solo cargaría la rodilla."); else pon("🏃","Ritmo de umbral",1,`De ${ritmoTxt(T)} a ${ritmoTxt(252+n.seg)}/km`,`A 172 ppm ya corres a ${ritmoTxt(C.seg)}/km.`); } }
  else if(C.seg>=T+5){ n.seg=tope1(N.seg+Math.min(5,C.seg-T),NIV_MAX.seg); pon("🏃","Ritmo de umbral",n.seg===N.seg?0:-1,`De ${ritmoTxt(T)} a ${ritmoTxt(252+n.seg)}/km`,`A 172 ppm te sale a ${ritmoTxt(C.seg)}/km.`); }
  else pon("🏃","Ritmo de umbral",0,`Sigue en ${ritmoTxt(T)}/km`,`A 172 ppm te sale a ${ritmoTxt(C.seg)}/km: está bien puesto.`);
  // distancia
  const pc=E.hecho==null?null:Math.round(E.hecho*100);
  if(E.rod>2||E.paron||(pc!=null&&pc<60)){ n.km=.85; n.min=Math.max(-NIV_MAX.min,N.min-15); pon("📏","Distancia",-1,"15 % menos corriendo y 15' menos en la bici larga",E.rod>2?"La rodilla ha dolido: primero, que se calme.":E.paron?"Vuelves de un parón: la distancia se recupera poco a poco.":`Has hecho el ${pc} % de lo previsto en bici y carrera.`); }
  else if(N.km<1&&!freno&&pc>=80){ n.km=1; n.min=Math.min(NIV_MAX.min,N.min+15); pon("📏","Distancia",1,"Vuelves a los kilómetros del plan","Ya estás haciendo casi todo lo previsto y sin molestias."); }
  else if(pc!=null&&pc>=90&&E.bici&&!freno&&N.km===1&&N.min<NIV_MAX.min){ n.min=N.min+15; pon("📏","Distancia",1,"15' más en la bici larga",`Has hecho el ${pc} % de lo previsto. Corriendo no subo: el plan ya llega a tu tope de ${TOPE()} km.`); }
  else pon("📏","Distancia",0,"La del plan, que ya va subiendo",pc!=null&&pc<90?`Has hecho el ${pc} % de lo previsto.`:freno?`Has cumplido, pero ${freno}.`:pc==null?"Todavía sin entrenos para comparar.":!E.bici?"Corriendo has cumplido. De la bici no me han llegado datos.":"Vas bien así.");
  return {n, filas, cambia:filas.some(x=>x.dir)};
}
/* Semana de descarga que toca revisar hoy: desde su domingo hasta el domingo siguiente. En el taper no se toca nada. */
// Tras un viaje largo tampoco: la semana de vuelta ya va suave y se decide en la siguiente revisión.
const revisable=L=>{ const b=bloqueDe(L), s=bloqueDe(masDias(L,7)); return b.descarga&&b.k>=1&&b.k<=3&&s.k<4&&!s.ausente&&s.vuelta!==1; };
function semanaRevision(){
  if(PROPIO()) return null; const L=HOY===6&&bloqueDe(LUNES).descarga?LUNES:masDias(LUNES,-7);
  return revisable(L) ? L : null;
}
function proximaRevision(){ for(let k=0;k<20;k++){ const L=masDias(LUNES,7*k); if(revisable(L)&&masDias(L,6)>=HOYD) return masDias(L,6); } return null; }
const filasNivel=F=>F.map(x=>`<div class="aj"><span class="aj-i">${x.ico}</span><div><div class="muted small">${x.nom}</div><b>${x.que}</b><div class="small">${x.por}</div></div><span class="aj-d d${x.dir}">${x.dir>0?"Sube":x.dir<0?"Baja":"Igual"}</span></div>`).join("");
function vAjuste(){
  const L=semanaRevision(); if(!L||(ausenciaDe(iso(HOYD))||{}).tipo==="enfermo") return "";
  const h=(A.nivel||[]).find(x=>x.semana===iso(L));
  if(h) return `<div class="card aj-c"><div class="row between"><div><b>${h.estado==="si"?"✓ Plan ajustado":"✓ El plan sigue igual"}</b><div class="muted small">${esc(h.texto||"")}</div></div><button class="btn ghost small" data-nivel="deshacer">Deshacer</button></div></div>`;
  const P=propuestaNivel(L), sube=P.filas.some(x=>x.dir>0), baja=P.filas.some(x=>x.dir<0);
  return `<div class="card aj-c"><h3 style="margin:0">📈 ${sube&&!baja?"Has progresado: toca subir un poco":baja&&!sube?"Toca aflojar un poco":P.cambia?"Ajustamos el plan a cómo vas":"El plan te va bien: seguimos igual"}</h3>
    <p class="muted small" style="margin:4px 0 6px">Tus últimas semanas frente a lo previsto.</p>${filasNivel(P.filas)}
    <div class="row" style="gap:8px;margin-top:12px">${P.cambia?`<button class="btn" data-nivel="si">Aceptar</button><button class="btn ghost" data-nivel="no">Dejarlo igual</button>`:`<button class="btn" data-nivel="no">Entendido</button>`}</div></div>`;
}
async function responderNivel(q){
  const L=semanaRevision(); if(!L) return; const K=iso(L), sig=masDias(L,7), resto=(A.nivel||[]).filter(x=>x.semana!==K);
  if(q==="deshacer"){ toast("Deshecho"); return guardarCampo("nivel",resto,"Ajuste por progreso deshecho"); }
  const P=propuestaNivel(L), t=P.filas.filter(x=>x.dir).map(x=>`${x.nom}: ${x.que.charAt(0).toLowerCase()+x.que.slice(1)}`).join(" · ");
  const e={semana:K, desde:iso(sig>HOYD?sig:HOYD), estado:q, ...(q==="si"?P.n:{}), texto:q==="si"?t:P.cambia?"Has preferido no cambiar nada.":"Sin cambios hasta la próxima revisión."};
  toast(q==="si"?"Plan ajustado":"El plan sigue igual");
  return guardarCampo("nivel",[...resto,e],"Ajuste por progreso: "+(q==="si"?t:"sin cambios"));
}
function vNivelInfo(){
  const N=nivelEn(iso(HOYD)), p=proximaRevision(), sg=(v,u)=>(v>0?"+":"−")+Math.abs(v)+u;
  return `<details><summary>📈 Ajuste por progreso</summary><p class="small" style="margin:4px 0">Al acabar cada semana de descarga, la app compara tus entrenos con lo previsto y te propone subir, mantener o bajar. Tú decides.</p>
    <ul><li><b>Vatios</b>: ${N.w?sg(N.w," % sobre el plan"):"los del plan"}. Mira si completas las series y con qué pulso.</li>
      <li><b>Ritmo de umbral</b>: ${ritmoTxt(252+N.seg)}/km. Mira a qué ritmo corres a 172 ppm.</li>
      <li><b>Distancia</b>: ${N.km<1?"15 % menos corriendo":"la del plan"}${N.min?`, ${sg(N.min,"'")} en la bici larga`:""}. Nunca más de ${TOPE()} km corriendo por semana.</li>
      <li>Con la rodilla molesta, enfermo o la HRV baja, nunca sube.</li></ul>
    ${p?`<p class="muted small">Próxima revisión: ${p.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"})}.</p>`:""}</details>`;
}
