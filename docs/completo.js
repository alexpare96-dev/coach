/* ---- El entreno entero (tabla «entrenos_detalle», sync/completo.py): gráficas, intervalos, partes, técnica, marcas ----
   Se pide solo al abrir un entreno. Usa los globales de index.html, plan-triatlon.js y analisis.js. */
const DET={}, nES=(x,d=0)=>x==null?"–":(d?(+x).toFixed(d).replace(".",","):Math.round(x).toLocaleString("es-ES",{useGrouping:"always"}));
const relojS=s=>{ s=Math.round(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), z=String(s%60).padStart(2,"0"); return h?`${h}:${String(m).padStart(2,"0")}:${z}`:`${m}:${z}`; };
const ritmoDep=(v,t)=>!v||v<.3?"–":t==="natacion"?relojS(100/v)+" /100 m":t==="bici"?nES(v*3.6,1)+" km/h":relojS(1000/v)+" /km";
function vCompleto(a){
  const d=DET[a.id]; if(d===undefined) setTimeout(()=>cargarDet(a),0);
  return `<div id="det-full" data-id="${a.id}">${d?htmlCompleto(a,d):d===null?sinCompleto(a):`<div class="card"><p class="muted small" style="margin:0">Cargando el entreno completo…</p></div>`}</div>`; }
const sinCompleto=a=>`<div class="card">${vDetalle(a)}<p class="muted small" style="margin:10px 0 0">El entreno completo (gráficas, intervalos y técnica) aparecerá cuando termine de sincronizarse.</p></div>`;
async function cargarDet(a){
  if(cargarDet.en===a.id) return; cargarDet.en=a.id;
  const {data,error}=await sb.from("entrenos_detalle").select("datos").eq("act_id",a.id).maybeSingle();
  cargarDet.en=null; const d=(!error&&data&&data.datos)||null; if(d) DET[a.id]=d;   // si aún no está, se vuelve a mirar al abrirlo
  if(tipoAct(a)==="fuerza"&&!gymLog(fechaAct(a))){ if(!d) DET[a.id]=null; pintar(); if(!d) delete DET[a.id]; return; }
  const el=document.getElementById("det-full"); if(el&&el.dataset.id===String(a.id)) el.innerHTML=d?htmlCompleto(a,d):sinCompleto(a);
}
/* ---- gráficas apiladas con el mismo tiempo; al tocar se lee el valor de todas ---- */
const CANAL={ fc:["Pulso","#F43F5E",x=>nES(x)+" ppm"], v:["Ritmo","#3B82F6",ritmoDep], w:["Potencia","#3B82F6",x=>nES(x)+" W"], cad:["Cadencia","#A78BFA",(x,t)=>nES(x)+(t==="carrera"?" pasos/min":t==="bici"?" rpm":" braz./min")],
  alt:["Altitud","#64748B",x=>nES(x)+" m"], resp:["Respiración","#818CF8",x=>nES(x)+" /min"], contacto:["Contacto con el suelo","#06B6D4",x=>nES(x)+" ms"], zancada:["Zancada","#06B6D4",x=>nES(x,2)+" m"],
  rebote:["Rebote","#06B6D4",x=>nES(x/10,1)+" cm"], ratio:["Rebote / zancada","#06B6D4",x=>nES(x,1)+" %"], izq:["Apoyo izquierdo","#06B6D4",x=>nES(x,1)+" %"], temp:["Temperatura","#F59E0B",x=>nES(x)+" °C"] };
const ORDEN={carrera:["fc","v","cad","alt","contacto","zancada","rebote","ratio","izq","resp","w","temp"], bici:["fc","w","cad","alt","v","resp","temp"], natacion:["fc","v","cad","temp"], fuerza:["fc","resp"], yoga:["fc","resp"]};
const GCOM={};
function graficas(d,t,ks,id){
  const S=d.serie, n=Math.max(...ks.map(k=>S[k].length)), W=340, x0=4, x1=336, alto=54, paso=86, H=ks.length*paso+18, X=k=>x0+(x1-x0)*k/Math.max(1,n-1), tot=n*S.paso, Y={};
  let g="";
  ks.forEach((k,m)=>{ const y0=m*paso+22, y1=y0+alto, o=S[k].filter(x=>x!=null&&(k!=="v"||x>.3)).sort((a,b)=>a-b); if(!o.length) return;
    let lo=o[Math.floor((o.length-1)*(k==="alt"?0:.03))], hi=o[Math.floor((o.length-1)*(k==="alt"?1:.98))]; if(k==="fc"||k==="w") hi=o[o.length-1]; const mg=Math.max((hi-lo)*.08,k==="alt"?4:.01); lo-=mg; hi+=mg;
    const y=Y[k]=v=>y1-(y1-y0)*Math.max(0,Math.min(1,(v-lo)/(hi-lo))); let p="", sig0=false;
    S[k].forEach((v,i)=>{ if(v==null||(k==="v"&&v<=.3)){ sig0=false; return; } p+=(sig0?"L":"M")+X(i).toFixed(1)+" "+y(v).toFixed(1); sig0=true; });
    (t==="natacion"?[]:d.tramos||[]).filter(r=>r.tipo==="trabajo"&&r.ini!=null).forEach(r=>{ const a=x0+(x1-x0)*r.ini/tot, b=x0+(x1-x0)*Math.min(tot,r.ini+r.s)/tot; g+=`<rect x="${a.toFixed(1)}" y="${y0}" width="${Math.max(1,b-a).toFixed(1)}" height="${alto}" fill="var(--card2)"/>`; });
    const R=d.resumen||{}, pos=k==="cad"?o.filter(x=>x>0):o, med=({fc:R.fc,w:t==="bici"?R.w:null,cad:(R.tecnica||{}).cadencia,v:R.m&&R.s?R.m/R.s:null})[k]??pos.reduce((a,b)=>a+b,0)/Math.max(1,pos.length);
    g+=`<line x1="${x0}" x2="${x1}" y1="${y1}" y2="${y1}" class="rej"/><path d="${p}" fill="none" stroke="${CANAL[k][1]}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${x0+4}" cy="${y0-12}" r="4" fill="${CANAL[k][1]}"/><text class="et" x="${x0+12}" y="${y0-8}">${k==="v"&&t==="bici"?"Velocidad":CANAL[k][0]}</text><text x="${x1}" y="${y0-8}" text-anchor="end" data-cv="${k}">media ${CANAL[k][2](med,t)}</text>`; });
  GCOM[id]={n,x0,x1,X,S,ks,t,tot};
  return `<svg class="graf" style="margin-top:10px;touch-action:pan-y" data-com="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráficas del entreno: ${ks.map(k=>CANAL[k][0]).join(", ")}">${g}<line class="cur" y1="14" y2="${H-18}" x1="0" x2="0" opacity="0"/>
    ${[0,1,2,3].map(m=>`<text x="${x0+(x1-x0)*m/3}" y="${H-3}" text-anchor="${m===0?"start":m===3?"end":"middle"}" ${m===3?`data-cv="t"`:""}>${Math.round(tot*m/180)}'</text>`).join("")}</svg>`;
}
["pointerdown","pointermove"].forEach(ev=>document.addEventListener(ev,e=>{ const sv=e.target.closest&&e.target.closest("[data-com]"), G=sv&&GCOM[sv.dataset.com]; if(!G) return;
  const r=sv.getBoundingClientRect(), k=Math.max(0,Math.min(G.n-1,Math.round(((e.clientX-r.left)/r.width*340-G.x0)/(G.x1-G.x0)*(G.n-1)))), l=sv.querySelector(".cur");
  l.setAttribute("x1",G.X(k)); l.setAttribute("x2",G.X(k)); l.setAttribute("opacity",".7");
  G.ks.forEach(c=>{ const el=sv.querySelector(`[data-cv="${c}"]`), v=G.S[c][k]; if(el) el.textContent=`${relojS(k*G.S.paso)} · ${v==null?"–":CANAL[c][2](v,G.t)}`; }); }));

/* ---- tablas: solo salen las columnas que tienen datos ---- */
function tabla(filas,cols){ const C=cols.filter(([,f])=>filas.some(x=>{ const v=f(x); return v!=null&&v!=="–"&&v!==""; }));
  return `<div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table class="tsue tcom"><tr>${C.map(([n])=>`<th>${n}</th>`).join("")}</tr>${filas.map((x,i)=>`<tr${x.tipo==="trabajo"?' class="fuerte"':""}>${C.map(([,f])=>`<td>${f(x,i)??"–"}</td>`).join("")}</tr>`).join("")}</table></div>`; }
const barras=(z,nom,col)=>{ const T=z.reduce((a,b)=>a+b,0); return `<div style="margin-top:8px">${z.map((x,k)=>x<10?"":`<div class="small" style="display:grid;grid-template-columns:92px 1fr 52px;gap:8px;align-items:center;margin:5px 0"><span class="muted">${nom[k]}</span><span style="height:8px;border-radius:4px;background:var(--card2);overflow:hidden"><i style="display:block;height:100%;border-radius:4px;width:${Math.max(2,x/T*100)}%;background:${col[k%col.length]}"></i></span><span style="text-align:right">${relojS(x)}</span></div>`).join("")}</div>`; };
const plegado=(t,h,abierto)=>h?`<details class="explica" ${abierto?"open":""}><summary>${t}</summary>${h}</details>`:"";
const C5=["#64748B","#3B82F6","#10B981","#F59E0B","#F43F5E"];

/* ---- análisis avanzado (sync/avanzado.py): deriva, desacople, técnica por series, pulso a cada ritmo ---- */
const signo=(x,d=0,u="")=>x==null?null:(+(+x).toFixed(d)>0?"+":+(+x).toFixed(d)<0?"−":"")+nES(Math.abs(x),d)+u;
const DUR=s=>s<60?`${s} s`:relojS(s);
const dato=(t,v,txt)=>v==null?"":`<div style="margin-top:14px"><div class="row between" style="gap:10px"><span>${t}</span><b style="white-space:nowrap">${v}</b></div>${txt?`<p class="muted small" style="margin:3px 0 0">${txt}</p>`:""}</div>`;
function vAvanzado(a,d){
  const x=d.avanzado; if(!x) return ""; const t=tipoAct(a), corre=t==="carrera", q=x.calidad||{}, s=x.series||{}, D=x.desacople, p=x.potencia, m=x.mitades_distancia, u=x.ultimo_km, g=x.segmentos||{}, rk=v=>relojS(v)+" /km";
  let h="";
  if(q.pulso_valido_pct!=null&&q.pulso_valido_pct<95) h+=`<p class="small" style="margin:10px 0 0">⚠️ ${q.pulso_valido_pct<5?"No hay datos de pulso en este entreno.":`El sensor de pulso falló en parte${q.pulso_desde_min?`: vale desde el minuto ${q.pulso_desde_min}`:""}. Media real: <b>${nES(q.pulso_medio_valido)} ppm</b>.`}</p>`;
  if(D){ const c=D.pct, cuesta=corre&&Math.abs(((D.mitad_1||{}).desnivel||0)-((D.mitad_2||{}).desnivel||0))>40;
    h+=dato("Desacople del pulso",signo(c,1," %"),(c<0?"En la segunda mitad rendiste más por latido.":c<3?"Excelente: el pulso casi no se te va.":c<=5?"Bueno: el pulso se te va poco.":c<=8?"El pulso se te fue: cansancio, calor o falta de base.":"El pulso se te fue bastante: cansancio, calor o ritmo alto para ese día.")+(cuesta?" Ojo: una mitad tenía más cuesta que la otra.":"")); }
  if(s.n>1){
    h+=dato("Deriva del pulso entre series",signo(s.deriva_fc,0," ppm"),`De la primera a la última (${s.n} series, ${s.pulso_usado}).`);
    const e=s.cambio_esfuerzo_pct; h+=dato(corre?"Ritmo: de la primera a la última":"Vatios: de la primera a la última",signo(e,1," %"),e==null?"":e<=-4?"Te caíste al final.":e<4?"Mantuviste el esfuerzo.":"Acabaste más fuerte de lo que empezaste.");
    if(corre){ const c=[["cadencia",signo(s.cambio_cad,0)],["contacto",signo(s.cambio_contacto_pct,1," %")],["rebote",signo(s.cambio_rebote_pct,1," %")],["zancada",signo(s.cambio_zancada_pct,1," %")]].filter(y=>y[1]!=null);
      if(c.length) h+=dato("Técnica: de la primera a la última",s.cambio_contacto_pct>=10||s.cambio_cad<=-6?"Se resiente":"Aguanta",c.map(y=>`${y[0]} ${y[1]}`).join(" · ")); }
    else if(s.cambio_cad!=null) h+=dato("Cadencia: de la primera a la última",signo(s.cambio_cad,0," rpm"),s.cambio_cad<=-5?"Caída clara: piernas cansadas.":"");
  }
  if(x.s_sobre_techo>=30) h+=dato(`Tiempo por encima de ${x.techo_fc} ppm`,relojS(x.s_sobre_techo),x.pasa_del_techo_min!=null?`La primera vez, en el minuto ${nES(x.pasa_del_techo_min)}.`:"");
  if(p){ h+=dato("Intensidad (IF)",nES(p.if,2),`${p.np} W normalizados sobre un FTP de ${p.ftp_usado} W ${p.fuente==="rodillo"?"(rodillo)":"(potenciómetro de la bici)"}.`)+dato("Carga (TSS)",nES(p.tss))+dato("Vatios por latido",p.ef&&nES(p.ef,2),"Cuanto más alto, mejor. Compáralo solo con el mismo aparato.")+dato("Variabilidad",nES(p.variabilidad,2),p.variabilidad<=1.05?"Esfuerzo muy constante.":p.variabilidad<=1.15?"Con algunos cambios de ritmo.":"Con muchos cambios de ritmo."); }
  if(x.posible_rebufo_min) h+=dato("Posible rebufo o viento a favor",x.posible_rebufo_min+" min","Ibas más rápido de lo que dan tus vatios: esos ratos no valen para estimar el FTP.");
  if(m) h+=dato("Primera y segunda mitad",`${relojS(m.ritmo_1_s)} → ${rk(m.ritmo_2_s)}`,m.fc_1&&m.fc_2?`Pulso: ${nES(m.fc_1)} → ${nES(m.fc_2)} ppm.${x.tipo==="series"?" Con series, orienta poco.":""}`:"");
  if(u&&x.tipo==="continuo") h+=dato("Último kilómetro",u.ritmo_s&&rk(u.ritmo_s),u.fc?`A ${nES(u.fc)} ppm.`:"");
  const vc=g.vuelta_calma; if(corre&&vc&&vc.fc) h+=dato("Vuelta a la calma",nES(vc.fc)+" ppm",vc.fc>160&&vc.v<3.2?"Alto para ir suave: señal de cansancio.":"");
  const reps=(s.reps||[]).length>1&&plegado("Serie a serie",tabla(s.reps,[["#",(y,i)=>i+1],["Tiempo",y=>DUR(y.s)],...(corre?[["/km",y=>y.v&&relojS(1000/y.v)]]:[["W",y=>y.w],["W final",y=>y.w_final_30s]]),["Pulso",y=>nES(y.fc)],["Final",y=>y.fc_final],["Máx.",y=>y.fcmax],["Sube dentro",y=>signo(y.sube_dentro)],["Baja en 1'",y=>y.baja_1min?"−"+y.baja_1min:null],["Cad.",y=>y.cad&&nES(y.cad)],
    ...(corre?[["Contacto",y=>y.contacto&&nES(y.contacto)],["Rebote",y=>y.rebote&&nES(y.rebote/10,1)],["Zancada",y=>y.zancada&&nES(y.zancada,2)]]:[]),["Resp.",y=>y.resp&&nES(y.resp)]]),true);
  const ban=x.bandas&&plegado(corre?"Pulso y técnica a cada ritmo":"Pulso a cada potencia",tabla(x.bandas,[[corre?"/km":"W",y=>corre?relojS(y.ritmo_s):y.w],["Tiempo",y=>relojS(y.s)],["Pulso",y=>y.fc],["Cad.",y=>y.cad],...(corre?[["Contacto",y=>y.contacto],["Rebote",y=>y.rebote&&nES(y.rebote/10,1)],["Zancada",y=>y.zancada&&nES(y.zancada,2)]]:[]),["Resp.",y=>y.resp&&nES(y.resp)]])+`<p class="muted small">Solo cuando llevabas al menos un minuto al mismo esfuerzo. Es lo que se compara entre entrenos.</p>`);
  const sub=x.subidas&&plegado("Subidas",tabla(x.subidas,[["Min.",y=>y.min],["Tiempo",y=>relojS(y.s)],["Subida",y=>y.subida+" m"],["Pend.",y=>nES(y.pendiente,1)+" %"],["W",y=>y.w],["Pulso",y=>y.fc],["Subida/hora",y=>nES(y.vam)+" m"]]));
  return h||reps||ban||sub?`${h}<div style="margin-top:14px">${reps||""}${ban||""}${sub||""}</div>`:"";
}

function htmlCompleto(a,d){
  const t=tipoAct(a), r=d.resumen||{}, G=d.garmin||{}, S=d.serie, x=r.tecnica||{}, bici=t==="bici", corre=t==="carrera", nada=t==="natacion", rit=v=>v?ritmoDep(v,t).replace(/ \/.*| km\/h/,""):null;
  const kp=[["Tiempo",r.s&&relojS(r.s)],["Distancia",r.m&&(nada?nES(r.m)+" m":nES(r.m/1000,2)+" km")],[corre||nada?"Ritmo medio":"Velocidad media",!["fuerza","yoga"].includes(t)&&r.m&&r.s&&ritmoDep(r.m/r.s,t)],["Ritmo en llano",corre&&x.ritmo_llano_ms&&ritmoDep(x.ritmo_llano_ms,t)],
    ["Pulso medio",r.fc&&r.fc+" ppm"],["Pulso máximo",r.fcmax&&r.fcmax+" ppm"],["Mejor pulso 20 min",d.fc_mejor_20min&&d.fc_mejor_20min+" ppm"],
    ["Potencia media",bici&&r.w&&r.w+" W"],["Potencia normalizada",bici&&r.np&&r.np+" W"],["Potencia máxima",bici&&r.wmax&&r.wmax+" W"],["Intensidad",r.intensidad&&r.intensidad+" %"],["Trabajo",bici&&r.kj&&nES(r.kj)+" kJ"],
    ["Cadencia",x.cadencia&&(corre||bici)&&CANAL.cad[2](x.cadencia,t)],["Zancada",x.zancada&&corre&&nES(x.zancada,2)+" m"],["Contacto",x.contacto&&nES(x.contacto)+" ms"],["Rebote",x.oscilacion&&nES(x.oscilacion/10,1)+" cm"],["Reparto izq. / der.",x.equilibrio&&`${nES(x.equilibrio,1)} / ${nES(100-x.equilibrio,1)} %`],
    ["Subida",r.subida&&r.subida+" m"],["Respiración media",G.resp_media&&nES(G.resp_media)+" /min"],["Temperatura",(r.temp_max||x.temp)&&(r.temp_max?`${r.temp_min??r.temp_max} a ${r.temp_max} °C`:nES(x.temp)+" °C")],["Calorías",r.kcal&&nES(r.kcal)],["Hidratos gastados",r.hidratos_g&&r.hidratos_g+" g"],["Sudor estimado",G.sudor_ml&&nES(G.sudor_ml)+" ml"],
    ["Efecto aeróbico",G.efecto_aerobico&&nES(G.efecto_aerobico,1)+" de 5"],["Efecto anaeróbico",G.efecto_anaerobico&&nES(G.efecto_anaerobico,1)+" de 5"],["Carga de Garmin",G.carga]].filter(y=>y[1]);
  const ks=S?ORDEN[t]?.filter(k=>S[k]&&S[k].some(v=>v)&&(k!=="alt"||Math.max(...S.alt)-Math.min(...S.alt.filter(v=>v!=null))>=8))||[]:[];
  const P=d.partes||[], p0=P[0], p1=P[P.length-1], work=(d.tramos||[]).filter(y=>y.tipo==="trabajo");
  // Fatiga: solo en entrenos continuos; con series, los cuartos mezclan series y descansos
  let fat=""; if(P.length===4&&p0.efi&&p1.efi&&work.reduce((s,y)=>s+y.s,0)<.15*(r.s||1)){ const c=(p1.efi/P[1].efi-1)*100; fat=c<=-5?`Del segundo cuarto al último rindes un <b>${nES(-c,1)} % menos</b> por cada latido: señal de cansancio, calor o cuestas.`:c>=5?`En el último cuarto rindes un <b>${nES(c,1)} % más</b> por cada latido que en el segundo.`:`Rindes casi igual por latido en el segundo cuarto y en el último: <b>aguantas bien</b>.`; }
  const colT=[["#",(y,i)=>i+1],["Tiempo",y=>relojS(y.s)],["Dist.",y=>y.m?(y.m>=2000&&!nada?nES(y.m/1000,1)+" km":nES(y.m)+" m"):null],[bici?"km/h":nada?"/100 m":"/km",y=>rit(y.v)],...(bici?[["W",y=>y.w],["W norm.",y=>y.np],["W máx.",y=>y.wmax]]:[]),
    ["Pulso",y=>y.fc],["Inicio → fin",y=>y.fc_ini&&y.fc_fin?`${y.fc_ini} → ${y.fc_fin}`:null],["Máx.",y=>y.fcmax],["Baja en 1'",y=>y.baja_1min?"−"+y.baja_1min:null],["Cad.",y=>y.cad],...(corre?[["Contacto",y=>y.contacto],["Zancada",y=>y.zancada&&nES(y.zancada,2)]]:[]),["Resp.",y=>y.resp&&nES(y.resp)],["Pend. %",y=>y.pendiente&&nES(y.pendiente,1)]];
  const colP=[["Minutos",y=>y.min.join("–")],[bici?"km/h":nada?"/100 m":"/km",y=>rit(y.v)],...(bici?[["W",y=>y.w]]:[]),["Pulso",y=>y.fc],["Rend./latido",y=>y.efi&&nES(y.efi,2)],["Cad.",y=>y.cad],...(corre?[["Contacto",y=>y.contacto],["Zancada",y=>y.zancada&&nES(y.zancada,2)],["Rebote",y=>y.rebote&&nES(y.rebote/10,1)]]:[]),["Resp.",y=>y.resp&&nES(y.resp)]];
  const colK=[["Km",y=>y.km],["Tiempo",y=>relojS(y.s)],...(bici?[["W",y=>y.w],["km/h",y=>rit(y.v)]]:[]),["Pulso",y=>y.fc],["Cad.",y=>y.cad],...(corre?[["Contacto",y=>y.contacto],["Zancada",y=>y.zancada&&nES(y.zancada,2)]]:[]),["Desnivel",y=>y.desnivel==null?null:(y.desnivel>0?"+":y.desnivel<0?"−":"")+Math.abs(y.desnivel)+" m"]];
  const durT=s=>s<60?s+" s":s/60+" min", disT=m=>m==1609?"1 milla":m==21097?"Media":m>=1000?m/1000+" km":m+" m";
  const mj=d.curva_w?tabla(Object.entries(d.curva_w),[["Duración",y=>durT(+y[0])],["Mejor potencia",y=>y[1]+" W"],["W/kg",y=>A.peso?nES(y[1]/A.peso,1):null]]):d.mejores?tabla(Object.entries(d.mejores).sort((p,q)=>p[0]-q[0]),[["Distancia",y=>disT(+y[0])],["Mejor tiempo",y=>relojS(y[1])],["Ritmo",y=>ritmoDep(y[0]/y[1],t)]]):"";
  const cad=d.cadencias&&barras(d.cadencias,corre?["Menos de 120","120 a 159","160 a 164","165 a 169","170 a 174","175 a 179","180 o más"]:["Sin pedalear","1 a 59","60 a 69","70 a 79","80 a 89","90 a 99","100 o más"],["#A78BFA"]);
  return `${ks.length?`<div class="card"><h3>Gráficos</h3><p class="muted small" style="margin:4px 0 0">Toca o desliza para ver cada momento.${work.length&&!nada?" Franjas: tus intervalos fuertes.":""}</p>${graficas(d,t,ks.slice(0,4),"g1")}${ks.length>4?plegado("Más gráficos",graficas(d,t,ks.slice(4),"g2")):""}</div>`:""}
  <details class="card" ${ANALIZABLE(a)?"":"open"}><summary><b>Todos los datos</b></summary>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px 10px;margin:14px 0">${kp.map(([n,v],i)=>`<div><div class="muted small">${n}</div><b>${v}</b></div>`).join("")}</div>
    ${vAvanzado(a,d)}
    ${(d.tramos||[]).length>1?plegado(work.length&&!nada?`Intervalos · ${work.length} fuertes`:"Tramos",tabla(d.tramos,colT)+`<p class="muted small">Desliza la tabla hacia los lados. ${nada?"":"En negrita, los tramos fuertes."}</p>`,true):""}
    ${P.length?plegado("¿Aguantas hasta el final?",(fat?`<p class="small">${fat}</p>`:"")+tabla(P,colP)+`<p class="muted small">Tu entreno partido en 4. «Rend./latido»: cuanto más alto, más rindes con el mismo pulso.</p>`):""}
    ${d.kms?plegado(bici?"Cada 5 km":"Cada kilómetro",tabla(d.kms,colK)):""}
    ${plegado("Zonas de pulso",d.zonas_fc&&barras(d.zonas_fc,["Z1","Z2","Z3","Z4","Z5"],C5))}
    ${plegado("Zonas de potencia",d.zonas_w&&barras(d.zonas_w,["Z1","Z2","Z3","Sweet spot","Z4 umbral","Z5","Z6 o más"],["#64748B","#3B82F6","#10B981","#FACC15","#F59E0B","#F43F5E","#8B5CF6"]))}
    ${plegado("Cadencia",cad)}${plegado(bici?"Mejores vatios de este entreno":"Mejores tiempos de este entreno",mj)}
    ${d.largos?plegado("Cada largo",tabla(d.largos,[["#",(y,i)=>i+1],["Tiempo",y=>nES(y.s,1)+" s"],["Brazadas",y=>y.braz],["SWOLF",y=>y.swolf],["Estilo",y=>y.estilo]])+`<p class="muted small">SWOLF = segundos + brazadas. Cuanto más bajo, más eficiente.${d.descanso_s?` Descansaste ${relojS(d.descanso_s)} en total.`:""}</p>`):""}
    ${d.series?plegado("Series del reloj",tabla(d.series,[["#",(y,i)=>i+1],["Ejercicio",y=>y.ejercicio],["Reps",y=>y.reps],["Kg",y=>y.kg],["Tiempo",y=>relojS(y.s)],["Descanso",y=>y.descanso_s!=null?relojS(y.descanso_s):null],["Pulso máx.",y=>y.fcmax]])+`<p class="muted small">El ejercicio y las repeticiones los detecta el reloj y puede fallar.</p>`,true):""}</details>`;
}
