/* Iconos propios de la app en lugar de los emojis del sistema.
   Cada icono: trozos separados por "|". Minúscula = línea, mayúscula = relleno, ~ = halo.
   Colores: w claro, t turquesa, o naranja, y ámbar, g verde, r rojo. "(x,y,r" = círculo. */
(() => {
const CAL="w:M9 9h30a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4zM5 18h38M14 4v8M34 4v8";
const PESA="w:M11 13h6v22h-6zM31 13h6v22h-6zM6 18h5v12H6zM37 18h5v12h-5zM2.500 24H6M42 24h3.500M17 24h14";
const CRONO="w:(24,27,16|w:M24 11V5M19 5h10M37 11l3 3|O:M24 27V16a11 11 0 0 1 10 15z|w:M12 27h1M24 39v-1M35 35l-.6-.4";
const PILA="w:M6 13h32a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3zM45 20v8";
const CARA="w:(24,24,19|";
const SOL=Array.from({length:12},(_,k)=>{ const a=k*Math.PI/6+.13, r=k%2?17:20, p=q=>(24+q*Math.cos(a)).toFixed(1)+" "+(24+q*Math.sin(a)).toFixed(1); return "M"+p(3)+"L"+p(r); }).join("");
const IC=[
["🚴","t:(11,34,8.5|t:(37,34,8.5|w:(30,6.5,3.6|w:M27 14L17 21l8 7-2 9M27 14l5 7h6M11 34l7-6M37 34l-4-13"],
["🏃","w:(31,7,4|w:M27 15L16 14l-5 7M27 15l-5 12 8 5-3 11M27 15l5 7 8-1M22 27l-4 8-11 1"],
["🏊","w:(36,14,4.5|w:M9 24L25 13.500 18 10l-9 4M25 13.500L31 23|t:M4 31q5-4 10 0t10 0 10 0 10 0M4 39q5-4 10 0t10 0 10 0 10 0"],
["🏋",PESA],
["🧘","w:(32,11,3.6|w:M24 29L6 43M24 29l12 1v13h6M24 29l2-13M26 16Q24 6 35 3M26 16l8 7 2 7"],
["🔥","o:M24 4c2 8 13 13 13 25a13 14 0 0 1-26 0c0-6 3-9 5-13 1 3 2 4 4 5 1-6 0-11 4-17z|o:M24 43c-5 0-7-3-7-7 0-4 4-6 6-10 4 3 8 6 8 10 0 4-2 7-7 7z"],
["😴","w:M4 16v26M4 36h40v6M44 36v-6q0-4-4-4H20v10M7 31l8-8 5 3|w:(13,15,3.6|t:M36 4a8 8 0 1 0 8 11 7 7 0 0 1-8-11z"],
["🦵","w:M6 7l15 15q-3 5-2 22M17 4l13 12q3 4 2 10l-2 18|o:(25,21,3.6|o:M39 4l7 13H32zM39 9v3.500"],
["🏁","w:M8 5v39M8 8q8-4 16 0t16 0v20q-8 4-16 0t-16 0|W:M8 8q4-2 8-2v7H8zM24 8q4 2 8 2v6h-8zM16 13h8v8h-8zM32 16h8v7h-8zM8 21h8v6q-4 0-8 1zM24 22h8v8q-4 0-8-2z"],
["🌅","y:M12 28a12 12 0 0 1 24 0M24 5v6M8 12l4 4M40 12l-4 4M3 25h4M41 25h4|w:M3 33h42M12 40h24"],
["🌆","y:(24,24,9|y:M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"],
["🌙","t:M22 7a18 18 0 1 0 20 24A15 15 0 0 1 22 7z|Y:M37 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM29 19l1.200 3.300 3.300 1.200-3.300 1.200L29 28l-1.200-3.300-3.300-1.200 3.300-1.200z"],
["⏱",CRONO],
["🎯","w:(22,27,17|w:(22,27,10|W:(22,27,3.5|t:M22 27l16-16M38 11V4l-6 6v7h7l6-6z"],
["💡","y:M18 34c0-5-6-7-6-15a12 12 0 0 1 24 0c0 8-6 10-6 15zM3 19h3M42 19h3M7 5l2.500 2.500M41 5l-2.500 2.500|w:M18 39h12M20 44h8"],
["⌚","w:M14 13h20a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3zM16 13l2-9h12l2 9M16 35l2 9h12l2-9M40 21v5|T:M24 18l6 11H18z"],
["😫",CARA+"w:M12 20q3.500 4 7 0M29 20q3.500 4 7 0M16 35q8-8 16 0"],
["😕",CARA+"w:M12 20h7M29 20h7M16 32h16"],
["😐",CARA+"W:(17,20,2.4|W:(31,20,2.4|w:M17 32h14"],
["🙂",CARA+"W:(17,20,2.4|W:(31,20,2.4|w:M14 29q10 11 20 0"],
["💪","w:M7 37c8 7 28 8 34 0 4-10-3-22-8-30-3-3-10-2-11 2l3 5h6l-1 13c-7-5-14-3-16 2|y:M5 21l5 2M8 11l4 5M16 6l1 5"],
["💤","w:M21 8a17 17 0 1 0 19 23A14 14 0 0 1 21 8z|t:M35 4h8l-8 9h8M26 14h6l-6 7h6"],
["🛌","w:M4 18v25M4 37h40v6M44 37v-5q0-4-4-4H17v9|w:(10.5,29,3.4|o:(36,12,8|o:M36 7.500V12l3 2|t:M17 13h6l-6 7h6"],
["🩺","w:M12 6H8v10a9 9 0 0 0 18 0V6h-4M17 25v8a10 10 0 0 0 20 0v-6|o:(37,22,4.5"],
["🤒","w:M36 5a5 5 0 0 1 7 7L22 33a8.500 8.500 0 1 1-7-7z|O:(14,34,5|o:M16 32l18-18"],
["❤","o:M24 42C10 32 5 25 5 17a9.600 9.600 0 0 1 19-4 9.600 9.600 0 0 1 19 4c0 8-5 15-19 25z|o:M2 25h14l4-8 6 14 4-6h16"],
["🫀","w:M21 17l7-7a7.500 7.500 0 0 1 10.600 10.600l-7 7M27 31l-7 7A7.500 7.500 0 0 1 9.400 27.400l7-7M20 28l3-3|o:M7 13l5 2M14 6l2 5M41 35l-5-2M34 42l-2-5"],
["🥵","t:M19 6c7 10 12 16 12 23a12 12 0 0 1-24 0c0-7 5-13 12-23zM12 30a7 7 0 0 0 6 6M38 4c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z|o:M36 27h7v15h-7z"],
["🔋",PILA+"|G:M8 18h28v12H8z"],
["🪫",PILA+"|R:M8 18h9v12H8z"],
["⚖","w:M24 5v38M15 43h18M8 12h32M8 12L2.500 28M8 12l5.500 16M40 12l-5.500 16M40 12l5.500 16|o:M2 28h12q-1 6-6 6t-6-6zM34 28h12q-1 6-6 6t-6-6z"],
["📉","w:M6 5v38h38|o:M12 12l8 10 6-5 14 15M40 23v9h-9"],
["✅","g:M10 5h28a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5zM15 24l7 7 12-14"],
["❌","o:M8 8l32 32M40 8L8 40"],
["⏳","w:M11 5h26M11 43h26M14 5v7c0 6 7 8 7 12s-7 6-7 12v7M34 5v7c0 6-7 8-7 12s7 6 7 12v7|Y:M18 14h12l-6 7zM17 40q0-6 7-8 7 2 7 8z"],
["🔄","w:M41 20A18 18 0 0 0 9 14M7 28a18 18 0 0 0 32 6M9 5v9h9M39 43v-9h-9"],
["➕",CARA+"w:M24 14v20M14 24h20"],
["⚠","y:M24 6l20 35H4zM24 19v10|Y:(24,35,1.9"],
["🔴","~r:(24,24,20|R:(24,24,13"],["🟠","~y:(24,24,20|Y:(24,24,13"],
["🟡",CARA+"W:M24 10a14 14 0 0 1 0 28z"],
["👉","t:M4 22h8v21H4z|w:M12 24c7-4 8-9 9-15 5-2 8 3 5 11h9c4 0 5 4 3 6 2 2 2 5-1 6 1 3 0 5-3 6 0 3-2 5-5 5H20l-8-3|y:M39 2l2.200 4.600 5 .7-3.600 3.500.9 5-4.500-2.400-4.500 2.400.9-5-3.600-3.500 5-.7z"],
["👇","o:M24 36C16 26 12 21 12 15a12 12 0 0 1 24 0c0 6-4 11-12 21z|o:(24,15,4.5|t:M16 34c-14 3-8 10 8 10s22-7 8-10"],
["➡",CAL+"|t:M15 30h18M27 24l6 6-6 6"],
["↕","w:M5 24h38M24 17V4M18 10l6-6 6 6M24 31v13M18 38l6 6 6-6"],
["🗑","w:M6 11h36M18 11V5h12v6M10 11l3 32h22l3-32|o:M19 19v16M24 19v16M29 19v16"],
["☁","w:M14 35h-1a10 10 0 0 1-1-20 13 13 0 0 1 25 3 9 9 0 0 1-1 17|t:M31 28a7 7 0 0 0-13 1M17 36a7 7 0 0 0 13 1M31 23v5h-5M17 41v-5h5"],
["▶","g:M11 6l29 18-29 18z"],["⏸","w:M10 6h9v36h-9zM29 6h9v36h-9z"],["⏭","w:M7 7l23 17L7 41zM35 7h6v34h-6z"],
["🔀","t:M4 12h7c12 0 12 24 25 24h7M4 36h7c5 0 8-4 10-8M26 19c2-4 5-7 10-7h7M37 6l6 6-6 6M37 30l6 6-6 6"],
["🎥","w:M7 11h23a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4zM34 21l11-7v20l-11-7|O:M14 17l10 7-10 7z"],
["✉","w:M4 10h40v28H4zM4 10l20 17 20-17M4 38l14-15M44 38L30 23"],
["📍","w:M18 40V5|o:M18 7h22l-6 7 6 7H18|t:M14 36c-13 2-9 8 4 8s17-6 4-8"],
["☀","w:M18 18l24-7 3 8-14 7a13.500 13.500 0 1 1-13-8z|t:(18,31,6|y:M20 5l2 6M29 3v6M11 8l4 5"],
["📆",CAL+"|t:M13 25h3M22.500 25h3M32 25h3M13 31h3M22.500 31h3M32 31h3|o:M13 37h3M22.500 37h3"],
["📝","w:M38 20V10l-6-6H10a4 4 0 0 0-4 4v32a4 4 0 0 0 4 4h24a4 4 0 0 0 4-4v-3M13 14h13M13 22h11M13 30h8|o:M26 35l1-7 14-14 5 5-14 14z"],
["💬","w:M19 5c9 0 15 5 15 13s-6 13-15 13h-4l-7 5 1-8c-4-3-5-6-5-10C4 10 10 5 19 5z|t:M15 15a4 4 0 1 1 5 4l-1 2M19 26v.1|o:M38 18c9 5 8 15 3 18l1 7-7-4c-6 1-11-1-13-4"],
["📊","w:M6 5v38h38|T:M12 20h8v19h-8z|o:M25 8v31|G:M30 12h8v27h-8z"],
["🔍",CRONO],
["📈","o:M4 28l13-12 8 7L42 6M32 5h11v11|w:M9 43v-9M18 43V27M27 43V31M36 43V20"],
["📋","w:M32 4H12a4 4 0 0 0-4 4v32a4 4 0 0 0 4 4h24a4 4 0 0 0 4-4V12zM32 4v8h8|t:M14 26l7-6 5 4 8-7|o:M16 38v-4M24 38v-7M32 38V28"],
["🧭","w:(21,22,16|w:M33 34l9 9|o:M8 28l8-8 6 5L42 6M33 5h10v10"],
["🧑‍🏫","w:M27 43H9a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v12M5 18h38M14 4v8M34 4v8M13 29l5 5 8-9|o:(37,37,8|o:M37 32.500V37l3 2"],
["📓","w:M12 4h26a3 3 0 0 1 3 3v34a3 3 0 0 1-3 3H12zM18 4v40M8 11h6M8 20h6M8 29h6M8 38h6|t:M24 12h11v8H24z"],
["⚡","y:M28 4L10 27h11l-3 17 20-25H26z"],
["📏","t:M6 16h23v8H6a4 4 0 0 1 0-8z|w:M33 9v22M8 37v4M17 37v4M26 37v4M35 37v4M43 37v4|O:M37 16h5a4 4 0 0 1 0 8h-5z"],
["🧠","w:M24 8a6 6 0 0 0-11 2 7 7 0 0 0-6 9 8 8 0 0 0 0 11 7 7 0 0 0 7 9 6 6 0 0 0 10 2zM24 8a6 6 0 0 1 11 2 7 7 0 0 1 6 9 8 8 0 0 1 0 11 7 7 0 0 1-7 9 6 6 0 0 1-10 2M14 18q5 0 5 5M12 29q5-2 7 3M34 18q-5 0-5 5M36 29q-5-2-7 3"],
["🍌","w:M7 5v10a5.500 5.500 0 0 0 11 0V5M12.500 5v38M30 5h8v5l4 6v24a3 3 0 0 1-3 3H29a3 3 0 0 1-3-3V16l4-6z|T:M27.500 22h13v12h-13z"],
["🧪","t:M7 34L29 5l7 5-22 29M24 12l3 2M19 19l3 2M14 26l3 2|o:M16 33h28v10H12M24 33v4M30 33v4M36 33v4|w:(10,38,4.5"],
["📱","w:M9 8h30a2 2 0 0 1 2 2v24H7V10a2 2 0 0 1 2-2zM3 34h42v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM7 15h34"],
["💻","w:M6 6h36a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM20 34l-1 8M28 34l1 8M14 43h20"],
["🤖","o+:"+SOL],
["✈","w@45:M24 2c3 0 4 3 4 7v8l16 10v5l-16-5v9l5 4v4l-9-3-9 3v-4l5-4v-9L4 32v-5l16-10V9c0-4 1-7 4-7z"],
["🏝","w:(11,32,8|w:(37,32,8|w:M11 32l7-14h14l5 14M18 18l6 14H11M24 32l8-14M15 13h6M32 18l-2-6h6|o:M8 44L42 4"],
["🧳","w:M4 9h40M7 3v12M41 3v12M12 1v16M36 1v16M14 9l4 13h12l4-13M18 22l2 11-4 12M30 22l-2 11 4 12M20 33h8|w:(24,14,4"],
["🏨",PESA+"|o:M8 44L42 4"],
["🏖","t:M16 18C12 10 6 10 3 14M16 18c2-10 10-10 13-6M16 18C10 16 5 20 5 25M16 18c6-2 10 2 10 7M16 18C16 10 12 5 8 4|w:M16 18q3 10 0 20M4 43q20-9 40 0|o:M26 27a10 10 0 0 1 19 5zM35 30l-3 9"],
["⛷","w:(33,8,4|w:M28 15l-10 5 11 8-6 9M28 15l5 7h7|t:M5 28l33 16q4 1 6-2M4 13l14 7"],
["🏥","w:M16 44V5h16v39M16 18H5v26M32 18h11v26M3 44h42|t:M21 44V33h6v11M9 26h3M9 34h3M36 26h3M36 34h3|O:M24 9l1.900 4 4.400.6-3.200 3 .8 4.400-3.900-2.100-3.900 2.100.8-4.400-3.200-3 4.400-.6z"],
["🧣","w:(26,6.5,4|w:M25 15l-3 13M25 15l-9 5-2 8M25 15l5 8 6 2M22 28l-7 15M22 28l8 6 2 9"],
["👑","y:M9 41h30l4-23-10 7-9-15-9 15-10-7zM18 37v-9h3a2 2 0 0 1 0 5h-3M26 37v-9h3a2 2 0 0 1 0 5h-3l5 4|y:(4,14,2|y:(44,14,2|y:(24,6,2"],
["🍩","t:M2 25h9l4-8 6 22 7-32 5 24 3-6h10"],
["☕","w:M4 37a20 20 0 0 1 40 0M24 37l9-13|t+:M10 36a14 14 0 0 1 3-8|o+:M17 24a14 14 0 0 1 9-1|W:(24,37,3"],
["🛠","w:M13 44C7 37 4 33 4 28a9 9 0 0 1 18 0c0 5-3 9-9 16z|w:(13,28,3|t:M19 44h17a6 6 0 0 0 0-12h-5a5 5 0 0 1 0-9|o:M37 22c-5-6-8-9-8-13a8 8 0 0 1 16 0c0 4-3 7-8 13z|O:(37,9,2.5"]
];
const M=Object.fromEntries(IC);
Object.assign(M,{"🏆":M["👑"],"🗓":M["📆"],"📅":M["📆"],"📥":M["📋"],"🔬":M["🧭"],"👤":M["🙂"],"👋":"","🟢":"~g:(24,24,20|G:(24,24,13","⚪":"~w:(24,24,20|W:(24,24,13"});
const pinta=t=>t.split("|").map(x=>{ const [,h,c,f,g,d]=x.match(/^(~?)([a-zA-Z])(\+?)(@\d+)?:(.*)$/);
  const k=c.toLowerCase(), cl=`i${k}${h||c!==k?" f":""}${h?" h":""}${f?" g":""}`, tr=g?` transform="rotate(${g.slice(1)} 24 24)"`:"";
  if(d[0]==="("){ const [a,b,r]=d.slice(1).split(","); return `<circle class="${cl}" cx="${a}" cy="${b}" r="${r}"/>`; }
  return `<path class="${cl}" d="${d}"${tr}/>`; }).join("");
const svg=e=>M[e]?`<svg class="ic" viewBox="0 0 48 48" aria-hidden="true">${pinta(M[e])}</svg>`:"";
const RE=new RegExp("("+Object.keys(M).sort((a,b)=>b.length-a.length).join("|")+")\uFE0F?","g");
function cambia(n){
  const p=n.parentElement, t=n.nodeValue; if(!p||!t||t.search(RE)<0||p.closest("svg,textarea,script,style")) return;
  if(p.closest("option")){ n.nodeValue=t.replace(RE,"").trim(); return; }
  const f=document.createDocumentFragment(), tpl=document.createElement("template"); let u=0;
  for(const m of t.matchAll(RE)){ if(m.index>u) f.append(t.slice(u,m.index)); tpl.innerHTML=svg(m[1]); f.append(tpl.content.cloneNode(true)); u=m.index+m[0].length; }
  if(u<t.length) f.append(t.slice(u)); n.replaceWith(f);
}
function recorre(r){ if(r.nodeType===3) return cambia(r); if(r.nodeType!==1||r.closest("svg")) return;
  const w=document.createTreeWalker(r,4), l=[]; while(w.nextNode()) l.push(w.currentNode); l.forEach(cambia); }
const css=document.createElement("style");
css.textContent=`.ic{width:1.45em;height:1.45em;display:inline-block;vertical-align:-.36em;fill:none;stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round;overflow:visible;flex:none}
.iw{stroke:#c5d6e0}.it{stroke:#5cc0cf}.io{stroke:#f4734a}.iy{stroke:#f5ae3d}.ig{stroke:#2fd3a0}.ir{stroke:#ff5a4a}
.ic .f{stroke:none}.iw.f{fill:#c5d6e0}.it.f{fill:#5cc0cf}.io.f{fill:#f4734a}.iy.f{fill:#f5ae3d}.ig.f{fill:#3fca6b}.ir.f{fill:#ff5a4a}
.ic .h{opacity:.28}.ic .g{stroke-width:4.500}
.btn:not(.ghost) .ic *{stroke:currentColor}.btn:not(.ghost) .ic .f{fill:currentColor;stroke:none}`;
document.head.append(css);
new MutationObserver(l=>l.forEach(m=>m.type==="characterData"?cambia(m.target):m.addedNodes.forEach(n=>n.isConnected&&recorre(n)))).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
if(document.body) recorre(document.body);
window.ICONOS={lista:IC.map(x=>x[0]),svg};
})();
