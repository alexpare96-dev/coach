/* ---- Modelo 3D de movilidad ----
   Un solo cuerpo (hombre.bin, hecho con modelo3d/cuerpo.c) que hace todos los ejercicios de posturas3d.js.
   M3.monta(caja,id,{lado}) lo pone en marcha · M3.pausa(b) · M3.quita() · M3.foto(id,lado,ancho,alto) → imagen fija. Sin librerías ni internet. */
const M3=(()=>{
"use strict";
/* ---- vectores, matrices 3×3 por filas y cuaterniones ---- */
const G2R=Math.PI/180, add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cru=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], lar=a=>Math.hypot(a[0],a[1],a[2]), nor=a=>{ const l=lar(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }, mix=(a,b,t)=>a+(b-a)*t, lim=(x,a,b)=>Math.max(a,Math.min(b,x));
const mv=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const mm=(a,b)=>{ const r=[]; for(let i=0;i<3;i++)for(let j=0;j<3;j++) r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]); return r; };
const tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]], cols=(a,b,c)=>[a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2]], ID=[1,0,0,0,1,0,0,0,1];
const rx=g=>{ const c=Math.cos(g*G2R),s=Math.sin(g*G2R); return [1,0,0,0,c,-s,0,s,c]; }, ry=g=>{ const c=Math.cos(g*G2R),s=Math.sin(g*G2R); return [c,0,s,0,1,0,-s,0,c]; }, rz=g=>{ const c=Math.cos(g*G2R),s=Math.sin(g*G2R); return [c,-s,0,s,c,0,0,0,1]; };
const eje=(u,g)=>{ const c=Math.cos(g),s=Math.sin(g),k=1-c,[x,y,z]=u; return [c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]; };
const medio=(a,b)=>{ // giro a medio camino entre dos matrices: evita que la articulación se aplaste
  const d=mm(b,tr(a)), t=lim((d[0]+d[4]+d[8]-1)/2,-1,1), g=Math.acos(t); if(g<1e-4) return a; let u=[d[7]-d[5],d[2]-d[6],d[3]-d[1]]; if(lar(u)<1e-5) return a; return mm(eje(nor(u),g/2),a); };
const marco=(d,p)=>{ d=nor(d); let q=sub(p,mul(d,dot(p,d))); if(lar(q)<1e-4) q=Math.abs(d[1])<.9?[0,1,0]:[1,0,0]; q=nor(sub(q,mul(d,dot(q,d)))); return cols(d,q,cru(d,q)); };
/* ---- esqueleto en reposo (x>0 = izquierda del hombre, z = delante) ---- */
const Q=Math.SQRT1_2, HO=[.182,1.455,-.012], AL=t=>[HO[0]+Q*t,HO[1]-Q*t,HO[2]], N={PEL:0,SP1:1,SP2:2,CHE:3,NEC:4,HEA:5,CL:6,SH:7,UA:8,EL:9,FA:10,HA:11,FI:12,HI:13,TH:14,KN:15,SN:16,FO:17,TO:18}, NB=32, DER=13;
const J=[[0,.975,0],[0,1.07,-.02],[0,1.195,-.025],[0,1.32,-.025],[0,1.53,-.025],[0,1.625,-.01],[.04,1.47,-.01],HO,HO,AL(.30),AL(.30),AL(.56),AL(.65),[.092,.915,0],[.092,.915,0],[.098,.50,.002],[.098,.50,.002],[.103,.085,-.02],[.11,.02,.115]];
for(let k=6;k<19;k++) J.push([-J[k][0],J[k][1],J[k][2]]);
const L1=.30,L2=.26,P1=lar(sub(J[16],J[14])),P2=lar(sub(J[17],J[16]));
/* ---- postura: valores por defecto (de pie) y simetría ----
   p,r pelvis (posición; giro: delante, izquierda, ladeo) · lu,to lumbar y torácica · n cuello · f tobillo, k hacia dónde va la rodilla, t punta, u empeine, a tobillo libre, d dedos
   h muñeca, e hacia dónde va el codo, q dedos, m palma, c dedos cerrados. Sin letra final = los dos lados; con L o R = uno. Una 4ª cifra = hueso al que va pegado */
const DEF={p:[0,.975,0],r:[0,0,0],lu:[0,0,0],to:[0,0,0],n:[0,0,0],f:[.10,.085,-.02],k:[.08,0,1],t:[.12,0,1],u:[0,1,0],a:null,d:0,h:[.27,.91,.04],e:[.35,0,-1],q:[.05,-1,.12],m:[-1,0,.1],c:18};
const espejo=(k,v)=>Array.isArray(v)?[-v[0],...v.slice(1).map((x,i)=>i===2&&x>5?x+DER:x)]:v;
function P(o){ const r={}; for(const k in DEF){ if("p r lu to n".split(" ").includes(k)){ r[k]=k==="r"?[...(o[k]||DEF[k]),0].slice(0,4):o[k]||DEF[k]; continue; } const b=k in o?o[k]:DEF[k]; r[k+"L"]=k+"L" in o?o[k+"L"]:b; r[k+"R"]=k+"R" in o?o[k+"R"]:espejo(k,b); } 
  for(const s of ["L","R"]) if(r["a"+s]!=null&&!(("t"+s) in o)) r["t"+s]=null; return r; }
const mezcla=(a,b,t)=>{ const r={}; if(t>0&&t<1) for(const s of ["L","R"]){ const x=a["h"+s],y=b["h"+s]; if(x[3]!==y[3]||x[3]===3) (r._||(r._={}))[s]={a,b,t}; } for(const k in a){ if(k==="_") continue; const x=a[k],y=b[k]; r[k]=x==null||y==null?(t<.5?x:y):Array.isArray(x)?x.map((v,i)=>i===3&&k!=="r"?v:mix(v,y[i],t)):mix(x,y,t); } return r; };
/* ---- topes del cuerpo: ningún tobillo ni muñeca puede pasar de aquí, diga lo que diga la postura ---- */
function topeTobillo(gs,gf,sx){ const R=mm(tr(gs),gf), z=mv(R,[0,0,1]), y=mv(R,[0,1,0]), g=180/Math.PI;   // punta y empeine vistos desde la espinilla
  const fl=lim(Math.atan2(z[1],z[2])*g,-62,38), gi=lim(Math.asin(lim(z[0],-1,1))*g*sx,-25,30), z1=nor([Math.sin(gi*sx/g),Math.cos(gi/g)*Math.sin(fl/g),Math.cos(gi/g)*Math.cos(fl/g)]);
  const y0=nor(sub([0,1,0],mul(z1,z1[1]))), x0=cru(y0,z1), la=lim(Math.atan2(dot(y,x0),dot(y,y0))*g*sx,-24,20)*sx/g, y1=add(mul(y0,Math.cos(la)),mul(x0,Math.sin(la)));
  return mm(gs,cols(cru(y1,z1),y1,z1)); }
function topeMuneca(ga,gh,dr){ const a=mv(ga,dr), b=mv(gh,dr), an=Math.acos(lim(dot(a,b),-1,1)), mx=78*G2R; if(an<=mx) return gh; return mm(eje(nor(cru(b,a)),an-mx),gh); }
/* ---- de la postura a los huesos ---- */
function huesos(o){
  const PC=[]; const g=Array(NB).fill(ID), w=J.map(x=>x), pon=(k,par,m)=>{ g[k]=m; w[k]=add(w[par],mv(g[par],sub(J[k],J[par]))); };
  const col=(v,f)=>mm(mm(ry(v[2]*f),rz(-v[1]*f)),rx(v[0]*f)), glo=(v,b)=>v.length>3?add(w[v[3]],mv(g[v[3]],sub(v,J[v[3]]))):v;
  w[0]=o.p; g[0]=mm(mm(mm(ry(o.r[1]),rx(o.r[0])),rz(-o.r[2])),ry(o.r[3]||0));
  pon(1,0,mm(g[0],col(o.lu,.5))); pon(2,1,mm(g[1],mm(col(o.lu,.5),col(o.to,.25)))); pon(3,2,mm(g[2],col(o.to,.75))); pon(4,3,mm(g[3],col(o.n,.5))); pon(5,4,mm(g[4],col(o.n,.5)));
  const dos=(A,B,l1,l2,pol)=>{ let d=sub(B,A), L=lar(d), D=lim(L,Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos(30*G2R)),(l1+l2)*.9995); d=nor(d); let q=sub(pol,mul(d,dot(pol,d))); q=lar(q)<1e-4?[0,0,1]:nor(q); const x=(l1*l1-l2*l2+D*D)/(2*D), y=Math.sqrt(Math.max(0,l1*l1-x*x)); return [add(A,add(mul(d,x),mul(q,y))),add(A,mul(d,D)),q]; };
  // piernas primero (la mano puede ir pegada a ellas)
  for(const s of [0,1]){ const S=s?"R":"L", b=s*DER, sx=s?-1:1, T=N.TH+b, F=glo(o["f"+S]); w[T]=add(w[0],mv(g[0],sub(J[T],J[0])));
    const [K,Fo,q]=dos(w[T],F,P1,P2,o["f"+S].length>3?mv(g[o["f"+S][3]],o["k"+S]):o["k"+S]), d1=sub(K,w[T]), d2=sub(Fo,K), bis=nor(sub(nor(d1),nor(d2))), pol=lar(sub(nor(d1),nor(d2)))>.05?bis:q, ax=nor(cru(nor(sub(Fo,w[T])),q));
    const f0=d=>marco(d,[1,0,0]), f1=d=>marco(d,mul(ax,-1)); g[T]=mm(f1(d1),tr(f0(sub(J[N.SN+b],J[T])))); g[N.SN+b]=mm(f1(d2),tr(f0(sub(J[N.FO+b],J[N.SN+b])))); void pol; void sx;
    w[N.SN+b]=w[N.KN+b]=K; w[N.FO+b]=Fo; w[N.HI+b]=w[T]; g[N.HI+b]=medio(g[0],g[T]); g[N.KN+b]=medio(g[T],g[N.SN+b]);
    const t=o["t"+S]; g[N.FO+b]=t?mm(cols(...(()=>{ const z=nor(t), y0=o["u"+S], y=nor(sub(y0,mul(z,dot(y0,z)))); return [cru(y,z),y,z]; })()),ry(0)):mm(g[N.SN+b],rx(o["a"+S]||0)); g[N.FO+b]=topeTobillo(g[N.SN+b],g[N.FO+b],sx);
    pon(N.TO+b,N.FO+b,mm(g[N.FO+b],rx(-o["d"+S]))); }
  for(const s of [0,1]){ const S=s?"R":"L", b=s*DER, sx=s?-1:1, C=N.CL+b, U=N.UA+b, giro=(p,k)=>{ const v=p[k+S]; return v&&p["h"+S].length>3?mv(g[p["h"+S][3]],v):v; };
    let H, eo, qo, mo; const X=o._&&o._[S];
    if(X){ const c=add(w[3],mv(g[3],sub(J[U],J[3]))), A=sub(glo(X.a["h"+S]),c), B=sub(glo(X.b["h"+S]),c), an=Math.acos(lim(dot(nor(A),nor(B)),-1,1)), se=Math.sin(an), t=X.t, d=se<1e-3?nor(A):add(mul(nor(A),Math.sin((1-t)*an)/se),mul(nor(B),Math.sin(t*an)/se));
      H=add(c,mul(nor(d),mix(lar(A),lar(B),t))); const z=k=>{ const x=giro(X.a,k), y=giro(X.b,k); return x&&y?add(mul(nor(x),1-t),mul(nor(y),t)):x||y; }; eo=z("e"); qo=z("q"); mo=z("m"); }
    else { H=glo(o["h"+S]); eo=giro(o,"e"); qo=giro(o,"q"); mo=giro(o,"m"); }
    w[C]=add(w[3],mv(g[3],sub(J[C],J[3]))); const loc=mv(tr(g[3]),nor(sub(H,add(w[3],mv(g[3],sub(J[U],J[3])))))), sube=lim((loc[1]+.25)*24,-4,30), del=lim(loc[2]*16-loc[0]*sx*-0-(loc[0]*sx<0?loc[0]*sx*14:0),-14,24);
    g[C]=mm(g[3],mm(ry(-sx*del),rz(sx*sube))); w[U]=w[N.SH+b]=add(w[C],mv(g[C],sub(J[U],J[C])));
    const [K,Hd,q]=dos(w[U],H,L1,L2,eo), d1=sub(K,w[U]), d2=sub(Hd,K), ax=(PC[s]=q,nor(cru(nor(sub(Hd,w[U])),q))), dr=nor(sub(J[N.FA+b],J[U])), a0=nor(cru(dr,[0,0,-1]));
    g[U]=mm(marco(d1,ax),tr(marco(dr,a0))); let ga=mm(marco(d2,ax),tr(marco(dr,a0)));
    const hq=qo, gh=hq?topeMuneca(ga,mm(marco(hq,mo),tr(marco(dr,[-Q*sx,-Q,0]))),dr):ga;
    const D=mm(tr(ga),gh), u=dr, tw=2*Math.atan2(dot([D[7]-D[5],D[2]-D[6],D[3]-D[1]],u),1+D[0]+D[4]+D[8]); if(hq) ga=mm(ga,eje(u,tw*.6));
    g[N.FA+b]=ga; w[N.FA+b]=w[N.EL+b]=K; g[N.EL+b]=medio(g[U],ga); g[N.SH+b]=medio(g[C],g[U]); w[N.HA+b]=Hd; g[N.HA+b]=gh;
    pon(N.FI+b,N.HA+b,mm(gh,eje([sx*0,0,sx*-1].map((x,i)=>i===2?-sx:0),o["c"+S]*G2R*1))); }
  return {g,w,pc:PC,ho:["L","R"].map(S=>{ const h=o["h"+S], X=o._&&o._[S]; return h.length>3&&h[3]!==3&&!X?[h[3],...sub(h,J[h[3]])]:null; }),l:["L","R"].map(S=>{ const z=p=>p["h"+S][3]===3?1:0, X=o._&&o._[S]; return X?mix(z(X.a),z(X.b),X.t):z(o); })};
}
/* ---- músculos que se iluminan: óvalos sobre el cuerpo en reposo (centro, radios); * = en los dos lados ---- */
const MUS={ flexor:[[.09,.93,.09],[.06,.13,.07]], cuad:[[.105,.72,.07],[.075,.19,.06]], isquio:[[.098,.70,-.07],[.07,.19,.055]], gluteo:[[.085,.93,-.12],[.09,.10,.08]], aductor:[[.03,.79,.0],[.045,.13,.08]], gemelo:[[.10,.38,-.065],[.055,.11,.05]], soleo:[[.10,.25,-.045],[.045,.12,.045]],
  tobillo:[[.103,.09,.03],[.05,.05,.05]], planta:[[.108,.0,.04],[.05,.02,.13]], lateral:[[.175,.72,.0],[.05,.20,.08]], trapecio:[[.085,1.50,.0],[.07,.05,.05]], lumbar:[[.045,1.07,-.11],[.08,.11,.06]], espalda:[[.05,1.34,-.13],[.10,.15,.06]], dorsal:[[.165,1.27,-.05],[.06,.15,.09]], pecho:[[.09,1.39,.11],[.09,.08,.05]], hombro:[[.21,1.45,-.01],[.075,.08,.08]], abdomen:[[.04,1.13,.10],[.09,.15,.05]], costado:[[.14,1.17,.02],[.05,.15,.09]], cadera:[[.15,.93,-.02],[.06,.08,.08]] };
/* ---- WebGL ---- */
const VS=`#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec4 bi; layout(location=4) in vec4 bw;
uniform vec4 B[96]; uniform mat4 VP; uniform mat4 LP; uniform mat4 M; uniform float mx,cuerpo; out vec3 W,Nn,R; out vec4 C; out vec3 S;
void main(){ vec3 w,k; vec4 q=vec4(p,1.); if(cuerpo>.5){ w=vec3(0.);k=vec3(0.); for(int i=0;i<4;i++){ int b=int(bi[i]+.5)*3; w+=bw[i]*vec3(dot(B[b],q),dot(B[b+1],q),dot(B[b+2],q)); k+=bw[i]*vec3(dot(B[b].xyz,n),dot(B[b+1].xyz,n),dot(B[b+2].xyz,n)); } } else { w=(M*q).xyz; k=mat3(M)*n; }
 w.x*=mx; k.x*=mx; W=w; Nn=k; R=cuerpo>.5?p/16000.:p; C=c; vec4 s=LP*vec4(w,1.); S=s.xyz*.5+.5; gl_Position=VP*vec4(w,1.); }`;
const FS=`#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 W,Nn,R; in vec4 C; in vec3 S; out vec4 o;
uniform sampler2DShadow sh; uniform vec3 ojo,luz,piel,cam,pan,pelo,luzM,col,fondo; uniform float cuerpo,puls,alfa,suelo; uniform vec3 hc[8],hr[8]; uniform int nh;
float som(){ if(S.x<0.||S.x>1.||S.y<0.||S.y>1.) return 1.; float s=0.; for(int i=0;i<16;i++){ float a=float(i)*2.4, r=sqrt((float(i)+.5)/16.)*(suelo>.5?.011:.0045); s+=texture(sh,vec3(S.xy+r*vec2(cos(a),sin(a)),S.z-.0022)); } return s/16.; }
float bor(float d){ float w=fwidth(d)+1e-4; return smoothstep(-w,w,d); }
void main(){ vec3 n=normalize(Nn), v=normalize(ojo-W), l=normalize(luz); float s=som();
 if(suelo>.5){ float r=length(W.xz-col.xy)/col.z; float a=(1.-smoothstep(.35,1.,r)); o=vec4(mix(vec3(0.),vec3(.62,.70,.80),.0+s*.5)*a, 1.)*0.; float k=a*(.16*s); float d=(1.-s)*.62*a; o=vec4(vec3(.60,.68,.78)*k,k+d); return; }
 vec3 b=col; float br=.12, ao=1.;
 if(cuerpo>.5){ ao=mix(.45,1.,C.w); vec3 m=vec3(abs(R.x),R.yz); b=piel;
   float barba=smoothstep(1.668,1.640,R.y-m.x*.35+max(0.,.045-R.z)*.4)*smoothstep(1.590,1.606,R.y)*smoothstep(-.015,.03,R.z)*step(R.x*R.x,.0064); float boca=length((vec2(R.x,R.y)-vec2(0.,1.637))/vec2(.0195,.0062)); b=mix(b,mix(b,pelo,.30),barba*smoothstep(.95,1.25,boca)*step(-.01,R.z));
   if(R.z>.06&&R.y>1.6){ b=mix(b,vec3(.62,.34,.29),(1.-smoothstep(.7,1.1,boca))*.45); vec2 e=(m.xy-vec2(.031,1.6915))/vec2(.0118,.0056); float oj=1.-smoothstep(.85,1.1,length(e)); b=mix(b,vec3(.86),oj); float ir=length(m.xy-vec2(.0305,1.6918)); b=mix(b,vec3(.17,.12,.09),(1.-smoothstep(.0048,.0060,ir))*oj); b=mix(b,pelo,smoothstep(.0022,.0,abs(m.y-1.6982+ (m.x-.031)*(m.x-.031)*18.))*step(.017,m.x)*step(m.x,.046)*.8);
     float ce=abs(m.y-(1.7135-(m.x-.033)*(m.x-.033)*14.)); b=mix(b,pelo,smoothstep(.0052,.0028,ce)*smoothstep(.010,.014,m.x)*smoothstep(.053,.047,m.x)*.92); }
   float t=0.; for(int i=0;i<8;i++){ if(i>=nh) break; vec3 q=(R-hc[i])/hr[i]; t=max(t,1.-smoothstep(.55,1.25,length(q))); }
   float fp=bor(C.y), fc=bor(C.x), fh=bor(C.z); b=mix(b,cam,fc); b=mix(b,pan,fp*(1.-fc*step(.985,R.y))); b=mix(b,pelo,fh); br=mix(br,.04,max(fc,fp)); br=mix(br,.10,fh);
   float br2=smoothstep(.0,.35,abs(C.y))*0.; ao*=1.-.25*(1.-smoothstep(0.,.10,abs(C.x)))*step(.0,-C.x)*step(abs(C.x),.12)-br2;
   b=mix(b,luzM,t*(.80+.16*puls)); }
 float d=dot(n,l), w=max(0.,(d+.25)/1.25); float cie=.5+.5*n.y; vec3 amb=mix(vec3(.30,.27,.27),vec3(.52,.58,.68),cie)*ao; float ss=mix(.0,1.,s);
 vec3 c=b*(amb*.78+vec3(1.08,1.02,.94)*w*mix(.18,1.,ss)*mix(.75,1.,ao)); vec3 h=normalize(l+v); c+=br*pow(max(0.,dot(n,h)),28.)*ss*ao; float f=pow(1.-max(0.,dot(n,v)),3.2); c+=vec3(.42,.55,.72)*f*.42*(.35+.65*cie)*ao; c+=b*vec3(.55,.30,.22)*cuerpo*pow(max(0.,1.-abs(d)),4.)*.10;
 c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.85)*.6); o=vec4(pow(c,vec3(.92))*alfa,alfa); }`;
const FD=`#version 300 es
precision mediump float; void main(){}`;
let gl=null, cv=null, ca=null, U={}, prog, progD, uD={}, vao, nIdx, formas={}, fbo, dep, cargando=null, act=null, raf=0;
const TS=1024, u8=(h)=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255].map(x=>Math.pow(x,1.15));
const EST={piel:"#d9a07c",cam:"#c3ccd6",pan:"#2b3646",pelo:"#2a1d16",luzM:"#ff6a3d",flecha:"#ff7a4d",esterilla:"#274a55",madera:"#8a6a4c",metal:"#9aa7b5",goma:"#3dd6c6",rodillo:"#4a5666",pared:"#2c3440"};
function prepara(){ return cargando||(cargando=fetch("hombre.bin?v=1").then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(b=>{ inicia(b); }).catch(e=>{ cargando=null; throw e; })); }
function comp(vs,fs){ const p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){ const x=gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p,x); } gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
function inicia(buf){
  cv=document.createElement("canvas"); ca=document.createElement("canvas"); cv.className="m3d"; ca.className="m3d fl"; gl=cv.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:"low-power"}); if(!gl) throw new Error("sin WebGL2");
  cv.addEventListener("webglcontextlost",e=>{ e.preventDefault(); const a=act; quita(); cargando=null; if(a&&document.body.contains(a.caja)) setTimeout(()=>monta(a.caja,a.id,{lado:a.lado}),300); });
  prog=comp(VS,FS); progD=comp(VS,FD); const un=(p,o)=>{ const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){ const x=gl.getActiveUniform(p,i).name.replace("[0]",""); o[x]=gl.getUniformLocation(p,x); } }; un(prog,U); un(progD,uD);
  const h=new Int32Array(buf,0,3), nv=h[1]; nIdx=h[2]*3; vao=gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(buf,12,nv*22),gl.STATIC_DRAW);
  const at=(i,n,t,no,of)=>{ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,n,t,no,22,of); }; at(0,3,gl.SHORT,false,0); at(1,3,gl.BYTE,true,6); at(2,4,gl.BYTE,true,9); at(3,4,gl.UNSIGNED_BYTE,false,14); at(4,4,gl.UNSIGNED_BYTE,true,18);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(buf.slice(12+nv*22)),gl.STATIC_DRAW);
  const forma=(p,n,i)=>{ const a=gl.createVertexArray(); gl.bindVertexArray(a); [[0,p],[1,n]].forEach(([k,d])=>{ gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,3,gl.FLOAT,false,0,0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(i),gl.STATIC_DRAW); return {a,n:i.length}; };
  { const p=[],n=[],i=[]; for(let e=0;e<3;e++)for(const s of [-1,1]){ const u=(e+1)%3,w=(e+2)%3,b=p.length/3; for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const q=[0,0,0]; q[e]=s;q[u]=x;q[w]=y; p.push(...q); const m=[0,0,0]; m[e]=s; n.push(...m); } i.push(b,b+1,b+2,b,b+2,b+3); } formas.caja=forma(p,n,i); }
  { const p=[],n=[],i=[],K=32; for(let k=0;k<=K;k++){ const a=k/K*2*Math.PI,x=Math.cos(a),z=Math.sin(a); p.push(x,0,z,x,1,z); n.push(x,0,z,x,0,z); if(k<K) i.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2); } for(const y of [0,1]){ const c=p.length/3; p.push(0,y,0); n.push(0,y*2-1,0); for(let k=0;k<=K;k++){ const a=k/K*2*Math.PI; p.push(Math.cos(a),y,Math.sin(a)); n.push(0,y*2-1,0); if(k<K) i.push(c,c+k+1,c+k+2); } } formas.cil=forma(p,n,i); }
  { const p=[],i=[],K=24,H=14; for(let a=0;a<=H;a++)for(let b=0;b<=K;b++){ const f=a/H*Math.PI,g=b/K*2*Math.PI; p.push(Math.sin(f)*Math.cos(g),Math.cos(f),Math.sin(f)*Math.sin(g)); if(a<H&&b<K){ const q=a*(K+1)+b; i.push(q,q+1,q+K+1,q+1,q+K+2,q+K+1); } } formas.bola=forma(p,p,i); }
  dep=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,dep); gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,TS,TS,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null); [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]].forEach(([k,v])=>gl.texParameteri(gl.TEXTURE_2D,k,v));
  fbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dep,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
/* ---- cámara: matrices 4×4 por columnas ---- */
const m4=(a,b)=>{ const r=new Float32Array(16); for(let i=0;i<4;i++)for(let j=0;j<4;j++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+j]*b[i*4+k]; r[i*4+j]=s; } return r; };
const vista=(e,c)=>{ const z=nor(sub(e,c)), x=nor(cru([0,1,0],z)), y=cru(z,x); return {m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]),x,y,z}; };
const FOV=22*G2R;
function encuadre(X,asp,az,el){ // ajusta la distancia para que quepa todo el movimiento
  const d=[Math.sin(az*G2R)*Math.cos(el*G2R),Math.sin(el*G2R),Math.cos(az*G2R)*Math.cos(el*G2R)], V=vista(d,[0,0,0]), pts=X.pts, t=Math.tan(FOV/2); let D=3, c=[0,.5,0];
  for(let it=0;it<8;it++){ let x0=9,x1=-9,y0=9,y1=-9; const e=add(c,mul(d,D)); pts.forEach(([p,r])=>{ const q=sub(p,e), z=-dot(q,V.z), x=dot(q,V.x)/z, y=dot(q,V.y)/z, k=r/z; x0=Math.min(x0,x-k);x1=Math.max(x1,x+k);y0=Math.min(y0,y-k);y1=Math.max(y1,y+k); });
    c=add(c,add(mul(V.x,(x0+x1)/2*D),mul(V.y,(y0+y1)/2*D))); D*=Math.max((y1-y0)/2/(t*.93),(x1-x0)/2/(t*asp*.93))*.8+.2; }
  return {e:add(c,mul(d,D)),c,D}; }
/* ---- ejercicio: fotogramas [postura, s moviéndose, s quieto] o función del tiempo ---- */
function escena(id){ const E=POS3[id]; if(!E) return null; if(E._) return E._; const X=E._={E};
  if(E.f){ X.dur=E.dur; X.en=t=>({o:P(E.f(t/E.dur)),k:0,u:t/E.dur}); }
  else { const K=E.k.map(x=>({o:P(x[0]),m:x[1],q:x[2]})); X.K=K; X.dur=K.reduce((a,x)=>a+x.m+x.q,0); X.en=t=>{ for(let i=0;i<K.length;i++){ const a=K[i], b=K[(i+1)%K.length]; if(t<a.q) return {o:a.o,k:i,u:0}; t-=a.q; if(t<a.m){ const s=t/a.m; const e=a.q&&b.q?s*s*(3-2*s):a.q?s*s:b.q?1-(1-s)*(1-s):s; return {o:mezcla(a.o,b.o,e),k:i,u:s}; } t-=a.m; } return {o:K[0].o,k:0,u:0}; }; }
  X.pts=[]; for(let i=0;i<12;i++){ const h=huesos(X.en(X.dur*i/12*.999).o), r=[.12,.12,.12,.14,.07,.10]; h.w.forEach((p,k)=>{ if([1,2].includes(k)) return; X.pts.push([p,r[k]??(k%DER===N.FI%DER?.07:.06)]); }); X.pts.push([add(h.w[5],mv(h.g[5],[0,.13,0])),.06]); if(E.o&&i%4===0) objetos(E,h).forEach(q=>{ if(q.lejos) return; (q.t==="cil"?[[q.a,q.r],[q.b,q.r]]:q.t==="bola"?[[q.c,q.r]]:[[add(q.c,q.s),0],[sub(q.c,q.s),0]]).forEach(z=>X.pts.push(z)); }); }
  (E.fl||[]).forEach(f=>f.p.forEach(p=>X.pts.push([p,.05]))); return X; }
const objetos=(E,h)=>typeof E.o==="function"?E.o(h):E.o||[];
function matriz(q){ if(q.t==="cil"){ const d=sub(q.b,q.a), L=lar(d), y=nor(d), x=nor(cru(Math.abs(y[1])<.9?[0,1,0]:[1,0,0],y)), z=cru(x,y); return [x[0]*q.r,x[1]*q.r,x[2]*q.r,0,d[0],d[1],d[2],0,z[0]*q.r,z[1]*q.r,z[2]*q.r,0,...q.a,1]; }
  if(q.t==="bola") return [q.r,0,0,0,0,q.r,0,0,0,0,q.r,0,...q.c,1]; const g=q.g?ry(q.g):ID; return [g[0]*q.s[0],g[3]*q.s[0],g[6]*q.s[0],0,g[1]*q.s[1],g[4]*q.s[1],g[7]*q.s[1],0,g[2]*q.s[2],g[5]*q.s[2],g[8]*q.s[2],0,...q.c,1]; }
function pinta(id,t,lado,W,H,giro,limpio){
  const X=escena(id), E=X.E, z=X.en(((t%X.dur)+X.dur)%X.dur), h=huesos(z.o), mx=lado==="izq"?-1:1, asp=W/H, [az,el]=E.cam||[-90,8];
  const B=new Float32Array(NB*12); for(let k=0;k<NB;k++){ const g=h.g[k], q=sub(h.w[k],mv(g,J[k])); for(let f=0;f<3;f++) B.set([g[f*3]/16000,g[f*3+1]/16000,g[f*3+2]/16000,q[f]],(k*3+f)*4); }
  if(!X["c"+asp]) X["c"+asp]=encuadre(X,asp,az,el); const C0=X["c"+asp], c=[C0.c[0]*mx,C0.c[1],C0.c[2]], a2=(az*mx+giro[0])*G2R, e2=lim(el+giro[1],2,70)*G2R, D=C0.D, ojo=add(c,[Math.sin(a2)*Math.cos(e2)*D,Math.sin(e2)*D,Math.cos(a2)*Math.cos(e2)*D]);
  if(ojo[1]<.06) ojo[1]=.06; const V=vista(ojo,c), f=1/Math.tan(FOV/2), n=.5, fa=12, PR=new Float32Array([f/asp,0,0,0,0,f,0,0,0,0,-(fa+n)/(fa-n),-1,0,0,-2*fa*n/(fa-n),0]), VP=m4(PR,V.m);
  const luz=nor(add(add(mul(V.x,-.55),[0,1.25,0]),mul([V.z[0],0,V.z[2]],.95))), LV=vista(add(c,mul(luz,4)),c), s=1/1.5, LP=m4(new Float32Array([s,0,0,0,0,s,0,0,0,0,-2/7,0,0,0,-8/7,1]),LV.m), O=objetos(E,h);
  const cuerpo=u=>{ gl.uniform1f(u.cuerpo,1); gl.uniform4fv(u.B,B); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES,nIdx,gl.UNSIGNED_SHORT,0); };
  const cosas=(u,sombra)=>{ gl.uniform1f(u.cuerpo,0); O.forEach(q=>{ if(sombra&&q.lejos) return; gl.uniformMatrix4fv(u.M,false,matriz(q)); if(!sombra) gl.uniform3fv(U.col,u8(EST[q.col]||q.col||EST.metal)); const F=formas[q.t]; gl.bindVertexArray(F.a); gl.drawElements(gl.TRIANGLES,F.n,gl.UNSIGNED_SHORT,0); }); };
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER,fbo); gl.viewport(0,0,TS,TS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(progD); gl.uniformMatrix4fv(uD.VP,false,LP); gl.uniform1f(uD.mx,mx); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2,3); cuerpo(uD); cosas(uD,true); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null); if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; } gl.viewport(0,0,W,H); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.useProgram(prog);
  gl.uniformMatrix4fv(U.VP,false,VP); gl.uniformMatrix4fv(U.LP,false,LP); gl.uniform1f(U.mx,mx); gl.uniform3fv(U.ojo,ojo); gl.uniform3fv(U.luz,luz); ["piel","cam","pan","pelo","luzM"].forEach(k=>gl.uniform3fv(U[k],u8(EST[k]))); gl.uniform1f(U.alfa,1); gl.uniform1i(U.sh,0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,dep);
  const hl=[]; (E.mus||[]).forEach(m=>{ const [n,l]=m.split(":"), q=MUS[n]; if(l!=="L") hl.push([[-q[0][0],q[0][1],q[0][2]],q[1]]); if(l!=="R") hl.push(q); }); gl.uniform1i(U.nh,hl.length); if(hl.length){ gl.uniform3fv(U.hc,hl.flatMap(x=>x[0])); gl.uniform3fv(U.hr,hl.flatMap(x=>x[1])); } gl.uniform1f(U.puls,.5+.5*Math.sin(t*2.6)); gl.uniform1f(U.suelo,0);
  cuerpo(U); cosas(U,false);
  if(!E.sinSuelo){ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.suelo,1); gl.uniform1f(U.cuerpo,0); gl.uniform3f(U.col,c[0],c[2],1.55); gl.uniformMatrix4fv(U.M,false,[2.2,0,0,0,0,.002,0,0,0,0,2.2,0,c[0]*mx,-.003,c[2],1]); const F=formas.caja; gl.bindVertexArray(F.a); gl.depthMask(false); gl.drawElements(gl.TRIANGLES,F.n,gl.UNSIGNED_SHORT,0); gl.depthMask(true); gl.disable(gl.BLEND); }
  gl.bindVertexArray(null);
  // flechas: encima, con el mismo trazo en todos los ejercicios
  if(ca.width!==W||ca.height!==H){ ca.width=W; ca.height=H; } const x=ca.getContext("2d"); x.clearRect(0,0,W,H); const pr=p=>{ const q=[p[0]*mx,p[1],p[2],1], r=[0,0,0,0]; for(let i=0;i<4;i++)for(let j=0;j<4;j++) r[i]+=VP[j*4+i]*q[j]; return [(r[0]/r[3]*.5+.5)*W,(.5-r[1]/r[3]*.5)*H]; };
  if(!limpio||limpio==="foto") (E.fl||[]).forEach(fl=>{ const nk=X.K?X.K.length:1, kk=z.u>0?z.k:(z.k-1+nk)%nk; let al=fl.k==null||kk===fl.k?1:0; if(!al) return; flecha(x,fl.p.map(pr),Math.min(W,H)/100,al,fl.dos,t); });
}
function flecha(x,p,g,al,dos,t){ // curva suave por los puntos, punta redondeada
  const c=[]; const n=p.length; for(let i=0;i<n-1;i++){ const a=p[Math.max(0,i-1)],b=p[i],d=p[i+1],e=p[Math.min(n-1,i+2)]; for(let k=0;k<12;k++){ const s=k/12,s2=s*s,s3=s2*s; c.push([0,1].map(q=>.5*(2*b[q]+(d[q]-a[q])*s+(2*a[q]-5*b[q]+4*d[q]-e[q])*s2+(3*b[q]-a[q]-3*d[q]+e[q])*s3))); } } c.push(p[n-1]);
  const punta=(A,Z)=>{ const an=Math.atan2(Z[1]-A[1],Z[0]-A[0]), r=g*4.6; return [Z,[Z[0]-r*Math.cos(an-.62),Z[1]-r*Math.sin(an-.62)],[Z[0]-r*Math.cos(an+.62),Z[1]-r*Math.sin(an+.62)]]; };
  const ps=[punta(c[Math.max(0,c.length-7)],c[c.length-1])]; if(dos) ps.push(punta(c[Math.min(6,c.length-1)],c[0]));
  x.globalAlpha=al; x.lineCap=x.lineJoin="round"; for(const [col,ex] of [["rgba(10,14,20,.55)",g*1.5],[EST.flecha,0]]){ x.strokeStyle=x.fillStyle=col; x.lineWidth=g*1.7+ex; x.beginPath(); c.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q)); x.stroke(); ps.forEach(q=>{ x.beginPath(); x.moveTo(...q[1]); x.lineTo(...q[0]); x.lineTo(...q[2]); x.stroke(); }); }
  x.globalAlpha=1; void t; }
/* ---- uso ---- */
function bucle(ms){ const a=act; if(!a) return; if(!document.body.contains(a.caja)){ quita(); return; } raf=requestAnimationFrame(bucle); if(a.ult&&ms-a.ult<30) return; const dt=a.ult?Math.min(.1,(ms-a.ult)/1000):0; a.ult=ms; if(!a.pau) a.t+=dt; if(a.pau&&a.quieto&&!a.mueve) return; a.quieto=a.pau;
  const r=a.caja.getBoundingClientRect(), k=Math.min(2.5,devicePixelRatio||1); if(r.width<10||r.bottom<0||r.top>innerHeight) return; if(!a.mueve){ a.g[0]*=.92; a.g[1]*=.92; } a.wh=[Math.round(r.width*k),Math.round(r.height*k)]; pinta(a.id,a.t,a.lado,...a.wh,a.g); }
const lados=l=>/^izq/.test(l||"")?"izq":"der";
async function monta(caja,id,o={}){ const yo=act={caja,id,lado:lados(o.lado),t:0,g:[0,0],pau:!!o.pausa}; cancelAnimationFrame(raf); await prepara(); if(act!==yo) return; caja.append(cv,ca); raf=requestAnimationFrame(bucle);
  let x0=null; caja.onpointerdown=e=>{ x0=[e.clientX,e.clientY,...yo.g]; yo.mueve=true; yo.arr=false; }; caja.onpointermove=e=>{ if(!x0) return; const d=e.clientX-x0[0]; if(Math.abs(d)>6){ yo.arr=true; } if(yo.arr) yo.g=[x0[2]-d*.6,x0[3]+(e.clientY-x0[1])*.15]; }; caja.onpointerup=caja.onpointercancel=caja.onpointerleave=()=>{ x0=null; yo.mueve=false; yo.quieto=false; }; }
function cambia(id,lado){ if(!act) return; const l=lados(lado); if(act.id===id&&act.lado===l) return; if(act.id!==id) act.t=0; act.id=id; act.lado=l; act.quieto=false; }
function quita(){ cancelAnimationFrame(raf); act=null; if(cv){ cv.remove(); ca.remove(); } }
const FO={}; async function foto(id,lado,w,h){ const k=[id,lados(lado),w,h].join(); if(FO[k]) return FO[k]; await prepara(); if(FO[k]) return FO[k]; const E=POS3[id], X=escena(id), t=E.f?X.dur*(E.foto||0):X.K.slice(0,(E.foto||0)+1).reduce((a,x,i,l)=>a+(i<l.length-1?x.m+x.q:x.q*.5),0); pinta(id,t,lados(lado),w,h,[0,0],"foto");
  const c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d"); x.drawImage(cv,0,0); x.drawImage(ca,0,0); if(act&&act.wh) pinta(act.id,act.t,act.lado,...act.wh,act.g); return FO[k]=c.toDataURL("image/png"); }
return {monta,cambia,quita,foto,prepara,pausa:b=>{ if(act){ act.pau=b; act.quieto=false; } },EST,_:{pinta,escena,huesos,N,J,lienzos:()=>[cv,ca]},hay:id=>typeof POS3!=="undefined"&&!!POS3[id]};
})();
