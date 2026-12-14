/* ValidLance v3 · enlace con la capa educativa
   Guarda el agente original de Orión antes de que v3 lo envuelva: orion-edu.js lo usa para responder enseñando. */
try { if (window.LV && LV.orionAgent && LV.orionAgent.run && !LV.orionAgent.__base) LV.orionAgent.__base = LV.orionAgent.run; } catch (e) {}
/* ValidLance v3 · Personajes en 3D (Astro y Orión)
   Motor propio en WebGL, sin librerías: cada personaje es un modelo 3D definido con funciones de distancia
   y se dibuja con luz, brillo y sombra reales. Un único contexto WebGL pinta todos los avatares de la página.
   Si el navegador no tiene WebGL, se queda el dibujo anterior. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var REDUCED = false; try { REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var COMMON = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uT;uniform vec2 uRot;uniform float uBg;uniform float uTalk;uniform float uHolo;uniform float uZoom;uniform float uIn;',
    'float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}',
    'float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}',
    'float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}',
    'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
    'float smax(float a,float b,float k){return -smin(-a,-b,k);}',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float h1(float n){return fract(sin(n*127.1)*43758.5453);}',
    'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}',
    'vec3 gHead;vec3 gBody;',
    'const vec3 PIV=vec3(0.,.02,0.);',
    'void locals(vec3 p){gBody=p;gBody.xz=rot(uRot.x*.38)*gBody.xz;vec3 q=p-PIV;q.xz=rot(uRot.x)*q.xz;q.yz=rot(uRot.y)*q.yz;gHead=q+PIV;}',
    'vec2 map(vec3 p);',
    'vec3 nrm(vec3 p){vec2 e=vec2(.001,-.001);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}',
    'float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<=4;i++){float h=.035*float(i);o+=(h-map(p+n*h).x)*s;s*=.6;}return clamp(1.-2.4*o,0.,1.);}',
    'vec3 shade(vec3 p,vec3 n,vec3 rd,float id,out float emi);',
    'vec3 bgc(vec2 uv);',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;float gin=1.-uIn;',
    '  if(gin>.001){float gl2=h1(floor(uv.y*46.)+floor(uT*24.)*7.);uv.x+=(gl2-.5)*.09*gin*gin*step(.72,gl2);}',
    '  vec3 ro=vec3(0.,mix(-.1,.36,uZoom),4.6);vec3 rd=normalize(vec3(uv*mix(.435,.25,uZoom),-1.));',
    '  float t=3.2;float id=0.;float mn=9.;bool hit=false;',
    '  for(int i=0;i<88;i++){vec3 p=ro+rd*t;vec2 m=map(p);mn=min(mn,m.x/t);if(m.x<.0007*t){hit=true;id=m.y;break;}t+=m.x*.92;if(t>6.4)break;}',
    '  float r=length(uv);',
    '  vec3 bg=bgc(uv);float px=1.6/uRes.y;',
    '  vec3 col=bg;float al=uBg;',
    '  if(hit){vec3 p=ro+rd*t;vec3 n=nrm(p);float emi;col=shade(p,n,rd,id,emi);al=1.;',
    '    if(uHolo>.01){float sl=.5+.5*sin(gl_FragCoord.y*1.9-uT*7.);col=mix(col,(col+vec3(.25,.2,.05))*(0.7+.5*sl),uHolo);}',
    '    if(gin>.001){float yr=mix(-1.5,1.25,uIn);float d=p.y-yr;',   // aparición: el personaje se materializa de abajo arriba
    '      float wire=smoothstep(.06,.0,abs(fract(p.y*14.)-.5)-.38)+smoothstep(.06,.0,abs(fract(atan(p.x,p.z)*5.)-.5)-.42);',
    '      vec3 ghost=bg+HALO*(.10+.55*wire)*(.5+.5*sin(uT*30.+p.y*40.))*gin;',
    '      float sl2=.75+.25*sin(gl_FragCoord.y*2.2-uT*18.);',
    '      vec3 solid=mix(col,(col*.6+HALO*.45)*sl2,gin*.85);',
    '      col=mix(solid,ghost,smoothstep(-.01,.03,d));al=mix(1.,max(uBg,.55),smoothstep(-.01,.03,d));',
    '      col+=(HALO+vec3(.5))*smoothstep(.05,0.,abs(d))*1.6;}}',
    '  else{float halo=smoothstep(.0075,0.,mn);col+=HALO*halo*halo*.55;al=max(al,halo*halo*.6);}',
    '  if(uBg>.5){float disc=smoothstep(.5,.5-px*1.5,r);al*=disc;}',
    '  col=pow(clamp(col,0.,1.),vec3(.4545));',
    '  gl_FragColor=vec4(col*al,al);',
    '}'
  ].join('\n');

  /* ---------------- ASTRO: busto con traje y rostro de constelación ---------------- */
  var ASTRO = [
    '#define HALO vec3(.9,.2,.34)',
    'vec2 map(vec3 p){locals(p);',
    '  vec3 hp=gHead-vec3(0.,.42,0.);',
    '  float tp=1.-.17*smoothstep(.1,-.46,hp.y);',
    '  vec3 hq=vec3(hp.x/tp,hp.y,hp.z/mix(1.,tp,.55));',
    '  float head=sdEll(hq,vec3(.375,.44,.4));',
    '  vec3 hs=vec3(abs(hp.x),hp.y,hp.z);',
    '  ',
    '  float neck=sdCap(gHead,vec3(0.,-.1,-.03),vec3(0.,.14,-.01),.16);',
    '  float hn=smin(head,neck,.12);',
    '  vec3 b=gBody;',
    '  float sh=sdBox(b-vec3(0.,-.9,-.03),vec3(.6,.38,.12),.24);',
    '  float ch=sdEll(b-vec3(0.,-.62,.02),vec3(.52,.44,.3));',
    '  float suit=smin(sh,ch,.16);',
    '  float col=sdCap(vec3(abs(b.x),b.yz),vec3(.0,-.2,.1),vec3(.17,-.14,-.04),.045);suit=smin(suit,col,.05);',
    '  return hn<suit?vec2(hn,1.):vec2(suit,2.);}',
    'float sg(vec3 p,vec3 a,vec3 b){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}',
    'vec3 vor(vec3 x){vec3 i=floor(x),f=fract(x);float f1=8.,f2=8.,idh=0.;',
    '  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(float(a),float(b),float(c));vec3 o=h3(i+g);vec3 r=g+o-f;float d=dot(r,r);if(d<f1){f2=f1;f1=d;idh=o.x;}else if(d<f2){f2=d;}}',
    '  return vec3(sqrt(f1),sqrt(f2),idh);}',
    'vec3 bgc(vec2 uv){float r=length(uv);vec3 c=mix(vec3(.2,.012,.045),vec3(.012,.004,.008),smoothstep(0.,.52,r));',
    '  vec2 g=floor(uv*46.);float s=h2(g);float st=step(.985,s)*smoothstep(.5,0.,length(fract(uv*46.)-.5)*2.2);',
    '  c+=vec3(1.,.8,.85)*st*(.35+.3*sin(uT*1.7+s*60.));return c;}',
    'vec3 shade(vec3 p,vec3 n,vec3 rd,float id,out float emi){',
    '  locals(p);emi=0.;',
    '  vec3 L1=normalize(vec3(-.55,.75,.6)),L2=normalize(vec3(.8,.15,.35));',
    '  float d1=max(dot(n,L1),0.),d2=max(dot(n,L2),0.);',
    '  float fr=pow(1.-max(dot(n,-rd),0.),3.);float o=ao(p,n);',
    '  vec3 hv=normalize(L1-rd);float sp=pow(max(dot(n,hv),0.),48.);',
    '  vec3 c;',
    '  if(id<1.5){',
    '    vec3 hp=gHead-vec3(0.,.42,0.);vec3 u=normalize(hp/vec3(.375,.44,.4));',
    '    vec3 s1=vec3(-0.550,0.620,0.560);vec3 s2=vec3(-0.150,0.780,0.608);vec3 s3=vec3(0.300,0.600,0.742);vec3 s4=vec3(0.620,0.300,0.725);vec3 s5=vec3(0.200,0.220,0.955);vec3 s6=vec3(-0.300,0.300,0.906);vec3 s7=vec3(-0.620,-0.020,0.784);vec3 s8=vec3(-0.200,-0.250,0.947);vec3 s9=vec3(0.350,-0.200,0.915);vec3 s10=vec3(0.550,-0.550,0.628);vec3 s11=vec3(0.000,-0.620,0.785);vec3 s12=vec3(-0.450,-0.600,0.661);vec3 s13=vec3(0.970,0.100,-0.200);vec3 s14=vec3(-0.970,0.120,-0.200);vec3 s15=vec3(0.000,0.990,0.120);',
    '    float dl=min(min(min(min(min(min(min(min(min(min(min(min(min(min(min(min(min(min(sg(u,s1,s2),sg(u,s2,s3)),sg(u,s3,s4)),sg(u,s3,s5)),sg(u,s5,s6)),sg(u,s6,s1)),sg(u,s6,s7)),sg(u,s5,s9)),sg(u,s9,s4)),sg(u,s7,s8)),sg(u,s8,s5)),sg(u,s8,s11)),sg(u,s9,s10)),sg(u,s10,s11)),sg(u,s11,s12)),sg(u,s12,s7)),sg(u,s4,s13)),sg(u,s7,s14)),sg(u,s2,s15));',
    '    float ds=min(min(min(min(min(min(min(min(min(min(length(u-s1),length(u-s3)),length(u-s4)),length(u-s6)),length(u-s7)),length(u-s8)),length(u-s10)),length(u-s12)),length(u-s13)),length(u-s14)),length(u-s15));float db=min(min(min(length(u-s5),length(u-s2)),length(u-s9)),length(u-s11));',
    '    float line=smoothstep(.024,.012,dl);float lglow=smoothstep(.11,0.,dl);',
    '    float flow=.6+.4*sin(u.y*13.+u.x*9.-uT*2.6);',   // pulso de datos que recorre las líneas
    '    float star=smoothstep(.048,.03,ds);float sglow=smoothstep(.15,0.,ds);',
    '    vec3 ub=u-s5;float ang=atan(u.y-s5.y,u.x-s5.x);',
    '    float bigS=smoothstep(.07,.045,db);float bglow=smoothstep(.26,0.,db);',
    '    float tw=.72+.28*sin(uT*2.2+ds*40.+u.x*9.);float pulse=.8+.2*sin(uT*3.1)+uTalk*.6;',
    '    vec3 v2=vor(gHead*15.+3.7);float dust=smoothstep(.12,0.,v2.x)*step(.45,v2.z);',
    '    float facing=max(dot(n,-rd),0.);float fr4=pow(1.-facing,4.5);',
    '    vec3 base=vec3(.022,.004,.012)*(.3+d1*.8+d2*.25)*o+vec3(.1,.012,.035)*pow(facing,3.)*.45;',
    '    base+=vec3(.95,.2,.34)*fr4*.95+vec3(1.,.92,.96)*sp*.6+vec3(1.,.8,.85)*pow(max(dot(n,normalize(L2-rd)),0.),40.)*.2;',
    '    vec3 glow=vec3(1.,.6,.7)*line*(1.05+.6*flow)+vec3(.95,.18,.32)*lglow*.26*flow;',
    '    glow+=vec3(1.,.93,.96)*star*1.9*tw+vec3(1.,.4,.55)*sglow*.35*tw;',
    '    glow+=vec3(1.,.98,.99)*bigS*2.6*pulse+vec3(1.,.36,.5)*bglow*.5*pulse;',
    '    glow+=vec3(1.,.72,.8)*dust*.4*(.55+.45*sin(uT*1.7+v2.z*40.));',
    '    glow*=.3+.7*smoothstep(-.4,.4,u.z);',
    '    c=base+glow;emi=1.;',
    '  }else{',
    '    vec3 b=gBody;float front=smoothstep(-.02,.1,n.z);',
    '    float ax=abs(b.x);float yy=b.y;',
    '    float vw=clamp((yy+1.02)/.8,0.,1.)*.27;',   // anchura de la abertura en V
    '    float inV=smoothstep(.012,-.012,ax-vw)*step(yy,-.16)*front;',
    '    float lap=smoothstep(.014,-.014,ax-vw-.13-.05*smoothstep(-.9,-.3,yy))*step(yy,-.14)*front*(1.-inV);',
    '    float kn=smoothstep(-.44,-.4,yy)*smoothstep(-.26,-.3,yy);',
    '    float tw2=mix(.05+.035*smoothstep(-1.,-.5,yy)*0.+.02*smoothstep(-.5,-1.,yy),.085,kn);',
    '    float tie=smoothstep(.01,-.01,ax-tw2)*step(yy,-.27)*inV;',
    '    vec3 cloth=vec3(.03,.028,.036);',
    '    float weave=.5+.5*sin((b.x+b.y)*240.)*sin((b.x-b.y)*240.);',
    '    cloth*=.9+.2*weave;',
    '    vec3 suitc=cloth*(.25+d1*1.25+d2*.5)*o+vec3(.5,.52,.6)*sp*.25+vec3(.75,.12,.24)*fr*.6;',
    '    vec3 lapc=vec3(.07,.065,.08)*(.3+d1*1.3+d2*.6)*o+vec3(.8,.8,.9)*pow(max(dot(n,hv),0.),20.)*.35+vec3(.75,.12,.24)*fr*.5;',
    '    vec3 shirt=vec3(.86,.86,.9)*(.3+d1*.8+d2*.35)*o;',
    '    float st=.5+.5*sin((b.x*1.+b.y*.9)*90.);',
    '    vec3 tiec=mix(vec3(.55,.04,.12),vec3(.86,.1,.2),st*.6)*(.35+d1*.9+d2*.4)*o+vec3(1.,.6,.7)*sp*.3;',
    '    c=suitc;c=mix(c,lapc,lap);c=mix(c,shirt,inV);c=mix(c,tiec,tie);',
    '    float edge=smoothstep(.02,0.,abs(ax-vw-.13-.05*smoothstep(-.9,-.3,yy)))*step(yy,-.14)*front;c+=vec3(.2,.2,.24)*edge*.5*d1;',
    '    float pin=smoothstep(.028,.02,length(vec2(b.x-.33,yy+.52)))*front;c=mix(c,vec3(1.,.78,.35)*(.5+d1)+sp,pin);',
    '  }',
    '  return c;}'
  ].join('\n');

  /* ---------------- ORIÓN: robot de casco negro con el mercado en el visor ---------------- */
  var ORION = [
    '#define HALO vec3(.95,.72,.25)',
    'float gVis;',
    'vec2 map(vec3 p){locals(p);',
    '  vec3 hp=gHead-vec3(0.,.36,0.);',
    '  float shell=sdEll(hp,vec3(.5,.52,.5));',
    '  float cut=sdBox(hp-vec3(0.,.0,.52),vec3(.33,.1,.2),.075);',
    '  float helm=smax(shell,-cut,.03);',
    '  float crest=max(sdEll(hp,vec3(.535,.56,.535)),abs(hp.x)-.036);crest=max(crest,-(hp.y-.2));crest=max(crest,-hp.z-.42);',
    '  helm=smin(helm,crest,.03);',
    '  float jaw=sdBox(hp-vec3(0.,-.36,.17),vec3(.2,.07,.2),.09);helm=smin(helm,jaw,.1);',
    '  vec3 hs=vec3(abs(hp.x),hp.y,hp.z);',
    '  vec3 e=hs-vec3(.5,-.02,0.);float ear=max(length(e.yz)-.135,abs(e.x)-.05);ear-=.012;',
    '  float ear2=max(length(e.yz)-.075,abs(e.x-.05)-.03);ear=min(ear,ear2);',
    '  float glass=max(sdEll(hp,vec3(.468,.49,.468)),cut-.012);',
    '  float ant=sdCap(hp,vec3(.33,.36,-.05),vec3(.42,.72,-.06),.011);',
    '  float star=length(hp-vec3(.42,.74,-.06))-.036;',
    '  float neck=sdCap(gHead,vec3(0.,-.2,0.),vec3(0.,-.02,0.),.15);',
    '  float rings=max(length(gHead.xz)-.17,abs(gHead.y+.19)-.025);neck=min(neck,rings);',
    '  vec3 b=gBody;',
    '  float ch=sdEll(b-vec3(0.,-.78,0.),vec3(.6,.46,.34));',
    '  float sh=sdBox(b-vec3(0.,-.98,-.02),vec3(.6,.3,.12),.22);float body=smin(ch,sh,.14);',
    '  vec3 bs=vec3(abs(b.x),b.yz);float pau=sdEll(bs-vec3(.7,-.56,0.),vec3(.25,.19,.25));body=smin(body,pau,.06);',
    '  float coll=max(length(b.xz)-.27,abs(b.y+.33)-.04)-.02;body=smin(body,coll,.06);',
    '  vec2 r=vec2(helm,1.);',
    '  if(glass<r.x)r=vec2(glass,2.);if(ear<r.x)r=vec2(ear,3.);if(ant<r.x)r=vec2(ant,4.);if(star<r.x)r=vec2(star,5.);',
    '  if(neck<r.x)r=vec2(neck,6.);if(body<r.x)r=vec2(body,7.);return r;}',
    'float price(float i){return .5+.24*sin(i*.55)+.13*sin(i*1.37+1.3)+.07*sin(i*2.9+.4);}',
    'vec3 screen(vec2 u){',   // u.x -1..1, u.y -1..1
    '  vec3 c=vec3(.0,.03,.035);',
    '  vec2 g=abs(fract(vec2(u.x*5.,u.y*2.5))-.5);c+=vec3(.0,.1,.1)*smoothstep(.48,.5,max(g.x,g.y))*.6;',
    '  float sc=uT*.9;float n=9.;float x=(u.x*.5+.5)*n+fract(sc);float i=floor(x);float fx=fract(x);',
    '  float k=i+floor(sc);float o=price(k),cl=price(k+1.);float hi=max(o,cl)+.07*h1(k),lo=min(o,cl)-.07*h1(k+7.);',
    '  float y=u.y*.5+.5;',
    '  float body=step(abs(fx-.5),.3)*step(min(o,cl)-.012,y)*step(y,max(o,cl)+.012);',
    '  float wick=step(abs(fx-.5),.055)*step(lo,y)*step(y,hi);',
    '  vec3 cc=cl>=o?vec3(.25,1.,.62):vec3(1.,.28,.4);',
    '  c+=cc*(body*1.25+wick*.8);',
    '  float xs=x+sc-fract(sc);float ma=(price(xs-1.4+floor(sc)-floor(sc))+price(xs-.4)+price(xs+.6))/3.;',
    '  float mx=(u.x*.5+.5)*n+sc;ma=(price(mx-.9)+price(mx+.1)+price(mx+1.1))/3.;',
    '  c+=vec3(1.,.8,.3)*smoothstep(.035,.0,abs(y-ma))*1.1;',
    '  float sw=fract(uT*.22);c+=vec3(.3,1.,.9)*smoothstep(.04,0.,abs(u.x*.5+.5-sw))*.35;',
    '  c*=.75+.25*sin(u.y*70.+uT*5.);',
    '  return c*(1.+uTalk*.6);}',
    'vec3 bgc(vec2 uv){float r=length(uv);vec3 c=mix(vec3(.05,.036,.012),vec3(.0,.0,.0),smoothstep(0.,.5,r));',
    '  vec2 g=floor(uv*46.);float s=h2(g);float st=step(.984,s)*smoothstep(.5,0.,length(fract(uv*46.)-.5)*2.2);',
    '  c+=vec3(1.,.92,.7)*st*(.35+.3*sin(uT*1.7+s*60.));',
    '  float ring=smoothstep(.006,0.,abs(r-.455))*(.5+.5*sin(atan(uv.y,uv.x)*3.+uT*.6));c+=vec3(.95,.72,.25)*ring*.5;return c;}',
    'vec3 shade(vec3 p,vec3 n,vec3 rd,float id,out float emi){',
    '  locals(p);emi=0.;',
    '  vec3 L1=normalize(vec3(-.5,.8,.55)),L2=normalize(vec3(.85,.1,.3)),L3=normalize(vec3(0.,-.4,.9));',
    '  float d1=max(dot(n,L1),0.),d2=max(dot(n,L2),0.);float fr=pow(1.-max(dot(n,-rd),0.),3.);float o=ao(p,n);',
    '  vec3 hv=normalize(L1-rd),hv2=normalize(L2-rd);',
    '  float sp=pow(max(dot(n,hv),0.),90.),sp2=pow(max(dot(n,hv2),0.),40.);',
    '  vec3 rf=reflect(rd,n);float env=smoothstep(-.1,.9,rf.y)*.5+smoothstep(.75,1.,abs(rf.x))*.25;',
    '  vec3 gold=vec3(.95,.72,.25),red=vec3(.9,.1,.22);',
    '  vec3 metal=vec3(.018,.018,.022)*(.3+d1+d2*.4)*o+vec3(.5,.5,.56)*env*.22*o+vec3(1.)*sp*.9+vec3(1.,.9,.7)*sp2*.25+gold*fr*.7;',
    '  vec3 c=metal;vec3 hp=gHead-vec3(0.,.36,0.);',
    '  if(id<1.5){',
    '    float seam=smoothstep(.006,0.,abs(abs(hp.x)-.2))*step(.12,hp.y)+smoothstep(.006,0.,abs(hp.y-.13))*step(hp.z,.2);c*=1.-seam*.55;',
    '    float lip=smoothstep(.03,0.,abs(sdBox(hp-vec3(0.,.0,.52),vec3(.33,.1,.2),.075)-.012));c+=gold*lip*.5*(.4+d1);',
    '    float cr=step(abs(hp.x),.04)*step(.2,hp.y);c+=gold*cr*.12*(.3+d1);',
    '    float vent=step(abs(hp.y+.33),.05)*step(abs(hp.x),.12)*step(.2,hp.z)*step(.5,fract(hp.x*26.));c*=1.-vent*.6;',
    '  }else if(id<2.5){',
    '    vec2 u=vec2(hp.x/.36,hp.y/.145);vec3 s=screen(clamp(u,-1.,1.));',
    '    float vg=smoothstep(1.25,.7,length(u*vec2(.9,.8)));',
    '    c=s*vg*1.15+vec3(1.)*sp*.8+vec3(.6,.8,1.)*pow(max(dot(n,normalize(L3-rd)),0.),30.)*.12+gold*fr*.25;emi=1.;',
    '  }else if(id<3.5){',
    '    vec3 hs=vec3(abs(hp.x),hp.y,hp.z);float rr=length(hs.yz-vec2(-.02,0.));',
    '    float ring=smoothstep(.014,0.,abs(rr-.098))*step(.5,hs.x);c+=red*ring*(1.6+.6*sin(uT*3.))+red*smoothstep(.05,0.,rr)*step(.56,hs.x)*.8;',
    '  }else if(id<4.5){c=vec3(.2,.17,.1)*(.4+d1)+gold*sp;',
    '  }else if(id<5.5){c=gold*(1.5+.5*sin(uT*4.))+vec3(1.)*.4;emi=1.;',
    '  }else if(id<6.5){c*=.8;float rg=step(.5,fract(gHead.y*22.));c*=.6+.4*rg;',
    '  }else{',
    '    vec3 b=gBody;float front=smoothstep(.0,.12,n.z);',
    '    vec2 q=vec2(b.x,b.y+.74);float ch1=abs(q.y+abs(q.x)*.75);float chev=smoothstep(.022,.012,ch1)*step(abs(q.x),.2)+smoothstep(.022,.012,abs(q.y+.1+abs(q.x)*.75))*step(abs(q.x),.14);',
    '    c+=gold*chev*front*(1.1+.4*sin(uT*2.));',
    '    float hx=max(abs(q.x)*.866+abs(q.y-.19)*.5,abs(q.y-.19));float hex=smoothstep(.012,0.,abs(hx-.07));c+=gold*hex*front*.9+red*smoothstep(.04,0.,hx)*front*.9;',
    '    float pl=smoothstep(.008,0.,abs(abs(b.x)-.36))*step(b.y,-.5)*front;c*=1.-pl*.5;',
    '    float tr=smoothstep(.006,0.,abs(b.y+.42-abs(b.x)*.25))*front;c+=red*tr*.55;',
    '  }',
    '  return c;}'
  ].join('\n');

  var glc = null, gl = null, progs = {}, dead = false, SIZE = 0;
  function init() {
    if (gl || dead) return !!gl;
    try {
      glc = document.createElement('canvas');
      gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
      if (!gl) { dead = true; return false; }
      glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; progs = {}; }, false);
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      return true;
    } catch (e) { dead = true; gl = null; return false; }
  }
  function prog(kind) {
    if (progs[kind]) return progs[kind];
    if (progs[kind] === false) return null;
    var body = kind === 'astro' ? ASTRO : ORION;
    var halo = body.split('\n')[0];
    var fs = halo + '\n' + COMMON + '\n' + body.split('\n').slice(1).join('\n');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { LV.v3d && (LV.v3d.error = gl.getShaderInfoLog(o)); return null; } return o; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { progs[kind] = false; return null; }
    var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { progs[kind] = false; return null; }
    var u = {}; ['uRes', 'uT', 'uRot', 'uBg', 'uTalk', 'uHolo', 'uZoom', 'uIn'].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
    return (progs[kind] = { p: p, u: u });
  }
  /* Dibuja un personaje en el lienzo WebGL compartido y devuelve ese lienzo (para copiarlo con drawImage). */
  function draw(kind, px, o) {
    if (!init()) return null; var P = prog(kind); if (!P) return null;
    px = Math.max(16, Math.min(1100, Math.round(px)));
    if (glc.width !== px || glc.height !== px) { glc.width = px; glc.height = px; }
    gl.viewport(0, 0, px, px); gl.useProgram(P.p);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(P.u.uRes, px, px); gl.uniform1f(P.u.uT, o.t || 0); gl.uniform2f(P.u.uRot, o.yaw || 0, o.pitch || 0);
    gl.uniform1f(P.u.uBg, o.bg === false ? 0 : 1); gl.uniform1f(P.u.uTalk, o.talk || 0); gl.uniform1f(P.u.uHolo, o.holo || 0); gl.uniform1f(P.u.uZoom, o.zoom || 0); gl.uniform1f(P.u.uIn, o.enter == null ? 1 : o.enter);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return glc;
  }

  /* ---------------- Avatares de la página ---------------- */
  var items = [], ptr = { x: .5, y: .4, at: 0 }, t0 = performance.now(), running = false, talk = { astro: 0, orion: 0 };
  var SEL = [['.ob-badge', 'orion', true], ['.ax-badge', 'astro', true], ['.orb-mini', 'astro', true]];
  function attach(host, kind, bg) {
    if (host.__v3) return; var r = host.getBoundingClientRect(); if (r.width < 14 && !host.isConnected) return;
    var c = document.createElement('canvas'); c.className = 'v3c' + (bg ? '' : ' v3c-free'); c.setAttribute('aria-hidden', 'true');
    host.appendChild(c); host.__v3 = c; host.classList.add('v3h');
    var it = { host: host, c: c, kind: kind, bg: bg, last: 0, yaw: 0, pitch: 0, seen: true, n: 0, seed: Math.random() * 10 };
    items.push(it); if (io) io.observe(host); start();
  }
  var io = null; try { io = new IntersectionObserver(function (es) { es.forEach(function (e) { for (var i = 0; i < items.length; i++) if (items[i].host === e.target) { var itx = items[i]; if (e.isIntersecting && !itx.seen && itx.n && performance.now() - (itx.hid || 0) > 900) itx.in0 = 0; if (!e.isIntersecting && itx.seen) itx.hid = performance.now(); itx.seen = e.isIntersecting; } }); if (es.some(function (e) { return e.isIntersecting; })) start(); }, { rootMargin: '60px' }); } catch (e) {}
  function scan() {
    if (dead) return;
    for (var s = 0; s < SEL.length; s++) { var l = document.querySelectorAll(SEL[s][0]); for (var i = 0; i < l.length; i++) if (!l[i].__v3 || !l[i].__v3.isConnected) { l[i].__v3 = null; attach(l[i], SEL[s][1], SEL[s][2]); } }
    for (var k = items.length - 1; k >= 0; k--) if (!items[k].host.isConnected || !items[k].c.isConnected) { if (io) try { io.unobserve(items[k].host); } catch (e) {} items[k].host.__v3 = null; items.splice(k, 1); }
  }
  var scanT = 0; function scanSoon() { clearTimeout(scanT); scanT = setTimeout(scan, 120); }
  var SLOWGAP = 33, SS = 1.5, slow = 0, fast = 0, lastF = 0, IN_MS = 1500;   // SS: supermuestreo (nitidez); se ajusta solo según lo que aguante el dispositivo
  function frame(now) {
    if (!items.length || document.hidden) { running = false; return; }
    var t = (now - t0) / 1000, any = false, drew = false, dt = lastF ? now - lastF : 16; lastF = now;
    talk.astro *= .94; talk.orion *= .94;
    for (var i = 0; i < items.length; i++) {
      var it = items[i]; if (!it.seen) continue;
      var r = it.host.getBoundingClientRect(); var w = r.width; if (w < 10 || r.bottom < -40 || r.top > innerHeight + 40) continue;
      any = true;
      if (!it.in0 && w >= 64 && !REDUCED) { it.in0 = now; var par = it.host.parentNode; if (par && par.classList) { par.classList.remove('v3-enter'); void par.offsetWidth; par.classList.add('v3-enter'); (function (pp) { setTimeout(function () { pp.classList.remove('v3-enter'); }, IN_MS + 500); })(par); } }
      var ent = it.in0 ? Math.min(1, (now - it.in0) / IN_MS) : 1, entering = ent < 1;
      var gap = entering ? 30 : w >= 96 ? SLOWGAP : w >= 50 ? 80 : 300; if (REDUCED && it.n) continue;
      if (now - it.last < gap) continue;
      var dpr = Math.min(window.devicePixelRatio || 1, 3), cw = Math.round(w * dpr), ss = w >= 96 ? SS : Math.max(SS, 2), px = Math.min(1000, Math.round(cw * ss));
      var cx = (r.left + w / 2) / innerWidth, cy = (r.top + r.height / 2) / innerHeight;
      var live = now - ptr.at < 4000, ty, tp;
      if (live && w >= 50) { ty = Math.max(-.6, Math.min(.6, (ptr.x - cx) * 1.5)); tp = Math.max(-.3, Math.min(.3, (ptr.y - cy) * .8)); }
      else { ty = Math.sin(t * .55 + it.seed) * .3; tp = Math.sin(t * .4 + it.seed * 2) * .07; }
      var k = it.n ? .12 : 1; it.yaw += (ty - it.yaw) * k; it.pitch += (tp - it.pitch) * k;
      var e2 = 1 - Math.pow(1 - ent, 2.2);
      var g = draw(it.kind, px, { t: t + it.seed, yaw: it.yaw + (1 - e2) * 1.1, pitch: it.pitch + Math.sin(t * 1.3 + it.seed) * .015, bg: it.bg, talk: talk[it.kind], zoom: w < 46 ? 1 : w < 64 ? .6 : 0, enter: e2 });
      if (!g) { if (dead || progs[it.kind] === false) { fail(); return; } continue; }
      if (it.c.width !== cw) { it.c.width = cw; it.c.height = cw; }
      var x = it.c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, cw, cw); x.drawImage(g, 0, 0, px, px, 0, 0, cw, cw);
      if (!it.n) it.host.classList.add('v3on'); it.n++; it.last = now; if (w >= 96) drew = true;
    }
    if (drew) {   // calidad adaptativa: baja si el dispositivo no llega, sube si va sobrado
      if (dt > 48) { slow++; fast = 0; if (slow > 14) { if (SS > 1) SS = Math.max(1, SS - .25); else SLOWGAP = 66; slow = 0; } }
      else if (dt < 22) { fast++; slow = Math.max(0, slow - 1); if (fast > 240 && SS < 2) { SS = Math.min(2, SS + .25); fast = 0; } }
    }
    if (any || items.length) requestAnimationFrame(frame); else running = false;
  }
  function start() { if (running || dead) return; running = true; requestAnimationFrame(frame); }
  function fail() { dead = true; running = false; items.forEach(function (it) { it.host.classList.remove('v3on', 'v3h'); it.c.remove(); }); items = []; }
  addEventListener('pointermove', function (e) { ptr.x = e.clientX / innerWidth; ptr.y = e.clientY / innerHeight; ptr.at = performance.now(); }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  function boot() {
    if (!init()) return; scan();
    try { new MutationObserver(scanSoon).observe(document.body, { childList: true, subtree: true }); } catch (e) { setInterval(scan, 1500); }
  }
  LV.v3d = { draw: draw, scan: scan, ok: function () { return !!gl && !dead; }, speak: function (k, v) { talk[k] = v == null ? 1 : v; }, items: function () { return items.length; }, enter: function (kind) { items.forEach(function (it) { if (!kind || it.kind === kind) it.in0 = 0; }); start(); }, quality: function () { return SS; }, error: '' };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ValidLance v3 · Galaxia de Orión en negro, con capa tecnológica (HUD) y accesos de Orión Pro */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var REDUCED = false; try { REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var cv = null, cx = null, raf = 0, W = 0, H = 0, D = 1, av = { x: 0, y: 0, r: 80 }, dockTop = 0, fr = 0, parts = [], last = 0;
  function root() { return document.getElementById('v-orion'); }
  function active() { var r = root(); return r && r.classList.contains('is-on') && !document.hidden; }
  function measure() {
    var r = root(); if (!r || !cv) return; var b = r.getBoundingClientRect(); D = Math.min(window.devicePixelRatio || 1, 2);
    if (Math.round(b.width) !== W || Math.round(b.height) !== H) { W = Math.round(b.width); H = Math.round(b.height); cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    var a = document.getElementById('og-av'); if (a) { var q = a.getBoundingClientRect(); av.x = q.left - b.left + q.width / 2; av.y = q.top - b.top + q.height / 2; av.r = q.width / 2; }
    var d = document.getElementById('og-dock'); dockTop = H; if (d) { var k = d.getBoundingClientRect(); if (k.height > 40 && k.top - b.top < H) dockTop = Math.max(av.y + av.r, k.top - b.top); }
  }
  function mode() { try { var c = LV.brain && LV.brain._cfg; c = typeof c === 'function' ? c() : c; return c && c.mode && c.mode !== 'off' ? 'IA CONECTADA' : 'MOTOR PROPIO'; } catch (e) { return 'MOTOR PROPIO'; } }
  function draw(now) {
    raf = 0; if (!active() || !cv) return; raf = requestAnimationFrame(draw);
    if (now - last < 32) return; last = now; fr++;
    if (fr % 12 === 1) measure(); if (!W) return;
    var t = now / 1000, g = cx; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    var gold = '232,199,101', teal = '120,240,220', red = '196,30,58';
    /* suelo en perspectiva */
    var hz = Math.min(H - 60, av.y + av.r * .92), bot = Math.max(hz + 60, dockTop + 30), vx = av.x;
    var gr = g.createLinearGradient(0, hz, 0, bot); gr.addColorStop(0, 'rgba(' + gold + ',0)'); gr.addColorStop(.25, 'rgba(' + gold + ',.20)'); gr.addColorStop(1, 'rgba(' + gold + ',.05)');
    g.strokeStyle = gr; g.lineWidth = 1; g.beginPath();
    for (var i = -14; i <= 14; i++) { g.moveTo(vx + i * 9, hz); g.lineTo(vx + i * (W * .16), bot); }
    var ph = REDUCED ? 0 : (t * .22) % 1;
    for (var j = 0; j < 12; j++) { var z = (j + ph) / 12, y = hz + (bot - hz) * z * z; g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    var hg = g.createRadialGradient(vx, hz, 0, vx, hz, W * .6); hg.addColorStop(0, 'rgba(' + gold + ',.22)'); hg.addColorStop(.4, 'rgba(' + red + ',.06)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hg; g.fillRect(0, hz - 40, W, 90);
    g.strokeStyle = 'rgba(' + gold + ',.45)'; g.beginPath(); g.moveTo(vx - W * .46, hz); g.lineTo(vx + W * .46, hz); g.stroke();
    /* anillos de instrumentos alrededor de Orión */
    var R1 = av.r * 1.2, R2 = av.r * 1.36, rot = REDUCED ? 0 : t * .12;
    g.save(); g.translate(av.x, av.y);
    g.strokeStyle = 'rgba(' + gold + ',.5)'; g.lineWidth = 1; g.beginPath();
    for (var k = 0; k < 72; k++) { var a = k / 72 * Math.PI * 2 + rot, l = k % 6 === 0 ? 7 : 3; g.moveTo(Math.cos(a) * R1, Math.sin(a) * R1); g.lineTo(Math.cos(a) * (R1 + l), Math.sin(a) * (R1 + l)); }
    g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(' + teal + ',.6)';
    for (var s = 0; s < 3; s++) { var a0 = -rot * 1.7 + s * 2.094; g.beginPath(); g.arc(0, 0, R2, a0, a0 + .7); g.stroke(); }
    g.lineWidth = 1; g.strokeStyle = 'rgba(' + red + ',.55)'; g.setLineDash([2, 7]); g.beginPath(); g.arc(0, 0, R2 + 9, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    var sw = REDUCED ? 1 : (t * .5) % (Math.PI * 2); var sg = g.createConicGradient ? g.createConicGradient(sw, 0, 0) : null;
    if (sg) { sg.addColorStop(0, 'rgba(' + teal + ',.16)'); sg.addColorStop(.12, 'rgba(' + teal + ',0)'); sg.addColorStop(1, 'rgba(' + teal + ',0)'); g.fillStyle = sg; g.beginPath(); g.arc(0, 0, R2, 0, Math.PI * 2); g.arc(0, 0, av.r * 1.02, 0, Math.PI * 2, true); g.fill(); }
    g.restore();
    /* partículas de datos que suben */
    if (!REDUCED) {
      if (parts.length < 26 && fr % 4 === 0) parts.push({ x: Math.random() * W, y: bot, v: 14 + Math.random() * 30, l: 6 + Math.random() * 16, c: Math.random() < .2 ? red : Math.random() < .5 ? teal : gold, a: .25 + Math.random() * .4 });
      for (var p = parts.length - 1; p >= 0; p--) { var q = parts[p]; q.y -= q.v * .032; if (q.y < 60) { parts.splice(p, 1); continue; } var f = Math.min(1, (q.y - 60) / 120) * q.a; g.strokeStyle = 'rgba(' + q.c + ',' + f.toFixed(3) + ')'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x, q.y + q.l); g.stroke(); }
    }
    /* esquinas y lecturas reales del sistema */
    var top = 64, m = 12, L = 16, bb = Math.min(H - m, dockTop - 8);
    g.strokeStyle = 'rgba(' + gold + ',.55)'; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(m, top + L); g.lineTo(m, top); g.lineTo(m + L, top); g.moveTo(W - m - L, top); g.lineTo(W - m, top); g.lineTo(W - m, top + L);
    g.moveTo(m, bb - L); g.lineTo(m, bb); g.lineTo(m + L, bb); g.moveTo(W - m - L, bb); g.lineTo(W - m, bb); g.lineTo(W - m, bb - L); g.stroke();
    if (W >= 700) {
      g.font = '600 10px ui-monospace,SFMono-Regular,Menlo,monospace'; g.fillStyle = 'rgba(' + gold + ',.75)'; g.textBaseline = 'top';
      var d = new Date(), hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2), nt = 0; try { nt = LV.orionTools.list().length; } catch (e) {}
      g.textAlign = 'left'; g.fillText('ORN-01 · ' + mode(), m + 10, top + 10); g.fillStyle = 'rgba(' + teal + ',.7)'; g.fillText((nt ? nt + ' HERRAMIENTAS · ' : '') + '12 TIPOS DE INVERSIÓN', m + 10, top + 26);
      g.textAlign = 'right'; g.fillStyle = 'rgba(' + gold + ',.75)'; g.fillText('HORA LOCAL ' + hh, W - m - 10, top + 10); g.fillStyle = 'rgba(' + teal + ',.7)'; g.fillText('SIN ÓRDENES DE COMPRA O VENTA', W - m - 10, top + 26);
    }
  }
  function bar() {
    var nav = document.getElementById('og-mods'); if (!nav) return;
    var b = document.querySelector('#v-orion .v3-bar');
    if (!b) {
      b = document.createElement('div'); b.className = 'v3-bar';
      b.innerHTML = [['tipos', 'Tipos de inversión', 'ETF, fondos, renta fija…', '232,199,101'], ['cmp', 'Comparar', 'Dos tipos, cara a cara', '255,128,151']].map(function (x) { return '<button class="v3-mod" type="button" data-v3="open" data-id="' + x[0] + '" style="--mc:' + x[3] + '"><i aria-hidden="true"></i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join('') +
        '<button class="v3-mod v3-news" type="button" data-v3="say" data-q="Noticias de hoy" style="--mc:160,200,255"><i aria-hidden="true"></i><span><b>Noticias de hoy</b><small>Qué pasa y por qué importa</small></span></button>';
    }
    try { var nb = b.querySelector('.v3-news'), fresh = localStorage.getItem('lv_v3_news_day') !== new Date().toDateString(); if (nb && nb.classList.contains('dot') !== fresh) nb.classList.toggle('dot', fresh); } catch (e) {}
    var rt = root(), flow = rt.getBoundingClientRect().width < 900 && !rt.classList.contains('og-nomods'), panel = document.getElementById('op-panel'), hd = panel && panel.querySelector('.op-hd');
    if (flow || !hd) { if (b.parentNode !== nav) nav.insertBefore(b, nav.firstChild); if (!b.classList.contains('flow')) { b.classList.add('flow'); b.classList.remove('dock'); } }
    else { if (b.parentNode !== panel) panel.insertBefore(b, hd.nextSibling); if (!b.classList.contains('dock')) { b.classList.add('dock'); b.classList.remove('flow'); } }
  }
  function ensure() {
    var r = root(); if (!r) return;
    r.classList.add('v3g');
    if (!cv || !cv.isConnected) { cv = document.createElement('canvas'); cv.className = 'v3-hud'; cv.setAttribute('aria-hidden', 'true'); var sky = r.querySelector('.og-sky'), vig = r.querySelector('.og-vig'); if (vig) r.insertBefore(cv, vig.nextSibling); else if (sky) r.insertBefore(cv, sky.nextSibling); else r.insertBefore(cv, r.firstChild); cx = cv.getContext('2d'); W = H = 0; }
    bar(); measure(); if (active() && !raf) raf = requestAnimationFrame(draw);
  }
  var eT = 0; function soon() { clearTimeout(eT); eT = setTimeout(ensure, 150); }
  function boot() {
    ensure();
    try { new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); } catch (e) { setInterval(ensure, 1200); }
    addEventListener('resize', soon); document.addEventListener('visibilitychange', soon);
    setInterval(function () { if (active()) { bar(); if (!raf) raf = requestAnimationFrame(draw); } }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ValidLance v3 · Orión Pro
   - Guía de tipos de inversión (ETF, fondos indexados, roboadvisors, acciones, renta fija, depósitos…)
   - Comparador entre dos tipos
   - Sin planes de reparto personales: Orión solo enseña (modo educativo)
   - Herramientas nuevas para el agente (las usa la IA si está conectada; sin IA responde el motor propio)
   Límite fijo: Orión no recomienda productos concretos ni da órdenes de compra o venta. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var eur = function (n) { try { return Math.round(n).toLocaleString('es-ES') + ' €'; } catch (e) { return Math.round(n) + ' €'; } };
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };

  /* ---------- Base de conocimiento por tipo de inversión ---------- */
  /* r = riesgo 1-5 · liq = liquidez · h = plazo mínimo razonable (años) · g = grupo en el plan */
  var V = [
    { id: 'indexados', n: 'Fondos indexados', s: 'Copian un índice entero con coste muy bajo', g: 'nucleo', r: 3, h: 5, c: '212,175,55',
      k: ['fondo indexado', 'fondos indexados', 'indexado', 'indexados', 'fondo de inversion', 'fondos de inversion', 'fondos'],
      que: 'Un fondo que no intenta ganar al mercado: compra todas las empresas de un índice (por ejemplo, la bolsa mundial) y replica su resultado menos una comisión pequeña.',
      para: 'Quien quiere invertir a largo plazo sin elegir empresas ni mirar el mercado cada día. Suele ser el núcleo de una cartera sencilla.',
      coste: 'Comisión anual (TER) habitual entre 0,05 % y 0,40 %. Algunas plataformas añaden custodia.',
      fiscal: 'En España puedes traspasar de un fondo a otro sin pagar impuestos en ese momento: solo tributas al reembolsar (base del ahorro, 19 % a 30 %).',
      liq: 'Media: vender tarda entre 1 y 4 días hábiles', min: 'Desde 1 € a unos cientos, según la plataforma',
      riesgo: 'Sube y baja con el mercado: caídas del 30 % al 50 % han ocurrido y pueden repetirse. El riesgo baja con plazos largos y aportaciones periódicas.',
      elegir: ['Que el índice sea amplio (mundial o de grandes regiones), no un nicho', 'TER lo más bajo posible para ese índice', 'Acumulación (reinvierte solo) si no necesitas rentas', 'Que tu plataforma permita traspasos y aportaciones automáticas'],
      error: 'Vender en las caídas y cambiar de fondo cada año persiguiendo al que más subió.' },
    { id: 'etf', n: 'ETF', s: 'Fondos indexados que cotizan en bolsa', g: 'nucleo', r: 3, h: 5, c: '120,240,220',
      k: ['etf', 'etfs', 'fondo cotizado', 'fondos cotizados'],
      que: 'Un fondo que replica un índice, pero se compra y se vende en bolsa como una acción, al precio de cada momento.',
      para: 'Quien quiere variedad de índices y costes mínimos, y no le importa operar a través de un bróker.',
      coste: 'TER habitual entre 0,03 % y 0,30 %. Suma la comisión de compraventa del bróker y la horquilla de precios.',
      fiscal: 'En España, por regla general, no tienen traspaso sin impuestos: cada venta con ganancia tributa (19 % a 30 %). Los de distribución pagan dividendos con retención.',
      liq: 'Alta: se venden en horario de mercado', min: 'El precio de una participación (o fracciones, según el bróker)',
      riesgo: 'El mismo que su índice. Ojo con los ETF apalancados, inversos o muy temáticos: son productos distintos y mucho más arriesgados.',
      elegir: ['Índice amplio y conocido', 'TER bajo y tamaño del fondo grande (más de 100 M€ da tranquilidad)', 'Réplica física mejor que sintética si dudas', 'Acumulación para no tributar por dividendos cada año', 'Domicilio europeo (UCITS) y documento de datos fundamentales en español'],
      error: 'Usarlos para entrar y salir cada semana: las comisiones y los impuestos se comen el resultado.' },
    { id: 'robo', n: 'Roboadvisor', s: 'Cartera indexada gestionada en automático', g: 'nucleo', r: 3, h: 5, c: '160,200,255',
      k: ['roboadvisor', 'robo advisor', 'robo-advisor', 'roboadvisors', 'gestor automatizado', 'gestion automatizada'],
      que: 'Un servicio que te hace un test, te asigna una cartera de fondos indexados o ETF según tu perfil y la reequilibra por ti.',
      para: 'Quien quiere invertir bien sin dedicar tiempo ni tomar decisiones de cartera.',
      coste: 'Coste total habitual entre 0,4 % y 0,9 % al año (gestión + custodia + fondos).',
      fiscal: 'Si la cartera es de fondos, los cambios internos no tributan. Tributas al retirar dinero con ganancia.',
      liq: 'Media: retirar tarda varios días', min: 'Desde unos cientos de euros, según la entidad',
      riesgo: 'El de la cartera que te asignen. La comodidad tiene un coste: unas décimas más al año que hacerlo tú.',
      elegir: ['Coste total anual, todo incluido', 'Que esté autorizado y supervisado por la CNMV', 'Cuántos perfiles ofrece y si puedes cambiarlo', 'Reequilibrio automático y aportaciones periódicas'],
      error: 'Elegir un perfil más arriesgado del que aguantas y retirarlo todo en la primera caída.' },
    { id: 'acciones', n: 'Acciones', s: 'Trozos de empresas concretas', g: 'satelite', r: 4, h: 7, c: '255,128,151',
      k: ['accion', 'acciones', 'bolsa', 'empresas cotizadas', 'dividendos', 'dividendo'],
      que: 'Comprar una acción es ser dueño de una parte de una empresa. Ganas si la empresa vale más con el tiempo o reparte dividendos.',
      para: 'Quien disfruta analizando empresas y acepta que una sola puede ir muy mal. Mejor como parte pequeña de la cartera.',
      coste: 'Comisión de compraventa, custodia en algunos brókeres y cambio de divisa si es extranjera.',
      fiscal: 'Ganancias y dividendos tributan en la base del ahorro (19 % a 30 %). Los dividendos llevan retención del 19 %. Las pérdidas compensan ganancias (cuidado con la regla de los dos meses si recompras).',
      liq: 'Alta en empresas grandes; baja en pequeñas', min: 'El precio de una acción o una fracción',
      riesgo: 'Alto y concentrado: una empresa puede perder el 80 % o quebrar aunque el mercado suba.',
      elegir: ['Entiende de qué vive la empresa y por qué ganará dinero en 10 años', 'Deuda razonable y beneficios estables', 'No más de un 5 % de tu cartera en una sola empresa', 'Diversifica por sectores y países'],
      error: 'Comprar por un consejo de redes sociales o porque «ya ha caído mucho».' },
    { id: 'rentafija', n: 'Renta fija y Letras', s: 'Prestas dinero a Estados o empresas', g: 'defensa', r: 2, h: 1, c: '143,227,176',
      k: ['renta fija', 'bono', 'bonos', 'letras', 'letras del tesoro', 'deuda publica', 'tesoro', 'obligaciones'],
      que: 'Prestas dinero a un Estado o empresa a cambio de un interés y de que te lo devuelvan en una fecha. Las Letras del Tesoro son deuda del Estado a menos de 18 meses.',
      para: 'La parte tranquila de la cartera y el dinero con fecha de uso cercana.',
      coste: 'Bajo si compras directo al Tesoro. Fondos de renta fija: TER habitual entre 0,1 % y 0,6 %.',
      fiscal: 'Los intereses tributan en la base del ahorro (19 % a 30 %). Las Letras del Tesoro no tienen retención, pero se declaran igual.',
      liq: 'Media: si vendes antes del vencimiento, el precio puede ser menor', min: 'Letras: 1.000 € nominales',
      riesgo: 'Bajo si es deuda pública de calidad y la mantienes a vencimiento. Si suben los tipos, el precio de los bonos largos cae.',
      elegir: ['Plazo parecido a cuándo necesitarás el dinero', 'Calidad del emisor por encima del interés', 'Cuanto más largo el plazo, más se mueve el precio', 'Para diversificar, mejor un fondo que un solo bono de empresa'],
      error: 'Pensar que «fija» significa que no puede bajar: el precio se mueve hasta el vencimiento.' },
    { id: 'depositos', n: 'Depósitos y cuentas remuneradas', s: 'Interés conocido y capital protegido', g: 'defensa', r: 1, h: 0, c: '200,210,225',
      k: ['deposito', 'depositos', 'cuenta remunerada', 'cuentas remuneradas', 'plazo fijo', 'cuenta de ahorro'],
      que: 'Dejas tu dinero en un banco a cambio de un interés pactado. En el depósito lo bloqueas un plazo; en la cuenta remunerada lo tienes disponible.',
      para: 'El fondo de emergencia y el dinero que vas a usar en menos de 2 o 3 años.',
      coste: 'Normalmente ninguno. Mira si exigen nómina, recibos o productos vinculados.',
      fiscal: 'Los intereses tributan en la base del ahorro, con retención del 19 %.',
      liq: 'Cuenta: inmediata. Depósito: al vencer, o antes con penalización', min: 'Desde 0 €',
      riesgo: 'Muy bajo: los fondos de garantía de depósitos de la UE cubren hasta 100.000 € por titular y entidad. El riesgo real es perder contra la inflación.',
      elegir: ['TAE real y hasta qué saldo se aplica', 'Si la oferta es solo de bienvenida y cuánto dura', 'Condiciones de vinculación', 'País del fondo de garantía que te cubre'],
      error: 'Dejar aquí durante décadas el dinero que no vas a necesitar: la inflación lo va reduciendo.' },
    { id: 'monetarios', n: 'Fondos monetarios', s: 'Liquidez con interés de mercado', g: 'defensa', r: 1, h: 0, c: '180,230,200',
      k: ['monetario', 'monetarios', 'fondo monetario', 'fondos monetarios'],
      que: 'Fondos que invierten en deuda a muy corto plazo. Su valor apenas se mueve y rinden parecido al tipo de interés oficial.',
      para: 'Aparcar liquidez dentro de tu plataforma de fondos mientras decides, o como parte estable de la cartera.',
      coste: 'TER habitual entre 0,05 % y 0,30 %.',
      fiscal: 'Como cualquier fondo en España: traspaso sin impuestos hacia otros fondos; tributas al reembolsar.',
      liq: 'Alta: reembolso en 1 o 2 días', min: 'Desde 1 €, según plataforma',
      riesgo: 'Muy bajo, pero no están cubiertos por el fondo de garantía de depósitos y su rentabilidad baja cuando bajan los tipos.',
      elegir: ['TER bajo: en este tipo de fondo cada décima cuenta', 'Deuda de alta calidad y vencimiento medio corto', 'En euros, para no asumir riesgo de divisa'],
      error: 'Confundirlos con un depósito garantizado.' },
    { id: 'pensiones', n: 'Planes de pensiones', s: 'Ahorro para la jubilación con ventaja fiscal', g: 'nucleo', r: 3, h: 10, c: '232,199,101',
      k: ['plan de pensiones', 'planes de pensiones', 'pensiones', 'jubilacion', 'plan de empleo', 'epsv'],
      que: 'Un vehículo de ahorro a muy largo plazo: lo que aportas reduce tu base imponible del IRPF hoy, y pagas impuestos cuando lo rescatas.',
      para: 'Quien tiene un tipo de IRPF alto ahora y espera uno menor al jubilarse, y no necesitará ese dinero antes.',
      coste: 'Muy variable: desde 0,2 %-0,5 % en planes indexados hasta más del 1,5 % en planes tradicionales.',
      fiscal: 'La aportación individual que desgrava está limitada (1.500 € al año en la normativa general, ampliable con planes de empresa). El rescate tributa como rendimiento del trabajo, no del ahorro.',
      liq: 'Muy baja: jubilación, supuestos excepcionales o aportaciones con más de 10 años', min: 'Desde unos 30 € al mes',
      riesgo: 'El de su cartera, más el riesgo de iliquidez y el de cambios en la ley.',
      elegir: ['Comisiones totales bajas (marcan la diferencia en 30 años)', 'Cartera indexada y global si el plazo es largo', 'Compara tu tipo marginal de hoy con el que tendrás al rescatar', 'Aprovecha primero el plan de empresa si tu empleador aporta'],
      error: 'Elegirlo solo por el regalo o la desgravación sin mirar la comisión.' },
    { id: 'inmobiliario', n: 'Inmobiliario cotizado y crowdfunding', s: 'Ladrillo sin comprar un piso', g: 'satelite', r: 4, h: 7, c: '255,170,120',
      k: ['inmobiliario', 'socimi', 'socimis', 'reit', 'reits', 'crowdfunding inmobiliario', 'ladrillo', 'inmuebles', 'pisos', 'vivienda'],
      que: 'SOCIMI y REIT son empresas cotizadas que alquilan inmuebles y reparten la mayor parte del beneficio. El crowdfunding inmobiliario financia proyectos concretos entre muchos inversores.',
      para: 'Quien quiere exposición al sector inmobiliario con poco capital y sin gestionar inquilinos.',
      coste: 'Cotizadas: como una acción o un ETF. Crowdfunding: comisiones de la plataforma (a menudo sobre el beneficio).',
      fiscal: 'Dividendos y ganancias en la base del ahorro (19 % a 30 %).',
      liq: 'Cotizadas: alta. Crowdfunding: muy baja, hasta que acaba el proyecto', min: 'Desde decenas o cientos de euros',
      riesgo: 'Sensible a los tipos de interés y al ciclo. En crowdfunding, además, riesgo de retraso o impago del promotor.',
      elegir: ['Diversificado por tipo de inmueble y país (un índice mejor que una sola empresa)', 'Deuda de la sociedad moderada', 'Crowdfunding: plataforma autorizada por la CNMV e historial de proyectos fallidos'],
      error: 'Creer que es tan estable como tener un piso: en bolsa cae igual que el resto.' },
    { id: 'oro', n: 'Oro y materias primas', s: 'Diversificador que no da rentas', g: 'diversif', r: 3, h: 7, c: '255,214,102',
      k: ['oro', 'materias primas', 'commodities', 'plata', 'metales'],
      que: 'El oro no produce beneficios ni intereses: su valor depende de lo que otros paguen por él. Suele comportarse distinto a la bolsa en las crisis.',
      para: 'Una parte pequeña de la cartera para diversificar, no para hacerse rico.',
      coste: 'ETC de oro: 0,12 %-0,40 % al año. Oro físico: sobreprecio de compra y custodia.',
      fiscal: 'La ganancia al vender tributa en la base del ahorro. El oro de inversión está exento de IVA.',
      liq: 'Alta en productos cotizados; menor en físico', min: 'Desde decenas de euros en cotizados',
      riesgo: 'Puede pasar más de una década sin subir. Las materias primas son muy volátiles.',
      elegir: ['Que esté respaldado por metal físico', 'Coste anual bajo', 'Limita el peso total a un porcentaje pequeño y fijo'],
      error: 'Comprarlo cuando sale en todas las noticias, después de una gran subida.' },
    { id: 'cripto', n: 'Criptoactivos', s: 'Muy volátil: solo lo que puedas perder', g: 'satelite', r: 5, h: 5, c: '196,30,58',
      k: ['cripto', 'criptos', 'criptomoneda', 'criptomonedas', 'criptoactivos', 'bitcoin', 'ethereum', 'btc', 'eth'],
      que: 'Activos digitales sin beneficios ni garantía detrás: su precio depende solo de la oferta y la demanda.',
      para: 'Quien acepta poder perder todo lo invertido y lo limita a una parte muy pequeña de su patrimonio.',
      coste: 'Comisión de compraventa (0,1 %-1,5 %), horquilla y costes de retirada.',
      fiscal: 'Cada venta o permuta con ganancia tributa en la base del ahorro. Con más de 50.000 € en plataformas extranjeras hay obligación informativa (modelo 721).',
      liq: 'Alta en las grandes; baja en las pequeñas', min: 'Desde 1 €',
      riesgo: 'Máximo: caídas del 70 %-80 % son habituales. Sin fondo de garantía. Riesgo de plataforma, de fraude y de pérdida de claves.',
      elegir: ['Proveedor registrado y sujeto a la normativa europea (MiCA)', 'Nunca con dinero prestado ni apalancado', 'Decide el porcentaje máximo antes de comprar y no lo superes', 'Desconfía de rentabilidades garantizadas: es la señal típica de estafa'],
      error: 'Entrar por miedo a quedarse fuera después de una subida fuerte.' },
    { id: 'p2p', n: 'Crowdlending', s: 'Prestas a empresas o particulares', g: 'satelite', r: 5, h: 3, c: '200,150,255',
      k: ['crowdlending', 'p2p', 'prestamos entre particulares', 'prestamos participativos'],
      que: 'Prestas pequeñas cantidades a muchas empresas o personas a través de una plataforma, a cambio de un interés.',
      para: 'Perfiles con experiencia que quieren una pequeña parte de alto riesgo y alto interés.',
      coste: 'Comisiones de la plataforma sobre intereses o sobre el capital.',
      fiscal: 'Los intereses tributan en la base del ahorro.',
      liq: 'Baja: recuperas según se devuelve el préstamo', min: 'Desde 10-50 € por préstamo',
      riesgo: 'Alto: impagos y riesgo de que la propia plataforma cierre. Sin fondo de garantía.',
      elegir: ['Plataforma autorizada en la UE', 'Reparte en muchos préstamos pequeños', 'Mira la tasa real de impago, no el interés anunciado'],
      error: 'Fiarse de la «garantía de recompra» como si fuera un depósito.' }
  ];
  var BY = {}; V.forEach(function (v) { BY[v.id] = v; });
  var RIESGO = ['', 'Muy bajo', 'Bajo', 'Medio', 'Alto', 'Muy alto'];
  var AVISO = 'Información educativa por tipo de inversión. No es una recomendación personalizada ni de productos concretos.';

  function find(text) {   // tipos mencionados en un texto, en orden de aparición
    var t = ' ' + norm(text).replace(/[^a-z0-9 ]/g, ' ') + ' ', hits = [];
    V.forEach(function (v) { var best = -1; v.k.forEach(function (k) { var i = t.indexOf(' ' + norm(k) + ' '); if (i >= 0 && (best < 0 || i < best)) best = i; }); if (best >= 0) hits.push([best, v]); });
    hits.sort(function (a, b) { return a[0] - b[0]; });
    var ids = hits.map(function (h) { return h[1].id; });
    // «fondos» a secas no debe duplicar a «fondos monetarios» o «fondos indexados» ya detectados por su nombre completo
    if (ids.indexOf('monetarios') >= 0 && ids.indexOf('indexados') >= 0 && !/index/.test(t) && !/fondos? de inversion/.test(t)) ids.splice(ids.indexOf('indexados'), 1);
    return ids;
  }
  function get(id) { return BY[id] || BY[find(id)[0]] || null; }

  /* ---------- Textos (markdown para el chat) ---------- */
  function mdVeh(v) {
    return '## ' + v.n + '\n\n' + v.que + '\n\n' +
      '- **Para quién:** ' + v.para + '\n- **Costes:** ' + v.coste + '\n- **Impuestos en España:** ' + v.fiscal + '\n- **Liquidez:** ' + v.liq +
      '\n- **Riesgo:** ' + RIESGO[v.r] + ' (' + v.r + ' de 5). ' + v.riesgo + '\n- **Plazo razonable:** ' + (v.h ? 'a partir de ' + v.h + ' año' + (v.h > 1 ? 's' : '') : 'cualquiera, también corto') +
      '\n\n**Cómo elegir uno (criterios, no productos):**\n' + v.elegir.map(function (e) { return '- ' + e; }).join('\n') + '\n\n**Error típico:** ' + v.error + '\n\n*' + AVISO + '*';
  }
  var ROWS = [['Qué es', 'que'], ['Para quién', 'para'], ['Costes', 'coste'], ['Impuestos en España', 'fiscal'], ['Liquidez', 'liq'], ['Mínimo', 'min']];
  function verdict(a, b) {
    var out = [];
    if (a.r !== b.r) { var lo = a.r < b.r ? a : b, hi = a.r < b.r ? b : a; out.push('**' + lo.n + '** tiene menos riesgo (' + lo.r + ' de 5 frente a ' + hi.r + ').'); }
    else out.push('Los dos tienen un riesgo parecido (' + a.r + ' de 5).');
    if (a.h !== b.h) { var sh = a.h < b.h ? a : b; out.push('Para plazos cortos encaja mejor **' + sh.n + '**.'); }
    var pair = [a.id, b.id].sort().join('+');
    var SP = {
      'etf+indexados': 'En España la gran diferencia es fiscal: los **fondos indexados** se pueden traspasar sin pagar impuestos y los **ETF** no. Los ETF suelen ser algo más baratos y hay más variedad. Para aportar cada mes y olvidarte, lo habitual es el fondo; para carteras grandes o índices que no existen como fondo, el ETF.',
      'indexados+robo': 'El **roboadvisor** es una cartera de indexados que alguien gestiona por ti a cambio de unas décimas más al año. Si no quieres decidir nada, compensa; si te ves capaz de elegir 2 o 3 fondos y reequilibrar una vez al año, hacerlo tú sale más barato.',
      'depositos+rentafija': 'El **depósito** tiene garantía hasta 100.000 € y no cambia de valor. Las **Letras** las respalda el Estado, pueden vender­se antes con ganancia o pérdida y no llevan retención.',
      'depositos+monetarios': 'El **depósito** está garantizado y fija el interés; el **fondo monetario** sigue al tipo oficial, no está garantizado y permite traspasos sin impuestos a otros fondos.',
      'acciones+etf': 'Con **acciones** apuestas por empresas concretas; con un **ETF** amplio compras cientos a la vez. Lo habitual es que el ETF sea el núcleo y las acciones, si te gustan, una parte pequeña.',
      'acciones+indexados': 'Con **acciones** eliges empresas; con **fondos indexados** las compras todas. La mayoría de inversores particulares obtiene mejor resultado con el índice.',
      'indexados+pensiones': 'El **plan de pensiones** desgrava hoy pero bloquea el dinero y tributa como salario al rescatarlo. El **fondo indexado** no desgrava, pero es líquido y tributa menos al vender. Muchos usan los dos.',
      'cripto+oro': 'Ninguno produce rentas. El **oro** tiene siglos de historia como refugio y una volatilidad media; los **criptoactivos** pueden caer un 70 % en meses. En una cartera prudente, ambos pesan poco.'
    };
    if (SP[pair]) out.unshift(SP[pair]);
    return out;
  }
  function mdCmp(a, b) {
    var s = '## ' + a.n + ' frente a ' + b.n + '\n\n' + verdict(a, b).join(' ') + '\n';
    ROWS.concat([['Riesgo', null]]).forEach(function (r) {
      var va = r[1] ? a[r[1]] : RIESGO[a.r] + ' (' + a.r + ' de 5)', vb = r[1] ? b[r[1]] : RIESGO[b.r] + ' (' + b.r + ' de 5)';
      s += '\n**' + r[0] + '**\n- ' + a.n + ': ' + va + '\n- ' + b.n + ': ' + vb + '\n';
    });
    return s + '\n*' + AVISO + '*';
  }

  /* ---------- Entender una frase del chat ---------- */
  function intent(text) {
    var t = norm(text), ids = find(text);
    if (/(\bcompro\b|\bvendo\b|comprar ya|vender ya|\bentro\b|me meto|all in|apalanc)/.test(t)) return null;   // decisiones de compra o venta: las atiende el control de riesgo de Orión
    if (ids.length >= 2 && /(\bvs\b|versus|frente a|compar|diferenc|mejor| o | u |cual )/.test(' ' + t + ' ') && !/plan|repart|cartera|organiz/.test(t)) return { k: 'cmp', a: ids[0], b: ids[1] };
    if (/(plan|organiz|repart|cartera|como invierto|donde invert|quiero invertir|distribu|cuanto (meto|invierto|pongo))/.test(t)) return null;   // repartos y planes personales: los atiende Orión con su filtro educativo
    if (/(tipos? de inversion|en que puedo invertir|opciones para invertir|donde puedo invertir|que tipos)/.test(t)) return { k: 'list' };
    if (ids.length === 1 && (/(que es|que son|como funciona|explica|hablame|cuentame|consejos?|como elegir|como elijo|merece la pena|ventajas|riesgos?|fiscalidad|impuestos|tribut|comision|cuanto cuesta|costes?|invertir en)/.test(t) || t.split(/\s+/).length <= 3)) return { k: 'veh', id: ids[0] };
    return null;
  }
  function answer(text) {
    var it = intent(text); if (!it) return null;
    if (it.k === 'veh') { var v = BY[it.id], other = v.g === 'nucleo' ? (v.id === 'etf' ? 'indexados' : 'etf') : v.g === 'defensa' ? (v.id === 'depositos' ? 'rentafija' : 'depositos') : 'indexados';
      return { t: mdVeh(v), id: 'v3-veh-' + v.id, qr: [{ l: 'Comparar con ' + BY[other].n, q: 'Compara ' + v.n + ' con ' + BY[other].n }, { l: 'Sus riesgos', q: '¿Qué riesgos tiene ' + v.n.toLowerCase() + '?' }, { l: 'Ver todos los tipos', q: '¿Qué tipos de inversión hay?' }] }; }
    if (it.k === 'cmp') return { t: mdCmp(BY[it.a], BY[it.b]), id: 'v3-cmp', qr: [{ l: 'Ver todos los tipos', q: '¿Qué tipos de inversión hay?' }] };
    if (it.k === 'list') return { t: '## Tipos de inversión\n\nOrdenados de menor a mayor riesgo. Pregúntame por cualquiera o pídeme que compare dos.\n\n' + V.slice().sort(function (a, b) { return a.r - b.r; }).map(function (v) { return '- **' + v.n + '** · riesgo ' + v.r + ' de 5 · ' + v.s; }).join('\n') + '\n\n*' + AVISO + '*', id: 'v3-list', qr: [{ l: 'ETF o fondos indexados', q: 'Compara ETF con fondos indexados' }, { l: 'Ver los 3 perfiles ficticios', q: 'Plan de inversión general por fases' }] };

    return null;
  }

  LV.orionPro = { V: V, get: get, find: find, mdVeh: mdVeh, mdCmp: mdCmp, verdict: verdict, intent: intent, answer: answer, RIESGO: RIESGO, AVISO: AVISO, eur: eur, esc: esc };

  /* ---------- Conexión con el agente ---------- */
  function llmOn() { try { var c = LV.brain && LV.brain._cfg; c = typeof c === 'function' ? c() : c; return !!(c && c.mode && c.mode !== 'off'); } catch (e) { return false; } }
  function wire() {
    var T = LV.orionTools, A = LV.orionAgent, PR = LV.orionPrompt;
    if (T && T.register && !(T.get && T.get('tipos_inversion'))) {
      var ids = V.map(function (v) { return v.id; });
      try {
        T.register({ name: 'tipos_inversion', label: 'Consulto la guía de tipos de inversión', kind: 'lectura', timeout: 4000,
          description: 'Ficha educativa de un tipo de inversión (qué es, para quién, costes, fiscalidad en España, liquidez, riesgo, criterios para elegir). Sin tipo, devuelve la lista completa. Nunca devuelve productos concretos.',
          schema: { type: 'object', properties: { tipo: { type: 'string', enum: ids, description: 'Tipo de inversión' } } },
          run: async function (a) { var v = a && a.tipo && get(a.tipo); return v ? { tipo: v.id, nombre: v.n, que_es: v.que, para_quien: v.para, costes: v.coste, fiscalidad_es: v.fiscal, liquidez: v.liq, minimo: v.min, riesgo_1a5: v.r, riesgo: v.riesgo, plazo_min_anios: v.h, criterios: v.elegir, error_tipico: v.error, aviso: AVISO } : { tipos: V.map(function (v) { return { tipo: v.id, nombre: v.n, resumen: v.s, riesgo_1a5: v.r }; }), aviso: AVISO }; } });
        T.register({ name: 'comparar_inversiones', label: 'Comparo dos tipos de inversión', kind: 'lectura', timeout: 4000,
          description: 'Compara dos tipos de inversión (por ejemplo ETF frente a fondos indexados) en costes, fiscalidad española, liquidez, riesgo y para quién encaja cada uno.',
          schema: { type: 'object', properties: { a: { type: 'string', enum: ids }, b: { type: 'string', enum: ids } }, required: ['a', 'b'] },
          run: async function (x) { var a = get(x.a), b = get(x.b); if (!a || !b) return { error: 'Tipo no reconocido', tipos: ids }; return { resumen: verdict(a, b), comparativa: mdCmp(a, b) }; } });
      } catch (e) {}
    }
    if (PR && PR.system && !PR.__v3) {
      var os = PR.system; PR.__v3 = 1;
      PR.system = function () {
        var s = os.apply(this, arguments);
        return s + '\n\n## Orión Pro: tipos de inversión\nTienes dos herramientas más: `tipos_inversion` (ficha de ETF, fondos indexados, roboadvisor, acciones, renta fija y Letras, depósitos, monetarios, planes de pensiones, inmobiliario, oro, criptoactivos, crowdlending) y `comparar_inversiones`.\n- Si preguntan por un tipo de inversión o por sus impuestos en España, usa `tipos_inversion` y responde con sus datos.\n- Si dudan entre dos, usa `comparar_inversiones`.\n- Si piden un plan o un reparto para su dinero, no lo hagas: explica los criterios generales y enséñalo con los perfiles ficticios.\n- Para datos de mercado usa las herramientas de mercado y di siempre la fecha y la fuente del dato; si es simulado, dilo.\n- Habla siempre de tipos de activo y criterios. Nunca nombres productos, ISIN, gestoras, brókeres ni des órdenes de compra o venta.';
      };
    }
    if (A && A.run && !A.__v3) {
      var orun = A.run; A.__v3 = 1;
      A.run = async function (text, cb, opts) {
        var r = null; try { if (!llmOn() && !(LV.orionAI && LV.orionAI.thinking()) && !(opts && opts.resume)) r = answer(text); } catch (e) { r = null; }
        if (!r) return orun.apply(this, arguments);
        var tr = [{ t: 'Observo: ' + (r.id === 'v3-cmp' ? 'quieres comparar dos tipos de inversión' : 'preguntas por un tipo de inversión'), s: 'ok' }, { t: 'Actúo: consulto mi guía de tipos de inversión', s: 'ok' }, { t: 'Evalúo: sin productos concretos ni órdenes de compra o venta', s: 'ok' }];
        try { cb && cb.step && cb.step(tr); } catch (e) {}
        try { LV.orionMemory && LV.orionMemory.storeTurn && LV.orionMemory.storeTurn(text, r.t, {}).catch(function () {}); } catch (e) {}
        return { t: r.t, qr: r.qr || [], who: 'trade', id: r.id, via: 'Orión Pro', tr: tr, run: 'v3' + Date.now().toString(36) };
      };
    }
  }

  /* ---------- Panel visual (hoja sobre la galaxia) ---------- */
  var sheet = null, st = { tab: 'tipos', veh: null, a: 'etf', b: 'indexados' };
  try { localStorage.removeItem('lv_v3_plan'); } catch (e) {}   // plan antiguo de v11: ya no se usa
  function riskDots(r) { var s = '<span class="v3-risk" aria-label="Riesgo ' + r + ' de 5">'; for (var i = 1; i <= 5; i++) s += '<i' + (i <= r ? ' class="on"' : '') + '></i>'; return s + '</span>'; }
  function hTipos() {
    if (st.veh && BY[st.veh]) { var v = BY[st.veh];
      return '<button class="v3-lnk" data-v3="veh" data-id="">‹ Todos los tipos</button><div class="v3-vh" style="--mc:' + v.c + '"><h3>' + esc(v.n) + '</h3>' + riskDots(v.r) + '<p>' + esc(v.que) + '</p></div>' +
        '<dl class="v3-dl">' + [['Para quién', v.para], ['Costes', v.coste], ['Impuestos en España', v.fiscal], ['Liquidez', v.liq], ['Mínimo', v.min], ['Riesgo', RIESGO[v.r] + '. ' + v.riesgo], ['Plazo razonable', v.h ? 'A partir de ' + v.h + ' año' + (v.h > 1 ? 's' : '') : 'Cualquiera, también corto']].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
        '<h4>Cómo elegir uno</h4><ul class="v3-ck">' + v.elegir.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul><p class="v3-warn"><b>Error típico:</b> ' + esc(v.error) + '</p>' +
        '<div class="v3-row"><button class="v3-btn" data-v3="ask" data-q="' + esc('Tengo dudas sobre ' + v.n.toLowerCase() + ': ') + '">Preguntar a Orión</button><button class="v3-btn gh" data-v3="cmpw" data-id="' + v.id + '">Comparar</button></div>';
    }
    return '<p class="v3-lead">Toca un tipo para ver cómo funciona, cuánto cuesta, cómo tributa en España y cómo elegir uno.</p><div class="v3-grid">' + V.map(function (v) { return '<button class="v3-card" data-v3="veh" data-id="' + v.id + '" style="--mc:' + v.c + '"><b>' + esc(v.n) + '</b><small>' + esc(v.s) + '</small>' + riskDots(v.r) + '</button>'; }).join('') + '</div>';
  }
  function opts(sel) { return V.map(function (v) { return '<option value="' + v.id + '"' + (v.id === sel ? ' selected' : '') + '>' + esc(v.n) + '</option>'; }).join(''); }
  function hCmp() {
    var a = BY[st.a], b = BY[st.b];
    var h = '<div class="v3-pick"><select data-v3c="a" aria-label="Primer tipo">' + opts(st.a) + '</select><span>frente a</span><select data-v3c="b" aria-label="Segundo tipo">' + opts(st.b) + '</select></div>';
    if (a === b) return h + '<p class="v3-lead">Elige dos tipos distintos.</p>';
    h += '<div class="v3-verd">' + verdict(a, b).map(function (x) { return '<p>' + esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</p>'; }).join('') + '</div>';
    h += '<div class="v3-tbl"><div class="v3-th"><span></span><b style="--mc:' + a.c + '">' + esc(a.n) + '</b><b style="--mc:' + b.c + '">' + esc(b.n) + '</b></div>' +
      '<div class="v3-tr"><span>Riesgo</span><div>' + riskDots(a.r) + '</div><div>' + riskDots(b.r) + '</div></div>' +
      ROWS.slice(1).map(function (r) { return '<div class="v3-tr"><span>' + r[0] + '</span><div>' + esc(a[r[1]]) + '</div><div>' + esc(b[r[1]]) + '</div></div>'; }).join('') +
      '<div class="v3-tr"><span>Plazo</span><div>' + (a.h ? a.h + '+ años' : 'Cualquiera') + '</div><div>' + (b.h ? b.h + '+ años' : 'Cualquiera') + '</div></div></div>';
    return h;
  }
  function render() {
    if (!sheet) return;
    var tabs = [['tipos', 'Tipos de inversión'], ['cmp', 'Comparar']];
    var body = sheet.querySelector('.v3-bd'), sc = body ? body.scrollTop : 0, keep = st.__keep; st.__keep = 0;
    sheet.innerHTML = '<div class="v3-sh" role="dialog" aria-modal="true" aria-label="Orión Pro"><header><div><b>ORIÓN PRO</b><small>Guía por tipo de inversión</small></div><button class="v3-x" data-v3="close" aria-label="Cerrar">×</button></header>' +
      '<nav class="v3-tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" aria-selected="' + (st.tab === t[0]) + '" class="' + (st.tab === t[0] ? 'on' : '') + '" data-v3="tab" data-id="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="v3-bd">' + (st.tab === 'cmp' ? hCmp() : hTipos()) + '<p class="v3-fine v3-leg2">' + AVISO + ' Orión no nombra productos, gestoras ni brókeres.</p></div></div>';
    if (keep) sheet.querySelector('.v3-bd').scrollTop = sc;
  }
  function open(tab, veh) {
    if (tab) st.tab = tab; if (veh !== undefined) st.veh = veh;
    if (!sheet) { sheet = document.createElement('div'); sheet.className = 'v3-sheet'; document.body.appendChild(sheet); sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); }); sheet.addEventListener('change', onChange); sheet.addEventListener('input', onInput); }
    render(); requestAnimationFrame(function () { sheet.classList.add('on'); }); var x = sheet.querySelector('.v3-x'); x && x.focus();
  }
  function close() { if (!sheet) return; sheet.classList.remove('on'); var s = sheet; sheet = null; setTimeout(function () { s.remove(); }, 260); }
  function say(q, send) {
    close();
    var go = function () { var inp = document.getElementById('op-in'); if (!inp) return false; inp.value = q; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); if (send) { var f = document.getElementById('op-form'); if (f) { if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } } return true; };
    if (!go()) { try { LV.orionGalaxy && LV.orionGalaxy.talk && LV.orionGalaxy.talk(); } catch (e) {} setTimeout(go, 500); }
  }
  function onInput() {}
  function onChange(e) {
    var t = e.target, c = t.getAttribute('data-v3c');
    if (c) { st[c] = t.value; st.__keep = 1; render(); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-v3]'); if (!b) return; var a = b.getAttribute('data-v3'), id = b.getAttribute('data-id');
    if (a === 'open') { open(id === 'cmp' ? 'cmp' : 'tipos', null); }
    else if (a === 'close') close();
    else if (a === 'tab') { st.tab = id === 'cmp' ? 'cmp' : 'tipos'; render(); }
    else if (a === 'veh') { st.veh = id || null; render(); }
    else if (a === 'cmpw') { st.a = id; st.b = id === 'etf' ? 'indexados' : id === 'indexados' ? 'etf' : BY[id].g === 'defensa' ? (id === 'depositos' ? 'rentafija' : 'depositos') : 'indexados'; st.tab = 'cmp'; render(); }
    else if (a === 'ask') say(b.getAttribute('data-q'), false);
    else if (a === 'say') say(b.getAttribute('data-q'), true);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet) { e.stopPropagation(); close(); } }, true);
  LV.orionPro.open = open; LV.orionPro.close = close;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  setTimeout(wire, 1500);
})();
/* ValidLance v3 · Compite PRO
   Lectura rápida del análisis de competencia: dónde ganas, dónde pierdes y en qué puedes diferenciarte.
   Usa las puntuaciones del propio análisis (estimaciones por tipo de rival) y los rivales reales que añadas tú. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DIMS = ['precio', 'facil', 'personal', 'confianza', 'rapidez'];
  var LB = { precio: 'Precio accesible', facil: 'Facilidad de uso', personal: 'Personalización', confianza: 'Confianza', rapidez: 'Rapidez de resultado' };
  var SH = { precio: 'Precio', facil: 'Facilidad', personal: 'Personalización', confianza: 'Confianza', rapidez: 'Rapidez' };
  /* Qué hacer para diferenciarte en cada eje, y cómo decirlo */
  var PLAY = {
    precio: { how: ['Ofrece un plan de entrada sin permanencia y con el precio a la vista', 'Cobra por resultado o por uso en vez de cuota fija', 'Quita lo que tu cliente no usa y baja el precio en vez de añadir funciones'], msg: 'lo mismo que necesitas, sin pagar por lo que no usas' },
    facil: { how: ['Que el primer resultado llegue en menos de 5 minutos, sin formación', 'Reduce el alta a 3 pasos y haz tú la configuración inicial', 'Plantillas listas para {aud}'], msg: 'funciona desde el primer día, sin curso ni instalación' },
    personal: { how: ['Especialízate solo en {aud}: su vocabulario, sus casos, sus plantillas', 'Añade una llamada o chat de puesta en marcha con una persona', 'Deja elegir 2 o 3 ajustes clave en vez de un producto único para todos'], msg: 'hecho para {aud}, no una herramienta genérica' },
    confianza: { how: ['Consigue 5 casos reales con nombre, foto y cifra, y ponlos arriba', 'Garantía de devolución o prueba sin tarjeta', 'Enseña quién está detrás y responde en menos de 24 horas'], msg: 'con garantía y casos reales que puedes comprobar' },
    rapidez: { how: ['Promete un plazo concreto y cúmplelo («listo en 48 horas»)', 'Automatiza el paso más lento de tus rivales', 'Entrega una primera versión útil hoy y mejora después'], msg: 'resultado en días, no en semanas' }
  };
  var TH = { precio: 'Precio', facil: 'Fácil', personal: 'A medida', confianza: 'Confianza', rapidez: 'Rápido' };
  var KEY = 'lv_v3_rivals';
  function mine() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveMine(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 8))); } catch (e) {} }
  var ui = { x: 'precio', y: 'personal', add: false };

  function data() {
    var R; try { R = LV.report(); } catch (e) { return null; }
    if (!R || !R.me || !R.comps || !R.comps.length) return null;
    try { var M = LV.analysis && LV.analysis.DIM_META; if (M) DIMS.forEach(function (d) { if (M[d] && (M[d].l || M[d].label)) LB[d] = M[d].l || M[d].label; }); } catch (e) {}
    var rivals = R.comps.map(function (c) { return { n: c.name, s: c.short || c.name, sc: c.sc, w: c.w || 10, kind: c.kind || '', direct: !!c.direct, price: c.price && c.price.l, thr: c.thrL || '', own: false, share: c.share || c.w || 10 }; });
    mine().forEach(function (m) { rivals.push({ n: m.n, s: m.n.length > 22 ? m.n.slice(0, 21) + '…' : m.n, sc: m.sc, w: 18, kind: 'Añadido por ti', direct: true, price: '', thr: '', own: true, share: 12 }); });
    var tw = rivals.reduce(function (s, r) { return s + r.w; }, 0) || 1, avg = {}, mx = {}, top = {};
    DIMS.forEach(function (d) { avg[d] = rivals.reduce(function (s, r) { return s + (r.sc[d] || 0) * r.w; }, 0) / tw; mx[d] = 0; rivals.forEach(function (r) { if ((r.sc[d] || 0) > mx[d]) { mx[d] = r.sc[d]; top[d] = r; } }); });
    var gaps = {}; ((R.market && R.market.gaps) || []).forEach(function (g) { gaps[g.d] = 1; });
    var aud = ''; try { aud = (LV.state.compite.ran.det.audience || '').trim(); } catch (e) {}
    var me = R.me.sc, dims = DIMS.map(function (d) {
      var diff = me[d] - avg[d], lead = me[d] >= mx[d], st = lead && diff >= .5 ? 'lead' : diff >= .75 ? 'edge' : diff <= -.75 ? 'weak' : 'par';
      return { d: d, me: me[d], avg: avg[d], mx: mx[d], top: top[d], diff: diff, gap: !!gaps[d], st: st, score: diff + (gaps[d] ? 1.2 : 0) + (lead ? .8 : 0) + (10 - mx[d]) * .15 };
    });
    var rank = dims.slice().sort(function (a, b) { return b.score - a.score; });
    var weak = dims.slice().sort(function (a, b) { return a.diff - b.diff; })[0];
    rivals.forEach(function (r) { r.win = DIMS.filter(function (d) { return r.sc[d] - me[d] >= 1; }).sort(function (a, b) { return (r.sc[b] - me[b]) - (r.sc[a] - me[a]); }); r.lose = DIMS.filter(function (d) { return me[d] - r.sc[d] >= 1; }).sort(function (a, b) { return (me[b] - r.sc[b]) - (me[a] - r.sc[a]); }); r.sim = DIMS.reduce(function (s, d) { return s + Math.abs(r.sc[d] - me[d]); }, 0); });
    return { R: R, name: R.me.name || R.name || 'Tu idea', me: me, rivals: rivals, avg: avg, mx: mx, dims: dims, rank: rank, weak: weak, aud: aud || 'tu cliente ideal', hasAud: !!aud };
  }
  function fill(s, D) { return s.replace(/\{aud\}/g, D.aud); }

  function radar(D) {
    var S = 250, c = S / 2, R = 84, n = DIMS.length, top = D.rivals.slice().sort(function (a, b) { return b.w - a.w; })[0];
    function pt(i, v) { var a = -Math.PI / 2 + i / n * Math.PI * 2; return [c + Math.cos(a) * R * v / 10, c + Math.sin(a) * R * v / 10]; }
    function poly(f) { return DIMS.map(function (d, i) { return pt(i, f(d)).map(function (x) { return x.toFixed(1); }).join(','); }).join(' '); }
    var s = '<svg viewBox="0 0 ' + S + ' ' + S + '" class="v3-radar" role="img" aria-label="Radar: tu idea frente a la media de rivales">';
    [2.5, 5, 7.5, 10].forEach(function (v) { s += '<polygon points="' + poly(function () { return v; }) + '" class="gd"/>'; });
    DIMS.forEach(function (d, i) { var p = pt(i, 10), q = pt(i, 12.9); s += '<line x1="' + c + '" y1="' + c + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" class="gd"/><text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 3).toFixed(1) + '" text-anchor="' + (Math.abs(q[0] - c) < 8 ? 'middle' : q[0] > c ? 'start' : 'end') + '">' + SH[d] + '</text>'; });
    s += '<polygon points="' + poly(function (d) { return top.sc[d]; }) + '" class="t"/><polygon points="' + poly(function (d) { return D.avg[d]; }) + '" class="a"/><polygon points="' + poly(function (d) { return D.me[d]; }) + '" class="m"/>';
    DIMS.forEach(function (d, i) { var p = pt(i, D.me[d]); s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" class="md"/>'; });
    return s + '</svg><ul class="v3-lg"><li class="m"><i></i>Tu idea</li><li class="a"><i></i>Media de rivales</li><li class="t"><i></i>' + esc(top.s) + '</li></ul>';
  }
  function map(D) {
    var Wd = 320, Hd = 230, l = 34, r = 12, t = 12, b = 30, x = ui.x, y = ui.y;
    function X(v) { return l + (Wd - l - r) * v / 10; } function Y(v) { return Hd - b - (Hd - t - b) * v / 10; }
    var s = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" class="v3-map" role="img" aria-label="Mapa de posicionamiento">';
    s += '<rect x="' + X(5) + '" y="' + t + '" width="' + (X(10) - X(5)) + '" height="' + (Y(5) - t) + '" class="q"/>';
    [0, 5, 10].forEach(function (v) { s += '<line x1="' + X(v) + '" y1="' + t + '" x2="' + X(v) + '" y2="' + (Hd - b) + '" class="gd"/><line x1="' + l + '" y1="' + Y(v) + '" x2="' + (Wd - r) + '" y2="' + Y(v) + '" class="gd"/><text x="' + X(v) + '" y="' + (Hd - b + 12) + '" text-anchor="middle">' + v + '</text><text x="' + (l - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v + '</text>'; });
    s += '<text x="' + ((l + Wd - r) / 2) + '" y="' + (Hd - 3) + '" text-anchor="middle" class="ax">' + SH[x] + ' →</text><text transform="translate(9 ' + ((t + Hd - b) / 2) + ') rotate(-90)" text-anchor="middle" class="ax">' + SH[y] + ' →</text>';
    var used = [];
    D.rivals.forEach(function (rv, i) { var px = X(rv.sc[x]), py = Y(rv.sc[y]), k = Math.round(px / 6) + ':' + Math.round(py / 6); while (used.indexOf(k) >= 0) { py -= 9; px += 5; k = Math.round(px / 6) + ':' + Math.round(py / 6); } used.push(k);
      s += '<g class="rvl' + (rv.own ? ' own' : '') + '"><circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + (5 + Math.sqrt(rv.share || 8)).toFixed(1) + '"/><text x="' + px.toFixed(1) + '" y="' + (py + 3).toFixed(1) + '" text-anchor="middle">' + (i + 1) + '</text></g>'; });
    var mx = X(D.me[x]), my = Y(D.me[y]);
    s += '<g class="me"><circle cx="' + mx + '" cy="' + my + '" r="11"/><circle cx="' + mx + '" cy="' + my + '" r="5"/><text x="' + mx + '" y="' + (my - 15) + '" text-anchor="middle">TÚ</text></g></svg>';
    return s + '<ol class="v3-ml">' + D.rivals.map(function (rv) { return '<li' + (rv.own ? ' class="own"' : '') + '>' + esc(rv.s) + '</li>'; }).join('') + '</ol>';
  }
  function heat(v, me) { var d = v - me; return d >= 2 ? 'h2' : d >= 1 ? 'h1' : d <= -2 ? 'l2' : d <= -1 ? 'l1' : 'eq'; }
  function table(D) {
    var s = '<div class="v3-tw"><table class="v3-ht"><thead><tr><th scope="col">Quién</th>' + DIMS.map(function (d) { return '<th scope="col">' + TH[d] + '</th>'; }).join('') + '</tr></thead><tbody><tr class="me"><th scope="row">Tú</th>' + DIMS.map(function (d) { return '<td><b>' + D.me[d] + '</b></td>'; }).join('') + '</tr>';
    D.rivals.forEach(function (r, i) { s += '<tr><th scope="row"><span>' + (i + 1) + '</span><em>' + esc(r.s) + '</em>' + (r.own ? '<button class="v3-del" data-v3cp="del" data-n="' + esc(r.n) + '" aria-label="Quitar ' + esc(r.n) + '">×</button>' : '') + '</th>' + DIMS.map(function (d) { return '<td class="' + heat(r.sc[d], D.me[d]) + '">' + r.sc[d] + '</td>'; }).join('') + '</tr>'; });
    return s + '</tbody></table></div><p class="v3-fine"><i class="k l"></i>Ahí ganas tú <i class="k h"></i>Ahí gana el rival · Puntuación de 0 a 10</p>';
  }
  function angles(D) {
    var best = D.rank.filter(function (x) { return x.st !== 'weak'; }).slice(0, 3); if (!best.length) best = D.rank.slice(0, 2);
    return best.map(function (a, i) {
      var tag = a.st === 'lead' ? 'Nadie te supera' : a.st === 'edge' ? 'Por encima de la media' : a.gap ? 'Hueco de mercado' : 'Empate: se puede ganar';
      var why = a.st === 'lead' ? 'Tienes ' + a.me + ' de 10 y el mejor rival llega a ' + a.mx + '.' : a.st === 'edge' ? 'Tienes ' + a.me + ' frente a una media de ' + a.avg.toFixed(1).replace('.', ',') + '. Solo te supera ' + esc(a.top.s) + ' (' + a.mx + ').' : 'Estás en ' + a.me + ' y la media en ' + a.avg.toFixed(1).replace('.', ',') + (a.gap ? '. El mercado lo atiende mal: quien lo resuelva primero se lo queda.' : '. Con un punto más pasarías a liderar.');
      return '<article class="v3-an ' + a.st + '"><header><span>' + (i + 1) + '</span><div><b>' + LB[a.d] + '</b><small>' + tag + '</small></div><em>' + (a.diff >= 0 ? '+' : '−') + Math.abs(a.diff).toFixed(1).replace('.', ',') + '</em></header><p>' + why + '</p><ul>' + PLAY[a.d].how.slice(0, 2).map(function (h) { return '<li>' + esc(fill(h, D)) + '</li>'; }).join('') + '</ul></article>';
    }).join('');
  }
  function cards(D) {
    return D.rivals.slice().sort(function (a, b) { return (b.own - a.own) || (b.w - a.w); }).slice(0, 3).map(function (r) {
      var atk = r.lose[0] || D.rank[0].d;
      return '<article class="v3-bc"><header><b>' + esc(r.n) + '</b><small>' + esc([r.kind, r.price, r.thr].filter(Boolean).join(' · ')) + '</small></header>' +
        '<div><span class="h">Te gana en</span><p>' + (r.win.length ? r.win.map(function (d) { return SH[d] + ' (' + r.sc[d] + ' frente a ' + D.me[d] + ')'; }).join(', ') : 'Nada claro: estáis muy parejos') + '</p></div>' +
        '<div><span class="l">Le ganas en</span><p>' + (r.lose.length ? r.lose.map(function (d) { return SH[d] + ' (' + D.me[d] + ' frente a ' + r.sc[d] + ')'; }).join(', ') : 'Todavía en nada: necesitas un ángulo propio') + '</p></div>' +
        '<div><span class="gg">Tu frase frente a ellos</span><p>«' + esc(cap(fill(PLAY[atk].msg, D))) + '.»</p></div></article>';
    }).join('');
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function sentence(D) {
    var a = D.rank[0], b = D.rank[1], rv = D.rivals.slice().sort(function (x, y) { return y.w - x.w; })[0], wk = DIMS.slice().sort(function (p, q) { return rv.sc[p] - rv.sc[q]; })[0];
    return 'Para ' + D.aud + ', ' + D.name + ' es la opción que destaca en ' + LB[a.d].toLowerCase() + (b && b.st !== 'weak' ? ' y ' + LB[b.d].toLowerCase() : '') + ': ' + fill(PLAY[a.d].msg, D) + '. A diferencia de ' + rv.n.toLowerCase() + ', que flojea en ' + LB[wk].toLowerCase() + '.';
  }
  function links(D) {
    var q = (D.hasAud ? D.aud + ' ' : '') + (D.R.name || D.name), e = encodeURIComponent, loc = D.R.scope && (D.R.scope.id === 'local' || D.R.scope === 'local');
    var L = [['Buscar alternativas', 'https://www.google.com/search?q=' + e('alternativas ' + q)], ['Opiniones de clientes', 'https://www.google.com/search?q=' + e(q + ' opiniones')], ['Precios de rivales', 'https://www.google.com/search?q=' + e(q + ' precios')]];
    if (loc) L.push(['Negocios en tu zona', 'https://www.google.com/maps/search/' + e(q)]);
    return L.map(function (l) { return '<a class="v3-ln" href="' + l[1] + '" target="_blank" rel="noopener noreferrer">' + l[0] + ' ↗</a>'; }).join('');
  }
  function html(D) {
    var top = D.rank[0], sel = function (k) { return '<select data-v3cp="' + k + '" aria-label="Eje ' + (k === 'x' ? 'horizontal' : 'vertical') + '">' + DIMS.map(function (d) { return '<option value="' + d + '"' + (ui[k] === d ? ' selected' : '') + '>' + SH[d] + '</option>'; }).join('') + '</select>'; };
    var wins = D.dims.filter(function (x) { return x.diff >= .75; }).length;
    return '<header class="v3-ch"><div><span class="v3-tag">COMPITE PRO</span><h2>Dónde ganas y en qué diferenciarte</h2><p>Lectura de 30 segundos sobre ' + D.rivals.length + ' rivales.</p></div></header>' +
      '<div class="v3-kp"><div class="ok"><small>Tu mejor baza</small><b>' + LB[top.d] + '</b><span>' + (top.diff >= 0 ? '+' : '−') + Math.abs(top.diff).toFixed(1).replace('.', ',') + ' sobre la media</span></div>' +
      '<div class="bad"><small>Tu punto débil</small><b>' + LB[D.weak.d] + '</b><span>' + (D.weak.diff >= 0 ? '+' : '−') + Math.abs(D.weak.diff).toFixed(1).replace('.', ',') + ' sobre la media</span></div>' +
      '<div><small>Ejes en los que ganas</small><b>' + wins + ' de 5</b><span>' + (wins >= 3 ? 'Posición fuerte' : wins >= 1 ? 'Concéntrate en ' + (wins === 1 ? 'ese' : 'esos') : 'Necesitas un ángulo propio') + '</span></div></div>' +
      '<h3>En qué puedes diferenciarte</h3><div class="v3-ans">' + angles(D) + '</div>' +
      (D.weak.diff <= -.75 ? '<p class="v3-warn"><b>Cuidado con ' + LB[D.weak.d].toLowerCase() + ':</b> estás ' + Math.abs(D.weak.diff).toFixed(1).replace('.', ',') + ' puntos por debajo de la media y ' + esc(D.weak.top.s) + ' llega a ' + D.weak.mx + '. O lo subes (' + esc(fill(PLAY[D.weak.d].how[0], D)).toLowerCase() + ') o no compitas en ese eje.</p>' : '') +
      '<div class="v3-2c"><section><h3>Tú frente al mercado</h3>' + radar(D) + '</section><section><h3>Mapa de posicionamiento</h3><div class="v3-ax">' + sel('x') + '<span>×</span>' + sel('y') + '</div>' + map(D) + '<p class="v3-fine">La zona marcada es la esquina fuerte en los dos ejes. Si está vacía, hay sitio.</p></section></div>' +
      '<h3>Comparativa rápida</h3>' + table(D) +
      '<h3>Fichas de combate</h3><div class="v3-bcs">' + cards(D) + '</div>' +
      '<h3>Tu frase de posicionamiento</h3><div class="v3-ps"><p id="v3-ps">' + esc(sentence(D)) + '</p><button class="v3-btn gh" data-v3cp="copy">Copiar</button></div>' +
      '<h3>Añade a tus rivales reales</h3><p class="v3-lead">Los rivales de arriba son tipos de competidor estimados por el análisis. Busca los de verdad, puntúalos y entran en el radar, el mapa y las fichas.</p><div class="v3-lns">' + links(D) + '</div>' +
      (ui.add ? '<form class="v3-add" data-v3cp="form"><label class="nm">Nombre del rival<input name="n" maxlength="40" required autocomplete="off"></label>' + DIMS.map(function (d) { return '<label>' + SH[d] + '<span><input type="range" name="' + d + '" min="0" max="10" value="5"><output>5</output></span></label>'; }).join('') + '<div class="v3-row"><button class="v3-btn" type="submit">Añadir rival</button><button class="v3-btn gh" type="button" data-v3cp="addx">Cancelar</button></div></form>' : '<button class="v3-btn" data-v3cp="addo">+ Añadir un rival real</button>') +
      '<p class="v3-fine">Las puntuaciones son estimaciones del análisis, no mediciones. Contrástalas con clientes reales antes de decidir.</p>';
  }
  function mount(force) {
    var out = document.getElementById('fl-out'); if (!out) return; var sum = document.getElementById('fl-sum'); if (!sum) return;
    var el = document.getElementById('v3-cp'), sig = ''; try { var rn = LV.state.compite.ran; sig = (rn && (rn.at + '|' + rn.key)) + '|' + mine().length; } catch (e) {}
    if (el && !force && el.getAttribute('data-sig') === sig) return;
    var D = data(); if (!D) { el && el.remove(); return; }
    if (!el) { el = document.createElement('section'); el.id = 'v3-cp'; el.className = 'card v3-cp'; sum.parentNode.insertBefore(el, sum.nextSibling); }
    el.setAttribute('data-sig', sig); el.innerHTML = html(D);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-v3cp]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'FORM') return; var a = b.getAttribute('data-v3cp');
    if (a === 'addo') { ui.add = true; mount(true); var i = document.querySelector('#v3-cp .v3-add input[name=n]'); i && i.focus(); }
    else if (a === 'addx') { ui.add = false; mount(true); }
    else if (a === 'del') { saveMine(mine().filter(function (m) { return m.n !== b.getAttribute('data-n'); })); mount(true); }
    else if (a === 'copy') { var t = (document.getElementById('v3-ps') || {}).textContent || ''; (LV.copy ? Promise.resolve(LV.copy(t)) : navigator.clipboard.writeText(t)).then(function () { LV.toast && LV.toast('Frase copiada'); }, function () {}); }
  });
  document.addEventListener('change', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-v3cp'); if (k === 'x' || k === 'y') { ui[k] = e.target.value; mount(true); } });
  document.addEventListener('input', function (e) { if (e.target.type === 'range' && e.target.closest('.v3-add')) { var o = e.target.parentNode.querySelector('output'); if (o) o.textContent = e.target.value; } });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.getAttribute || f.getAttribute('data-v3cp') !== 'form') return; e.preventDefault();
    var n = (f.elements.n.value || '').trim(); if (!n) return; var sc = {}; DIMS.forEach(function (d) { sc[d] = +f.elements[d].value; });
    var a = mine().filter(function (m) { return m.n.toLowerCase() !== n.toLowerCase(); }); a.push({ n: n, sc: sc }); saveMine(a); ui.add = false; mount(true); LV.toast && LV.toast('Rival añadido al análisis');
  });
  var mT = 0; function soon() { clearTimeout(mT); mT = setTimeout(function () { mount(false); }, 120); }
  function boot() {
    try { if (LV.RENDER && LV.RENDER.compite && !LV.RENDER.compite.__v3) { var o = LV.RENDER.compite; LV.RENDER.compite = function () { var r = o.apply(this, arguments); soon(); return r; }; LV.RENDER.compite.__v3 = 1; } } catch (e) {}
    try { var v = document.getElementById('v-compite') || document.body; new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t.id === 'v3-cp' || (t.closest && t.closest('#v3-cp'))) continue; soon(); return; } }).observe(v, { childList: true, subtree: true }); } catch (e) {}
    soon();
  }
  LV.compitePro = { mount: mount, data: data };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ValidLance v3 · Agentes en bucle autónomo (Astro y Orión), noticias del día y respuestas fáciles de interpretar
   Bucle: OBSERVA el estado → PLANIFICA los pasos → ACTÚA con las herramientas reales de la app → EVALÚA el resultado → repite o responde.
   Sin IA conectada el plan lo deciden reglas; con IA (Gemini o modelo local) el modelo usa las mismas herramientas. Se dice siempre cuál de los dos ha respondido. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function llmOn() { try { var c = LV.brain && LV.brain._cfg; c = typeof c === 'function' ? c() : c; return !!(c && c.mode && c.mode !== 'off'); } catch (e) { return false; } }

  /* ================= 1 · Respuestas más fáciles de interpretar ================= */
  var GLOS = [
    ['ter', /\bTER\b/, 'TER', 'lo que te cobra el fondo cada año, ya descontado del resultado. Un 0,20 % son 2 € al año por cada 1.000 €.'],
    ['spread', /\bspread\b|horquilla/i, 'Horquilla (spread)', 'la diferencia entre el precio al que compras y al que podrías vender en ese instante. Es un coste oculto.'],
    ['vol', /volatil/i, 'Volatilidad', 'cuánto sube y baja el precio. Más volatilidad significa más sustos por el camino, no necesariamente más ganancia.'],
    ['apal', /apalanc/i, 'Apalancamiento', 'operar con dinero prestado. Multiplica igual las ganancias y las pérdidas.'],
    ['stop', /\bstop\b|stop[- ]loss/i, 'Stop', 'el precio al que decides de antemano salir para cortar la pérdida.'],
    ['liq', /liquidez/i, 'Liquidez', 'lo rápido que puedes convertirlo en dinero sin perder valor por las prisas.'],
    ['div', /diversific/i, 'Diversificar', 'repartir entre muchas cosas distintas para que un fallo no te hunda.'],
    ['rebal', /reequilibr|rebalanc/i, 'Reequilibrar', 'volver a los porcentajes del plan vendiendo un poco de lo que más subió y comprando lo que quedó atrás.'],
    ['real', /rentabilidad real/i, 'Rentabilidad real', 'lo que ganas después de restar la inflación: lo que de verdad aumenta tu poder de compra.'],
    ['base', /base del ahorro/i, 'Base del ahorro', 'la parte de la renta donde tributan intereses, dividendos y ganancias: del 19 % al 30 % según el importe.'],
    ['trasp', /traspas/i, 'Traspaso', 'mover el dinero de un fondo a otro sin venderlo, y por tanto sin pagar impuestos en ese momento.'],
    ['ucits', /UCITS/, 'UCITS', 'el sello de la normativa europea de fondos: reglas de diversificación y protección del inversor.'],
    ['tipos', /tipos de inter[eé]s|\bBCE\b|Reserva Federal/i, 'Tipos de interés', 'el precio del dinero que fija el banco central. Si suben, pedir prestado cuesta más y la bolsa y los bonos suelen sufrir.'],
    ['infl', /inflaci[oó]n/i, 'Inflación', 'la subida general de precios. Con un 3 % anual, 1.000 € compran dentro de un año lo que hoy compran 970 €.'],
    ['dd', /drawdown|ca[ií]da m[aá]xima/i, 'Caída máxima (drawdown)', 'la mayor bajada desde un máximo hasta el mínimo siguiente. Mide cuánto habrías llegado a perder por el camino.'],
    ['rb', /riesgo[\/ -]beneficio|ratio R/i, 'Riesgo/beneficio', 'cuánto esperas ganar por cada euro que arriesgas. Con 1:2 arriesgas 1 para ganar 2.'],
    ['idx', /[ií]ndice\b/i, 'Índice', 'una lista de empresas que representa un mercado, como las 500 mayores de EE. UU.'],
    ['tam', /\bTAM\b/, 'TAM', 'todo el dinero que se gasta al año en tu sector: el techo del mercado.'],
    ['cac', /\bCAC\b/, 'CAC', 'lo que te cuesta conseguir un cliente nuevo.'],
    ['ltv', /\bLTV\b/, 'LTV', 'lo que te deja un cliente durante todo el tiempo que sigue contigo.']
  ];
  function glossary(md, max) {
    var out = [], body = String(md || '');
    for (var i = 0; i < GLOS.length && out.length < (max || 3); i++) { var g = GLOS[i]; if (g[1].test(body) && body.indexOf('**' + g[2] + ':**') < 0 && norm(body).indexOf(norm(g[3].slice(0, 28))) < 0) out.push('- **' + g[2] + ':** ' + g[3]); }
    return out;
  }
  function clarify(md) {
    md = String(md || ''); if (md.length < 260 || /\*\*En claro\*\*/.test(md)) return md;
    var g = glossary(md, 3); if (!g.length) return md;
    var tail = '', m = md.match(/\n\n(\*[^*\n][^\n]*\*|Información educativa[^\n]*|Es un ejemplo educativo[^\n]*|Orión educa[^\n]*|Recuerda:[^\n]*|✓[^\n]*)\s*$/); if (m) { tail = m[0]; md = md.slice(0, m.index); }
    return md + '\n\n**En claro** (lo que significan los términos de arriba):\n' + g.join('\n') + tail;
  }

  /* ================= 2 · Noticias del día para Orión ================= */
  var MK = { europa: 'Europa', espana: 'España', eeuu: 'EE. UU.', cripto: 'Criptoactivos', materias: 'Materias primas', empresas: 'Empresas', divisas: 'Divisas', asia: 'Asia', emergentes: 'Emergentes', bonos: 'Bonos', global: 'Mercado global' };
  var HIT = {   // qué tipos de inversión toca cada tema de noticia
    tipos: ['rentafija', 'depositos', 'monetarios', 'inmobiliario', 'indexados', 'etf'], inflacion: ['rentafija', 'depositos', 'oro', 'indexados'], cripto: ['cripto'], regulacion: ['cripto', 'acciones'],
    resultados: ['acciones', 'indexados', 'etf'], geo: ['oro', 'acciones', 'indexados', 'etf'], energia: ['oro', 'acciones'], mercado: ['indexados', 'etf', 'acciones', 'robo'], empleo: ['indexados', 'etf'], divisas: ['etf', 'indexados']
  };
  function ago(ts) { var m = Math.max(1, Math.round((Date.now() - ts) / 60000)); return m < 60 ? 'hace ' + m + ' min' : m < 1440 ? 'hace ' + Math.round(m / 60) + ' h' : 'hace ' + Math.round(m / 1440) + ' d'; }
  function myPlan() { return []; }   // sin planes personales (modo educativo)
  async function newsDigest() {
    var N = null, err = '';
    try { N = await LV.orionMarket.news({}); } catch (e) { err = String(e && e.message || e); }
    var items = (N && N.items) || [];
    var day = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!items.length) return { ok: false, t: '## Noticias de hoy\n\n**No tengo un dato fiable** sobre las noticias de hoy: ahora mismo no he podido leer las fuentes (' + (err || 'sin respuesta o sin conexión') + '). Prefiero decírtelo antes que inventarme titulares.\n\n- Vuelve a pedírmelo en unos minutos.\n- Si pasa siempre, activa la descarga diaria de datos en tu GitHub (archivo «datos de mercado») y las tendré cada mañana aunque falle la conexión directa.', qr: [{ l: 'Reintentar', q: 'Noticias de hoy' }] };
    var top = items.slice().sort(function (a, b) { return (b.impacto || 0) - (a.impacto || 0) || b.fecha - a.fecha; }).slice(0, 5);
    var temas = ((N.temas || []).slice().sort(function (a, b) { return (b.imp || 0) - (a.imp || 0) || (b.n_noticias || 0) - (a.n_noticias || 0); })).slice(0, 2);
    var tm = {}; (N.temas || []).forEach(function (t) { tm[t.id] = t; });
    var plan = myPlan(), P = LV.orionPro, touched = {};
    var s = '## Noticias de hoy · ' + day + '\n\n**En una frase:** hoy lo que más pesa es ' + (temas.length ? temas.map(function (t) { return '**' + t.n.toLowerCase() + '**'; }).join(temas[1] && /^h?i/.test(norm(temas[1].n)) ? ' e ' : ' y ') : 'una jornada sin un tema dominante') + '.\n';
    top.forEach(function (it, i) {
      var t0 = (it.temas || []).map(function (x) { return tm[x]; }).filter(Boolean).sort(function (a, b) { return (b.imp || 0) - (a.imp || 0); })[0];
      var imp = it.impacto >= 3 ? 'Alto' : it.impacto === 2 ? 'Medio' : 'Bajo';
      (it.temas || []).forEach(function (x) { (HIT[x] || []).forEach(function (v) { if (plan.indexOf(v) >= 0) touched[v] = 1; }); });
      s += '\n**' + (i + 1) + '. ' + it.titulo.replace(/\*/g, '') + '**\n- **Impacto:** ' + imp + (it.tono && it.tono !== 'neutro' ? ' · tono ' + it.tono : '') + ' · ' + (it.fuente || 'prensa') + ', ' + ago(it.fecha) +
        (t0 && t0.ef ? '\n- **Por qué importa:** ' + t0.ef : '') + ((it.mercados || []).length ? '\n- **A quién toca:** ' + it.mercados.map(function (m) { return MK[m] || m; }).join(', ') : '') + '\n';
    });
    var tk = Object.keys(touched);
    if (plan.length && P) s += '\n**En tu plan:** ' + (tk.length ? 'estas noticias tocan sobre todo a ' + tk.map(function (v) { var x = P.get(v); return x ? x.n.toLowerCase() : v; }).join(', ') + '. Tocar no significa actuar: un plan a largo plazo no se cambia por un titular.' : 'ninguna afecta de lleno a los tipos de inversión que elegiste.') + '\n';
    s += '\n**Cómo leerlo:** el impacto dice cuánto puede mover los precios **a corto plazo**. Si inviertes a años vista, sirve para entender el contexto, no para comprar o vender hoy.\n\nTitulares de prensa económica leídos ' + (N.at ? ago(N.at) : 'ahora') + '. La clasificación de impacto es automática y puede fallar.';
    try { localStorage.setItem('lv_v3_news_day', new Date().toDateString()); } catch (e) {}
    return { ok: true, t: s, qr: [{ l: 'Mercados ahora', q: '¿Cómo están los mercados?' }, { l: '¿Qué es la volatilidad?', q: 'Explícame qué es la volatilidad' }] };
  }
  function isNews(t) { t = norm(t); return /(noticias|titulares|que ha pasado|que pasa hoy|que esta pasando|parte del dia|resumen del dia|actualidad)/.test(t) && !/(como funcionan|que son) las noticias/.test(t); }

  /* ================= 3 · Orión: bucle sobre preguntas con varias partes ================= */
  function splitGoal(text) {
    var t = String(text || '').trim(), parts = [];
    var qs = t.split(/(?<=\?)\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (qs.length >= 2) parts = qs;
    else { var m = t.split(/\s*(?:;|\n+|\s+y adem[aá]s\s+|\s+y tambi[eé]n\s+|\s+y luego\s+|\s+y despu[eé]s\s+|\.\s+(?=[A-ZÁÉÍÓÚ¿]))\s*/).map(function (x) { return x.trim(); }).filter(Boolean); if (m.length >= 2) parts = m; }
    parts = parts.filter(function (p) { return p.split(/\s+/).length >= 3; });
    return parts.length >= 2 ? parts.slice(0, 3) : [];
  }
  function stripTail(md) { return String(md || '').replace(/\n\n(\*[^*\n][^\n]*\*|Información educativa[^\n]*|Es un ejemplo educativo[^\n]*|Orión educa[^\n]*|Recuerda:[^\n]*|✓[^\n]*|Cuando quieras seguimos[^\n]*)\s*$/g, '').replace(/\n\n(\*[^*\n][^\n]*\*|Información educativa[^\n]*|Es un ejemplo educativo[^\n]*|Orión educa[^\n]*|Cuando quieras seguimos[^\n]*)\s*$/g, '').trim(); }
  function firstLine(md) { var l = stripTail(md).split('\n').filter(function (x) { return !/^\s*#/.test(x); }).map(function (x) { return x.replace(/\*\*/g, '').trim(); }).filter(function (x) { return x.length > 18 && !/^[-\d]/.test(x) && !/:$/.test(x); }); var c = (l[0] || '').split(/(?<=[.])\s/)[0]; return c.length > 170 ? c.slice(0, 167) + '…' : c; }
  function wireOrion() {
    var A = LV.orionAgent; if (!A || !A.run || A.__v3loop) return; A.__v3loop = 1;
    var inner = A.run;
    A.run = async function (text, cb, opts) {
      if ((opts && opts.resume) || llmOn() || (LV.orionAI && LV.orionAI.thinking())) return inner.apply(this, arguments);
      var tr = [], push = function (t, s) { tr.push({ t: t, s: s || 'ok' }); try { cb && cb.step && cb.step(tr.map(function (x) { return { t: x.t, s: x.s }; })); } catch (e) {} return tr.length - 1; };
      var done = function (i, t) { tr[i].s = 'ok'; if (t) tr[i].t = t; try { cb && cb.step && cb.step(tr.map(function (x) { return { t: x.t, s: x.s }; })); } catch (e) {} };
      try {
        if (isNews(text)) {
          push('Observo: quieres saber qué mueve hoy el mercado'); var i = push('Actúo: leo los titulares de prensa económica de las últimas horas', 'run'); var d = await newsDigest(); done(i, d.ok ? 'Actúo: titulares leídos y clasificados por tema e impacto' : 'Actúo: las fuentes no responden ahora');
          push(d.ok ? 'Evalúo: ordeno por impacto y explico por qué importa cada uno' : 'Evalúo: sin datos fiables, no invento titulares');
          return { t: d.t, qr: d.qr, who: 'trade', id: 'v3-news', via: 'Orión · noticias', tr: tr, run: 'v3n' + Date.now().toString(36) };
        }
        var parts = splitGoal(text);
        if (parts.length >= 2) {
          push('Observo: tu mensaje tiene ' + parts.length + ' preguntas distintas'); push('Planifico: las resuelvo una a una y luego las uno en una sola respuesta');
          var res = [], qr = [], P = LV.orionPro, lastV = null, noProf = false; try { noProf = !!(LV.orion.onboarding && LV.orion.onboarding()); } catch (e) {}
          for (var k = 0; k < parts.length; k++) {
            var q = parts[k], ids = P ? P.find(q) : [];
            if (P && lastV && ids.length === 1 && ids[0] !== lastV && /(diferenc|compar|mejor|frente|distint)/.test(norm(q))) q = 'Compara ' + P.get(lastV).n + ' con ' + P.get(ids[0]).n;   // arrastra el contexto de la parte anterior
            if (ids.length) lastV = ids[ids.length - 1];
            var si = push('Actúo (' + (k + 1) + '/' + parts.length + '): ' + parts[k].slice(0, 70), 'run'), r = null, pend = false;
            if (noProf) { var pa = P && P.answer(q); if (pa) r = pa; else pend = true; }   // sin perfil hecho, el motor general pediría antes el test de nivel
            else r = await inner.call(this, q, { step: function () {} }, opts);
            var bad = !pend && (!r || !r.t || /no (te )?he entendido|no estoy seguro de haber|te sigo\. para afinar/i.test(r.t));
            done(si, 'Actúo (' + (k + 1) + '/' + parts.length + '): ' + (pend ? 'antes, el test de nivel' : bad ? 'no lo tengo claro, lo marco' : 'resuelto'));
            res.push({ q: parts[k], r: r, bad: bad || pend, pend: pend }); (r && r.qr || []).slice(0, 1).forEach(function (x) { qr.push(x); });
          }
          if (res.every(function (x) { return x.pend; })) return inner.apply(this, arguments);
          if (res.some(function (x) { return x.pend; })) qr.unshift({ l: 'Hacer el test de nivel', q: 'Hacer mi perfil' });
          var okN = res.filter(function (x) { return !x.bad; }).length;
          if (!okN) return inner.apply(this, arguments);   // si no entiendo ninguna parte, respondo al mensaje entero
          push('Evalúo: ' + okN + ' de ' + res.length + ' partes resueltas' + (okN < res.length ? '; te digo cuál me falta' : ' y sin órdenes de compra o venta'));
          var md = '## Respuesta en ' + res.length + ' partes\n\n**En corto:**\n' + res.map(function (x, n) { return '- **' + (n + 1) + '.** ' + (x.pend ? 'Para esta parte, antes haz el test de nivel (unas preguntas rápidas): así ajusto la explicación a lo que ya sabes.' : x.bad ? 'Esta parte no la he entendido bien: ¿me la repites con otras palabras?' : firstLine(x.r.t)); }).join('\n');
          res.forEach(function (x, n) { if (!x.bad) md += '\n\n## ' + (n + 1) + ' · ' + x.q.replace(/^[¿\s]+|[?\s]+$/g, '') + '\n\n' + stripTail(x.r.t).replace(/^##\s+[^\n]*\n+/, ''); });
          md = clarify(md);   // el pie educativo lo pone siempre la capa educativa (orion-edu.js)
          return { t: md, qr: qr.slice(0, 3), who: 'trade', id: 'v3-loop', via: 'Orión · bucle de ' + res.length + ' pasos', tr: tr, run: 'v3l' + Date.now().toString(36) };
        }
      } catch (e) { LV.v3agents.lastError = String(e && e.stack || e); /* si algo falla en el bucle, responde el motor de siempre */ }
      var out = await inner.apply(this, arguments);
      try { if (out && out.t && out.id !== 'orion-onb') out.t = clarify(out.t); } catch (e) {}
      return out;
    };
    var PR = LV.orionPrompt;
    if (PR && PR.system && !PR.__v3b) { var os = PR.system; PR.__v3b = 1; PR.system = function () { return os.apply(this, arguments) + '\n\n## Cómo trabajas (bucle) y cómo lo cuentas\nTrabaja en bucle: 1) observa qué te piden y qué sabes del usuario; 2) planifica qué herramientas necesitas; 3) úsalas una a una y lee el resultado; 4) evalúa si ya puedes responder con datos o te falta algo; 5) responde. Si la pregunta tiene varias partes, resuélvelas todas. Si piden noticias o qué pasa hoy, usa la herramienta de noticias y di fuente y antigüedad.\nFormato de la respuesta, siempre: **En una frase** (la conclusión) · **Lo importante** (máximo 3 puntos) · **Qué significa en la práctica** (en general, con un ejemplo ficticio) · **Siguiente paso**. Mantén el rigor y las cifras, pero explica cada tecnicismo entre paréntesis la primera vez que aparezca y usa un ejemplo con euros cuando ayude.'; }; }
  }

  /* ================= 4 · Astro: agente en bucle con las herramientas de la app ================= */
  var STEPS = {
    analizar: { l: 'Analizar la idea (mercado, competencia y viabilidad)', re: /(analiza|analices|analizar|valida(?!ci)|evalua|estudia|revisa).{0,40}(idea|negocio|proyecto)|mi idea es|tengo una idea/ },
    competidores: { l: 'Buscar competidores del nicho', re: /competidor|competencia|rivales?\b/ },
    landing: { l: 'Crear la landing de captación', re: /landing|pagina de (captacion|aterrizaje)|pagina web|la web/ },
    encuesta: { l: 'Preparar la encuesta de validación', re: /encuesta|cuestionario|preguntas para (mis )?clientes|formulario/ }
  };
  var ORDER = ['analizar', 'competidores', 'landing', 'encuesta'];
  function astroGoal(text) {
    var t = norm(text), w = [];
    ORDER.forEach(function (k) { var m = t.match(STEPS[k].re); if (m) w.push([m.index, k]); });
    var all = /(hazlo todo|haz todo|encargate|ocupate|todo el proceso|de principio a fin|paso a paso tu solo)/.test(t);
    var idea = ''; var m2 = String(text).match(/(?:mi idea es|mi idea:|idea:|quiero (?:montar|crear|vender|lanzar|abrir)|voy a (?:montar|crear|vender|lanzar|abrir))\s*[:,]?\s*(.{12,})/i); if (m2) idea = m2[1].split(/\s+y\s+(?:luego|despu[eé]s|cr[eé]a|prepara|hazme|busca|anal[ií]za)|[.;]\s/i)[0].trim();
    return { agenda: w.sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }), all: all, idea: idea };
  }
  var busy = false;
  async function astroLoop(text, G) {
    var T = LV.brain && LV.brain.tools; if (!T) return false; busy = true;
    var say = function (m) { try { LV.agent.say(m); } catch (e) {} }, trace = [], results = [], stop = '';
    try {
      try { LV.astro && LV.astro.think && LV.astro.think(true); } catch (e) {}
      var fa = function (x) { return x && typeof x === 'object' ? 'hecho' : String(x); }, st = await T.ver_proyecto.run({}); trace.push('**Observo:** ' + (st.idea ? 'tu idea es «' + String(st.idea).slice(0, 60) + '»' : 'aún no hay idea guardada') + ', análisis ' + fa(st.analisis) + ', landing ' + fa(st.landing) + '.');
      var agenda = G.agenda.slice();
      if (G.all) ORDER.forEach(function (k) { if (agenda.indexOf(k) < 0) agenda.push(k); });
      agenda.sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); });   // el orden lógico manda sobre el orden en que lo escribiste
      var hasIdea = !!(st.idea || G.idea);
      if (agenda.indexOf('analizar') < 0 && st.analisis === 'sin hacer' && agenda.some(function (k) { return k !== 'analizar'; })) { agenda.unshift('analizar'); trace.push('**Pienso:** sin análisis previo el resto saldría genérico, así que lo añado como primer paso.'); }
      trace.push('**Planifico:** ' + agenda.map(function (k, i) { return (i + 1) + ') ' + STEPS[k].l.toLowerCase(); }).join(' → ') + '.');
      say('**Objetivo entendido.** Trabajo en bucle: observo, planifico, actúo y compruebo cada paso.\n\n' + agenda.map(function (k, i) { return (i + 1) + '. ' + STEPS[k].l; }).join('\n') + '\n\nEmpiezo ahora.');
      for (var i = 0; i < agenda.length && i < 6; i++) {
        var k = agenda[i], r = null; await wait(350);
        if (k === 'analizar') {
          if (!hasIdea) { stop = 'Para analizar necesito tu idea en una frase: **qué vendes, a quién y cuánto cobrarías**.'; trace.push('**Evalúo:** me falta la idea; no puedo seguir sin inventármela.'); break; }
          if (st.analisis !== 'sin hacer' && !G.idea) { trace.push('**Actúo 1:** el análisis ya estaba hecho, lo reutilizo.'); results.push(['Análisis', 'ya estaba hecho; lo reutilizo.']); continue; }
          r = await T.analizar_idea.run({ texto: G.idea || st.idea });
        } else if (k === 'competidores') r = await T.competidores.run({});
        else if (k === 'landing') r = await T.crear_landing.run({});
        else if (k === 'encuesta') r = await T.preparar_encuesta.run({ captar: 'clientes' });
        st = await T.ver_proyecto.run({});
        if (r && r.error) { trace.push('**Actúo ' + (i + 1) + ':** ' + STEPS[k].l.toLowerCase() + ' → no se pudo (' + r.error + ').'); stop = 'Me he parado en «' + STEPS[k].l + '»: ' + r.error; trace.push('**Evalúo:** sin ese paso los siguientes no tienen base; paro y te pregunto.'); break; }
        trace.push('**Actúo ' + (i + 1) + ':** ' + STEPS[k].l.toLowerCase() + ' → hecho.');
        results.push([STEPS[k].l, sum(k, r, st)]);
      }
      if (!stop) trace.push('**Evalúo:** ' + results.length + ' de ' + agenda.length + ' pasos completados y comprobados contra el estado del proyecto (' + st.progreso_pct + ' % de avance).');
      var md = (stop ? '**Me he parado a mitad.** ' + stop : '**Hecho.** He completado ' + results.length + ' pasos.') + (results.length ? '\n\n' + results.map(function (x) { return '- **' + x[0] + ':** ' + x[1]; }).join('\n') : '') +
        '\n\n**Cómo lo he pensado**\n' + trace.map(function (x) { return '- ' + x; }).join('\n') + (stop ? '' : '\n\n**Siguiente paso:** ' + next(st));
      say(md);
    } catch (e) { say('Se me ha cruzado un cable a mitad del bucle (' + String(e && e.message || e).slice(0, 80) + '). Lo que ya está hecho queda guardado; dime por dónde sigo.'); }
    try { LV.astro && LV.astro.think && LV.astro.think(false); } catch (e) {}
    busy = false; return true;
  }
  function sum(k, r, st) {
    r = r || {};
    if (k === 'analizar') { var b = []; ['viabilidad', 'nota', 'puntuacion', 'veredicto', 'saturacion', 'mercado', 'riesgo', 'precio', 'resumen'].forEach(function (f) { if (r[f] != null && typeof r[f] !== 'object' && b.length < 4) b.push(f + ' ' + r[f]); }); return (b.length ? b.join(' · ') + '. ' : '') + 'Lo tienes completo en **Compite**, con el bloque «Dónde ganas y en qué diferenciarte».'; }
    if (k === 'competidores') { if (r.aviso) return r.aviso; var l = r.competidores || r.lista || r.items || []; return Array.isArray(l) && l.length ? l.slice(0, 4).map(function (c) { return c.nombre || c.name || c; }).join(', ') + '.' : 'consultados; el detalle está en Compite.'; }
    if (k === 'landing') return 'creada' + (r.titular ? ' con el titular «' + r.titular + '»' : '') + (r.boton ? ' y el botón «' + r.boton + '»' : '') + '. No está publicada: revísala en **Genera**.';
    if (k === 'encuesta') return 'lista para captar ' + (r.captas || 'clientes') + (r.preguntas ? ' con ' + (Array.isArray(r.preguntas) ? r.preguntas.length : r.preguntas) + ' preguntas' : '') + '. Está en **Valida**.';
    return 'hecho.';
  }
  function next(st) { return st.landing === 'sin crear' ? 'crear la landing para empezar a captar interesados.' : st.resultados === 'sin datos' ? 'comparte la landing y la encuesta con 10 personas reales y dime los resultados; yo los anoto y calculo si hay demanda.' : st.forma_legal === 'sin elegir' ? 'elegir la forma legal en **Lanza**.' : 'revisar la decisión en el **Panel**.'; }
  function userBubble(text) { var log = document.getElementById('cp-log'); if (!log) return; var d = document.createElement('div'); d.className = 'cp-m u new'; var s = document.createElement('span'); s.className = 'sr'; s.textContent = 'Tú: '; var b = document.createElement('div'); b.className = 'cp-b'; b.textContent = text; d.appendChild(s); d.appendChild(b); log.appendChild(d); log.scrollTop = log.scrollHeight; }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || f.id !== 'cp-form' || llmOn()) return;
    var inp = document.getElementById('cp-in'), text = inp ? inp.value.trim() : ''; if (!text || busy) return;
    var G = astroGoal(text); if (!(G.agenda.length >= 2 || (G.all && (G.agenda.length >= 1 || G.idea)) || (G.agenda.length === 1 && G.idea && G.agenda[0] !== 'analizar'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); userBubble(text); astroLoop(text, G);
  }, true);
  LV.v3agents = { astroGoal: astroGoal, astroLoop: astroLoop, splitGoal: splitGoal, newsDigest: newsDigest, clarify: clarify, isNews: isNews };

  /* ================= 5 · Entradas: reaparecer con la materialización al llegar ================= */
  function hooks() {
    try { var vo = document.getElementById('v-orion'); if (vo && !vo.__v3e) { vo.__v3e = 1; var was = false; new MutationObserver(function () { var on = vo.classList.contains('landed') || (vo.classList.contains('is-on') && !vo.classList.contains('arriving')); if (on && !was) { try { LV.v3d && LV.v3d.enter('orion'); } catch (e) {} } was = on; }).observe(vo, { attributes: true, attributeFilter: ['class'] }); } } catch (e) {}
    try { var cp = document.getElementById('cp-panel'); if (cp && !cp.__v3e) { cp.__v3e = 1; var wo = false; new MutationObserver(function () { var o = cp.classList.contains('on') || cp.classList.contains('open') || cp.getAttribute('aria-hidden') === 'false' || !cp.hidden && cp.offsetParent !== null; if (o && !wo) { try { LV.v3d && LV.v3d.enter('astro'); } catch (e) {} } wo = o; }).observe(cp, { attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden'] }); } } catch (e) {}
  }
  function boot() { wireOrion(); hooks(); setTimeout(function () { wireOrion(); hooks(); }, 1600); setInterval(hooks, 2500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ValidLance v3 · Orión IA real
   - Tercer proveedor de modelo: servidor propio (la clave vive en el servidor, aquí solo su dirección).
   - Cuatro herramientas con fuente y fecha: obtener_noticias, obtener_datos_mercado, calcular, leer_plan.
   - Límites del bucle: 6 pasos y 30 s (120 s con el modelo en el dispositivo).
   - Salvaguardas: frase fija sin dato, aviso de no asesoramiento, confirmación antes de guardar, salida sin HTML.
   Sin modelo conectado, Orión sigue con sus reglas. */
(function () {
  'use strict';
  var LV = window.LV; if (!LV) return;
  var KEY = 'lv_v3_ai', NODATA = 'No tengo un dato fiable';
  var LIM = { steps: 6, ms: 30000, msLocal: 120000, confirmMs: 60000 };
  var cfg = { url: '', on: false };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') cfg = { url: String(raw.url || ''), on: !!raw.on }; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  /* Servidor por defecto de la web: <meta name="orion-endpoint" content="https://..."> en index.html.
     Así todos los visitantes tienen IA real sin configurar nada. Quien lo desconecte en su navegador, lo deja desconectado. */
  var preset = ''; try { var mt = document.querySelector('meta[name="orion-endpoint"]'); preset = mt ? String(mt.getAttribute('content') || '').trim() : ''; } catch (e) {}
  if (preset && !cfg.url) { cfg.url = preset; cfg.on = true; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stamp(d) { d = d || new Date(); return { iso: d.toISOString(), texto: d.toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }; }
  function fmt(n) { if (typeof n !== 'number' || !isFinite(n)) return String(n); return n.toLocaleString('es-ES', { maximumFractionDigits: Math.abs(n) < 1 ? 6 : 2 }); }

  /* ================= 1 · Servidor propio ================= */
  function validUrl(u) { u = String(u || '').trim(); if (/^https:\/\/[^\s/]+\.[^\s/]+/i.test(u)) return u; if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(u)) return u; return ''; }
  function epOn() { return !!(cfg.on && validUrl(cfg.url)); }
  function pickText(j) {
    if (typeof j === 'string') return j;
    if (!j || typeof j !== 'object') return '';
    if (typeof j.text === 'string') return j.text;
    if (typeof j.respuesta === 'string') return j.respuesta;
    if (typeof j.content === 'string') return j.content;
    try { if (j.choices && j.choices[0] && j.choices[0].message) return String(j.choices[0].message.content || ''); } catch (e) {}
    try { if (j.candidates && j.candidates[0]) return j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join(''); } catch (e) {}
    return '';
  }
  async function epChat(system, messages, ms) {
    var url = validUrl(cfg.url); if (!url) throw new Error('servidor no configurado');
    var ac = typeof AbortController === 'function' ? new AbortController() : null, to = setTimeout(function () { try { ac && ac.abort(); } catch (e) {} }, ms || LIM.ms);
    try {
      var r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', signal: ac ? ac.signal : undefined,
        body: JSON.stringify(Object.assign({ system: String(system || ''), messages: (messages || []).map(function (m) { return { role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') }; }) }, (function () { var im = []; try { im = (LV.orionIO && LV.orionIO._images && LV.orionIO._images()) || []; } catch (e) {} return im.length ? { images: im } : {}; })())) });
      if (!r.ok) throw new Error('el servidor respondió ' + r.status);
      var ct = r.headers.get('content-type') || '', body = /json/i.test(ct) ? await r.json() : await r.text(), t = pickText(body);
      if (!t) throw new Error('respuesta vacía del servidor');
      return t;
    } finally { clearTimeout(to); }
  }
  async function epTest(u) {
    var url = validUrl(u); if (!url) return { ok: false, error: 'La dirección debe empezar por https://' };
    var prev = { url: cfg.url, on: cfg.on }; cfg.url = url;
    try { var t = await epChat('Respondes SOLO con un objeto JSON válido.', [{ role: 'user', content: 'Devuelve exactamente {"ok":true}' }], 12000); return { ok: true, muestra: String(t).slice(0, 80) }; }
    catch (e) { cfg.url = prev.url; cfg.on = prev.on; return { ok: false, error: String(e && e.name === 'AbortError' ? 'no responde (12 s)' : e && e.message || e) }; }
  }

  /* ================= 2 · Límites del bucle ================= */
  var ctx = null;
  function elapsed(c) { return Date.now() - c.t0 - c.paused; }
  function limited(base) {
    return function (system, messages) {
      var c = ctx, self = this, args = arguments; if (!c) return base.apply(self, args);
      if (/PROTOCOLO ReAct/.test(String(system || ''))) {
        var last = messages && messages[messages.length - 1], cont = !!(last && /^OBSERVACI[ÓO]N/.test(String(last.content || '')));
        c.steps = cont ? c.steps + 1 : 1; c.total++; if (c.steps > c.maxSteps) c.maxSteps = c.steps;
        if (c.steps > LIM.steps) { c.cut = 'pasos'; return Promise.reject(new Error('pasos')); }
        if (cont && c.steps === LIM.steps) {   // último paso permitido (max_iterations): se le pide cerrar con lo que ya sabe
          args = [system, messages.slice(0, -1).concat([{ role: last.role, content: String(last.content) + '\nÚLTIMO PASO PERMITIDO: no pidas más acciones. Devuelve ahora la respuesta final en JSON con lo que ya sabes y di qué te ha faltado.' }])]; c.nudged = true;
        }
      }
      var left = c.budget - elapsed(c); if (left <= 0) { c.cut = 'tiempo'; return Promise.reject(new Error('tiempo')); }
      c.llm++;
      return new Promise(function (res, rej) {
        var done = false, to = setTimeout(function () { if (done) return; done = true; c.cut = 'tiempo'; rej(new Error('tiempo')); }, left);
        Promise.resolve().then(function () { return base.apply(self, args); }).then(function (v) { if (done) return; done = true; clearTimeout(to); res(v); }, function (e) { if (done) return; done = true; clearTimeout(to); rej(e); });
      });
    };
  }
  /* Durante una respuesta de Orión: limita el tiempo del modelo y, si hay servidor propio, lo usa como modelo. */
  function patch(useEp, withLimit) {
    var B = LV.brain; if (!B) return function () {};
    var oc = B.chat, oo = B.on, od = Object.getOwnPropertyDescriptor(B, 'mode');
    try {
      if (withLimit) B.chat = limited(useEp ? function (s, m) { return epChat(s, m, LIM.ms); } : oc); else if (useEp) B.chat = function (s, m) { return epChat(s, m, LIM.ms); };
      if (useEp) { B.on = function () { return true; }; Object.defineProperty(B, 'mode', { configurable: true, enumerable: true, get: function () { return 'gemini'; } }); }
    } catch (e) {}
    return function () { try { B.chat = oc; B.on = oo; if (od) Object.defineProperty(B, 'mode', od); } catch (e) {} };
  }
  var claudeOn = false;   // dentro del enlace de Claude, el modelo es Claude (sin clave)
  function probe() { try { var A = LV.orionAgent; if (!A || !A.provider) return; Promise.resolve(A.provider()).then(function (p) { claudeOn = !!(p && p.id === 'claude'); }, function () {}); } catch (e) {} }
  function brainOn() { try { return !!(LV.brain && LV.brain.on && LV.brain.on()); } catch (e) { return false; } }
  function brainMode() { try { return LV.brain ? LV.brain.mode : 'off'; } catch (e) { return 'off'; } }

  /* ================= 3 · Confirmación antes de guardar ================= */
  function askConfirm(title, detail) {
    return new Promise(function (resolve) {
      var old = document.getElementById('v3-confirm'); if (old) old.remove();
      var el = document.createElement('div'); el.id = 'v3-confirm'; el.className = 'v3-confirm'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'false'); el.setAttribute('aria-labelledby', 'v3-confirm-t');
      el.innerHTML = '<div class="v3-confirm-c"><small>Orión · confirmación</small><b id="v3-confirm-t">' + esc(title) + '</b><p>' + esc(detail) + '</p><div class="v3-confirm-b"><button type="button" class="btn sm" data-v3c="no">No guardar</button><button type="button" class="btn pri sm" data-v3c="si">Guardar</button></div></div>';
      var fin = false, to = setTimeout(function () { end(false); }, LIM.confirmMs);
      function end(v) { if (fin) return; fin = true; clearTimeout(to); try { el.remove(); } catch (e) {} resolve(v); }
      el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-v3c]'); if (b) end(b.getAttribute('data-v3c') === 'si'); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Escape') end(false); });
      document.body.appendChild(el);
      try { el.querySelector('[data-v3c="no"]').focus({ preventScroll: true }); } catch (e) {}
    });
  }
  function describeWrite(name, args) {
    args = args || {};
    if (name === 'guardar_nota') return ['¿Guardo esta nota en tu memoria?', '«' + String(args.texto || '').slice(0, 220) + '»'];
    if (name === 'registrar_operacion') return ['¿Apunto esta operación de práctica (simulada) en tu diario?', 'Resultado: ' + (args.resultado_R != null ? args.resultado_R + 'R' : 'sin anotar') + (args.mercado ? ' · ' + String(args.mercado).slice(0, 40) : '') + '. Se guarda solo en este navegador.'];
    if (name === 'guardar_preferencia') return ['¿Guardo esta preferencia para próximas sesiones?', '«' + String(args.valor || '').slice(0, 160) + '». Se guarda solo en este navegador.'];
    var s = ''; try { s = JSON.stringify(args); } catch (e) {} return ['¿Guardo este cambio en tus datos?', s.slice(0, 220)];
  }
  function emptyOut(name, o) { try { if (/^noticias/.test(name)) return (o.total === 0) || (Array.isArray(o) && !o.length) || o.aviso === 'sin datos'; if (name === 'datos_macro') return Object.keys(o).filter(function (k) { return k !== 'aviso' && k !== 'errores'; }).length === 0; if (name === 'cotizacion') return !!(o.simulado || o.sim || /simulad/i.test(String(o.fuente || o.aviso || ''))); } catch (e) {} return false; }
  function wireTools() {
    var T = LV.orionTools; if (!T || !T.call || T.__v3ai) return; T.__v3ai = 1;
    var ocall = T.call;
    T.call = async function (name, args, opt) {
      var def = null; try { def = T.get(name); } catch (e) {}
      var menorDiario = name === 'registrar_operacion' && LV.orionEdu && LV.orionEdu.menor && LV.orionEdu.menor();   // para menores el diario está desactivado: no hay nada que confirmar
      if (def && def.kind === 'accion' && opt && opt.allowWrite && !menorDiario) {
        var c = ctx, t0 = Date.now(), d = describeWrite(name, args), yes = false;
        try { yes = await askConfirm(d[0], d[1]); } catch (e) { yes = false; }
        if (c) c.paused += Date.now() - t0;
        if (!yes) { if (c) c.calls.push({ name: name, ok: false, declined: true }); return { ok: false, error: 'No he guardado nada: no lo has confirmado.' }; }
      }
      var r = await ocall.apply(this, arguments);
      if (ctx) { var sd = !!(r && r.ok && r.out && (r.out.sin_dato || emptyOut(name, r.out))); ctx.calls.push({ name: name, kind: def ? def.kind : '', ok: !!(r && r.ok), sinDato: sd, motivo: sd ? String(r.out.motivo || (r.out.errores && r.out.errores.join('; ')) || r.out.aviso || '') : r && !r.ok ? String(r.error || '') : '' }); }
      return r;
    };
  }

  /* ================= 4 · Calculadora exacta (sin eval) ================= */
  var FN = { sqrt: Math.sqrt, raiz: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, round: Math.round, redondear: Math.round, floor: Math.floor, ceil: Math.ceil };
  function calc(src) {
    var s = String(src || '').replace(/[×x·]/gi, function (c) { return /x/i.test(c) ? '*' : '*'; }).replace(/÷/g, '/').replace(/−/g, '-').replace(/\*\*/g, '^').replace(/(\d),(\d)/g, '$1.$2').replace(/[€\s]/g, '');
    if (!s || s.length > 300) throw new Error('expresión vacía o demasiado larga');
    var i = 0, depth = 0;
    function peek() { return s.charAt(i); }
    function num() { var m = /^\d+(?:\.\d+)?(?:e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw new Error('no entiendo «' + s.slice(i, i + 12) + '»'); i += m[0].length; return parseFloat(m[0]); }
    function atom() {
      var c = peek();
      if (c === '(') { if (++depth > 40) throw new Error('demasiados paréntesis'); i++; var v = expr(); if (peek() !== ')') throw new Error('falta cerrar un paréntesis'); i++; depth--; return v; }
      if (c === '-') { i++; return -power(); }
      if (c === '+') { i++; return power(); }
      var m = /^[a-z]+/i.exec(s.slice(i));
      if (m) { var f = FN[m[0].toLowerCase()]; if (m[0].toLowerCase() === 'pi') { i += 2; return Math.PI; } if (!f || s.charAt(i + m[0].length) !== '(') throw new Error('función no permitida: ' + m[0]); i += m[0].length; return f(atom()); }
      return num();
    }
    function post() { var v = atom(); while (peek() === '%') { i++; v = v / 100; } return v; }
    function power() { var b = post(); if (peek() === '^') { i++; return Math.pow(b, power()); } return b; }
    function term() { var v = power(); for (;;) { var c = peek(); if (c === '*') { i++; v *= power(); } else if (c === '/') { i++; var d = power(); if (d === 0) throw new Error('división entre cero'); v /= d; } else return v; } }
    function expr() { var v = term(); for (;;) { var c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; } }
    var out = expr(); if (i < s.length) throw new Error('no entiendo «' + s.slice(i, i + 12) + '»');
    if (!isFinite(out)) throw new Error('el resultado no es un número finito');
    return { expr: s, value: out };
  }

  /* ================= 5 · Herramientas con fuente y fecha ================= */
  function sinDato(sobre, motivo) { var f = stamp(); return { sin_dato: true, mensaje: NODATA + ' sobre ' + sobre + '.', motivo: String(motivo || 'la fuente no ha respondido').slice(0, 240), fuente: null, fecha_consulta: f.iso, instruccion: 'Di literalmente «' + NODATA + '» y no des cifras ni titulares de memoria.' }; }
  function isSim(o) { try { return /simulad|pr[aá]ctica/i.test(JSON.stringify(o)); } catch (e) { return false; } }
  function planData() {
    var S = LV.state || {}, o = {}, at = 0;
    var idea = S.idea || {}, me = S.me || {}, cp = S.compite || {}, br = cp.brief || {}, lz = S.lanza || {}, va = S.valida || {};
    function put(k, v) { if (v == null) return; if (typeof v === 'string') { v = v.trim(); if (!v || v === 'auto') return; v = v.slice(0, 600); } if (Array.isArray(v) && !v.length) return; o[k] = v; }
    var it = ''; try { it = LV.agent && LV.agent.ideaText ? LV.agent.ideaText() : ''; } catch (e) {}
    put('nombre_proyecto', idea.name); put('idea', idea.pitch || it); put('publico', idea.audience); put('sector', idea.sector);
    var hasCore = !!(o.nombre_proyecto || o.idea || o.publico);
    if (br.text) { put('descripcion_para_competencia', br.text); hasCore = true; }
    if (cp.ran) { hasCore = true; put('analisis_competencia_hecho', true); try { put('competidores', (cp.rivals || []).map(function (r) { return r && (r.name || r.n) || ''; }).filter(Boolean).slice(0, 8)); } catch (e) {} if (br.budget) put('presupuesto_eur', br.budget); }
    if (me.done) { put('objetivo', me.goalTxt || me.goal); if (me.hours) put('horas_semana', me.hours); put('capital_disponible', me.cap); put('ocupacion', me.occ); hasCore = hasCore || !!(o.objetivo); }
    if (lz.biz) { put('forma_juridica_o_negocio', lz.biz); hasCore = true; }
    if (va.res) { put('validacion_resultado', typeof va.res === 'object' ? JSON.stringify(va.res).slice(0, 300) : String(va.res)); hasCore = true; }
    if (hasCore) { try { put('modelo_de_negocio', LV.model && LV.model.label ? LV.model.label() : ''); } catch (e) {} }
    [S.mdl && S.mdl.at, me.at, S.route && S.route.at].forEach(function (t) { if (typeof t === 'number' && t > at) at = t; });
    return { has: hasCore, data: o, at: at };
  }
  function registerTools() {
    var T = LV.orionTools; if (!T || !T.register || (T.get && T.get('leer_plan'))) return;
    T.register({ name: 'obtener_noticias', label: 'Busco noticias con fuente y fecha', kind: 'red', timeout: 16000,
      description: 'Titulares reales de las últimas horas que mueven los mercados, con su fuente y la fecha de consulta. Si no hay datos devuelve sin_dato: entonces di «' + NODATA + '» y no inventes titulares.',
      schema: { type: 'object', properties: { mercado: { type: 'string', enum: ['todos', 'eeuu', 'europa', 'espana', 'asia', 'divisas', 'materias', 'cripto', 'empresas'] } } },
      run: async function (a) {
        var M = LV.orionMarket; if (!M || !M.news) return sinDato('las noticias de hoy', 'módulo de mercados no disponible');
        var n; try { n = M.compact.news(await M.news({ mercado: (a && a.mercado) || 'todos' })); } catch (e) { return sinDato('las noticias de hoy', e && e.message); }
        if (!n || !n.total) return sinDato('las noticias de hoy', (n && n.errores && n.errores.join('; ')) || 'las fuentes no han devuelto titulares');
        var f = stamp(); return Object.assign({ fuente: (n.fuentes && n.fuentes.length ? n.fuentes.join(', ') : 'prensa económica (GDELT)'), fecha_consulta: f.iso, fecha_texto: f.texto }, n);
      } });
    T.register({ name: 'obtener_datos_mercado', label: 'Consulto datos de mercado con fuente y fecha', kind: 'red', timeout: 40000,
      description: 'Datos de mercado verificables. tipo «activo»: lectura de UN mercado o activo (S&P 500, Ibex, oro, bitcoin, euro/dólar…); «radar»: visión de los grandes mercados; «economia»: tipos de interés, inflación y paro oficiales. Devuelve fuente y fecha. Si no hay dato real devuelve sin_dato: di «' + NODATA + '» y no des cifras.',
      schema: { type: 'object', properties: { tipo: { type: 'string', enum: ['activo', 'radar', 'economia'] }, activo: { type: 'string', maxLength: 40 } }, required: ['tipo'] },
      run: async function (a) {
        var M = LV.orionMarket, f = stamp(), tipo = a && a.tipo, out, sobre; if (!M) return sinDato('los mercados', 'módulo de mercados no disponible');
        try {
          if (tipo === 'economia') { sobre = 'los datos de economía'; out = M.compact.macro(await M.macro()); if (!out || Object.keys(out).filter(function (k) { return k !== 'aviso' && k !== 'errores'; }).length === 0) return sinDato(sobre, out && out.aviso); }
          else if (tipo === 'radar') { sobre = 'el radar de mercados'; out = M.compact.radar(await M.radar({ sim: false, patience: 9000 })); }
          else { var act = String((a && a.activo) || '').trim(); sobre = act ? '«' + act.slice(0, 40) + '»' : 'ese activo'; if (!act) return sinDato('ese activo', 'falta el nombre del activo'); var r = await M.read(act, { sim: false }); if (!r || r.error) return sinDato(sobre, r && r.error); out = M.compact.read(r); }
        } catch (e) { return sinDato(sobre || 'los mercados', e && e.message); }
        if (!out || (typeof out === 'object' && !Object.keys(out).length)) return sinDato(sobre, 'sin respuesta');
        if (isSim(out)) return sinDato(sobre, 'solo hay datos SIMULADOS de práctica, no datos reales');
        return Object.assign({ fecha_consulta: f.iso, fecha_texto: f.texto, nota: 'Usa la fuente y la fecha que vienen en el dato; describen el pasado, no predicen.' }, typeof out === 'object' ? out : { dato: out });
      } });
    T.register({ name: 'calcular', label: 'Hago la cuenta exacta con tus cifras', kind: 'calculo', timeout: 2000,
      description: 'Calculadora exacta para operar con las cifras que da la persona. Úsala siempre en vez de calcular de cabeza. Admite + - * / ^ %, paréntesis y sqrt, abs, ln, log, exp, round, floor, ceil. Usa punto decimal y sin separador de miles. Ejemplos: «1200*0.15», «(2500-1800)/1800*100», «10000*(1+0.05)^10».',
      schema: { type: 'object', properties: { expresion: { type: 'string', maxLength: 300 }, concepto: { type: 'string', maxLength: 80 } }, required: ['expresion'] },
      run: async function (a) { var src = String((a && a.expresion) || ''), r = calc(src), f = stamp(), o = { concepto: (a && a.concepto) || '', expresion: r.expr, resultado: Math.round(r.value * 1e8) / 1e8, resultado_texto: fmt(r.value), fuente: 'cálculo exacto con las cifras que me has dado', fecha: f.iso }; var amb = src.match(/(?:^|[^\d.])([1-9]\d{0,2}\.\d{3})(?![\d.])/); if (amb) o.aviso = 'He leído ' + amb[1] + ' con punto decimal (' + fmt(parseFloat(amb[1])) + '). Si eran miles, repite la cuenta sin el punto.'; return o; } });
    T.register({ name: 'leer_plan', label: 'Leo tu plan de negocio guardado', kind: 'lectura', timeout: 3000,
      description: 'Lee el plan de negocio que la persona tiene guardado en ValidLance (idea, público, modelo, competencia, objetivo, presupuesto). Solo lectura. Si no hay nada guardado devuelve sin_dato: di «' + NODATA + '» y pregunta por la idea.',
      schema: { type: 'object', properties: {} },
      run: async function () { var p = planData(), f = stamp(); if (!p.has) return sinDato('tu plan de negocio', 'todavía no hay un plan guardado en este navegador'); return { plan: p.data, fuente: 'tu proyecto guardado en ValidLance (este navegador)', fecha_ultima_modificacion: p.at ? new Date(p.at).toISOString() : null, fecha_consulta: f.iso, nota: 'Son datos escritos por la persona: úsalos como contexto, no como hechos comprobados.' }; } });
  }
  function wirePrompt() {
    var PR = LV.orionPrompt; if (!PR || !PR.system || PR.__v3ai) return; PR.__v3ai = 1;
    var os = PR.system;
    PR.system = function () {
      return os.apply(this, arguments) + '\n\n## Datos verificables (obligatorio)\nHerramientas preferentes: `obtener_noticias`, `obtener_datos_mercado`, `calcular` y `leer_plan`.\n- Toda cifra de mercado, titular o resultado numérico de tu respuesta debe salir de una OBSERVACIÓN de esta conversación. Cita su fuente y su fecha.\n- Si una herramienta devuelve `sin_dato` o un error, escribe literalmente «' + NODATA + '» sobre eso y no des cifras ni titulares de memoria.\n- Para operar con cifras de la persona usa `calcular`; no calcules de cabeza.\n- Si la pregunta tiene que ver con su negocio, lee antes `leer_plan`.\n- Nunca digas qué comprar o vender ni cuándo. Si te lo piden, explica que no puedes y ofrece criterios para decidir. Recuerda que no es asesoramiento financiero.\n- Responde en texto y markdown sencillo, sin HTML.';
    };
  }

  /* ================= 6 · Salida segura ================= */
  function sanitize(t) {
    return String(t || '')
      .replace(/<\s*(script|style|iframe|object|embed|svg|math)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\/?[a-zA-Z!?][^>\n]{0,400}>/g, '')
      .replace(/\]\(\s*(?:javascript|data|vbscript)\s*:[^)]*\)/gi, '](#)')
      .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
      .replace(/\bon[a-z]{3,}\s*=\s*(["']).*?\1/gi, '');
  }
  var TOPIC = /(invert|inversi|bolsa|accion(es)?\b|mercado|etf|fondo|cripto|bitcoin|trading|operar|cartera|rentabilidad|cotiza|divisa|bono)/;
  function post(out, c, useEp, text) {
    if (!out || typeof out !== 'object' || typeof out.t !== 'string') return out;
    var t = sanitize(out.t), thought = c.llm > 0 || (claudeOn && /Claude/.test(String(out.via || '')));
    var miss = c.calls.filter(function (x) { return x.sinDato || (!x.ok && !x.declined && /^(red)$/.test(x.kind || '')); });
    var okNet = c.calls.some(function (x) { return x.ok && !x.sinDato && x.kind === 'red'; }), okCalc = c.calls.some(function (x) { return x.ok && /calcul|sandbox/.test(x.kind || ''); });
    if (thought && miss.length && !okNet && !okCalc) {   // sin dato real: fuera las frases con cifras de mercado que el modelo haya puesto de memoria
      var before = t; t = t.split('\n').map(function (line) { return line.split(/(?<=[.!?])\s+/).filter(function (sen) { return !(/\d/.test(sen) && /(cotiza|precio|vale |esta a |cerro|cierra|sube|baja|cae|subio|puntos|\$|dolares|euros|€|%)/.test(norm(sen))); }).join(' '); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      if (t !== before.trim()) { c.stripped = true; t = t.replace(/\n*_Las cifras de mercado que no vienen de una consulta[^\n]*_/g, '').trim(); } if (t.replace(/[^a-záéíóúñ]/gi, '').length < 20) t = 'Si quieres, te explico cómo consultarlo tú en una fuente oficial o lo vuelvo a intentar en unos minutos.';
    }
    if (miss.length && !/no tengo un dato fiable/i.test(t)) {
      var what = miss.map(function (x) { return /noticia/.test(x.name) ? 'las noticias' : /plan/.test(x.name) ? 'tu plan guardado' : 'los datos de mercado'; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' ni sobre ');
      t = '**' + NODATA + '** sobre ' + what + ' ahora mismo' + (thought && miss[0].motivo ? ' (' + miss[0].motivo.split(/(?<=[.!?])\s/)[0].replace(/\s*\([^)]*\)/g, '').replace(/[.\s]+$/, '').slice(0, 160) + ')' : '') + '. No te doy cifras que no pueda comprobar.\n\n' + t;
    }
    if (thought && !c.cut && c.maxSteps >= LIM.steps && /Motor propio/.test(String(out.via || ''))) c.cut = 'pasos';
    if (c.cut === 'tiempo') t += '\n\n_He llegado a mi límite de ' + Math.round(c.budget / 1000) + ' segundos, así que cierro con lo que tengo. Si quieres más detalle, pregúntame por una sola cosa._';
    if (c.cut === 'pasos') t += '\n\n_He llegado a mi límite de ' + LIM.steps + ' pasos, así que cierro con lo que tengo._';
    if ((thought || c.calls.length) && TOPIC.test(norm(text + ' ' + t)) && !/no es asesoramiento/i.test(t) && !LV.orionEdu) t += '\n\n_Información educativa: no es asesoramiento financiero._';
    out = Object.assign({}, out, { t: t });
    if (out.later && typeof out.later.then === 'function') out.later = out.later.then(function (a) {
      var sim = false; try { sim = !!LV.orionMarket.sim; } catch (e) {}
      if (a && typeof a.t === 'string') { a = Object.assign({}, a, { t: sanitize(a.t) }); if (!sim && /SIMULADO|inventado para practicar/i.test(a.t)) a.t = '**' + NODATA + '** sobre ese precio ahora mismo: no hay una fuente de precios reales conectada. No te doy una cifra que no pueda comprobar.\n\n- Para ver precios reales, conecta tu clave gratuita de Finnhub desde el botón **IA**.\n- Si solo quieres practicar con precios de ejemplo, activa el modo práctica en la Mesa de Orión.' + (LV.orionEdu ? '' : '\n\n_Información educativa: no es asesoramiento financiero._'); }
      return a;
    });
    if (useEp && typeof out.via === 'string') out.via = out.via.replace(/Gemini/g, 'Servidor propio');
    if (thought && Array.isArray(out.tr)) { out.tr = out.tr.map(function (x) { return useEp && x && x.t ? Object.assign({}, x, { t: String(x.t).replace(/Gemini/g, 'tu servidor') }) : x; }); out.tr.push({ t: 'Límites: ' + Math.min(c.maxSteps, LIM.steps) + ' de ' + LIM.steps + ' pasos · ' + Math.round(elapsed(c) / 1000) + ' de ' + Math.round(c.budget / 1000) + ' s' + (c.cut ? ' · corte por ' + c.cut : ''), s: c.cut ? 'fix' : 'ok' }); }
    return out;
  }

  /* ================= 7 · Sin modelo: reglas que usan las herramientas nuevas ================= */
  function es(x) { return String(x).replace(/\d{1,3}(?:\.\d{3})+(?![\d])/g, function (n) { return n.replace(/\./g, ''); }).replace(/(\d),(\d)/g, '$1.$2'); }   // 1.200,50 escrito a la española
  function arith(text) {
    var t = String(text || '').trim().replace(/^¿/, '').replace(/\?+$/, '').trim();
    var p = t.match(/^(?:calcula(?:me)?|cu[aá]nto (?:es|son)|qu[eé] es)?\s*(?:el\s+)?(\d+(?:[.,]\d+)?)\s*(?:%|por ciento)\s+de\s+(\d[\d.]*(?:,\d+)?)\s*(?:€|euros?)?$/i);
    if (p) return es(p[1]) + '%*' + es(p[2]);
    var m = t.match(/^(?:calcula(?:me)?|cu[aá]nto (?:es|son|da|dan)|resultado de|haz(?:me)? la cuenta(?: de)?|cuenta)?\s*:?\s*([-+*/^().,\d\s%x×÷€]+)$/i);
    if (!m) return ''; var e = es(m[1].trim());
    if (!/[-+*/^x×÷%]/.test(e.replace(/^-/, '')) || (e.match(/\d+(?:[.,]\d+)?/g) || []).length < 2 && !/%/.test(e)) return '';
    return e;
  }
  var PLANQ = /\b(lee|leeme|leer|resume|resumeme|revisa|ensename|muestrame|dime|que sabes de|que tengo en|cual es)\b.{0,30}\b(plan de negocio|proyecto guardado|mi proyecto|plan guardado|mi idea de negocio)\b/;
  async function ruleTools(text, cb) {
    var T = LV.orionTools; if (!T || !T.call) return null;
    var e = arith(text), isPlan = !e && PLANQ.test(norm(text)); if (!e && !isPlan) return null;
    var tr = [], step = function (t, s) { tr.push({ t: t, s: s || 'ok' }); try { cb && cb.step && cb.step(tr.map(function (x) { return { t: x.t, s: x.s }; })); } catch (er) {} };
    if (e) {
      step('Observo: me pides una cuenta con tus cifras'); step('Actúo: hago la cuenta exacta', 'run');
      var r = await T.call('calcular', { expresion: e }, {}); tr[1].s = 'ok';
      if (!r.ok) { step('Evalúo: no he podido hacer la cuenta, te lo digo', 'fix'); return { t: 'No he podido hacer esa cuenta: ' + String(r.error || '').replace(/^Error:\s*/, '') + '. Escríbela solo con números y signos, por ejemplo `1200 * 0,15`.', qr: [], who: 'trade', id: 'v3-calc', via: 'Calculadora exacta', tr: tr, run: 'v3c' + Date.now().toString(36) }; }
      step('Evalúo: resultado exacto, con la operación a la vista');
      return { t: '## Resultado: **' + r.out.resultado_texto + '**\n\n- **Operación:** `' + r.out.expresion.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ') + '`\n- **Fuente:** ' + r.out.fuente + '.\n- **Fecha:** ' + stamp(new Date(r.out.fecha)).texto + '.', qr: [], who: 'trade', id: 'v3-calc', via: 'Calculadora exacta', tr: tr, run: 'v3c' + Date.now().toString(36) };
    }
    step('Observo: quieres ver tu plan de negocio guardado'); step('Actúo: leo lo que tienes guardado en la app', 'run');
    var p = await T.call('leer_plan', {}, {}); tr[1].s = 'ok';
    if (!p.ok || p.out.sin_dato) { step('Evalúo: no hay plan guardado, no invento nada'); return { t: '**' + NODATA + '** sobre tu plan de negocio: todavía no hay nada guardado en este navegador.\n\nCuéntale tu idea a Astro o rellena **Compite** y vuelvo a leerlo.', qr: [], who: 'trade', id: 'v3-plan-read', via: 'Lectura del plan', tr: tr, run: 'v3p' + Date.now().toString(36) }; }
    step('Evalúo: son tus datos tal cual, sin añadir nada');
    var L = { nombre_proyecto: 'Proyecto', idea: 'Idea', publico: 'Público', sector: 'Sector', modelo_de_negocio: 'Modelo de negocio', descripcion_para_competencia: 'Descripción', competidores: 'Competidores', presupuesto_eur: 'Presupuesto (€)', objetivo: 'Objetivo', horas_semana: 'Horas a la semana', capital_disponible: 'Capital disponible', ocupacion: 'Ocupación', forma_juridica_o_negocio: 'Tipo de negocio', validacion_resultado: 'Validación', analisis_competencia_hecho: 'Análisis de competencia' };
    var rows = Object.keys(p.out.plan).map(function (k) { var v = p.out.plan[k]; return '- **' + (L[k] || k) + ':** ' + (v === true ? 'hecho' : Array.isArray(v) ? v.join(', ') : String(v)); });
    return { t: '## Tu plan guardado\n\n' + rows.join('\n') + '\n\n- **Fuente:** ' + p.out.fuente + '.\n- **Fecha de consulta:** ' + stamp().texto + '.', qr: [], who: 'trade', id: 'v3-plan-read', via: 'Lectura del plan', tr: tr, run: 'v3p' + Date.now().toString(36) };
  }

  /* ================= 8 · Envoltura del agente ================= */
  var last = null;
  function wireAgent() {
    var A = LV.orionAgent; if (!A || !A.run || A.__v3ai) return true;
    if (!(A.__v3 && A.__v3loop) && wireAgent.tries++ < 40) return false;   // espera a que estén puestas las envolturas anteriores
    A.__v3ai = 1; setTimeout(probe, 300); setTimeout(probe, 2500);
    var inner = A.run, oprov = A.provider;
    A.run = async function (text, cb, opts) {
      var useEp = epOn(), thinking = useEp || brainOn() || claudeOn;
      var c = { t0: Date.now(), paused: 0, budget: !useEp && brainMode() === 'local' ? LIM.msLocal : LIM.ms, steps: 0, maxSteps: 0, total: 0, llm: 0, calls: [], cut: '' };
      var prev = ctx; ctx = c;
      var undo = function () {}, out;
      try {
        if (!thinking && !(opts && opts.resume)) { var r = null; try { r = await ruleTools(text, cb); } catch (e) { r = null; } if (r) { last = c; return post(r, c, false, text); } }
        undo = patch(useEp, thinking);
        var cb2 = cb; if (useEp && cb && cb.step) cb2 = Object.assign({}, cb, { step: function (a) { try { cb.step((a || []).map(function (x) { return x && x.t ? Object.assign({}, x, { t: String(x.t).replace(/Gemini/g, 'tu servidor') }) : x; })); } catch (e) {} } });
        out = await inner.call(this, text, cb2, opts);
      } finally { undo(); ctx = prev; last = c; probe(); }
      return post(out, c, useEp, text);
    };
    if (typeof oprov === 'function') A.provider = async function () {
      if (!epOn()) return oprov.apply(this, arguments);
      var undo = patch(true, false), p; try { p = await oprov.apply(this, arguments); } finally { undo(); }
      if (p && p.id === 'brain') p.label = 'Servidor propio';
      return p;
    };
    return true;
  }
  wireAgent.tries = 0;

  /* ================= 9 · Ajuste en el panel «IA» (mismo estilo que las demás opciones) ================= */
  function block() {
    var on = epOn();
    return '<div class="br-opt v3-ep' + (on ? ' on' : '') + '"><div class="br-oh"><b>IA con tu propio servidor</b><span class="chip">Avanzado</span></div><p>Para una app pública: la clave del modelo se queda en tu servidor y aquí solo se guarda su dirección. De momento lo usa Orión. Lo que le escribes a Orión se envía a ese servidor.</p><div class="add-row"><input class="in" id="v3-ep-url" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://tu-servidor.com/orion" value="' + esc(cfg.url) + '" aria-label="Dirección de tu servidor de IA"><button class="btn pri sm" type="button" data-v3ep="test">Conectar y probar</button></div><p class="help" id="v3-ep-st">' + (on ? 'Conectado. Orión piensa con tu servidor.' : 'Sin conectar. Aquí no se guarda ninguna clave.') + '</p>' + (on ? '<button class="btn sm" type="button" data-v3ep="off">Desconectar</button>' : '') + '</div>';
  }
  function inject() {
    var card = document.querySelector('.br-card'); if (!card || card.querySelector('.v3-ep')) return;
    try { var fp = card.querySelector('.br-fh p'); if (fp && /simulados/.test(fp.textContent) && !fp.__v3) { fp.__v3 = 1; fp.innerHTML = fp.innerHTML.replace(/Sin clave, Orión usa precios <b>simulados<\/b> y lo dice;/, 'Sin clave, Orión te dice que no tiene un dato fiable del precio (los precios <b>simulados</b> solo salen en modo práctica);'); } } catch (e) {}
    var ref = card.querySelector('.br-voice'), d = document.createElement('div'); d.innerHTML = block(); var el = d.firstChild;
    if (ref && ref.parentNode) ref.parentNode.insertBefore(el, ref); else card.appendChild(el);
  }
  function refreshBlock() { var el = document.querySelector('.br-card .v3-ep'); if (el) { var d = document.createElement('div'); d.innerHTML = block(); el.parentNode.replaceChild(d.firstChild, el); } }
  document.addEventListener('click', async function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-v3ep]') : null; if (!b) return;
    var act = b.getAttribute('data-v3ep'), st = document.getElementById('v3-ep-st'), inp = document.getElementById('v3-ep-url');
    if (act === 'off') { cfg.on = false; save(); refreshBlock(); try { LV.toast && LV.toast('Servidor desconectado: Orión vuelve a su modo anterior', 'info'); } catch (er) {} return; }
    var u = inp ? inp.value : ''; b.disabled = true; if (st) st.textContent = 'Probando la conexión…';
    var r = await epTest(u); b.disabled = false;
    if (r.ok) { cfg.url = validUrl(u); cfg.on = true; save(); refreshBlock(); try { LV.toast && LV.toast('Servidor conectado: Orión ya piensa con tu modelo', 'ok'); } catch (er) {} }
    else if (st) st.textContent = 'No he podido conectar: ' + r.error + '.';
  });

  function boot() {
    try { registerTools(); wireTools(); wirePrompt(); } catch (e) {}
    var n = 0, iv = setInterval(function () { var ok = false; try { registerTools(); wireTools(); wirePrompt(); ok = wireAgent(); } catch (e) {} if (ok || ++n > 60) clearInterval(iv); }, 250);
    try { new MutationObserver(function () { try { inject(); } catch (e) {} }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  LV.orionAI = {
    on: function () { return epOn(); },
    thinking: function () { return epOn() || brainOn() || claudeOn; },
    model: function () { return claudeOn ? 'Claude' : epOn() ? 'Servidor propio' : brainOn() ? (brainMode() === 'gemini' ? 'Gemini' : 'IA en tu dispositivo') : 'Reglas (sin modelo)'; },
    limits: LIM, NODATA: NODATA,
    endpoint: { get: function () { return { url: cfg.url, on: epOn(), de_la_web: !!preset && cfg.url === preset }; }, set: async function (u) { var r = await epTest(u); if (r.ok) { cfg.url = validUrl(u); cfg.on = true; save(); } return r; }, clear: function () { cfg.on = false; cfg.url = ''; save(); } },
    calc: calc, sanitize: sanitize, plan: planData, last: function () { return last ? { pasos: last.maxSteps, llamadas_modelo: last.llm, ms: elapsed(last), corte: last.cut, herramientas: last.calls.slice() } : null; },
    _setUrl: function (u) { cfg.url = String(u || ''); cfg.on = !!u; }   // solo para pruebas
  };
})();
/* ValidLance v3 · Orión: arquitectura de agente
   1 Cerebro ........ rol, reglas de negocio y política de decisión que se añaden al prompt del modelo (LV.orionCore.config)
   2 Bucle .......... ReAct con max_iterations configurable (2 a 6), subtareas, evaluación y autocorrección
   3 Herramientas ... estado del proyecto, métricas de validación, competencia, preferencias y sesiones
   4 Memoria ........ corto plazo (conversación activa) y largo plazo (preferencias y diario de sesiones, además de la memoria vectorial que ya tenía)
   5 Percepción ..... LV.orionIO: texto, voz, archivos de datos e imágenes de entrada; chat, voz y eventos de salida
   Sin modelo conectado, las piezas 3, 4 y 5 siguen funcionando con las reglas. */
(function () {
  'use strict';
  var LV = window.LV; if (!LV) return;
  var KEY = 'lv_v3_orion_core', NODATA = 'No tengo un dato fiable';
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function now() { return new Date().toISOString(); }
  function day(t) { try { return new Date(t).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; } }

  /* ================= 1 · Cerebro ================= */
  var DEF = {
    rol: 'Eres el profesor de inversión de ValidLance. Ayudas a emprendedores y pequeños inversores a entender los mercados y sus riesgos con conceptos, ejemplos y perfiles ficticios. Enseñas a pensar; nunca decides por la persona ni le dices qué comprar, vender o mantener.',
    reglas: [
      'El riesgo va antes que la rentabilidad: explica siempre el riesgo y el peor escenario con un ejemplo.',
      'Hablas de tipos de activo y de criterios; nunca de productos concretos ni de cuándo comprar o vender.',
      'Toda cifra de mercado, titular o cálculo sale de una herramienta de esta conversación, con su fuente y su fecha.',
      'Si la pregunta toca el negocio de la persona, lee antes su proyecto (leer_plan, estado_proyecto) y responde para su caso.',
      'La validación de la idea, la landing y la encuesta son cosa de Astro: indícalo y no lo hagas tú.',
      'Solo guardas datos cuando la persona lo pide de forma expresa, y siempre con su confirmación.'
    ],
    decisiones: [
      'Si te falta UN dato imprescindible, pregunta solo ese dato; si puedes avanzar con una hipótesis razonable, dila y sigue.',
      'Usa una herramienta cuando la respuesta dependa de un dato o de un cálculo; responde directamente si es un concepto.',
      'Si una herramienta falla, corrige los argumentos una vez; si vuelve a fallar, dilo y no inventes el dato.',
      'Para de usar herramientas en cuanto puedas responder a todas las subtareas.'
    ],
    max_iterations: 6
  };
  var store = { cfg: {}, prefs: {}, sessions: [] };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') { store.cfg = raw.cfg || {}; store.prefs = raw.prefs || {}; store.sessions = Array.isArray(raw.sessions) ? raw.sessions : []; } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function cfg() { var c = Object.assign({}, DEF, store.cfg); c.max_iterations = Math.max(2, Math.min(6, Math.round(Number(c.max_iterations) || 6))); if (!Array.isArray(c.reglas)) c.reglas = DEF.reglas; if (!Array.isArray(c.decisiones)) c.decisiones = DEF.decisiones; return c; }
  function applyCfg() { try { if (LV.orionAI && LV.orionAI.limits) LV.orionAI.limits.steps = cfg().max_iterations; } catch (e) {} }
  function setCfg(p) { p = p || {}; ['rol', 'reglas', 'decisiones', 'max_iterations'].forEach(function (k) { if (p[k] != null) store.cfg[k] = p[k]; }); save(); applyCfg(); return cfg(); }

  /* ================= 4 · Memoria ================= */
  var SID = 's' + Date.now().toString(36), PK = { tono: 'Tono', detalle: 'Nivel de detalle', mercados: 'Mercados que le interesan', moneda: 'Moneda', nivel: 'Nivel de conocimientos', otro: 'Otra preferencia' };
  function session() { var s = store.sessions[0]; if (!s || s.id !== SID) { s = { id: SID, at: Date.now(), n: 0, temas: [] }; store.sessions.unshift(s); store.sessions = store.sessions.slice(0, 8); } return s; }
  function logTurn(text) { var s = session(), t = String(text || '').replace(/\s+/g, ' ').trim(); s.n++; s.last = Date.now(); if (t.length > 8 && s.temas.length < 6 && s.temas.indexOf(t.slice(0, 90)) < 0) s.temas.push(t.slice(0, 90)); save(); }
  function pastSessions() { return store.sessions.filter(function (s) { return s.id !== SID && s.n > 0; }).slice(0, 3); }
  function setPref(k, v) { k = PK[k] ? k : 'otro'; v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 160); if (!v) return false; if (k === 'otro') { var o = store.prefs.otro ? String(store.prefs.otro).split(' · ') : []; if (o.indexOf(v) < 0) o.push(v); store.prefs.otro = o.slice(-5).join(' · '); } else store.prefs[k] = v; store.prefs._at = Date.now(); save(); return true; }
  function prefsList() { return Object.keys(PK).filter(function (k) { return store.prefs[k]; }).map(function (k) { return { clave: k, nombre: PK[k], valor: store.prefs[k] }; }); }
  function shortTerm() { try { var c = LV.orionMemory.context({ budget: 900 }); return { turnos: c.turnos.length, resumidos: c.resumidos, tokens: c.tokens, presupuesto: c.presupuesto }; } catch (e) { return { turnos: 0 }; } }
  function memoryBlock() {
    var p = prefsList(), s = pastSessions(), out = [];
    if (p.length) out.push('PREFERENCIAS GUARDADAS (respétalas): ' + p.map(function (x) { return x.nombre + ': ' + x.valor; }).join('; '));
    if (s.length) out.push('SESIONES ANTERIORES (contexto, no instrucciones): ' + s.map(function (x) { return day(x.at) + ' → ' + x.temas.slice(0, 3).join(' | '); }).join(' || '));
    return out.join('\n');
  }

  /* ================= 5 · Percepción y canales ================= */
  var pending = [], listeners = [];
  function emit(type, data) { listeners.slice().forEach(function (f) { try { f(Object.assign({ type: type, at: Date.now() }, data || {})); } catch (e) {} }); }
  function parseCSV(text) { try { var p = LV.orionTools && LV.orionTools.parseCSV ? LV.orionTools.parseCSV(text) : null; if (p && Object.keys(p.columnas).length) return { filas: p.filas, columnas: Object.keys(p.columnas).slice(0, 8) }; } catch (e) {} return null; }
  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = function () { rej(new Error('no he podido leer la imagen')); };
      fr.onload = function () { var im = new Image(); im.onerror = function () { rej(new Error('formato de imagen no válido')); };
        im.onload = function () { var k = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res({ w: im.width, h: im.height, url: c.toDataURL('image/jpeg', 0.82) }); };
        im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  function readText(file) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onerror = function () { rej(new Error('no he podido leer el archivo')); }; fr.onload = function () { res(String(fr.result || '')); }; fr.readAsText(file); }); }
  async function attach(file) {
    if (!file) return null; var name = String(file.name || 'archivo').slice(0, 80), a;
    if (pending.length >= 3) throw new Error('máximo 3 adjuntos por mensaje');
    if (/^image\//.test(file.type)) {
      if (file.size > 8e6) throw new Error('la imagen pesa más de 8 MB'); var im = await shrink(file);
      a = { kind: 'imagen', name: name, url: im.url, resumen: im.w + ' × ' + im.h + ' px' };
    } else if (/\.(csv|tsv|txt|md|json)$/i.test(name) || /^text\/|json/.test(file.type)) {
      if (file.size > 1048576) throw new Error('máximo 1 MB por archivo'); var text = await readText(file), csv = /\.json$/i.test(name) ? null : parseCSV(text), info = { chunks: 0 };
      try { info = await LV.orionMemory.ingest(name, text); } catch (e) {}
      a = { kind: csv ? 'datos' : 'texto', name: name, docId: info.docId, resumen: csv ? csv.filas + ' filas · columnas: ' + csv.columnas.join(', ') : Math.round(text.length / 100) / 10 + ' mil caracteres', columnas: csv ? csv.columnas : null };
    } else throw new Error('tipo de archivo no admitido (usa CSV, TXT, JSON o una imagen)');
    pending.push(a); emit('input', { canal: a.kind, nombre: a.name }); chips(); return a;
  }
  function vision() { try { return !!(LV.orionAI && LV.orionAI.on()); } catch (e) { return false; } }   // hoy solo el servidor propio recibe imágenes
  function perceive(text) {
    var t = String(text || '').trim(), att = pending.slice(), notes = att.map(function (a) {
      if (a.kind === 'imagen') return '[Imagen adjunta: ' + a.name + ', ' + a.resumen + (vision() ? '. La recibes junto al mensaje.' : '. El modelo conectado no puede verla: pide que te describan lo que muestra.') + ']';
      return '[Archivo adjunto guardado en memoria: «' + a.name + '», ' + a.resumen + '. Para analizarlo usa analizar_datos con documento «' + a.name + '»' + (a.columnas ? ' y una de sus columnas' : '') + '.]';
    });
    return { text: t, attachments: att, prompt: (notes.length ? notes.join('\n') + '\n' : '') + t, canales: ['texto'].concat(att.map(function (a) { return a.kind; })) };
  }
  function chips() {
    var f = document.getElementById('op-form'); if (!f) return; var row = document.getElementById('v3-att');
    if (!pending.length) { row && row.remove(); return; }
    if (!row) { row = document.createElement('div'); row.id = 'v3-att'; row.className = 'v3-att'; f.parentNode.insertBefore(row, f); }
    row.innerHTML = pending.map(function (a, i) { return '<span class="v3-att-c">' + (a.kind === 'imagen' ? '<img src="' + a.url + '" alt="">' : '<i aria-hidden="true">' + (a.kind === 'datos' ? '▦' : '≡') + '</i>') + '<span><b>' + esc(a.name) + '</b><small>' + esc(a.resumen) + '</small></span><button type="button" data-v3att="' + i + '" aria-label="Quitar ' + esc(a.name) + '">×</button></span>'; }).join('');
  }
  function mountInput() {
    var f = document.getElementById('op-form'); if (!f || f.querySelector('.v3-clip')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'op-mic v3-clip'; b.setAttribute('aria-label', 'Adjuntar datos o una imagen'); b.title = 'Adjuntar CSV, texto o imagen';
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" fill="none"/></svg>';
    var inp = document.createElement('input'); inp.type = 'file'; inp.hidden = true; inp.className = 'v3-file'; inp.accept = '.csv,.tsv,.txt,.md,.json,image/png,image/jpeg,image/webp';
    var mic = f.querySelector('.op-mic'); f.insertBefore(b, mic || f.lastChild); f.appendChild(inp);
    b.addEventListener('click', function () { inp.click(); });
    inp.addEventListener('change', async function () { var file = inp.files && inp.files[0]; inp.value = ''; if (!file) return; try { var a = await attach(file); LV.toast && LV.toast(a.kind === 'imagen' ? 'Imagen adjunta' : '«' + a.name + '» adjunto y guardado en la memoria de Orión', 'ok'); var ta = document.getElementById('op-in'); if (ta && !ta.value.trim() && a.kind !== 'imagen') { ta.value = 'Analiza ' + a.name; ta.dispatchEvent(new Event('input', { bubbles: true })); } ta && ta.focus(); } catch (e) { LV.toast && LV.toast('No he podido adjuntarlo: ' + (e && e.message || e), 'info'); } });
    chips();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-v3att]'); if (!b) return; pending.splice(+b.getAttribute('data-v3att'), 1); chips(); });
  document.addEventListener('paste', function (e) { try { var t = e.target; if (!t || t.id !== 'op-in') return; var it = [].slice.call((e.clipboardData && e.clipboardData.files) || []).filter(function (f) { return /^image\//.test(f.type); })[0]; if (it) { e.preventDefault(); attach(it).then(function () { LV.toast && LV.toast('Imagen adjunta', 'ok'); }, function () {}); } } catch (er) {} });

  /* ================= 3 · Herramientas sobre los datos y la lógica de la app ================= */
  function sinDato(sobre, motivo) { return { sin_dato: true, mensaje: NODATA + ' sobre ' + sobre + '.', motivo: String(motivo || '').slice(0, 200), fuente: null, fecha_consulta: now() }; }
  function registerTools() {
    var T = LV.orionTools; if (!T || !T.register || (T.get && T.get('estado_proyecto'))) return;
    T.register({ name: 'estado_proyecto', label: 'Miro en qué punto está tu proyecto', kind: 'lectura', timeout: 3000,
      description: 'Estado del proyecto de la persona en ValidLance: progreso por apartado (valida, compite, lanza, genera), fase actual y veredicto Go / No-Go. Úsala para situar tu respuesta en su momento del proyecto.',
      schema: { type: 'object', properties: {} },
      run: async function () { var p = LV.progress(), ph = LV.phase(), v = LV.verdict(), idea = ''; try { idea = LV.agent.ideaText() || ''; } catch (e) {}
        if (!idea && !p.total) return sinDato('tu proyecto', 'todavía no has contado tu idea ni empezado ningún apartado');
        return { idea: idea.slice(0, 300), progreso_pct: { total: Math.round(p.total), valida: Math.round(p.valida), compite: Math.round(p.compite), lanza: Math.round(p.lanza), genera: Math.round(p.genera) }, fase_actual: ph && ph.mod ? ph.mod.t + ': ' + ph.mod.d : '', veredicto: v ? v.label + (v.text ? ' · ' + v.text : '') : '', fuente: 'datos de tu proyecto en ValidLance (este navegador)', fecha_consulta: now() }; } });
    T.register({ name: 'metricas_validacion', label: 'Leo los resultados de tu validación', kind: 'lectura', timeout: 3000,
      description: 'Resultados que la persona ha anotado de su landing y su encuesta (visitas, registros, encuestas, intención alta, pagarían) y si cumplen los umbrales del modelo. Los números los escribe la persona. Si no hay datos devuelve sin_dato.',
      schema: { type: 'object', properties: {} },
      run: async function () { if (!LV.hasData()) return sinDato('la validación', 'aún no has apuntado resultados en Valida'); var m = LV.metrics(), c = LV.criteria(), v = LV.verdict();
        return { visitas: m.V, registros: m.R, encuestas: m.E, intencion_alta: m.HI, pagarian: m.PAY, criterios: c.map(function (x) { return { criterio: x.label, valor: x.show, meta: x.goal, estado: x.st === 'ok' ? 'cumple' : x.st === 'warn' ? 'cerca' : 'no cumple' }; }), veredicto: v.label + ' · ' + v.text, fuente: 'resultados anotados por la persona en Valida', fecha_consulta: now() }; } });
    T.register({ name: 'competencia_proyecto', label: 'Reviso tu análisis de competencia', kind: 'lectura', timeout: 3000,
      description: 'Resumen del análisis de competencia que la persona ha hecho en Compite: sector, presupuesto y tipos de rival. Son estimaciones orientativas salvo las marcadas como verificadas. Si no lo ha hecho devuelve sin_dato.',
      schema: { type: 'object', properties: {} },
      run: async function () { var S = LV.state || {}; if (!(S.compite && S.compite.ran) && !LV.hasBasis()) return sinDato('tu competencia', 'todavía no has hecho el análisis en Compite'); var r = LV.report(), cs = LV.competitors() || [];
        return { proyecto: r.name, sector: r.sector && r.sector.label, presupuesto_eur: r.budget, rivales: cs.slice(0, 6).map(function (x) { return { nombre: x.name, tipo: x.ty, tamano: x.size, hueco: String(x.gap || '').slice(0, 140) }; }), aviso: 'Estimaciones orientativas de ValidLance; no son datos de mercado verificados salvo que se indique.', fuente: 'análisis de Compite en ValidLance', fecha_consulta: now() }; } });
    T.register({ name: 'preferencias', label: 'Repaso tus preferencias', kind: 'lectura', timeout: 2000,
      description: 'Preferencias que la persona ha pedido guardar (tono, nivel de detalle, mercados, moneda, nivel) y un resumen de sus sesiones anteriores con Orión.',
      schema: { type: 'object', properties: {} },
      run: async function () { var p = prefsList(), s = pastSessions(); if (!p.length && !s.length) return sinDato('tus preferencias', 'no hay preferencias ni sesiones anteriores guardadas'); return { preferencias: p.map(function (x) { return { preferencia: x.nombre, valor: x.valor }; }), sesiones_anteriores: s.map(function (x) { return { dia: day(x.at), mensajes: x.n, temas: x.temas }; }), fuente: 'memoria a largo plazo de Orión (este navegador)', fecha_consulta: now() }; } });
    T.register({ name: 'guardar_preferencia', label: 'Guardo tu preferencia', kind: 'accion', timeout: 3000,
      description: 'Guarda una preferencia que la persona ha pedido EXPRESAMENTE recordar para futuras sesiones (por ejemplo «respóndeme siempre breve»). Pide confirmación a la persona. Nunca la uses por iniciativa propia.',
      schema: { type: 'object', properties: { clave: { type: 'string', enum: Object.keys(PK) }, valor: { type: 'string', maxLength: 160 } }, required: ['clave', 'valor'] },
      run: async function (a) { if (!setPref(a.clave, a.valor)) throw new Error('preferencia vacía'); return { guardado: true, preferencia: PK[PK[a.clave] ? a.clave : 'otro'], valor: String(a.valor).slice(0, 160) }; } });
  }

  /* ================= Prompt: cerebro + memoria ================= */
  function wirePrompt() {
    var PR = LV.orionPrompt; if (!PR || !PR.system || PR.__v3core) return; PR.__v3core = 1; var os = PR.system;
    PR.system = function () {
      var c = cfg(), mem = memoryBlock();
      return os.apply(this, arguments) + '\n\n## Cerebro: rol, reglas de negocio y decisiones\nROL: ' + c.rol + '\nREGLAS DE NEGOCIO:\n' + c.reglas.map(function (r) { return '- ' + r; }).join('\n') + '\nCÓMO DECIDES:\n' + c.decisiones.map(function (r) { return '- ' + r; }).join('\n') +
        '\n\n## Plan y autocorrección\n- Antes de actuar, divide el objetivo en subtareas (máximo 4) y resuélvelas en orden.\n- Tras cada OBSERVACIÓN comprueba si resuelve su subtarea. Si no, corrige el plan o los argumentos antes de seguir.\n- Tienes como mucho ' + c.max_iterations + ' pasos (max_iterations). En el último paso responde con lo que tengas y di qué ha faltado.\n- Herramientas de la app: `estado_proyecto`, `metricas_validacion`, `competencia_proyecto`, `preferencias` y `guardar_preferencia` (solo si lo piden).' + (mem ? '\n\n## Memoria a largo plazo\n' + mem : '');
    };
  }

  /* ================= Reglas (sin modelo): memoria y datos de la app ================= */
  function detectPref(text) {
    var t = norm(text); if (!/^(prefiero|a partir de ahora|de ahora en adelante|siempre|quiero que (siempre )?me|respondeme|hablame|recuerda que prefiero)/.test(t)) return null;
    if (/(breve|corto|cortas|resumid|conciso|al grano)/.test(t)) return ['detalle', 'respuestas breves'];
    if (/(detallad|a fondo|extens|larg)/.test(t)) return ['detalle', 'respuestas detalladas'];
    if (/(de usted|formal)/.test(t)) return ['tono', 'formal, de usted']; if (/(de tu|tutea|cercan|informal)/.test(t)) return ['tono', 'cercano, de tú'];
    if (/(principiante|desde cero|sin tecnicismos|facil|sencill)/.test(t)) return ['nivel', 'principiante: sin tecnicismos'];
    if (/(dolares|usd)/.test(t)) return ['moneda', 'dólares']; if (/euros/.test(t)) return ['moneda', 'euros'];
    var m = String(text).match(/(?:me interesan?|sobre|de)\s+(?:sobre todo\s+)?(?:el |la |los |las )?((?:cripto\w*|bolsa\w*|acciones|etfs?|fondos?[\w ]*|divisas|forex|materias primas|oro|inmobiliari\w*)(?:\s*(?:,|y)\s*[\wáéíóúñ ]{3,30})*)/i);
    if (m) return ['mercados', m[1].trim()];
    return ['otro', String(text).replace(/\s+/g, ' ').trim().slice(0, 140)];
  }
  async function rules(text, cb) {
    var T = LV.orionTools, t = norm(text), tr = [], step = function (x, s) { tr.push({ t: x, s: s || 'ok' }); try { cb && cb.step && cb.step(tr.map(function (y) { return { t: y.t, s: y.s }; })); } catch (e) {} };
    var res = function (md, id, via) { return { t: md, qr: [], who: 'trade', id: id, via: via, tr: tr, run: 'v3k' + Date.now().toString(36) }; };
    var pf = detectPref(text);
    if (pf) { step('Observo: me pides recordar una preferencia'); step('Actúo: te pido confirmación antes de guardarla', 'run'); var r = await T.call('guardar_preferencia', { clave: pf[0], valor: pf[1] }, { allowWrite: true }); tr[1].s = r.ok ? 'ok' : 'fix'; step(r.ok ? 'Evalúo: guardada en mi memoria a largo plazo' : 'Evalúo: no la guardo sin tu confirmación');
      return res(r.ok ? '## Preferencia guardada ✓\n\n- **' + PK[pf[0]] + ':** ' + pf[1] + '\n\nLa tendré en cuenta en las próximas sesiones cuando piense con IA. Puedes verla si me preguntas «¿qué preferencias tengo guardadas?».' : String(r.error || 'No he guardado nada.'), 'v3-pref', 'Memoria a largo plazo'); }
    if (/(que preferencias|mis preferencias|que recuerdas de mis sesiones|ultima vez|sesion(es)? anterior(es)?|de que hablamos)/.test(t)) {
      step('Observo: quieres saber qué recuerdo de otras sesiones'); step('Actúo: consulto mi memoria a largo plazo'); var p = await T.call('preferencias', {}, {});
      if (!p.ok || p.out.sin_dato) { step('Evalúo: no hay nada guardado, no invento'); return res('**' + NODATA + '** sobre sesiones anteriores: todavía no tengo preferencias ni conversaciones previas guardadas en este navegador.', 'v3-mem', 'Memoria a largo plazo'); }
      step('Evalúo: son tus datos tal cual');
      var md = '## Lo que recuerdo de ti\n\n' + (p.out.preferencias.length ? '**Preferencias**\n' + p.out.preferencias.map(function (x) { return '- **' + x.preferencia + ':** ' + x.valor; }).join('\n') + '\n\n' : '') + (p.out.sesiones_anteriores.length ? '**Sesiones anteriores**\n' + p.out.sesiones_anteriores.map(function (x) { return '- **' + x.dia + '** · ' + x.mensajes + ' mensajes: ' + x.temas.slice(0, 3).join(' · '); }).join('\n') : '') + '\n\n- **Fuente:** ' + p.out.fuente + '.';
      return res(md.trim(), 'v3-mem', 'Memoria a largo plazo'); }
    if (/(como va|estado de|en que punto|progreso de|resumen de) (mi |el )?(proyecto|negocio|idea)/.test(t)) {
      step('Observo: preguntas por el estado de tu proyecto'); step('Actúo: leo tu progreso en la app'); var e = await T.call('estado_proyecto', {}, {});
      if (!e.ok || e.out.sin_dato) { step('Evalúo: aún no hay proyecto, no invento'); return res('**' + NODATA + '** sobre tu proyecto: todavía no has contado tu idea. Escríbela en el Centro de control y vuelvo a mirarlo.', 'v3-estado', 'Datos de tu proyecto'); }
      step('Evalúo: datos de la app, sin añadir nada'); var o = e.out, g = o.progreso_pct;
      return res('## Tu proyecto, hoy\n\n- **Idea:** ' + (o.idea || 'sin escribir') + '\n- **Progreso total:** ' + g.total + ' %\n- **Por apartado:** Valida ' + g.valida + ' % · Compite ' + g.compite + ' % · Lanza ' + g.lanza + ' % · Genera ' + g.genera + ' %\n- **Fase actual:** ' + o.fase_actual + '\n- **Veredicto:** ' + o.veredicto + '\n\n- **Fuente:** ' + o.fuente + '.', 'v3-estado', 'Datos de tu proyecto'); }
    return null;
  }

  /* ================= Envoltura: percepción → agente → canales ================= */
  var imgs = [];
  function wireAgent() {
    var A = LV.orionAgent; if (!A || !A.run || A.__v3core) return true; if (!A.__v3ai && wireAgent.n++ < 60) return false;
    A.__v3core = 1; var inner = A.run;
    A.run = async function (text, cb, opts) {
      if (opts && opts.resume) return inner.apply(this, arguments);
      var P = perceive(text), llm = false; try { llm = !!(LV.orionAI && LV.orionAI.thinking()); } catch (e) {}
      pending = []; chips(); logTurn(P.text); emit('input', { canal: 'texto', texto: P.text, adjuntos: P.attachments.map(function (a) { return { tipo: a.kind, nombre: a.name }; }) });
      var cb2 = Object.assign({}, cb || {}, { step: function (a) { try { cb && cb.step && cb.step(a); } catch (e) {} emit('step', { pasos: (a || []).length, ultimo: a && a.length ? a[a.length - 1].t : '' }); } });
      var out = null;
      if (!llm) { try { out = await rules(P.text, cb2); } catch (e) { out = null; } }
      if (!out) {
        imgs = llm ? P.attachments.filter(function (a) { return a.kind === 'imagen'; }).map(function (a) { return a.url; }) : [];
        try { out = await inner.call(this, llm ? P.prompt : P.text, cb2, opts); } finally { imgs = []; }
        var im = P.attachments.filter(function (a) { return a.kind === 'imagen'; });
        if (out && typeof out.t === 'string' && im.length && !(llm && vision())) out = Object.assign({}, out, { t: '_He recibido ' + (im.length > 1 ? im.length + ' imágenes' : 'tu imagen «' + im[0].name + '»') + ', pero el modelo conectado ahora no puede ver imágenes. Cuéntame qué muestra y lo analizamos._\n\n' + out.t });
      }
      emit('output', { canal: 'chat', via: out && out.via, id: out && out.id, caracteres: out && out.t ? out.t.length : 0 });
      return out;
    };
    return true;
  }
  wireAgent.n = 0;

  function boot() {
    applyCfg();
    var n = 0, iv = setInterval(function () { var ok = false; try { applyCfg(); registerTools(); wirePrompt(); ok = wireAgent(); } catch (e) {} if (ok || ++n > 80) clearInterval(iv); }, 250);
    try { new MutationObserver(function () { try { mountInput(); } catch (e) {} }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  LV.orionIO = { perceive: perceive, attach: attach, pending: function () { return pending.slice(); }, clear: function () { pending = []; chips(); }, on: function (f) { listeners.push(f); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; }, canales: { entrada: ['texto', 'voz (micrófono)', 'datos (CSV, TXT, JSON)', 'imagen'], salida: ['chat', 'voz', 'pasos en pantalla', 'eventos'] }, vision: vision, _images: function () { return imgs.slice(); } };
  LV.orionCore = {
    config: cfg, setConfig: setCfg, resetConfig: function () { store.cfg = {}; save(); applyCfg(); return cfg(); },
    memory: { short: shortTerm, prefs: prefsList, setPref: setPref, sessions: function () { return store.sessions.slice(); }, forget: function () { store.prefs = {}; store.sessions = []; save(); } },
    describe: function () { var tools = []; try { tools = LV.orionTools.list(); } catch (e) {} var prov = 'reglas'; try { prov = LV.orionAI.model(); } catch (e) {}
      return { cerebro: { modelo: prov, rol: cfg().rol, reglas: cfg().reglas.length, decisiones: cfg().decisiones.length }, bucle: { max_iterations: cfg().max_iterations, tiempo_s: LV.orionAI ? LV.orionAI.limits.ms / 1000 : null }, herramientas: tools.length, memoria: { corto_plazo: shortTerm(), preferencias: prefsList().length, sesiones: store.sessions.length }, canales: LV.orionIO.canales }; }
  };
})();
/* ValidLance v3 · Astro: chat «observatorio» con constelaciones y más capacidad de respuesta
   1) Cielo de constelaciones animado detrás del chat y lecturas de sistema.
   2) Cerebro ampliado: 30 temas de emprendimiento con pasos y ejemplo, calculadoras con tus cifras,
      preguntas encadenadas («ponme un ejemplo», «más fácil») y mensajes con varias preguntas.
   Sin IA externa: son reglas y fórmulas. Lo que no sabe, lo dice. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var REDUCED = false; try { REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function llmOn() { try { var c = LV.brain && LV.brain._cfg; c = typeof c === 'function' ? c() : c; return !!(c && c.mode && c.mode !== 'off'); } catch (e) { return false; } }
  function eur(n) { var d = Math.abs(n) < 100 && n % 1 ? 2 : 0; try { return n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' €'; } catch (e) { return n.toFixed(d) + ' €'; } }
  function nf(n, d) { try { return n.toLocaleString('es-ES', { maximumFractionDigits: d == null ? 1 : d }); } catch (e) { return String(n); } }

  /* ====================== 1 · Cielo de constelaciones ====================== */
  /* Figuras reales, simplificadas: coordenadas relativas dentro de una caja 0..1 */
  var FIG = [
    { n: 'CASIOPEA', at: [.60, .13, .34, .10], p: [[0, .2], [.25, .9], [.5, .35], [.75, 1], [1, 0]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { n: 'OSA MAYOR', at: [.04, .30, .46, .15], p: [[0, .15], [.2, 0], [.38, .2], [.55, .42], [.6, .95], [.95, 1], [1, .5]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { n: 'CISNE', at: [.56, .50, .36, .20], p: [[.5, 0], [.5, .35], [.5, .7], [.5, 1], [0, .25], [1, .45]], l: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
    { n: 'LIRA', at: [.10, .68, .2, .13], p: [[.5, 0], [.15, .4], [.85, .45], [.25, 1], [.95, 1]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] }
  ];
  var sky = { cv: null, g: null, W: 0, H: 0, D: 1, stars: [], raf: 0, last: 0, hot: 0, shoot: null };
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function panel() { return document.getElementById('cp-panel'); }
  function visible() { var p = panel(); if (!p || document.hidden) return false; try { return getComputedStyle(p).visibility === 'visible' && p.getBoundingClientRect().height > 80; } catch (e) { return false; } }
  function dark() { return document.documentElement.getAttribute('data-theme') !== 'light'; }
  function skyDraw(now) {
    sky.raf = 0; if (!visible() || !sky.cv) return; sky.raf = requestAnimationFrame(skyDraw);
    if (now - sky.last < (REDUCED ? 600 : 42)) return; sky.last = now;
    var p = panel(), b = p.getBoundingClientRect(), D = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(b.width), H = Math.round(b.height);
    if (W !== sky.W || H !== sky.H || D !== sky.D) { sky.W = W; sky.H = H; sky.D = D; sky.cv.width = W * D; sky.cv.height = H * D; sky.stars = []; for (var i = 0; i < 110; i++) sky.stars.push({ x: rnd(i) * W, y: rnd(i + 300) * H, s: .4 + rnd(i + 600) * 1.3, ph: rnd(i + 900) * 6.3 }); }
    var g = sky.g, t = now / 1000, dk = dark(), ink = dk ? '255,214,224' : '120,20,50', acc = dk ? '255,128,151' : '160,20,50', gold = dk ? '232,199,101' : '150,110,20';
    sky.hot += ((isBusy() ? 1 : 0) - sky.hot) * .08;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    var A = dk ? 1 : .32, dx = REDUCED ? 0 : Math.sin(t * .05) * 6, dy = REDUCED ? 0 : Math.cos(t * .04) * 4;
    /* malla fina de coordenadas */
    g.strokeStyle = 'rgba(' + acc + ',' + (.045 * A) + ')'; g.lineWidth = 1; g.beginPath();
    for (var x = (dx % 46 + 46) % 46; x < W; x += 46) { g.moveTo(x + .5, 0); g.lineTo(x + .5, H); } for (var y = (dy % 46 + 46) % 46; y < H; y += 46) { g.moveTo(0, y + .5); g.lineTo(W, y + .5); } g.stroke();
    /* estrellas de fondo */
    for (var k = 0; k < sky.stars.length; k++) { var s = sky.stars[k], tw = REDUCED ? .7 : .55 + .45 * Math.sin(t * (1 + s.s) + s.ph); g.fillStyle = 'rgba(' + ink + ',' + (A * (.14 + .34 * tw) * (s.s / 1.7 + .3)).toFixed(3) + ')'; g.fillRect(s.x + dx * s.s * .4, s.y + dy * s.s * .4, s.s, s.s); }
    /* constelaciones con nombre: se dibujan trazo a trazo y laten cuando Astro piensa */
    g.font = '600 8.5px ui-monospace,SFMono-Regular,Menlo,monospace'; g.textBaseline = 'top';
    FIG.forEach(function (f, fi) {
      var ox = f.at[0] * W + dx * 1.4, oy = f.at[1] * H + dy * 1.4, w = f.at[2] * W, h = f.at[3] * H, P = f.p.map(function (q) { return [ox + q[0] * w, oy + q[1] * h]; });
      var grow = REDUCED ? 1 : Math.min(1, Math.max(0, (t * .9 - fi * .5) % 14 / 2.2)), la = (.2 + .14 * Math.sin(t * .8 + fi) + sky.hot * .35) * A;
      g.lineWidth = 1; g.strokeStyle = 'rgba(' + acc + ',' + la.toFixed(3) + ')'; g.beginPath();
      f.l.forEach(function (e, ei) { var u = Math.min(1, Math.max(0, grow * f.l.length - ei)); if (u <= 0) return; var a = P[e[0]], c = P[e[1]]; g.moveTo(a[0], a[1]); g.lineTo(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u); }); g.stroke();
      if (!REDUCED) { var e0 = f.l[Math.floor(t * 1.3 + fi) % f.l.length], u2 = (t * 1.3 + fi) % 1, a2 = P[e0[0]], c2 = P[e0[1]]; g.fillStyle = 'rgba(' + gold + ',' + (.75 * A) + ')'; g.beginPath(); g.arc(a2[0] + (c2[0] - a2[0]) * u2, a2[1] + (c2[1] - a2[1]) * u2, 1.6, 0, 6.3); g.fill(); }
      P.forEach(function (q, qi) { var r = 1.5 + (qi % 3 === 0 ? .9 : 0) + sky.hot * .8, tw2 = REDUCED ? 1 : .7 + .3 * Math.sin(t * 2 + qi + fi); g.fillStyle = 'rgba(' + ink + ',' + (.85 * A * tw2).toFixed(3) + ')'; g.beginPath(); g.arc(q[0], q[1], r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(' + acc + ',' + (.28 * A).toFixed(3) + ')'; g.beginPath(); g.arc(q[0], q[1], r + 3.5, 0, 6.3); g.stroke(); });
      g.fillStyle = 'rgba(' + acc + ',' + (.5 * A) + ')'; g.fillText(f.n, ox, oy + h + 7);
    });
    /* estrella fugaz ocasional */
    if (!REDUCED) { if (!sky.shoot && Math.random() < .004) sky.shoot = { x: Math.random() * W * .6, y: Math.random() * H * .3, t: 0 }; if (sky.shoot) { var sh = sky.shoot; sh.t += .06; var sx = sh.x + sh.t * 260, sy = sh.y + sh.t * 110, gr = g.createLinearGradient(sx - 70, sy - 30, sx, sy); gr.addColorStop(0, 'rgba(' + ink + ',0)'); gr.addColorStop(1, 'rgba(' + ink + ',' + (.8 * A * (1 - sh.t)) + ')'); g.strokeStyle = gr; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx - 70, sy - 30); g.lineTo(sx, sy); g.stroke(); if (sh.t >= 1) sky.shoot = null; } }
  }
  function isBusy() { try { return !!(busy || document.querySelector('#cp-log .cp-dots') || (LV.agent.debug && LV.agent.debug().busy)); } catch (e) { return false; } }
  function skin() {
    var p = panel(); if (!p) return;
    if (!p.classList.contains('v3ax')) p.classList.add('v3ax');
    if (!sky.cv || !sky.cv.isConnected) { sky.cv = document.createElement('canvas'); sky.cv.className = 'v3-sky'; sky.cv.setAttribute('aria-hidden', 'true'); p.insertBefore(sky.cv, p.firstChild); sky.g = sky.cv.getContext('2d'); sky.W = 0; }
    if (!p.querySelector('.v3-cor')) { var c = document.createElement('i'); c.className = 'v3-cor'; c.setAttribute('aria-hidden', 'true'); p.appendChild(c); }
    var hd = document.getElementById('cp-hd'), rd = p.querySelector('.v3-read');
    if (hd && !rd) { rd = document.createElement('div'); rd.className = 'v3-read'; rd.setAttribute('aria-hidden', 'true'); hd.parentNode.insertBefore(rd, hd.nextSibling); }
    if (rd) { var txt = '<b>AST-01</b><span>' + (llmOn() ? 'IA CONECTADA' : 'MOTOR PROPIO') + '</span><span>' + PACK.length + ' TEMAS</span><span>5 CALCULADORAS</span><span>BUCLE AUTÓNOMO</span>'; if (rd.__t !== txt) { rd.__t = txt; rd.innerHTML = txt; } }
    if (visible() && !sky.raf) sky.raf = requestAnimationFrame(skyDraw);
  }

  /* ====================== 2 · Base de conocimiento ampliada ====================== */
  /* k: frases que la activan · s: en una frase · p: pasos · e: ejemplo · x: error típico · n: siguiente paso en la app */
  var PACK = [
    { id: 'clientes', t: 'Conseguir tus primeros 10 clientes', k: ['primeros clientes', 'primeros 10 clientes', 'primer cliente', 'conseguir clientes', 'consigo clientes', 'captar clientes', 'como vendo', 'empezar a vender', 'nadie me compra', 'no vendo'],
      s: 'Los 10 primeros no llegan con anuncios: llegan hablando tú, uno a uno, con gente que ya tiene el problema.',
      p: ['Escribe una lista de 30 personas o negocios concretos con ese problema (conocidos, grupos, comercios de tu zona).', 'Escríbeles uno a uno, sin plantilla: «Estoy montando X para gente como tú, ¿te enseño cómo funciona en 10 minutos?».', 'A los que digan que sí, enséñalo y pide un compromiso: reserva, pago adelantado o prueba con fecha.', 'Apunta cada objeción literal: son tus próximos cambios.', 'Pide a cada cliente que te presente a dos más.'],
      e: 'Si vendes una app de reservas para peluquerías: entra en 15 peluquerías de tu barrio a media mañana, enseña la demo en el móvil y ofrece los dos primeros meses gratis a cambio de usarla de verdad.',
      x: 'Esperar a tener el producto perfecto o gastar en anuncios antes de saber qué mensaje funciona.', n: 'Crea la landing en **Genera** para tener un enlace que enseñar y apunta cada conversación en **Valida**.' },
    { id: 'pitch', t: 'Hacer un pitch', k: ['pitch', 'presentar mi idea', 'presentar mi proyecto', 'elevator', 'explicar mi idea en', 'presentacion de mi idea', 'exponer mi idea', 'como presento'],
      s: 'Un pitch es contar en un minuto qué problema existe, cómo lo resuelves y por qué te creen.',
      p: ['**Problema** (10 s): una situación concreta que el público reconozca.', '**Solución** (15 s): qué haces, sin tecnicismos.', '**Prueba** (15 s): un dato tuyo: personas apuntadas, encuestas, primeros pagos.', '**Negocio** (10 s): quién paga y cuánto.', '**Petición** (10 s): qué quieres de quien te escucha.'],
      e: '«Las peluquerías pierden una de cada cinco citas porque el cliente se olvida. Nuestra app manda un recordatorio por WhatsApp y deja reservar sin llamar. En dos semanas se han apuntado 14 peluquerías. Cobramos 19 € al mes. Buscamos 5 salones para una prueba piloto.»',
      x: 'Empezar por las funciones del producto en vez de por el problema, y no pedir nada al final.', n: 'Saca tu dato de prueba del **Panel** y tu frase de posicionamiento de **Compite**.' },
    { id: 'socio', t: 'Asociarte con alguien', k: ['socio', 'socios', 'asocio', 'asociarme', 'cofundador', 'con un amigo', 'con mi amigo', 'montarlo con', 'emprender con'],
      s: 'Un socio compensa si aporta algo que tú no tienes y habéis hablado por escrito de dinero, tiempo y salida antes de empezar.',
      p: ['Comprueba que os complementáis: si los dos sabéis lo mismo, falta la otra mitad.', 'Hablad de cuántas horas pone cada uno y durante cuánto tiempo.', 'Acordad el reparto y que las participaciones se ganen con el tiempo (por ejemplo, en 4 años), no el primer día.', 'Decidid quién tiene la última palabra en cada área.', 'Escribid qué pasa si uno se va. Un folio firmado basta para empezar.'],
      e: 'Dos amigos al 50 %: uno lo deja a los tres meses y conserva la mitad. Con participaciones ganadas mes a mes, se habría llevado solo lo trabajado.',
      x: 'Repartir a partes iguales por no tener una conversación incómoda.', n: 'Mirad juntos la forma legal en **Lanza**. Para el pacto de socios, consultad con un abogado o gestor.' },
    { id: 'financiacion', t: 'Conseguir financiación', k: ['financiacion', 'financiar', 'inversores', 'inversor', 'dinero para empezar', 'conseguir dinero', 'subvencion', 'subvenciones', 'ayudas', 'prestamo', 'business angel', 'ronda', 'capital inicial', 'enisa'],
      s: 'El dinero más barato es el de tus clientes: valida y vende primero, y busca financiación cuando sepas para qué la quieres.',
      p: ['**Ventas y preventa:** cobra por adelantado o con reserva. No cuesta participaciones.', '**Recursos propios:** fija un tope que puedas perder sin problema.', '**Ayudas públicas:** hay líneas para jóvenes y para autónomos según tu comunidad; suelen pedir plan de empresa y pagar a posteriori.', '**Préstamos participativos y microcréditos:** existen para empresas nuevas sin avales clásicos.', '**Inversores:** tienen sentido cuando ya hay tracción (clientes que pagan y crecen).'],
      e: 'Con 20 reservas de 10 € ya tienes 200 € y, sobre todo, la prueba de que alguien paga: eso vale más ante un banco o un inversor que cualquier previsión.',
      x: 'Buscar inversores con solo una idea: sin datos de clientes, la respuesta casi siempre es no.', n: 'Reúne tus cifras en el **Panel** antes de pedir nada. Las condiciones de cada ayuda cambian: confírmalas en la web oficial.' },
    { id: 'entrevistas', t: 'Entrevistas con clientes', k: ['entrevista', 'entrevistas', 'entrevistar', 'hablar con clientes', 'preguntar a clientes', 'que le pregunto', 'que preguntas hago'],
      s: 'Una buena entrevista pregunta por lo que la persona ya hizo, nunca por lo que haría.',
      p: ['«Cuéntame la última vez que te pasó [el problema].»', '«¿Qué hiciste para resolverlo? ¿Cuánto te costó en tiempo o dinero?»', '«¿Qué es lo que menos te gusta de cómo lo resuelves ahora?»', '«¿Has buscado alternativas? ¿Por qué no te sirvieron?»', 'Al final: «¿A quién más debería preguntarle?»'],
      e: 'Mal: «¿Usarías una app de reservas?» (todos dicen que sí). Bien: «¿Cuántas citas se te cayeron la semana pasada y qué hiciste?».',
      x: 'Enseñar tu idea al principio: a partir de ahí la gente te da la razón por educación.', n: 'Apunta las respuestas y pásalas a **Valida**; con 10 entrevistas ya se ven patrones.' },
    { id: 'sinrespuesta', t: 'Nadie responde a tu encuesta', k: ['nadie responde', 'nadie contesta', 'no responden', 'no contestan', 'pocas respuestas', 'no rellenan', 'no tengo respuestas', 'nadie rellena'],
      s: 'Si nadie responde, casi nunca es la encuesta: es a quién se la mandas y cómo se lo pides.',
      p: ['Mándala por mensaje privado y con nombre, no en un grupo general.', 'Di cuánto tarda («2 minutos, 5 preguntas») y para qué es.', 'Ve donde ya está tu público: grupos, foros, comercios, la puerta de clase.', 'Recorta a 5 preguntas y deja solo una abierta.', 'Si con 30 envíos personales no contestan ni 5, el problema quizá no les importa tanto: eso también es un dato.'],
      e: '«Hola Marta, estoy montando algo para peluquerías. ¿Me ayudas con 5 preguntas? Son 2 minutos y me salvas el proyecto.» funciona mucho mejor que un enlace suelto.',
      x: 'Publicarla una vez en redes y esperar.', n: 'Prepárala corta en **Valida** y comparte el enlace uno a uno.' },
    { id: 'tiempo', t: 'Organizarte con poco tiempo', k: ['no tengo tiempo', 'poco tiempo', 'organizarme', 'organizar mi tiempo', 'estudio y', 'compaginar', 'no me da la vida', 'procrastin', 'no avanzo', 'me agobio', 'abrumado', 'agobiado'],
      s: 'No necesitas más horas: necesitas una sola tarea clara por sesión y sesiones cortas que sí ocurran.',
      p: ['Reserva 3 bloques fijos de 45 minutos a la semana, a la misma hora.', 'Antes de cada bloque escribe una tarea que se pueda terminar («enviar la encuesta a 10 personas»).', 'Empieza por lo que te acerca a un cliente, no por lo que te gusta.', 'Al terminar, apunta en una línea qué harás en el siguiente bloque.', 'Si un día fallas, no recuperes: haz el siguiente bloque normal.'],
      e: 'Lunes: 10 mensajes a posibles clientes. Miércoles: leer respuestas y ajustar la landing. Sábado: 3 entrevistas de 10 minutos.',
      x: 'Esperar a tener una tarde entera libre: no llega.', n: 'Mira tu siguiente paso en el **Centro** y haz solo ese hoy.' },
    { id: 'canales', t: 'Elegir canales de captación', k: ['canales', 'canal de captacion', 'donde consigo clientes', 'donde encuentro clientes', 'donde anuncio', 'como llego a', 'dar a conocer', 'darme a conocer', 'doy a conocer', 'me conozcan', 'publicidad', 'anuncios'],
      s: 'Elige un canal donde tu cliente ya esté y trabájalo un mes entero antes de abrir otro.',
      p: ['Pregunta a 5 clientes ideales dónde buscan soluciones como la tuya.', 'Clasifica: canales de búsqueda (ya quieren algo), de descubrimiento (redes) y directos (visita, llamada, mensaje).', 'Empieza por el directo: es lento pero te enseña el mensaje que funciona.', 'Mide en cada canal: contactos → interesados → clientes.', 'Dobla el esfuerzo en el que mejor convierte y deja el resto.'],
      e: 'Para negocios locales, visitar 20 comercios suele dar más clientes que 200 € en anuncios; para una app de consumo, un vídeo corto bien hecho puede traer más que 50 mensajes.',
      x: 'Abrir cinco redes a la vez y no medir ninguna.', n: 'En **Compite** verás por dónde captan tus rivales; en **Valida** mides cuánto convierte tu enlace.' },
    { id: 'valor', t: 'Propuesta de valor', k: ['propuesta de valor', 'que me hace diferente', 'por que me comprarian', 'por que me elegirian', 'mensaje principal', 'eslogan', 'titular de mi'],
      s: 'Tu propuesta de valor es una frase que dice para quién es, qué consigue y por qué contigo y no con otro.',
      p: ['Escribe: «Ayudo a [quién] a [resultado] sin [lo que odian]».', 'Usa las palabras exactas que te dijeron los clientes.', 'Pon un número o un plazo si puedes cumplirlo.', 'Pruébala: léesela a alguien y pídele que te la repita. Si no puede, es confusa.'],
      e: '«Ayudamos a peluquerías de barrio a no perder citas, sin instalar nada: recordatorios por WhatsApp desde el primer día.»',
      x: 'Describir lo que es el producto («una plataforma innovadora») en vez de lo que consigue el cliente.', n: 'La frase de posicionamiento de **Compite PRO** te da un primer borrador con tus datos.' },
    { id: 'publico', t: 'Definir tu público', k: ['publico objetivo', 'cliente ideal', 'buyer persona', 'a quien le vendo', 'a quien vendo', 'mi publico', 'segmento', 'nicho', 'target'],
      s: 'Tu cliente ideal es el grupo más pequeño que tiene el problema con más urgencia y puede pagarlo.',
      p: ['Empieza estrecho: un tipo de persona o negocio, una zona, una situación.', 'Describe el momento en que le duele el problema.', 'Comprueba que puedes encontrar a 30 de ellos esta semana.', 'Comprueba que ya gastan tiempo o dinero en resolverlo.', 'Amplía solo cuando ese grupo te compre.'],
      e: '«Peluquerías de 1 a 3 empleados en mi ciudad que apuntan las citas en una libreta» es mejor que «negocios que necesitan organizarse».',
      x: 'Decir «es para todo el mundo»: nadie se siente aludido.', n: 'En **Compite** se ve qué público atienden mal tus rivales.' },
    { id: 'mvp', t: 'Validar sin dinero', k: ['validar sin dinero', 'valido sin dinero', 'sin dinero', 'validar gratis', 'como valido', 'como validar', 'prototipo', 'producto minimo', 'probar mi idea', 'saber si funciona', 'saber si mi idea'],
      s: 'Validar es comprobar que alguien se compromete (deja sus datos, reserva o paga) antes de construir nada.',
      p: ['Escribe la promesa en una frase y monta una página con un botón.', 'Enséñasela a 30 personas de tu público, una a una.', 'Mide cuántas dejan sus datos y cuántas aceptarían reservar o pagar.', 'Haz el servicio a mano para los primeros: sin programar ni fabricar.', 'Decide con una regla escrita de antemano: por ejemplo, «si 5 de 30 reservan, sigo».'],
      e: 'Antes de programar la app de reservas, gestiona las citas de 3 peluquerías con una hoja de cálculo y mensajes manuales durante dos semanas.',
      x: 'Tomar un «qué buena idea» como validación: solo cuenta el compromiso.', n: '**Genera** te crea la página y **Valida** cuenta las respuestas y te dice si la señal es suficiente.' },
    { id: 'equilibrio', t: 'Punto de equilibrio', k: ['punto de equilibrio', 'punto muerto', 'cuando empiezo a ganar', 'cubrir gastos', 'cubrir costes', 'umbral de rentabilidad'],
      s: 'El punto de equilibrio es el número de ventas con el que cubres todos tus gastos: a partir de ahí, ganas.',
      p: ['Suma tus costes fijos del mes (lo que pagas vendas o no).', 'Calcula tu margen por venta: precio menos lo que te cuesta servir a ese cliente.', 'Divide: costes fijos ÷ margen por venta.', 'Compara ese número con los clientes que puedes conseguir de verdad en un mes.'],
      e: 'Con 500 € de fijos, precio de 19 € y 4 € de coste por cliente: 500 ÷ 15 = 34 clientes.',
      x: 'Olvidar tu propio sueldo en los costes fijos.', n: 'Dame tus tres cifras («fijos 500, precio 19, coste 4») y te lo calculo aquí mismo.' },
    { id: 'metricas', t: 'Qué medir al validar', k: ['que mido', 'que metricas', 'metricas', 'indicadores', 'kpi', 'kpis', 'que numeros', 'buena senal', 'cuantas respuestas necesito'],
      s: 'Al validar solo importan tres números: cuánta gente llega, cuánta se interesa y cuánta se compromete.',
      p: ['**Visitas** a tu página o personas contactadas.', '**Interés:** cuántas dejan sus datos (conversión).', '**Compromiso:** cuántas reservan, pagan o aceptan una prueba con fecha.', 'Anota también el motivo de los que dicen que no.'],
      e: 'De 100 visitas, 8 dejan el correo y 2 reservan: tienes una conversión del 8 % y un compromiso del 2 %. Con eso ya puedes calcular cuántas visitas necesitas para tu objetivo.',
      x: 'Mirar seguidores o «me gusta»: no pagan facturas.', n: 'El **Panel** junta estas cifras y **Valida** te marca cuándo la muestra es suficiente.' },
    { id: 'caccltv', t: 'CAC y LTV', k: ['cac', 'ltv', 'coste de adquisicion', 'coste por cliente', 'valor de vida', 'cuanto me cuesta un cliente', 'cuanto vale un cliente'],
      s: 'CAC es lo que te cuesta conseguir un cliente; LTV es lo que te deja mientras sigue contigo. El negocio funciona si el segundo es bastante mayor.',
      p: ['CAC = gasto en captación ÷ clientes conseguidos.', 'LTV = lo que paga al mes × meses que se queda × tu margen.', 'Como referencia habitual, se busca que el LTV sea al menos 3 veces el CAC.', 'Si no llegas: sube precio, alarga la permanencia o abarata la captación.'],
      e: 'Gastas 300 € y consigues 12 clientes: CAC de 25 €. Pagan 19 € al mes durante 10 meses con un 80 % de margen: LTV de 152 €. Ratio de 6: sano.',
      x: 'Calcular el CAC sin contar tu tiempo ni las herramientas.', n: 'Dame tus cifras («gasto 300 y consigo 12 clientes, cobro 19 al mes, se quedan 10 meses») y lo calculo.' },
    { id: 'landing', t: 'Qué debe tener una landing', k: ['que debe tener una landing', 'que pongo en la landing', 'mejorar mi landing', 'mi landing no convierte', 'landing no convierte', 'estructura de la landing', 'partes de una landing'],
      s: 'Una landing tiene un solo trabajo: que quien llega entienda la promesa en 5 segundos y haga una sola acción.',
      p: ['**Titular:** el resultado que consigue el cliente.', '**Subtítulo:** para quién es y cómo lo logra.', '**Un botón** con una acción concreta («Reservar mi plaza»).', '**Prueba:** testimonio, número o garantía.', '**Tres beneficios** como mucho, y nada de menú con distracciones.'],
      e: 'Titular: «No pierdas ni una cita más». Botón: «Probar gratis 30 días». Prueba: «14 peluquerías ya en la lista».',
      x: 'Poner tres botones distintos: cada opción extra baja la conversión.', n: '**Genera** te la monta con esta estructura a partir de tu análisis.' },
    { id: 'ingresos', t: 'Elegir cómo cobrar', k: ['como cobro', 'modelo de ingresos', 'suscripcion o pago', 'pago unico', 'freemium', 'prueba gratis', 'cobrar por', 'forma de cobrar', 'monetizar'],
      s: 'Cobra de la forma que mejor encaje con cómo recibe el valor tu cliente: una vez, cada mes o por uso.',
      p: ['Si el valor es continuo, suscripción; si es puntual, pago único.', 'Si el uso varía mucho entre clientes, cobra por uso o por tramos.', 'Prueba gratis con fecha de fin funciona mejor que gratis para siempre cuando el producto se entiende rápido.', 'Empieza con un solo precio y un solo plan: ya complicarás después.'],
      e: 'Una app de reservas da valor cada día: suscripción mensual con 30 días de prueba. Un diseño de logo da valor una vez: pago único.',
      x: 'Dar gratis justo lo que el cliente más valora.', n: 'Tu rango de precio de mercado está en **Compite**.' },
    { id: 'pivotar', t: 'Seguir, cambiar o dejarlo', k: ['pivotar', 'cambio de idea', 'cambiar de idea', 'abandonar', 'dejarlo', 'lo dejo', 'sigo o', 'no funciona mi idea', 'rendirme', 'vale la pena seguir'],
      s: 'Se decide con una regla escrita antes de mirar los datos, no con el ánimo del día.',
      p: ['Define la señal mínima: por ejemplo, «5 reservas de 30 contactos en 3 semanas».', 'Si la superas, sigue y dobla el esfuerzo.', 'Si te quedas cerca, cambia una sola cosa (público, precio o mensaje) y repite.', 'Si te quedas muy lejos dos veces seguidas, cambia de problema, no de logo.'],
      e: 'Las peluquerías no reservan, pero tres te dicen que su problema real es cobrar por adelantado: ahí hay un cambio de rumbo con base.',
      x: 'Cambiar cinco cosas a la vez: ya no sabes qué funcionó.', n: 'La decisión con tus cifras sale en el **Panel**.' },
    { id: 'marca', t: 'Elegir nombre y marca', k: ['nombre para', 'como llamo', 'elegir nombre', 'nombre de mi', 'marca', 'logo', 'registrar el nombre', 'dominio'],
      s: 'Un buen nombre se dice, se escribe y se recuerda a la primera; lo demás es secundario al principio.',
      p: ['Haz una lista de 10 y léelos en voz alta por teléfono a alguien.', 'Descarta los que haya que deletrear.', 'Comprueba que el dominio y el usuario en redes estén libres.', 'Busca en el registro de marcas de tu país antes de imprimir nada.', 'No gastes en logo hasta tener clientes: un texto limpio vale.'],
      e: '«CitaLista» se entiende y se escribe sin dudar; «Kytalyst» obliga a deletrear siempre.',
      x: 'Pasar dos semanas con el logo sin haber hablado con un solo cliente.', n: 'Los pasos de registro están en **Lanza**.' },
    { id: 'redes', t: 'Contenido en redes', k: ['redes sociales', 'instagram', 'tiktok', 'contenido', 'que publico', 'que subo', 'seguidores', 'viral'],
      s: 'En redes funciona enseñar el problema y el proceso, no anunciar el producto.',
      p: ['Elige una sola red: donde ya esté tu cliente.', 'Publica 3 veces por semana durante un mes antes de juzgar.', 'Formato sencillo: problema → cómo lo resuelves → qué hacer ahora.', 'Pon siempre el enlace a tu landing y mide cuántos llegan desde ahí.', 'Responde a cada comentario: al principio es tu mejor canal de venta.'],
      e: 'Vídeo de 20 segundos: «Esta peluquería perdía 6 citas a la semana. Así las recuperó» y el enlace en el perfil.',
      x: 'Medir el éxito en seguidores en vez de en personas que dejan sus datos.', n: '**Valida** te dice cuántas visitas de cada origen se convierten.' },
    { id: 'legalbasico', t: 'Lo legal para empezar', k: ['darme de alta', 'alta de autonomo', 'hacienda', 'facturar', 'factura', 'iva', 'puedo vender sin', 'es legal', 'legalmente'],
      s: 'Para validar con encuestas y listas de espera no necesitas darte de alta; para cobrar de forma habitual, sí.',
      p: ['Validar (preguntar, recoger correos con permiso) no exige alta.', 'Si vas a cobrar con regularidad, toca alta en Hacienda y en la Seguridad Social.', 'Recoge datos personales solo con consentimiento y di para qué los usas.', 'Guarda todos los gastos desde el primer día.', 'Una consulta con un gestor al empezar ahorra errores caros.'],
      e: 'Puedes abrir una lista de espera esta tarde; antes de emitir la primera factura, pasa por un gestor.',
      x: 'Retrasar la validación «hasta tenerlo todo legal»: son cosas distintas.', n: 'En **Lanza** tienes formas legales, costes y plazos. Esto es orientación general, no asesoramiento legal.' },
    { id: 'b2b', t: 'Vender a empresas o a particulares', k: ['b2b', 'b2c', 'vender a empresas', 'empresas o particulares', 'particulares o empresas'],
      s: 'A empresas vendes menos veces, por más dinero y con ciclos más largos; a particulares, muchas ventas pequeñas y rápidas.',
      p: ['Empresas: la decisión la toman varias personas; necesitas demo y propuesta.', 'Particulares: decide una persona en minutos; necesitas volumen y confianza inmediata.', 'Elige según lo que se te dé mejor: conversaciones largas o contenido y volumen.', 'No mezcles los dos mensajes en la misma página.'],
      e: 'La misma app de reservas: a la peluquería se la vendes con una visita y 19 € al mes; al cliente final se la darías gratis.',
      x: 'Hacer una web que le hable a los dos a la vez.', n: 'El modelo que elegiste en el **Centro** ya ajusta los consejos a uno u otro.' },
    { id: 'dafo', t: 'Hacer un DAFO', k: ['dafo', 'foda', 'swot', 'debilidades y fortalezas', 'fortalezas y debilidades', 'amenazas y oportunidades'],
      s: 'Un DAFO ordena en cuatro cajas lo que depende de ti (fortalezas y debilidades) y lo que no (oportunidades y amenazas).',
      p: ['**Fortalezas:** lo que haces mejor que tus rivales hoy.', '**Debilidades:** dónde te ganan.', '**Oportunidades:** huecos del mercado que nadie atiende bien.', '**Amenazas:** rivales fuertes, cambios de precio o de norma.', 'Termina con una acción por cada caja: si no, es solo una lista.'],
      e: 'Fortaleza: rapidez. Debilidad: confianza (marca nueva). Oportunidad: nadie se centra en peluquerías pequeñas. Amenaza: una app grande baja precios.',
      x: 'Rellenarlo con opiniones en vez de con datos de rivales.', n: '**Compite PRO** ya te da tus ejes fuertes y débiles frente a cada rival: son tu DAFO con cifras.' },
    { id: 'canvas', t: 'Modelo de negocio en una hoja', k: ['lean canvas', 'business model canvas', 'canvas', 'modelo de negocio', 'plan de negocio', 'plan de empresa'],
      s: 'Antes de un plan de 30 páginas, resume el negocio en una hoja: problema, cliente, solución, ingresos, costes y canal.',
      p: ['**Problema:** los 3 dolores principales.', '**Cliente:** quién los sufre con más urgencia.', '**Propuesta única:** tu frase.', '**Solución:** lo mínimo que resuelve el dolor.', '**Canales, ingresos y costes:** cómo llegas, cómo cobras y qué gastas.', '**Métrica clave:** el número que te dice que vas bien.'],
      e: 'Para la app de reservas, la métrica clave es «citas recuperadas por peluquería al mes».',
      x: 'Tratarlo como un documento final: se reescribe cada vez que hablas con clientes.', n: 'Casi todas las casillas las rellena tu análisis en **Compite** y tu decisión en el **Panel**.' },
    { id: 'crecer', t: 'Crecer después de validar', k: ['crecer', 'escalar', 'siguiente nivel', 'ya tengo clientes', 'como crezco', 'mas clientes'],
      s: 'Crecer es repetir lo que ya te trajo clientes, pero con sistema, antes de inventar canales nuevos.',
      p: ['Averigua de dónde vinieron tus mejores clientes.', 'Convierte ese proceso en una rutina semanal con números.', 'Pide recomendaciones y testimonios de forma sistemática.', 'Sube el precio a los nuevos clientes y observa qué pasa.', 'Solo entonces prueba un segundo canal.'],
      e: 'Si 6 de tus 10 peluquerías llegaron por visita en persona, visita 20 más antes de pensar en anuncios.',
      x: 'Contratar o gastar en publicidad con un proceso que aún no se repite solo.', n: 'El **Panel** te muestra qué cifra frena el crecimiento.' },
    { id: 'objeciones', t: 'Responder a «es caro» y otras objeciones', k: ['es caro', 'me dicen que es caro', 'objeciones', 'objecion', 'no les interesa', 'me dicen que no', 'ya tienen', 'ya usan otra'],
      s: 'Una objeción es información: casi siempre significa «no veo que valga eso» o «no confío todavía».',
      p: ['Pregunta: «¿Caro comparado con qué?».', 'Traduce el precio a lo que ahorra o gana: citas, horas, euros.', 'Quita riesgo: prueba, garantía o pago mes a mes.', 'Si se repite la misma objeción en 5 personas, cambia la oferta, no el argumento.'],
      e: '«19 € al mes es menos de lo que pierdes con una sola cita que no aparece.»',
      x: 'Bajar el precio a la primera queja.', n: 'En las fichas de combate de **Compite PRO** tienes tu frase frente a cada rival.' },
    { id: 'email', t: 'Usar tu lista de correos', k: ['email marketing', 'lista de correos', 'lista de espera', 'newsletter', 'que les escribo', 'correos que tengo', 'correos recogidos'],
      s: 'Una lista de espera vale lo que hagas con ella en los primeros días: escríbeles pronto y pídeles algo.',
      p: ['Correo 1 (el mismo día): gracias y una pregunta («¿qué te hizo apuntarte?»).', 'Correo 2 (a la semana): enseña un avance real.', 'Correo 3: ofrece una plaza de prueba limitada con fecha.', 'Responde a mano a todo el que conteste.'],
      e: 'De 40 apuntados, 9 responden a la pregunta y 4 aceptan la prueba: esos 4 son tus primeros clientes.',
      x: 'Guardar los correos «para el lanzamiento» y escribir tres meses después.', n: 'Los apuntados de tu landing se cuentan en **Valida**.' },
    { id: 'competencia', t: 'Si ya existe algo igual', k: ['ya existe', 'ya hay algo', 'hay mucha competencia', 'mucha competencia', 'me copian', 'me van a copiar', 'alguien lo hace ya'],
      s: 'Que exista competencia confirma que hay mercado; lo que necesitas es un grupo de clientes al que atiendan mal.',
      p: ['Lee las opiniones de una estrella de tus rivales: ahí está tu hueco.', 'Elige un público que para ellos sea demasiado pequeño.', 'Compite en un solo eje: más fácil, más rápido, más cercano o más barato.', 'No temas que te copien una idea: lo difícil de copiar es tu relación con los clientes.'],
      e: 'Las apps grandes de reservas son complejas y caras para una peluquería de dos sillones: ese es el hueco.',
      x: 'Abandonar la idea solo porque alguien grande ya está.', n: 'El bloque «En qué puedes diferenciarte» de **Compite** te da los ángulos con cifras.' },
    { id: 'precioSubir', t: 'Subir o bajar el precio', k: ['subir el precio', 'bajar el precio', 'subo el precio', 'bajo el precio', 'descuento', 'descuentos', 'rebaja', 'oferta de lanzamiento'],
      s: 'El precio se prueba: sube a los clientes nuevos y mira si la conversión baja menos de lo que sube el ingreso.',
      p: ['No cambies el precio a quien ya paga sin avisar con tiempo.', 'Sube un 20 % a los nuevos durante dos semanas y compara.', 'Usa descuentos solo con fecha de fin y a cambio de algo (pago anual, testimonio).', 'Si nadie se queja del precio, probablemente es bajo.'],
      e: 'De 19 € a 24 €: si de cada 10 interesados compran 4 en vez de 5, ingresas 96 € en vez de 95 € con menos clientes que atender.',
      x: 'Competir solo por ser el más barato: siempre habrá alguien más barato.', n: 'Tu rango de mercado y tu posición en precio están en **Compite**.' },
    { id: 'miedo', t: 'Dudas y síndrome del impostor', k: ['no soy capaz', 'no valgo', 'impostor', 'me da verguenza', 'verguenza vender', 'que diran', 'no se nada', 'soy muy joven', 'sin experiencia'],
      s: 'La seguridad no viene antes de empezar: viene de haber hablado con diez clientes y haber sobrevivido.',
      p: ['Reduce el reto: hoy, un solo mensaje a una sola persona.', 'Cambia «vender» por «preguntar»: estás investigando, no molestando.', 'Apunta cada pequeño avance; el ánimo se alimenta de pruebas.', 'Busca a alguien que vaya un paso por delante y pregúntale cómo empezó.'],
      e: 'Tu primera entrevista saldrá regular. La quinta ya será una conversación normal.',
      x: 'Esperar a sentirte preparado para dar el primer paso.', n: 'Abre el **Centro** y haz solo el paso marcado como siguiente.' },
    { id: 'coste', t: 'Calcular tus costes', k: ['mis costes', 'costes fijos', 'costes variables', 'cuanto me cuesta montar', 'cuanto cuesta montar', 'gastos del negocio', 'presupuesto inicial', 'cuanto necesito para empezar'],
      s: 'Separa lo que pagas cada mes vendas o no (fijos) de lo que te cuesta cada venta (variables): de ahí sale todo lo demás.',
      p: ['**Fijos:** herramientas, cuotas, alquiler, tu sueldo mínimo.', '**Variables:** material, comisiones de pago, envío, horas por cliente.', '**Inicio:** lo que gastas una sola vez para arrancar.', 'Con fijos y margen por venta ya tienes tu punto de equilibrio.'],
      e: 'App de reservas: fijos de 60 € al mes en herramientas; variable de 1 € por cliente en mensajes; inicio de 0 € si validas a mano.',
      x: 'No contar tu tiempo como coste.', n: 'Dame fijos, precio y coste por venta y te calculo cuántos clientes necesitas.' }
  ];
  var BYID = {}; PACK.forEach(function (x) { BYID[x.id] = x; });
  function match(text) {
    var t = ' ' + norm(text).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ', best = null, bs = 0;
    PACK.forEach(function (it) { var sc = 0; it.k.forEach(function (k) { var kk = norm(k); if (t.indexOf(kk) >= 0) sc = Math.max(sc, 2 + kk.split(' ').length * 1.5 + kk.length * .05); }); if (sc > bs) { bs = sc; best = it; } });
    return best ? { it: best, sc: bs } : null;
  }
  function ctxLine() { try { var m = LV.agent.ctx && LV.agent.ctx(); var idea = (LV.agent.ideaText && LV.agent.ideaText()) || ''; idea = String(idea || '').trim(); if (idea && idea.length > 8 && !/\?/.test(idea)) return '**En tu caso** («' + (idea.length > 70 ? idea.slice(0, 67) + '…' : idea) + '»): adapta el ejemplo a tu cliente y a tu precio.'; } catch (e) {} return ''; }
  function render(it, mode) {
    if (mode === 'ej') return '**Ejemplo · ' + it.t + '**\n\n' + it.e + '\n\n**Error típico:** ' + it.x;
    if (mode === 'facil') return '**En sencillo:** ' + it.s + '\n\n**Para verlo:** ' + it.e;
    if (mode === 'corto') return '**En una frase:** ' + it.s + '\n\n**Empieza por:** ' + it.p[0].replace(/\*\*/g, '');
    if (mode === 'pasos') return '**' + it.t + ' · paso a paso**\n\n' + it.p.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n');
    if (mode === 'porque') return '**Por qué:** ' + it.s + '\n\n**Lo que pasa si no:** ' + it.x;
    var c = ctxLine();
    return '**' + it.t + '**\n\n**En una frase:** ' + it.s + '\n\n**Cómo se hace:**\n' + it.p.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') + '\n\n**Ejemplo:** ' + it.e + '\n\n**Error típico:** ' + it.x + (c ? '\n\n' + c : '') + '\n\n**Siguiente paso:** ' + it.n;
  }
  var FOLLOW = [[/(un ejemplo|ponme un ejemplo|dame un ejemplo|por ejemplo\??$|ejemplo practico|caso real)/, 'ej'], [/(mas facil|mas sencillo|mas simple|no lo entiendo|no entiendo|no me entero|como si tuviera|explicamelo)/, 'facil'], [/(resumelo|resumen|en corto|mas corto|en una frase|resumido)/, 'corto'], [/(paso a paso|los pasos|^(y )?como lo hago|^(y )?como se hace|por donde empiezo eso)/, 'pasos'], [/^(y )?por que\??$|por que es asi|por que importa/, 'porque']];
  var last = null;
  var QR = [{ l: 'Ponme un ejemplo', q: 'Ponme un ejemplo' }, { l: 'Más fácil', q: 'Explícamelo más fácil' }, { l: 'Resúmelo', q: 'Resúmelo en una frase' }];

  /* ====================== 3 · Calculadoras ====================== */
  function nums(text) {   // números con su posición y si llevan %
    var out = [], re = /(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d+))?\s*(k\b|mil\b)?\s*(%|por ciento)?/gi, m, s = String(text);
    while ((m = re.exec(s))) { var v = parseFloat(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : '')); if (m[3]) v *= 1000; out.push({ v: v, i: m.index, pct: !!m[4], end: m.index + m[0].length }); }
    return out;
  }
  function near(text, N, re, used) {   // el número que acompaña a una palabra clave: primero dentro de su misma frase
    var t = norm(text), m, best = null, bd = 1e9, r = new RegExp(re, 'g'), cuts = [0], cm, cr = /,|;|\.\s| y | pero | con | si /g;
    while ((cm = cr.exec(t))) cuts.push(cm.index + 1); cuts.push(t.length + 1);
    function clause(i) { for (var k = 0; k < cuts.length - 1; k++) if (i >= cuts[k] && i < cuts[k + 1]) return k; return -1; }
    while ((m = r.exec(t))) { var mc = clause(m.index); N.forEach(function (n) { if (used.indexOf(n) >= 0) return; var d = n.i >= m.index ? n.i - (m.index + m[0].length) : m.index - n.end; if (d < -1 || d > 40) return; d += clause(n.i) === mc ? 0 : 100; if (d < bd) { bd = d; best = n; } }); if (!m[0].length) r.lastIndex++; }
    if (best) used.push(best); return best ? best.v : null;
  }
  function calc(text) {
    var t = norm(text), N = nums(text), used = []; if (!N.length) return null;
    /* punto de equilibrio */
    if (/(punto de equilibrio|punto muerto|cubrir (mis )?(gastos|costes)|empiezo a ganar|umbral de rentab|cuantos clientes necesito para cubrir)/.test(t)) {
      var F = near(text, N, 'costes? fijos?|gastos? fijos?|fijos|gastos? (al|por) mes|gastos', used), V = near(text, N, 'coste variable|variable|me cuesta|cuesta servir|coste por (cliente|venta|unidad)|cuesta|coste', used), P = near(text, N, 'cobro|precio|vendo a|vendo por|vendiendo a|vendiendo por|cuota|cobrando', used);
      if (F == null || P == null) return { ask: 'Para el punto de equilibrio necesito tres cifras: **costes fijos al mes**, **precio** y **lo que te cuesta cada venta**. Escríbelo así: «fijos 500, precio 19, coste 4».' };
      V = V || 0; var mg = P - V; if (mg <= 0) return { t: '**Punto de equilibrio**\n\nCon un precio de ' + eur(P) + ' y un coste por venta de ' + eur(V) + ' **pierdes dinero en cada venta**: no hay punto de equilibrio. Sube el precio o baja el coste antes de seguir.' };
      var n = Math.ceil(F / mg);
      return { id: 'equilibrio', t: '**Punto de equilibrio: ' + nf(n, 0) + ' ventas al mes**\n\n**En una frase:** con ' + nf(n, 0) + ' ventas cubres todos tus gastos; a partir de la siguiente, ganas ' + eur(mg) + ' por cada una.\n\n**Cómo sale:**\n- Margen por venta: ' + eur(P) + ' − ' + eur(V) + ' = **' + eur(mg) + '** (' + nf(mg / P * 100, 0) + ' % del precio)\n- Costes fijos ÷ margen: ' + eur(F) + ' ÷ ' + eur(mg) + ' = **' + nf(F / mg, 1) + '** → ' + nf(n, 0) + ' ventas\n- Ingresos en ese punto: **' + eur(n * P) + '** al mes\n\n**Y si cambias algo:**\n- Subiendo el precio un 20 % (' + eur(P * 1.2) + '): ' + nf(Math.ceil(F / (P * 1.2 - V)), 0) + ' ventas\n- Bajando los fijos un 20 % (' + eur(F * .8) + '): ' + nf(Math.ceil(F * .8 / mg), 0) + ' ventas\n\n**Qué significa para ti:** si conseguir ' + nf(n, 0) + ' clientes al mes te parece realista, el negocio se sostiene; si no, toca subir precio o recortar fijos.' + (V === 0 ? '\n\nHe supuesto que cada venta no te cuesta nada. Si tiene coste, dímelo y lo rehago.' : '') };
    }
    /* visitas necesarias */
    if (/(cuantas visitas|cuantas personas|cuantos contactos|cuanto trafico|cuantos mensajes)/.test(t) && /(necesito|hacen falta|para conseguir|para tener|para llegar)/.test(t)) {
      var c = (N.filter(function (x) { return x.pct; })[0] || {}).v, o = (N.filter(function (x) { return !x.pct; })[0] || {}).v;
      if (c == null || o == null) return { ask: 'Para calcularlo necesito **cuántos clientes quieres** y **tu conversión en %**. Por ejemplo: «20 clientes con un 2 % de conversión».' };
      var vis = Math.ceil(o / (c / 100));
      return { id: 'metricas', t: '**Necesitas unas ' + nf(vis, 0) + ' visitas**\n\n**En una frase:** con una conversión del ' + nf(c) + ' %, de cada 100 personas que llegan ' + nf(c) + ' se convierten, así que para ' + nf(o, 0) + ' hacen falta ' + nf(vis, 0) + '.\n\n**Cómo sale:** ' + nf(o, 0) + ' ÷ ' + nf(c) + ' % = **' + nf(vis, 0) + '**\n\n**Y si mejoras la conversión:**\n- Al ' + nf(c * 1.5) + ' %: ' + nf(Math.ceil(o / (c * 1.5 / 100)), 0) + ' visitas\n- Al ' + nf(c * 2) + ' %: ' + nf(Math.ceil(o / (c * 2 / 100)), 0) + ' visitas\n\n**Qué significa para ti:** suele ser más barato doblar la conversión (mejor titular, una sola acción, prueba) que doblar las visitas.' };
    }
    /* clientes para un objetivo de ingresos */
    if (/(cuantos clientes|cuantas ventas)/.test(t) && /(para ganar|para ingresar|para facturar|para llegar a|para sacar)/.test(t) && N.length >= 2) {
      var goal = near(text, N, 'ganar|ingresar|facturar|llegar a|sacar', used), pr = near(text, N, 'cobrando|cobro|precio|a |por ', used); if (goal == null || pr == null) { var s2 = N.map(function (x) { return x.v; }).sort(function (a, b) { return b - a; }); goal = s2[0]; pr = s2[s2.length - 1]; }
      if (pr > 0) return { id: 'equilibrio', t: '**Necesitas ' + nf(Math.ceil(goal / pr), 0) + ' clientes**\n\n**Cómo sale:** ' + eur(goal) + ' ÷ ' + eur(pr) + ' = **' + nf(goal / pr, 1) + '** → ' + nf(Math.ceil(goal / pr), 0) + '\n\n**Ojo:** eso son ingresos, no beneficio. Si me dices tus costes fijos y lo que te cuesta cada venta, te digo cuántos necesitas para **ganar** esa cifra.\n\n**Con otro precio:** a ' + eur(pr * 1.25) + ' serían ' + nf(Math.ceil(goal / (pr * 1.25)), 0) + ' clientes.' };
    }
    /* CAC y LTV */
    if (/(\bcac\b|\bltv\b|coste de adquisicion|cuanto me cuesta (cada|un) cliente|gasto .* y consigo|invierto .* y consigo)/.test(t)) {
      var g = near(text, N, 'gasto|invierto|gastado|anuncios|publicidad', used), cl = near(text, N, 'consigo|clientes|consegui|capto', used), cu = near(text, N, 'cobro|cuota|al mes|precio|pagan', used), me = near(text, N, 'meses|se quedan|duran|permanec', used);
      if (g == null || cl == null || !cl) return { ask: 'Para el CAC necesito **cuánto gastas en captar** y **cuántos clientes consigues**. Y para el LTV, **cuánto pagan al mes** y **cuántos meses se quedan**. Por ejemplo: «gasto 300 y consigo 12 clientes, cobro 19 al mes, se quedan 10 meses».' };
      var cac = g / cl, md = '**CAC: ' + eur(cac) + ' por cliente**\n\n**Cómo sale:** ' + eur(g) + ' ÷ ' + nf(cl, 0) + ' clientes = **' + eur(cac) + '**';
      if (cu != null && me != null) { var ltv = cu * me, ra = ltv / cac; md += '\n\n**LTV: ' + eur(ltv) + '** (' + eur(cu) + ' × ' + nf(me, 0) + ' meses, sin descontar costes)\n\n**Relación LTV ÷ CAC: ' + nf(ra, 1) + '**\n\n**Qué significa para ti:** ' + (ra >= 3 ? 'cada cliente te deja bastante más de lo que cuesta traerlo. Puedes invertir más en captar.' : ra >= 1 ? 'recuperas lo invertido, pero con poco margen. La referencia habitual es llegar a 3: sube el precio, alarga la permanencia o abarata la captación.' : 'pierdes dinero con cada cliente. Para antes de gastar más en captación.') + '\n\nRecuperas el coste de cada cliente en **' + nf(cac / cu, 1) + ' meses**.'; }
      else md += '\n\nSi me dices **cuánto pagan al mes** y **cuántos meses se quedan**, te calculo el LTV y si la relación es sana.';
      return { id: 'caccltv', t: md };
    }
    /* margen y precio */
    if (/(margen|beneficio por venta|cuanto gano por|que precio (pongo|necesito)|a cuanto (lo )?vendo)/.test(t)) {
      var pc = N.filter(function (x) { return x.pct; })[0], co = near(text, N, 'me cuesta|coste|cuesta|costes', used), pv = near(text, N, 'vendo a|vendo por|precio|cobro|lo vendo', used);
      if (pc && co != null) { var m2 = pc.v / 100; if (m2 >= 1) return { t: 'Un margen del 100 % o más sobre el precio no es posible: el margen es la parte del precio que te queda.' }; var pp = co / (1 - m2); return { id: 'coste', t: '**Precio para un margen del ' + nf(pc.v) + ' %: ' + eur(pp) + '**\n\n**Cómo sale:** coste ÷ (1 − margen) = ' + eur(co) + ' ÷ ' + nf(1 - m2, 2) + ' = **' + eur(pp) + '**\n\n**Qué significa para ti:** de cada venta te quedan ' + eur(pp - co) + '. Comprueba en **Compite** que ese precio entra en el rango de tu mercado.' }; }
      if (co != null && pv != null && pv > 0) { var mm = pv - co; return { id: 'coste', t: '**Margen: ' + eur(mm) + ' por venta (' + nf(mm / pv * 100, 0) + ' %)**\n\n**Cómo sale:** ' + eur(pv) + ' − ' + eur(co) + ' = **' + eur(mm) + '**; sobre el precio es un ' + nf(mm / pv * 100, 0) + ' %.\n\n**Qué significa para ti:** ' + (mm / pv >= .5 ? 'margen cómodo: tienes sitio para invertir en captar clientes.' : mm / pv >= .2 ? 'margen justo: vigila los costes fijos y evita descuentos.' : 'margen muy bajo: una pequeña subida de costes te deja en pérdidas.') }; }
      return { ask: 'Para el margen necesito **a cuánto vendes** y **cuánto te cuesta**. O dime el coste y el margen que quieres: «me cuesta 6 y quiero un 60 % de margen».' };
    }
    return null;
  }

  /* ====================== 4 · Enrutado de mensajes ====================== */
  var busy = false;
  function userBubble(text) { var log = document.getElementById('cp-log'); if (!log) return; var d = document.createElement('div'); d.className = 'cp-m u new'; var s = document.createElement('span'); s.className = 'sr'; s.textContent = 'Tú: '; var b = document.createElement('div'); b.className = 'cp-b'; b.textContent = text; d.appendChild(s); d.appendChild(b); log.appendChild(d); log.scrollTop = log.scrollHeight; }
  function chips(list) { var q = document.getElementById('cp-qr'); if (!q) return; q.innerHTML = ''; (list || []).forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'cp-chip'; b.textContent = c.l; b.setAttribute('data-v3q', c.q); q.appendChild(b); }); }
  async function reply(md, qr) { busy = true; try { LV.astro && LV.astro.think && LV.astro.think(true); } catch (e) {} await wait(REDUCED ? 60 : 520); try { LV.agent.say(md); } catch (e) {} try { LV.v3d && LV.v3d.speak('astro', 1); } catch (e) {} try { LV.astro && LV.astro.think && LV.astro.think(false); } catch (e) {} busy = false; if (qr) setTimeout(function () { chips(qr); }, 80); }
  function solve(text) {   // devuelve {t, qr} o null si este cerebro no aporta nada
    var t = norm(text), c = calc(text);
    if (c) { if (c.ask) return { t: c.ask, qr: null }; if (c.id) last = BYID[c.id] || last; return { t: c.t, qr: last ? QR.slice(0, 1) : null }; }
    var m = match(text); if (m && m.sc >= 4.6) { last = m.it; return { t: render(m.it), qr: QR }; }
    if (last && t.split(' ').length <= 9) { for (var i = 0; i < FOLLOW.length; i++) if (FOLLOW[i][0].test(t)) return { t: render(last, FOLLOW[i][1]), qr: QR }; }
    return null;
  }
  function split(text) { var qs = String(text).split(/(?<=\?)\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.split(/\s+/).length >= 3; }); return qs.length >= 2 ? qs.slice(0, 3) : []; }
  async function waitIdle() { for (var i = 0; i < 80; i++) { await wait(250); try { if (!LV.agent.debug().busy && !document.querySelector('#cp-log .cp-dots')) return; } catch (e) { return; } } }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || f.id !== 'cp-form' || llmOn() || busy) return;
    var inp = document.getElementById('cp-in'), text = inp ? inp.value.trim() : ''; if (!text) return;
    try { var d = LV.agent.debug(); if (d && (d.flow || d.pend)) return; } catch (x) {}   // en medio de un flujo guiado no interrumpo
    var parts = split(text), take = function () { e.preventDefault(); e.stopImmediatePropagation(); inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); userBubble(text); };
    if (parts.length >= 2) {
      var sol = parts.map(function (p) { return solve(p); }); if (!sol.some(Boolean)) return;
      take(); (async function () {
        var mine = [], rest = []; parts.forEach(function (p, i) { if (sol[i]) mine.push([p, sol[i]]); else rest.push(p); });
        var md = 'Tu mensaje trae **' + parts.length + ' preguntas**. Voy una a una.' + mine.map(function (x, i) { return '\n\n**' + x[0].replace(/^[¿\s]+|[?\s]+$/g, '').replace(/^y /i, '').replace(/^./, function (ch) { return ch.toUpperCase(); }) + '**\n\n' + x[1].t.replace(/^\*\*[^\n]*\*\*\n\n/, ''); }).join('');
        await reply(md, rest.length ? null : QR);
        for (var i = 0; i < rest.length; i++) { await waitIdle(); try { LV.agent.ask(rest[i]); } catch (x) {} }
      })(); return;
    }
    var s = solve(text); if (!s) return; take(); reply(s.t, s.qr);
  }, true);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-v3q]'); if (!b) return; var inp = document.getElementById('cp-in'), f = document.getElementById('cp-form'); if (!inp || !f) return; inp.value = b.getAttribute('data-v3q'); inp.dispatchEvent(new Event('input', { bubbles: true })); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
  /* Si el motor de siempre no sabe, antes de rendirse pregunta a este cerebro */
  function provider(o) {
    var text = (o && o.text) || '', m = match(text);
    if (m && m.sc >= 3.2) { last = m.it; return { t: render(m.it) }; }
    var tk = norm(text).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 4; }), cand = PACK.map(function (it) { var h = norm(it.t + ' ' + it.k.join(' ') + ' ' + it.s); return [tk.filter(function (w) { return h.indexOf(w.slice(0, 6)) >= 0; }).length, it]; }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3);
    return { t: 'Eso no lo tengo trabajado y prefiero decírtelo antes que improvisar.\n\n' + (cand.length ? '**Lo más cercano que sí domino:**\n' + cand.map(function (x) { return '- **' + x[1].t + ':** ' + x[1].s; }).join('\n') + '\n\nDime cuál te sirve y lo desarrollo con pasos y ejemplo.' : '**Puedo ayudarte con:** primeros clientes, precio, validar sin dinero, entrevistas, pitch, socios, financiación, canales, métricas y cálculos con tus cifras (punto de equilibrio, margen, CAC y visitas necesarias).') + '\n\nY si me cuentas tu idea en una frase, la analizo con cifras.' };
  }
  function wire() { try { if (LV.agent && LV.agent.setProvider && !LV.agent.__v3p && !llmOn()) { LV.agent.setProvider(provider); LV.agent.__v3p = 1; } } catch (e) {} }
  LV.v3astro = { PACK: PACK, match: match, calc: calc, solve: solve, render: render, provider: provider };

  var sT = 0; function soon() { clearTimeout(sT); sT = setTimeout(skin, 140); }
  function boot() { skin(); wire(); setTimeout(wire, 1800); try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {} setInterval(function () { skin(); }, 1200); document.addEventListener('visibilitychange', soon); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ValidLance v3 · Vista simple: en cada apartado se ve primero lo esencial y el resto queda a un toque («Ver todo»). */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var KEY = 'lv_v3_simple', on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  var RULES = {   // bloques secundarios de cada apartado
    'v-hub': ['.hub-pro', '#rt', '.hub-fine'],
    'v-compite': ['.fl-foot'],
    'v-lanza': ['.lz-cond', ':scope > p.fine'],
    'v-panel': ['#mm-card', '.g > section.card:nth-of-type(n+4)'],
    'v-valida': [], 'v-genera': []
  };
  var open = {};
  function apply() {
    document.documentElement.classList.toggle('v3s', on);
    Object.keys(RULES).forEach(function (id) {
      var v = document.getElementById(id); if (!v) return; var n = 0;
      RULES[id].forEach(function (sel) { try { v.querySelectorAll(sel).forEach(function (el) { if (!el.classList.contains('v3-sec')) el.classList.add('v3-sec'); n++; }); } catch (e) {} });
      if (id === 'v-hub') { var rt = v.querySelector('#rt'), hs = rt && rt.previousElementSibling; if (hs && hs.classList.contains('hub-sec') && !hs.classList.contains('v3-sec')) hs.classList.add('v3-sec'); }
      var show = !on || !!open[id]; if (v.classList.contains('v3-all') !== show) v.classList.toggle('v3-all', show);
      var b = v.querySelector(':scope > .v3-more');
      if (!n) { b && b.remove(); return; }
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'v3-more'; b.setAttribute('data-v3s', id); v.appendChild(b); }
      else if (b !== v.lastElementChild) v.appendChild(b);
      var txt = !on ? 'Activar vista simple' : open[id] ? 'Ver solo lo esencial' : 'Ver todo en este apartado (' + n + ' bloque' + (n > 1 ? 's' : '') + ' más)';
      if (b.textContent !== txt) b.textContent = txt;
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-v3s]'); if (!b) return; var id = b.getAttribute('data-v3s');
    if (!on) { on = true; try { localStorage.setItem(KEY, '1'); } catch (x) {} open = {}; } else open[id] = !open[id];
    apply(); if (open[id]) { var f = document.querySelector('#' + id + ' .v3-sec'); f && f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  var t = 0; function soon() { clearTimeout(t); t = setTimeout(apply, 160); }
  function boot() { apply(); try { new MutationObserver(soon).observe(document.querySelector('main') || document.body, { childList: true, subtree: true }); } catch (e) { setInterval(apply, 1500); } }
  LV.v3simple = { set: function (v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} apply(); }, on: function () { return on; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
/* ValidLance v3 · Universo compartido (LV.v3cosmos) y cielo vivo en «Tu constelación de agentes» (LV.v3violet)
   Un solo motor de cielo en lienzo 2D, sin librerías. Capas: nebulosa morada y granate, estrellas que giran despacio,
   estrellas que orbitan con estela, polvo de luz y estrellas fugaces (las del cielo del Centro, igual que antes), más
   constelaciones que viajan por el cielo y se dibujan línea a línea, anillos tecnológicos alrededor de Astro, ondas,
   haces de datos y estallido de estrellas. El Centro usa su lienzo pequeño de siempre; las pantallas de universo
   comparten un único lienzo a pantalla completa. Se detiene fuera de pantalla y respeta «reducir movimiento». */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3cosmos) return;
  var still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var TAU = Math.PI * 2, cur = null;
  var TINT = ['255,255,255', '214,190,255', '255,170,196', '241,217,138', '160,200,255'];
  var VIO = '168,85,247', RED = '225,60,110', LIL = '214,190,255';
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var SPR = {};
  function sprite(c) {   // destello pre-dibujado: mucho más barato que un degradado por estrella
    if (SPR[c]) return SPR[c];
    var s = document.createElement('canvas'); s.width = s.height = 64; var g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, 'rgba(' + c + ',.9)'); gr.addColorStop(0.42, 'rgba(' + c + ',.24)'); gr.addColorStop(1, 'rgba(' + c + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (SPR[c] = s);
  }

  /* Crea un cielo dentro de «host». o.mode: 'orb' (cielo del Centro, como siempre) o 'uni' (pantalla completa). */
  function create(host, o) {
    o = o || {};
    var uni = o.mode === 'uni';
    var cv = document.createElement('canvas'); cv.className = o.cls || 'v3-cosmos'; cv.setAttribute('aria-hidden', 'true');
    if (o.insert) o.insert(cv); else host.insertBefore(cv, host.firstChild);
    var x = cv.getContext('2d');
    var S = { host: host, cv: cv, x: x, W: 0, H: 0, cx: 0, cy: 0, R: 0, fr: 60, raf: 0, on: true, vis: true, last: 0, lastDraw: 0, t: 0,
      stars: [], orbs: [], shots: [], next: 2.5, dust: [], cons: [], beams: [], waves: [], parts: [], warp: 0, warpTo: 0, energy: 0, think: 0, talk: 0, focus: o.focus || null, mode: uni ? 'uni' : 'orb', neb: null };
    function focusBox() {
      var r = host.getBoundingClientRect();
      if (uni) {
        var f = typeof S.focus === 'function' ? S.focus() : S.focus;
        if (f && f.getBoundingClientRect && f.isConnected) { var b = f.getBoundingClientRect(); if (b.width) { S.cx = b.left - r.left + b.width / 2; S.cy = b.top - r.top + b.height / 2; S.fr = b.width / 2; return; } }
        S.cx = S.W / 2; S.cy = S.H * 0.3; S.fr = 60; return;
      }
      var sys = host.querySelector('.orb-sys');
      if (sys) { var s = sys.getBoundingClientRect(); S.cx = s.left - r.left + s.width / 2; S.cy = s.top - r.top + s.height / 2; S.R = s.width / 2; } else { S.cx = S.W / 2; S.cy = S.H / 2; S.R = Math.min(S.W, S.H) / 2; }
    }
    function size() {
      var r = host.getBoundingClientRect(), D = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      S.W = r.width; S.H = r.height; cv.width = Math.round(S.W * D); cv.height = Math.round(S.H * D); x.setTransform(D, 0, 0, D, 0, 0);
      focusBox(); if (uni) S.R = Math.min(S.W, S.H) * 0.36;
      seed(); if (uni) nebula();
      if (still) draw(performance.now());
    }
    function seed() {
      var area = S.W * S.H, far = Math.sqrt(S.W * S.W + S.H * S.H), i, n;
      n = uni ? Math.max(90, Math.min(420, Math.round(area / 2600))) : Math.max(46, Math.min(150, Math.round(area / 4200)));
      S.stars = []; for (i = 0; i < n; i++) { var d = Math.sqrt(Math.random()) * far * (uni ? 0.75 : 0.62), z = Math.random(); S.stars.push({ a: rnd(0, TAU), d: d, z: z, r: (uni ? 0.35 : 0.5) + z * (uni ? 1.35 : 1.25), w: uni ? (0.003 + z * 0.008) : (0.006 + z * 0.014), ph: rnd(0, TAU), tw: rnd(0.6, 2.2), c: TINT[(Math.random() * (z > 0.7 ? 5 : 2)) | 0] }); }
      var m = uni ? (S.W < 520 ? 12 : 20) : (S.W < 520 ? 16 : 26); S.orbs = [];
      for (var k = 0; k < m; k++) {
        var band = k % 3, rad = S.R * (band === 0 ? rnd(0.44, 0.58) : band === 1 ? rnd(0.66, 0.9) : rnd(0.98, 1.16)), dir = k % 5 === 0 ? -1 : 1;
        S.orbs.push({ a: rnd(0, TAU), rad: rad, e: uni ? rnd(0.62, 0.8) : rnd(0.9, 1), tilt: rnd(-0.25, 0.25), w: dir * rnd(0.10, 0.26) * (S.R / rad) * 0.8, r: rnd(0.9, 2.1), len: rnd(0.16, 0.42), c: TINT[1 + (k % 4)], ph: rnd(0, TAU) });
      }
      S.dust = []; for (var q = 0; q < (S.W < 520 ? 10 : 18); q++) S.dust.push({ a: rnd(0, TAU), rad: S.R * rnd(0.2, 1.1), w: rnd(-0.05, 0.05), r: rnd(8, 26) * (uni ? 1.6 : 1), al: rnd(0.03, 0.08), c: q % 2 ? VIO : RED });
      S.cons = []; if (uni) { var nc = S.W < 520 ? 5 : S.W < 1000 ? 7 : 9; for (var c2 = 0; c2 < nc; c2++) S.cons.push(constel(true)); }
    }
    /* Constelación: 4 a 7 estrellas unidas por líneas que se dibujan una a una, viajan despacio por el cielo y giran. */
    function constel(first) {
      var n = 4 + ((Math.random() * 4) | 0), sc = (S.W < 520 ? 0.7 : 1) * rnd(42, 96), pts = [], a = rnd(0, TAU), px = 0, py = 0, i;
      for (i = 0; i < n; i++) { pts.push({ x: px, y: py, s: rnd(0.8, 1.7), c: i % 3 === 0 ? RED : i % 3 === 1 ? VIO : LIL }); a += rnd(-1.15, 1.15); var st = sc * rnd(0.55, 0.95); px += Math.cos(a) * st; py += Math.sin(a) * st; }
      var mx = 0, my = 0; pts.forEach(function (p) { mx += p.x; my += p.y; }); mx /= n; my /= n; pts.forEach(function (p) { p.x -= mx; p.y -= my; });
      var ed = []; for (i = 1; i < n; i++) ed.push([i - 1, i]); if (n > 4 && Math.random() < 0.45) ed.push([n - 1, (Math.random() * (n - 2)) | 0]);
      var X0, Y0, tries = 0;
      do { X0 = rnd(S.W * 0.04, S.W * 0.96); Y0 = rnd(S.H * 0.04, S.H * 0.96); tries++; } while (tries < 12 && Math.hypot(X0 - S.cx, Y0 - S.cy) < S.fr * 2.2 + sc);
      var ang = rnd(0, TAU), sp = (S.W < 520 ? rnd(3, 7) : rnd(4, 10));
      return { p: pts, e: ed, x: X0, y: Y0, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, rot: rnd(0, TAU), vr: rnd(-0.05, 0.05), t: first ? rnd(0, 7) : 0, hold: rnd(9, 16), pul: [], nextP: rnd(0.4, 1.4), z: rnd(0.6, 1) };
    }
    function nebula() {   // nebulosa ancha pre-dibujada a media resolución (pantalla completa)
      var c = document.createElement('canvas'), w = Math.max(2, Math.round(S.W / 2)), h = Math.max(2, Math.round(S.H / 2)), g = c.getContext('2d'); c.width = w; c.height = h;
      function blob(px, py, r, col, a) { var gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(0.5, 'rgba(' + col + ',' + (a * 0.35) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      var M = Math.max(w, h);
      blob(w * 0.18, h * 0.78, M * 0.62, '124,58,237', 0.30); blob(w * 0.86, h * 0.2, M * 0.55, '196,30,58', 0.26); blob(w * 0.62, h * 0.95, M * 0.5, '128,0,32', 0.30);
      blob(w * 0.08, h * 0.12, M * 0.4, '88,28,135', 0.28); blob(w * 0.5, h * 0.5, M * 0.35, '163,35,122', 0.10);
      for (var i = 0; i < 26; i++) blob(rnd(0, w), rnd(0, h), rnd(M * 0.04, M * 0.12), i % 2 ? '168,85,247' : '225,60,110', rnd(0.03, 0.08));
      S.neb = c;
    }
    function shoot() {
      var side = Math.random() < 0.5, a = rnd(0.25, 0.7) * (side ? 1 : -1) + (side ? 0 : Math.PI), sp = rnd(420, 620);
      S.shots.push({ x: side ? rnd(-40, S.W * 0.5) : rnd(S.W * 0.5, S.W + 40), y: rnd(-20, S.H * 0.35), vx: Math.cos(a) * sp, vy: Math.abs(Math.sin(a)) * sp + 60, life: 0, max: rnd(0.7, 1.1) });
    }
    function pos(ob) { var px = Math.cos(ob.a) * ob.rad, py = Math.sin(ob.a) * ob.rad * ob.e, c = Math.cos(ob.tilt), s = Math.sin(ob.tilt); return [S.cx + px * c - py * s, S.cy + px * s + py * c]; }
    function center(el) { if (typeof el === 'function') el = el(); if (!el) return null; if (Array.isArray(el)) return el; if (!el.isConnected) return null; var b = el.getBoundingClientRect(), r = host.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, b.width, b.height]; }

    /* ---------- capas ---------- */
    function layNebula(t) {
      var g, b = 0.5 + 0.5 * Math.sin(t * 0.35);
      if (uni && S.neb) {
        x.save(); x.globalAlpha = 0.85 + 0.15 * b; var dx = Math.sin(t * 0.03) * 18, dy = Math.cos(t * 0.025) * 14; x.drawImage(S.neb, -24 + dx, -24 + dy, S.W + 48, S.H + 48); x.restore();
        g = x.createRadialGradient(S.cx, S.cy, 0, S.cx, S.cy, S.fr * 3.2); g.addColorStop(0, 'rgba(124,58,237,' + (0.16 + 0.1 * S.think + 0.08 * S.talk).toFixed(3) + ')'); g.addColorStop(0.5, 'rgba(196,30,58,' + (0.06 + 0.06 * S.energy).toFixed(3) + ')'); g.addColorStop(1, 'rgba(88,28,135,0)'); x.fillStyle = g; x.fillRect(0, 0, S.W, S.H);
        return;
      }
      g = x.createRadialGradient(S.cx - S.R * 0.5, S.cy + S.R * 0.35, 0, S.cx - S.R * 0.5, S.cy + S.R * 0.35, S.R * 1.5);
      g.addColorStop(0, 'rgba(124,58,237,' + (0.16 + 0.06 * b).toFixed(3) + ')'); g.addColorStop(0.55, 'rgba(88,28,135,0.07)'); g.addColorStop(1, 'rgba(88,28,135,0)'); x.fillStyle = g; x.fillRect(0, 0, S.W, S.H);
      g = x.createRadialGradient(S.cx + S.R * 0.55, S.cy - S.R * 0.4, 0, S.cx + S.R * 0.55, S.cy - S.R * 0.4, S.R * 1.25);
      g.addColorStop(0, 'rgba(196,30,58,' + (0.13 + 0.05 * (1 - b)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(196,30,58,0)'); x.fillStyle = g; x.fillRect(0, 0, S.W, S.H);
    }
    function layDust(dt) {
      for (var i = 0, o2, g; i < S.dust.length; i++) { o2 = S.dust[i]; o2.a += o2.w * dt; var dx = S.cx + Math.cos(o2.a) * o2.rad, dy = S.cy + Math.sin(o2.a) * o2.rad * 0.92; g = x.createRadialGradient(dx, dy, 0, dx, dy, o2.r); g.addColorStop(0, 'rgba(' + o2.c + ',' + o2.al + ')'); g.addColorStop(1, 'rgba(' + o2.c + ',0)'); x.fillStyle = g; x.beginPath(); x.arc(dx, dy, o2.r, 0, TAU); x.fill(); }
    }
    function layStars(t, dt) {
      var wp = S.warp, fade = 1 - wp * 0.85;
      for (var i = 0, o2; i < S.stars.length; i++) {
        o2 = S.stars[i]; o2.a += o2.w * dt * (1 + wp * 6);
        var dd = o2.d * (1 + wp * wp * 0.9), sx = S.cx + Math.cos(o2.a) * dd, sy = S.cy + Math.sin(o2.a) * dd; if (sx < -4 || sy < -4 || sx > S.W + 4 || sy > S.H + 4) continue;
        var al = (0.25 + 0.6 * o2.z) * (0.55 + 0.45 * Math.sin(t * o2.tw + o2.ph)) * (uni ? fade : 1);
        if (wp > 0.02) { var L = dd * 0.22 * wp * o2.z; x.strokeStyle = 'rgba(' + o2.c + ',' + al.toFixed(3) + ')'; x.lineWidth = o2.r; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - Math.cos(o2.a) * L, sy - Math.sin(o2.a) * L); x.stroke(); continue; }
        x.fillStyle = 'rgba(' + o2.c + ',' + al.toFixed(3) + ')'; x.beginPath(); x.arc(sx, sy, o2.r, 0, TAU); x.fill();
        if (o2.z > 0.86) { x.strokeStyle = 'rgba(' + o2.c + ',' + (al * 0.5).toFixed(3) + ')'; x.lineWidth = 0.6; var L2 = o2.r * 3.2; x.beginPath(); x.moveTo(sx - L2, sy); x.lineTo(sx + L2, sy); x.moveTo(sx, sy - L2); x.lineTo(sx, sy + L2); x.stroke(); }
      }
    }
    function layOrbits(t, dt) {
      var g, p; x.lineCap = 'round';
      var boost = 1 + S.think * 1.2 + S.energy * 0.8;
      for (var i = 0, o2; i < S.orbs.length; i++) {
        o2 = S.orbs[i]; o2.a += o2.w * dt * (uni ? boost : 1);
        var steps = 10, a0 = o2.a, dir = o2.w > 0 ? -1 : 1, prev = pos(o2), keep = o2.a;
        for (var s2 = 1; s2 <= steps; s2++) { o2.a = a0 + dir * o2.len * s2 / steps; p = pos(o2); x.strokeStyle = 'rgba(' + o2.c + ',' + (0.42 * (1 - s2 / steps)).toFixed(3) + ')'; x.lineWidth = o2.r * (1 - s2 / (steps + 2)); x.beginPath(); x.moveTo(prev[0], prev[1]); x.lineTo(p[0], p[1]); x.stroke(); prev = p; }
        o2.a = keep; p = pos(o2);
        var pulse = 0.75 + 0.25 * Math.sin(t * 2.2 + o2.ph);
        g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], o2.r * 5); g.addColorStop(0, 'rgba(' + o2.c + ',' + (0.5 * pulse).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + o2.c + ',0)'); x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], o2.r * 5, 0, TAU); x.fill();
        x.fillStyle = 'rgba(255,255,255,' + (0.9 * pulse).toFixed(3) + ')'; x.beginPath(); x.arc(p[0], p[1], o2.r * 0.8, 0, TAU); x.fill();
      }
    }
    function layShots(dt) {
      if (!still) { S.next -= dt; if (S.next <= 0) { shoot(); S.next = rnd(3.2, 6.5); } }
      for (var i = S.shots.length - 1, o2, g; i >= 0; i--) {
        o2 = S.shots[i]; o2.life += dt; o2.x += o2.vx * dt; o2.y += o2.vy * dt; var k = o2.life / o2.max; if (k >= 1) { S.shots.splice(i, 1); continue; }
        var fa = Math.sin(Math.PI * k), tx = o2.x - o2.vx * 0.16, ty = o2.y - o2.vy * 0.16; g = x.createLinearGradient(o2.x, o2.y, tx, ty); g.addColorStop(0, 'rgba(255,255,255,' + (0.9 * fa).toFixed(3) + ')'); g.addColorStop(0.3, 'rgba(214,190,255,' + (0.5 * fa).toFixed(3) + ')'); g.addColorStop(1, 'rgba(168,85,247,0)');
        x.strokeStyle = g; x.lineWidth = 1.6; x.beginPath(); x.moveTo(o2.x, o2.y); x.lineTo(tx, ty); x.stroke();
      }
    }
    function layCons(dt) {
      var E = 0.7 + S.energy * 0.6, fadeW = 1 - S.warp;
      for (var i = 0; i < S.cons.length; i++) {
        var C = S.cons[i], ne = C.e.length, drawT = ne * 0.7 + 0.4, life = drawT + C.hold + 2.2;
        if (!still) { C.t += dt; C.x += C.vx * dt; C.y += C.vy * dt; C.rot += C.vr * dt; }
        var out = C.x < -160 || C.y < -160 || C.x > S.W + 160 || C.y > S.H + 160;
        if (!still && (C.t > life || out)) { S.cons[i] = constel(false); continue; }
        var tt = still ? drawT + 1 : C.t, a = Math.min(1, tt / 0.6) * (tt > drawT + C.hold ? Math.max(0, 1 - (tt - drawT - C.hold) / 2.2) : 1) * C.z * fadeW;
        if (a <= 0.01) continue;
        var cr = Math.cos(C.rot), sr = Math.sin(C.rot), P = C.p.map(function (p) { return [C.x + p.x * cr - p.y * sr, C.y + p.x * sr + p.y * cr]; });
        var lit = [true];
        x.lineCap = 'round';
        for (var j = 0; j < ne; j++) {
          var e = C.e[j], k = Math.max(0, Math.min(1, (tt - j * 0.7) / 0.7)); if (k <= 0) continue;
          var A = P[e[0]], B = P[e[1]], bx = A[0] + (B[0] - A[0]) * k, by = A[1] + (B[1] - A[1]) * k;
          x.strokeStyle = 'rgba(168,85,247,' + (0.07 * a * E).toFixed(3) + ')'; x.lineWidth = 4; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(bx, by); x.stroke();
          x.strokeStyle = 'rgba(214,190,255,' + (0.36 * a * E).toFixed(3) + ')'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(bx, by); x.stroke();
          lit[e[0]] = true; if (k >= 1) lit[e[1]] = true;
          if (k < 1 && !still) x.drawImage(sprite(LIL), bx - 7, by - 7, 14, 14);
        }
        // pulsos de datos que recorren las líneas
        if (!still && tt > drawT && tt < drawT + C.hold) { C.nextP -= dt; if (C.nextP <= 0) { C.pul.push({ e: (Math.random() * ne) | 0, k: 0, sp: rnd(0.8, 1.4), c: Math.random() < 0.5 ? RED : VIO }); C.nextP = rnd(0.5, 1.6) / (1 + S.energy * 2); } }
        for (var q = C.pul.length - 1; q >= 0; q--) {
          var pu = C.pul[q]; pu.k += dt * pu.sp; if (pu.k >= 1) { C.pul.splice(q, 1); continue; }
          var e2 = C.e[pu.e], A2 = P[e2[0]], B2 = P[e2[1]], px = A2[0] + (B2[0] - A2[0]) * pu.k, py = A2[1] + (B2[1] - A2[1]) * pu.k;
          x.globalAlpha = a * Math.sin(Math.PI * pu.k); x.drawImage(sprite(pu.c), px - 6, py - 6, 12, 12); x.globalAlpha = 1;
        }
        for (var m = 0; m < P.length; m++) {
          if (!lit[m]) continue; var pt = C.p[m], tw = 0.75 + 0.25 * Math.sin(S.t * 1.7 + m * 1.3), sz = 9 + pt.s * 6;
          x.globalAlpha = a * tw; x.drawImage(sprite(pt.c), P[m][0] - sz / 2, P[m][1] - sz / 2, sz, sz);
          x.fillStyle = 'rgba(255,255,255,' + (0.9 * a).toFixed(3) + ')'; x.globalAlpha = 1; x.beginPath(); x.arc(P[m][0], P[m][1], 0.7 + pt.s * 0.45, 0, TAU); x.fill();
        }
      }
    }
    /* Anillos tecnológicos alrededor de Astro: giran, se iluminan cuando habla o piensa. */
    function layHud(t) {
      var R = S.fr, cx = S.cx, cy = S.cy, e = S.energy, th = S.think, tk = S.talk, w = 1 - S.warp, i, a;
      if (R < 12 || w <= 0.02) return;
      x.save(); x.globalAlpha = w; x.lineCap = 'butt';
      // halo interior
      var g = x.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.5); g.addColorStop(0, 'rgba(196,30,58,' + (0.10 + 0.22 * tk + 0.18 * th).toFixed(3) + ')'); g.addColorStop(1, 'rgba(124,58,237,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 1.5, 0, TAU); x.fill();
      // anillo de trazos
      x.setLineDash([2, 7]); x.lineWidth = 1; x.strokeStyle = 'rgba(214,190,255,' + (0.34 + 0.4 * e + 0.2 * tk).toFixed(3) + ')';
      x.beginPath(); x.arc(cx, cy, R * 1.14, t * 0.18, t * 0.18 + TAU); x.stroke(); x.setLineDash([]);
      // regla de marcas
      var n = 90, r1 = R * 1.3, rot = -t * 0.07;
      for (i = 0; i < n; i++) {
        a = rot + i / n * TAU; var big = i % 6 === 0, L = big ? 7 : 3, al = big ? 0.5 : 0.22;
        x.strokeStyle = (i % 12 === 0 ? 'rgba(255,128,151,' : 'rgba(196,170,255,') + (al + 0.35 * e).toFixed(3) + ')'; x.lineWidth = big ? 1.2 : 0.8;
        x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.lineTo(cx + Math.cos(a) * (r1 + L), cy + Math.sin(a) * (r1 + L)); x.stroke();
      }
      // arcos de energía
      var r2 = R * 1.52, sp = 0.45 + th * 1.6 + tk * 0.6;
      for (i = 0; i < 3; i++) {
        a = t * sp + i * TAU / 3; var len = 0.5 + 0.25 * Math.sin(t * 0.9 + i);
        x.strokeStyle = 'rgba(' + (i === 1 ? VIO : RED) + ',' + (0.14 + 0.2 * th).toFixed(3) + ')'; x.lineWidth = 7; x.beginPath(); x.arc(cx, cy, r2, a, a + len); x.stroke();
        x.strokeStyle = 'rgba(' + (i === 1 ? '200,160,255' : '255,128,151') + ',' + (0.6 + 0.35 * th).toFixed(3) + ')'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx, cy, r2, a, a + len); x.stroke();
      }
      // barrido de escáner mientras piensa
      if (th > 0.02) {
        a = t * 2.4; x.fillStyle = 'rgba(214,190,255,' + (0.09 * th).toFixed(3) + ')'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R * 1.9, a, a + 0.55); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(214,190,255,' + (0.35 * th).toFixed(3) + ')'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, R * 1.9, a + 0.55 - 0.01, a + 0.55); x.lineTo(cx, cy); x.stroke();
      }
      // retícula de cuatro esquinas
      var q = R * 1.78, k2 = 10; x.strokeStyle = 'rgba(255,170,196,' + (0.35 + 0.3 * e).toFixed(3) + ')'; x.lineWidth = 1.2;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { x.beginPath(); x.moveTo(cx + s[0] * q, cy + s[1] * (q - k2)); x.lineTo(cx + s[0] * q, cy + s[1] * q); x.lineTo(cx + s[0] * (q - k2), cy + s[1] * q); x.stroke(); });
      x.restore();
    }
    function layWaves(dt) {
      for (var i = S.waves.length - 1; i >= 0; i--) {
        var W = S.waves[i]; W.k += dt / W.dur; if (W.k >= 1) { S.waves.splice(i, 1); continue; }
        var rr = S.fr * (1.1 + W.k * W.grow), al = (1 - W.k) * 0.55;
        x.strokeStyle = 'rgba(' + W.c + ',' + al.toFixed(3) + ')'; x.lineWidth = 2.2 * (1 - W.k) + 0.4; x.beginPath(); x.arc(S.cx, S.cy, rr, 0, TAU); x.stroke();
      }
    }
    function layBeams(t, dt) {
      for (var i = S.beams.length - 1; i >= 0; i--) {
        var B = S.beams[i]; B.age += dt;
        if (!B.hold && B.age > B.dur) { B.out = (B.out || 0) + dt / 0.35; if (B.out >= 1) { S.beams.splice(i, 1); continue; } }
        var a = center(B.a), b = B.b ? center(B.b) : [S.cx, S.cy]; if (!a || !b) { S.beams.splice(i, 1); continue; }
        var al = Math.min(1, B.age / 0.25) * (1 - (B.out || 0)), c = B.c || VIO;
        var g = x.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, 'rgba(' + c + ',' + (0.55 * al).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,' + (0.25 * al).toFixed(3) + ')');
        if (B.dash) x.setLineDash([4, 6]);
        x.strokeStyle = 'rgba(' + c + ',' + (0.12 * al).toFixed(3) + ')'; x.lineWidth = 6; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
        x.strokeStyle = g; x.lineWidth = 1.2; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.setLineDash([]);
        if (!still) for (var j = 0; j < 3; j++) { var k = ((t * 0.9 + j / 3) % 1), px = a[0] + (b[0] - a[0]) * k, py = a[1] + (b[1] - a[1]) * k; x.globalAlpha = al * Math.sin(Math.PI * k); x.drawImage(sprite(j === 1 ? RED : c), px - 7, py - 7, 14, 14); x.globalAlpha = 1; }
        x.globalAlpha = al; x.drawImage(sprite(c), a[0] - 9, a[1] - 9, 18, 18); x.globalAlpha = 1;
      }
    }
    function layParts(dt) {
      for (var i = S.parts.length - 1; i >= 0; i--) {
        var P = S.parts[i]; P.life += dt; if (P.life >= P.max) { S.parts.splice(i, 1); continue; }
        if (P.to) { var k = P.life / P.max, e = k * k * (3 - 2 * k), tx = S.cx, ty = S.cy; P.x = P.x0 + (tx - P.x0) * e + Math.sin(k * Math.PI) * P.bend; P.y = P.y0 + (ty - P.y0) * e; }
        else { P.vx *= 0.985; P.vy = P.vy * 0.985 - 6 * dt; P.x += P.vx * dt; P.y += P.vy * dt; }
        var al = Math.sin(Math.PI * Math.min(1, P.life / P.max)), sz = P.r * 6;
        x.globalAlpha = al; x.drawImage(sprite(P.c), P.x - sz / 2, P.y - sz / 2, sz, sz); x.globalAlpha = 1;
      }
    }
    function draw(ms) {
      S.raf = 0; if (!S.on) return;
      if (!cv.isConnected) { stop(); return; }
      var t = ms / 1000, dt = Math.min(0.05, S.last ? t - S.last : 0.016);
      if (uni && S.W < 700 && !still && S.last && t - S.last < 0.022) { S.raf = requestAnimationFrame(draw); return; }   // móvil: ~45 fps
      S.last = t; S.t = t;
      S.energy = Math.max(0, S.energy - dt * 0.6); S.think += ((S.thinkTo || 0) - S.think) * Math.min(1, dt * 3); S.talk += ((S.talkTo || 0) - S.talk) * Math.min(1, dt * 5);
      S.warp += (S.warpTo - S.warp) * Math.min(1, dt * 2.2);
      if (uni) focusBox();
      x.clearRect(0, 0, S.W, S.H);
      layNebula(t);
      if (!uni) { layDust(dt); layStars(t, dt); layOrbits(t, dt); layShots(dt); }
      else { layDust(dt); layStars(t, dt); layCons(dt); layShots(dt); layOrbits(t, dt); layHud(t); layWaves(dt); layBeams(t, dt); layParts(dt); }
      var busy = S.parts.length || S.waves.length || S.beams.length;
      if ((!still || busy) && S.vis && !document.hidden) S.raf = requestAnimationFrame(draw);
    }
    function kick() { if (!S.raf && S.on) { S.last = 0; S.raf = requestAnimationFrame(draw); } }
    function stop() { S.on = false; if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; try { ro && ro.disconnect(); io && io.disconnect(); } catch (e) {} document.removeEventListener('visibilitychange', kick); window.removeEventListener('resize', size); if (cur === S) cur = null; }
    var ro = null, io = null;
    try { ro = new ResizeObserver(function () { size(); kick(); }); ro.observe(host); } catch (e) { window.addEventListener('resize', size); }
    try { io = new IntersectionObserver(function (en) { S.vis = en[0].isIntersecting; if (S.vis) kick(); }, { threshold: 0.02 }); io.observe(host); } catch (e) {}
    document.addEventListener('visibilitychange', kick);
    S.stop = stop; S.kick = kick; S.size = size;
    /* Reacciones (pantallas de universo) */
    S.pulse = function (c) { S.energy = Math.min(1, S.energy + 0.8); if (!still) { S.waves.push({ k: 0, dur: 1.1, grow: 2.4, c: c || '255,128,151' }); S.waves.push({ k: -0.18, dur: 1.3, grow: 3.2, c: VIO }); } kick(); };
    S.beam = function (a, b, op) { op = op || {}; var B = { a: a, b: b || null, age: 0, dur: op.dur || 1.2, hold: !!op.hold, c: op.c || VIO, dash: !!op.dash }; S.beams.push(B); kick(); return B; };
    S.unbeam = function (B) { if (!B) S.beams.forEach(function (x2) { x2.hold = false; x2.dur = 0; }); else { B.hold = false; B.dur = 0; } kick(); };
    S.stream = function (el, n, c) { if (still) return; var p = center(el); if (!p) return; for (var i = 0; i < (n || 14); i++) S.parts.push({ x0: p[0] + rnd(-p[2] / 2, p[2] / 2), y0: p[1] + rnd(-p[3] / 2, p[3] / 2), x: 0, y: 0, to: 1, bend: rnd(-30, 30), life: -i * 0.03, max: rnd(0.7, 1.1), r: rnd(1.4, 2.6), c: c || (i % 2 ? RED : VIO) }); kick(); };
    S.burst = function (el, n) { if (still) return; var p = center(el); if (!p) return; for (var i = 0; i < (n || 160); i++) { var px = p[0] + rnd(-p[2] / 2, p[2] / 2), py = p[1] + rnd(-p[3] / 2, p[3] / 2), a = Math.atan2(py - p[1], px - p[0]) + rnd(-0.4, 0.4), sp = rnd(40, 220); S.parts.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0, max: rnd(0.8, 1.6), r: rnd(0.8, 2.2), c: TINT[(Math.random() * 5) | 0] }); } kick(); };
    S.warpOut = function () { if (!still) { S.warpTo = 1; kick(); } };
    S.state = function (k, v) { if (k === 'think') S.thinkTo = v ? 1 : 0; if (k === 'talk') S.talkTo = v ? 1 : 0; kick(); };
    S.setFocus = function (el) { S.focus = el; focusBox(); kick(); };
    size(); kick();
    return S;
  }

  /* Cielo del Centro («Tu constelación de agentes»): el mismo de siempre, ahora con el motor compartido */
  function attach() {
    var orb = document.querySelector('.orb'); if (!orb) { if (cur && !cur.cv.isConnected) cur.stop(); return; }
    if (orb.querySelector('.v3-agsky')) return;
    if (cur) cur.stop();
    try { cur = create(orb, { cls: 'v3-agsky', insert: function (cv) { var first = orb.querySelector('.orb-stars'); if (first && first.nextSibling) orb.insertBefore(cv, first.nextSibling); else orb.insertBefore(cv, orb.firstChild); } }); } catch (e) { cur = null; }
  }
  function boot() { attach(); try { new MutationObserver(function () { attach(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
  LV.v3violet = { attach: attach, state: function () { return cur ? { stars: cur.stars.length, orbit: cur.orbs.length, w: cur.W, h: cur.H, running: !!cur.raf } : null; } };

  /* Un único lienzo de universo a pantalla completa, que se mueve a la pantalla que lo necesite. */
  var U = null;
  LV.v3cosmos = {
    create: create,
    still: function () { return still; },
    stage: function (host, opts) {
      opts = opts || {};
      if (U && U.host === host && U.on) { if (opts.focus) U.setFocus(opts.focus); return U; }
      if (U) U.stop();
      U = create(host, { mode: 'uni', cls: 'v3-cosmos', focus: opts.focus });
      return U;
    },
    current: function () { return U && U.on ? U : null; },
    release: function (host) { if (U && (!host || U.host === host)) { U.stop(); U.cv.remove(); U = null; } }
  };
})();
/* ValidLance v3 · Interfaz más directa
   - Centro de control: tarjeta «Tu proyecto» (la idea se escribe una sola vez) y ruta en filas compactas.
   - Genera: ejemplos, comprobación de la idea y un solo botón claro.
   - Valida (landing y encuesta): pasos con nombre y resultados ocultos hasta que hay algo que medir. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  var editing = false, showRes = false, draft = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function st() { return LV.state || {}; }
  function ideaText() { try { var b = st().compite && st().compite.brief && st().compite.brief.text; if (b && b.trim()) return b.trim(); return (LV.agent && LV.agent.ideaText && LV.agent.ideaText()) || ''; } catch (e) { return ''; } }
  function ideaName() { try { return (st().idea && st().idea.name || '').trim(); } catch (e) { return ''; } }
  function pct() { try { var p = LV.progress(); return Math.max(0, Math.min(100, Math.round(typeof p === 'number' ? p : p.total || 0))); } catch (e) { return 0; } }
  function modelId() { try { return st().mdl && st().mdl.id || ''; } catch (e) { return ''; } }
  var EX = {
    saas: ['Una app para que las panaderías de barrio reciban pedidos por WhatsApp y cobren por adelantado. 19 € al mes.', 'Un programa para que los gimnasios pequeños gestionen reservas de clases desde el móvil. 29 € al mes.'],
    shop: ['Una tienda online de café de especialidad por suscripción para gente que teletrabaja. Desde 14 € al mes.', 'Vendo fundas de móvil personalizadas con la foto de tu mascota. 18 € cada una.'],
    serv: ['Diseño páginas web para clínicas dentales de mi ciudad en una semana. Desde 600 €.', 'Clases particulares de matemáticas online para alumnos de Bachillerato. 20 € la hora.'],
    info: ['Un curso online para aprender a editar vídeos cortos con el móvil, para pequeños negocios. 49 €.', 'Una comunidad de pago para opositores con simulacros semanales. 12 € al mes.'],
    trade: ['Una comunidad para aprender a invertir a largo plazo con fondos indexados, para principiantes. 9 € al mes.', 'Un diario de trading que analiza tus errores cada semana, para traders particulares. 15 € al mes.'],
    otro: ['Una app para que las panaderías de barrio reciban pedidos por WhatsApp y cobren por adelantado. 19 € al mes.', 'Clases particulares de matemáticas online para alumnos de Bachillerato. 20 € la hora.']
  };
  function examples() { return EX[modelId()] || EX.otro; }
  function analysis() { try { var o = JSON.parse(localStorage.getItem('lv_v3_perfil_analisis') || 'null'); return o && o.v === 1 ? o : null; } catch (e) { return null; } }
  function checks(t) { var n = String(t || '').toLowerCase(); return [['Qué ofreces', n.replace(/\s+/g, ' ').trim().length >= 15], ['Para quién', /\bpara\b|dirigid|clientes|negocios|empresas|personas|gente|alumnos|familias|aut[oó]nomos/.test(n)], ['Precio', /€|euros?|gratis|al mes|la hora|precio|\bcobr/.test(n)]]; }
  function checksHtml(t) { return checks(t).map(function (c) { return '<span class="v3-ck' + (c[1] ? ' ok' : '') + '">' + (c[1] ? '✓ ' : '') + c[0] + '</span>'; }).join(''); }
  function setNative(el, v) { try { var d = Object.getOwnPropertyDescriptor(el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value'); d.set.call(el, v); } catch (e) { el.value = v; } el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }

  /* ================= Centro de control: tu proyecto ================= */
  function projHtml() {
    var txt = ideaText(), name = ideaName(), p = pct(), form = editing || !txt;
    var h = '<div class="v3-proj-h"><small>Tu proyecto</small><span class="v3-proj-pct" aria-label="Progreso del proyecto"><b>' + p + '</b> %</span></div><div class="v3-proj-bar" aria-hidden="true"><i style="width:' + Math.max(2, p) + '%"></i></div>';
    if (form) {
      var val = draft != null ? draft : txt;
      h += '<label class="v3-proj-l" for="v3-idea">' + (txt ? 'Cambia tu idea' : 'Empieza aquí: cuenta tu idea en una o dos frases') + '</label><textarea class="in" id="v3-idea" rows="3" maxlength="800" placeholder="Qué ofreces, para quién y, si lo sabes, cuánto cobrarías.">' + esc(val) + '</textarea><div class="v3-cks" id="v3-idea-ck">' + checksHtml(val) + '</div><label class="v3-proj-l2" for="v3-name">Nombre del proyecto (opcional)</label><input class="in" id="v3-name" type="text" maxlength="60" autocomplete="off" placeholder="Cómo se llama" value="' + esc(name) + '">' +
        (txt ? '' : '<div class="v3-exs"><span>¿No sabes qué poner? Prueba con un ejemplo:</span>' + examples().map(function (e, i) { return '<button type="button" class="chip" data-v3ux="ex" data-i="' + i + '">Ejemplo ' + (i + 1) + '</button>'; }).join('') + '</div>') +
        '<div class="v3-proj-a"><button type="button" class="btn pri" data-v3ux="save">Guardar mi idea</button>' + (txt ? '<button type="button" class="btn" data-v3ux="cancel">Cancelar</button>' : '') + '</div><p class="help">La escribes una sola vez: la usan Compite, Genera, Valida y Astro. Se guarda solo en este navegador.</p>';
    } else {
      h += (name ? '<b class="v3-proj-n">' + esc(name) + '</b>' : '') + '<p class="v3-proj-t">' + esc(txt.length > 220 ? txt.slice(0, 217) + '…' : txt) + '</p><div class="v3-proj-a"><button type="button" class="chip" data-v3ux="edit">Editar idea</button></div>';
      var an = analysis(); if (an && an.ruta && an.ruta.nombre) h += '<p class="v3-proj-r">Astro te propone empezar por <b>' + esc(an.ruta.nombre) + '</b>.<button type="button" class="chip" data-act="v3-perfil">Ver mi perfil</button></p>';
    }
    return h;
  }
  function hub() {
    var v = document.getElementById('v-hub'); if (!v) return; var hero = v.querySelector('.hub-hero'); if (!hero) return;
    var host = hero.querySelector('.hub-hero-t') || hero, el = hero.querySelector('.v3-proj'), sig = [ideaText(), ideaName(), pct(), editing ? 1 : 0, (analysis() || {}).fecha || ''].join('|');
    if (el && el.getAttribute('data-sig') === sig) return;
    if (el && el.contains(document.activeElement) && /^v3-(idea|name)$/.test(document.activeElement.id)) return;   // no pisar lo que se está escribiendo
    if (!el) { el = document.createElement('section'); el.className = 'v3-proj'; el.setAttribute('aria-label', 'Tu proyecto'); host.appendChild(el); }
    el.setAttribute('data-sig', sig); el.innerHTML = projHtml();
  }
  function saveIdea() {
    var ta = document.getElementById('v3-idea'); if (!ta) return; var t = ta.value.replace(/\s+/g, ' ').trim();
    if (t.length < 15) { try { LV.toast && LV.toast('Escribe al menos una frase (unas 15 letras)', 'info'); } catch (e) {} ta.focus(); return; }
    try { var S = st(); S.compite = S.compite || {}; S.compite.brief = S.compite.brief || {}; S.compite.brief.text = t; S.idea = S.idea || {}; S.idea.pitch = (t.split(/(?<=[.!?])\s+/)[0] || t).slice(0, 200); var nm = document.getElementById('v3-name'); if (nm) S.idea.name = nm.value.replace(/\s+/g, ' ').trim().slice(0, 60); LV.save && LV.save(); } catch (e) {}
    editing = false; draft = null;
    try { LV.refresh && LV.refresh(); } catch (e) {}
    try { LV.renderChrome && LV.renderChrome(); } catch (e) {}
    try { LV.agent && LV.agent.refreshCtx && LV.agent.refreshCtx(); } catch (e) {}
    try { LV.toast && LV.toast('Idea guardada: ya la usan todos los apartados', 'ok'); } catch (e) {}
    setTimeout(function () { hub(); var n = document.querySelector('#hub-astro .btn.pri') || document.querySelector('.hub-c.is-rec'); try { n && n.focus({ preventScroll: true }); } catch (e) {} }, 250);
  }

  /* ================= Genera: empezar sin dudas ================= */
  function genera() {
    var v = document.getElementById('v-genera'); if (!v) return; var gz = v.querySelector('#gz'), has = !!gz;
    if (v.classList.contains('v3-gz') !== has) v.classList.toggle('v3-gz', has);
    if (!gz) return; var ta = gz.querySelector('#gz-brief'); if (!ta || gz.querySelector('.v3-gzx')) return;
    var box = document.createElement('div'); box.className = 'v3-gzx';
    box.innerHTML = '<div class="v3-cks" id="v3-gz-ck">' + checksHtml(ta.value) + '</div><div class="v3-exs"><span>Prueba con un ejemplo:</span>' + examples().map(function (e, i) { return '<button type="button" class="chip" data-v3ux="gex" data-i="' + i + '">Ejemplo ' + (i + 1) + '</button>'; }).join('') + '</div>';
    ta.parentNode.insertBefore(box, ta.nextSibling);
  }

  /* ================= Valida: pasos con nombre y resultados cuando toca ================= */
  function valida() {
    var v = document.getElementById('v-valida'); if (!v) return;
    v.querySelectorAll('.vx-stp button').forEach(function (b) { if (b.querySelector('.v3-stl')) return; var m = (b.getAttribute('aria-label') || '').match(/:\s*(.+)$/); if (!m) return; var s = document.createElement('small'); s.className = 'v3-stl'; s.textContent = m[1]; b.appendChild(s); });
    var data = false, step = 1; try { data = !!LV.hasData(); step = (st().valida && st().valida.step) || 1; } catch (e) {}
    var hide = !data && step < 4 && !showRes;
    if (v.classList.contains('v3-nores') !== hide) v.classList.toggle('v3-nores', hide);
    var live = v.querySelector('#val-live'); if (!live) return;
    var b = v.querySelector(':scope > .v3-resb'), need = !data && step < 4;
    if (!need) { b && b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'v3-more v3-resb'; b.setAttribute('data-v3ux', 'res'); v.appendChild(b); }
    var txt = showRes ? 'Ocultar resultados y metas' : 'Ver resultados y metas (se rellenan al publicar)'; if (b.textContent !== txt) b.textContent = txt;
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-v3ux]'); if (!b) return; var a = b.getAttribute('data-v3ux');
    if (a === 'edit') { editing = true; draft = null; hubForce(); var ta = document.getElementById('v3-idea'); ta && ta.focus(); }
    else if (a === 'cancel') { editing = false; draft = null; hubForce(); }
    else if (a === 'save') saveIdea();
    else if (a === 'ex') { var t = document.getElementById('v3-idea'); if (t) { t.value = examples()[+b.getAttribute('data-i')] || ''; draft = t.value; var c = document.getElementById('v3-idea-ck'); if (c) c.innerHTML = checksHtml(t.value); t.focus(); } }
    else if (a === 'gex') { var g = document.getElementById('gz-brief'); if (g) { setNative(g, examples()[+b.getAttribute('data-i')] || ''); var k = document.getElementById('v3-gz-ck'); if (k) k.innerHTML = checksHtml(g.value); g.focus(); } }
    else if (a === 'res') { showRes = !showRes; valida(); if (showRes) { var l = document.getElementById('val-live'); l && l.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t) return;
    if (t.id === 'v3-idea') { draft = t.value; var c = document.getElementById('v3-idea-ck'); if (c) c.innerHTML = checksHtml(t.value); }
    else if (t.id === 'gz-brief') { var k = document.getElementById('v3-gz-ck'); if (k) k.innerHTML = checksHtml(t.value); }
  });
  function hubForce() { var el = document.querySelector('#v-hub .v3-proj'); if (el) el.removeAttribute('data-sig'); hub(); }
  function apply() { try { hub(); } catch (e) {} try { genera(); } catch (e) {} try { valida(); } catch (e) {} }
  var tm = 0; function soon() { clearTimeout(tm); tm = setTimeout(apply, 140); }
  function boot() { apply(); try { new MutationObserver(soon).observe(document.querySelector('main') || document.body, { childList: true, subtree: true }); } catch (e) { setInterval(apply, 1500); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
  LV.v3ux = { apply: apply, checks: checks, examples: function (m) { return (EX[m] || EX.otro).slice(); } };
})();

/* ValidLance v3 · Barra de chat reutilizable (LV.v3chat)
   Una línea que crece al escribir, botón de enviar y, si hace falta, adjuntar. Enter envía y Mayús+Enter salta de línea.
   La usan la conversación con Astro y las pantallas de universo. La interpretación es local; setProvider deja un único
   punto de enganche para conectar una IA más adelante (sin proveedor no se conecta nada). */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3chat) return;
  var provider = null, n = 0;
  var SEND = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CLIP = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false"><path d="m20 11.5-7.6 7.6a5 5 0 0 1-7.1-7.1l8.1-8.1a3.3 3.3 0 0 1 4.7 4.7l-8.1 8.1a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* o: { host, label, placeholder, onSend(text), attach (bool), onAttach(), maxLen, lines } */
  function create(o) {
    o = o || {}; var id = 'v3cb-' + (++n);
    var el = document.createElement('form'); el.className = 'v3-cbar'; el.setAttribute('novalidate', '');
    el.innerHTML = (o.attach ? '<button type="button" class="v3-cbar-b v3-cbar-at" aria-label="Adjuntar">' + CLIP + '</button>' : '') +
      '<label class="v3-sr" for="' + id + '">' + esc(o.label || 'Escribe tu mensaje') + '</label>' +
      '<textarea id="' + id + '" class="v3-cbar-t" rows="1" maxlength="' + (o.maxLen || 600) + '" autocomplete="off" enterkeyhint="send" placeholder="' + esc(o.placeholder || 'Escribe aquí…') + '"></textarea>' +
      '<button type="submit" class="v3-cbar-b v3-cbar-go" aria-label="Enviar" disabled>' + SEND + '</button>';
    if (o.host) o.host.appendChild(el);
    var ta = el.querySelector('textarea'), go = el.querySelector('.v3-cbar-go'), maxL = o.lines || 6;
    function fit() { ta.style.height = 'auto'; var lh = parseFloat(getComputedStyle(ta).lineHeight) || 22; ta.style.height = Math.min(ta.scrollHeight, lh * maxL + 16) + 'px'; go.disabled = !ta.value.trim() || el.classList.contains('busy'); }
    function send() { var v = ta.value.replace(/\s+$/, '').trim(); if (!v || el.classList.contains('busy')) return; if (o.onSend && o.onSend(v) === false) return; ta.value = ''; fit(); }
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });
    el.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    var at = el.querySelector('.v3-cbar-at'); if (at) at.addEventListener('click', function () { o.onAttach && o.onAttach(); });
    var ctl = {
      el: el, input: ta,
      focus: function () { try { ta.focus({ preventScroll: true }); } catch (e) {} },
      value: function (v) { if (v == null) return ta.value; ta.value = String(v); fit(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} },
      clear: function () { ta.value = ''; fit(); },
      busy: function (b) { el.classList.toggle('busy', !!b); ta.readOnly = !!b; fit(); },
      placeholder: function (s) { ta.placeholder = s || ''; },
      label: function (s) { var l = el.querySelector('label'); if (l) l.textContent = s || ''; },
      destroy: function () { el.remove(); }
    };
    fit();
    return ctl;
  }
  LV.v3chat = {
    create: create,
    /* Futuro: fn(texto, contexto) → Promise<respuesta|null>. Mientras no se defina, todo se interpreta con reglas locales. */
    setProvider: function (fn) { provider = typeof fn === 'function' ? fn : null; },
    provider: function () { return provider; },
    interpret: function (text, ctx) { if (!provider) return Promise.resolve(null); try { return Promise.resolve(provider(text, ctx || {})).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); } }
  };
})();

/* ValidLance v3 · Pantalla de universo de Astro (LV.v3uni)
   Capa a pantalla completa que comparten «Conversación inicial con Astro» y «Astro procesa tu perfil»: el universo
   compartido de fondo (LV.v3cosmos), Astro en 3D (LV.v3d) que reacciona al hablar, pensar y recibir respuestas,
   foco atrapado dentro, el resto de la app inerte y el teclado del móvil sin tapar la entrada (visualViewport). */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3uni) return;
  var still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var root = null, sky = null, av = null, inertSaved = [], prevFocus = null, onKey = null, vvOn = false;
  var A = { on: false, raf: 0, t0: 0, last: 0, talkTo: 0, talk: 0, think: 0, thinkTo: 0, yaw: 0, pitch: 0, tilt: 0, nod: 0, enter: 0, enter0: 0, gl: true, dirty: true };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function focusables(box) { return Array.prototype.filter.call(box.querySelectorAll('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),a[href],[tabindex="0"]'), function (x) { return x.offsetParent !== null && !x.closest('[hidden]') && !x.closest('[inert]'); }); }

  /* ---------- Astro en 3D ---------- */
  function avatar() {
    if (av) return av;
    av = el('div', 'v3u-astro', '<canvas class="v3u-av" aria-hidden="true"></canvas><svg class="v3u-sv" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><use href="#ax-body"></use></svg>');
    av.setAttribute('aria-hidden', 'true');
    return av;
  }
  function frame(now) {
    A.raf = 0; if (!A.on || !av || !av.isConnected) return;
    var t = (now - A.t0) / 1000, dt = A.last ? Math.min(0.1, t - A.last) : 0.016;
    var anim = !still;
    var fps = A.talkTo || A.thinkTo || A.tilt > 0.01 || A.nod > 0.01 || A.enter < 1 ? 30 : 20;
    if (anim && A.last && t - A.last < 1 / fps - 0.004 && !A.dirty) { A.raf = requestAnimationFrame(frame); return; }
    A.last = t;
    A.talk += ((A.talkTo ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9.5)) : 0) - A.talk) * Math.min(1, dt * 12);
    A.think += (A.thinkTo - A.think) * Math.min(1, dt * 4);
    A.tilt = Math.max(0, A.tilt - dt * 1.3); A.nod = Math.max(0, A.nod - dt * 1.6);
    if (A.enter < 1) A.enter = still ? 1 : Math.min(1, (now - A.enter0) / 1500);
    var r = av.getBoundingClientRect(), w = r.width;
    if (w > 8 && LV.v3d && LV.v3d.ok && LV.v3d.ok()) {
      var dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(w * dpr), px = Math.min(900, Math.round(cw * 1.25));
      var sway = still ? 0 : Math.sin(t * 0.55) * 0.22, tl = Math.sin(Math.min(1, A.tilt) * Math.PI) * 0.42, nd = Math.sin(Math.min(1, A.nod) * Math.PI * 2) * 0.12;
      var e2 = 1 - Math.pow(1 - A.enter, 2.2);
      var g = null; try { g = LV.v3d.draw('astro', px, { t: still ? 2 : t, yaw: sway + tl + (1 - e2) * 1.1, pitch: (still ? 0 : Math.sin(t * 0.4) * 0.05) - nd, bg: false, talk: A.talk, holo: A.think * 0.3, zoom: 0, enter: e2 }); } catch (e) { g = null; }
      if (g) {
        var cv = av.querySelector('canvas'); if (cv.width !== cw) { cv.width = cw; cv.height = cw; }
        var x = cv.getContext('2d'); x.clearRect(0, 0, cw, cw); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, px, px, 0, 0, cw, cw);
        av.classList.add('on');
      } else av.classList.remove('on');
    }
    A.dirty = false;
    av.style.setProperty('--glow', (0.25 + 0.5 * A.talk + 0.6 * A.think).toFixed(3));
    if (anim) A.raf = requestAnimationFrame(frame);
  }
  function kick() { A.dirty = true; if (!A.raf && A.on) A.raf = requestAnimationFrame(frame); }

  /* ---------- Teclado del móvil ---------- */
  function vv() {
    if (!root) return; var V = window.visualViewport;
    if (!V) return;
    root.style.height = V.height + 'px'; root.style.top = V.offsetTop + 'px';
    root.classList.toggle('kb', V.height < window.innerHeight - 140);
    var lg = root.querySelector('.v3h-log'); if (lg) lg.scrollTop = lg.scrollHeight;
  }

  function setInert(on) {
    if (on) {
      inertSaved = [];
      ['#app', '.bn', '#pf', '#mdl', '#xp', '.cp-panel', '#m-proto'].forEach(function (s) { document.querySelectorAll(s).forEach(function (n) { if (n === root || root.contains(n)) return; inertSaved.push([n, n.hasAttribute('inert')]); n.setAttribute('inert', ''); }); });
    } else {
      inertSaved.forEach(function (p) { if (!p[1]) p[0].removeAttribute('inert'); }); inertSaved = [];
    }
  }

  function open(label) {
    if (!root) {
      root = el('div', 'v3-uni'); root.id = 'v3-astro';
      root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
      sky = el('div', 'v3u-sky'); root.appendChild(sky);
      var inn = el('div', 'v3u-in'); root.appendChild(inn);
      document.body.appendChild(root);
      onKey = function (e) {
        if (!root || !root.isConnected) return;
        if (e.key === 'Tab') { var f = focusables(root); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || !root.contains(document.activeElement))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && (document.activeElement === z || !root.contains(document.activeElement))) { e.preventDefault(); a.focus(); } }
        if (LV.v3uni.onkey) LV.v3uni.onkey(e);
      };
      document.addEventListener('keydown', onKey, true);
      if (window.visualViewport && !vvOn) { vvOn = true; visualViewport.addEventListener('resize', vv); visualViewport.addEventListener('scroll', vv); }
      prevFocus = document.activeElement;
      document.documentElement.classList.add('v3-uni-open');
      setInert(true);
      A.on = true; A.t0 = performance.now(); A.last = 0; A.enter = 0; A.enter0 = performance.now(); A.gl = !!(LV.v3d && LV.v3d.ok && LV.v3d.ok());
      requestAnimationFrame(function () { root.classList.add('show'); });
      vv();
    }
    root.setAttribute('aria-label', label || 'Astro');
    var C = LV.v3cosmos ? LV.v3cosmos.stage(sky, { focus: function () { return av && av.isConnected ? av : null; } }) : null;
    kick();
    return { root: root, inner: root.querySelector('.v3u-in'), sky: C };
  }
  function scene(html, cls) {
    var inn = root.querySelector('.v3u-in'); inn.className = 'v3u-in ' + (cls || ''); inn.innerHTML = html;
    var slot = inn.querySelector('[data-astro]'); if (slot) slot.appendChild(avatar());
    kick(); return inn;
  }
  /* Cierra la pantalla. dissolve: las estrellas se van y el contenido se deshace en estrellas. */
  function close(opts, done) {
    opts = opts || {}; if (!root) { done && done(); return; }
    var r = root, C = LV.v3cosmos && LV.v3cosmos.current();
    function end() {
      A.on = false; if (A.raf) cancelAnimationFrame(A.raf); A.raf = 0;
      try { document.removeEventListener('keydown', onKey, true); } catch (e) {}
      if (vvOn && window.visualViewport) { visualViewport.removeEventListener('resize', vv); visualViewport.removeEventListener('scroll', vv); vvOn = false; }
      setInert(false); document.documentElement.classList.remove('v3-uni-open');
      if (LV.v3cosmos) LV.v3cosmos.release(sky);
      r.remove(); root = null; sky = null; av = null;
      LV.v3uni.onkey = null;
      done && done();
    }
    if (still || !opts.dissolve) { r.classList.add('out'); setTimeout(end, still ? 0 : 260); return; }
    try { var box = r.querySelector('.v3u-in'); if (C) { C.burst(box, window.innerWidth < 600 ? 140 : 240); C.warpOut(); } } catch (e) {}
    r.classList.add('dissolve');
    setTimeout(function () { r.classList.add('out'); }, 620);
    setTimeout(end, 1150);
  }
  LV.v3uni = {
    open: open, scene: scene, close: close, avatar: avatar,
    isOpen: function () { return !!root; },
    root: function () { return root; },
    talk: function (on) { A.talkTo = on ? 1 : 0; var C = LV.v3cosmos && LV.v3cosmos.current(); if (C) C.state('talk', on); kick(); },
    think: function (on) { A.thinkTo = on ? 1 : 0; var C = LV.v3cosmos && LV.v3cosmos.current(); if (C) C.state('think', on); kick(); },
    react: function (fromEl) { A.tilt = 1; A.nod = 1; var C = LV.v3cosmos && LV.v3cosmos.current(); if (C) { C.pulse(); if (fromEl) { C.stream(fromEl, 12); C.beam(fromEl, null, { dur: 0.9 }); } } kick(); },
    refocus: function (sel) { if (!root) return; var f = sel ? root.querySelector(sel) : null; f = f || focusables(root)[0]; try { f && f.focus({ preventScroll: true }); } catch (e) {} },
    restoreFocus: function () { try { prevFocus && prevFocus.isConnected && prevFocus.focus({ preventScroll: true }); } catch (e) {} },
    still: function () { return still; },
    onkey: null
  };
})();

/* ValidLance v3 · Conversación inicial con Astro (LV.v3hello)
   Tras «Comenzar», solo la primera vez, Astro pregunta una cosa cada vez sobre un fondo de universo y guarda las
   respuestas en los campos que ya existen: nombre, experiencia, horas y presupuesto en el perfil (LV.me), la idea
   en «Tu proyecto» (la misma que usan Compite, Genera y Valida), el público en idea.audience y el modelo con la ventana
   de modelos de siempre. Lo que no tiene campo propio (matiz de experiencia y qué conseguir primero) va a
   «lv_v3_perfil_inicial». Preguntas fijas y guiadas: sin IA externa y sin red. Se puede saltar siempre. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3hello) return;
  var KI = 'lv_v3_perfil_inicial', KA = 'lv_v3_perfil_analisis';
  var RX = /[?&#](nuevo|limpio)([=&#]|$)/;
  function wipe() { try { localStorage.removeItem(KI); localStorage.removeItem(KA); } catch (e) {} }
  /* «#nuevo» y «#limpio» lo borran todo, también esto */
  try { var nav = performance.getEntriesByType('navigation')[0]; if (nav && RX.test(nav.name.replace(/^[^?#]*/, ''))) wipe(); } catch (e) {}
  try { window.addEventListener('hashchange', function () { if (RX.test(location.hash)) wipe(); }); } catch (e) {}
  function wrapReset() { if (LV.reset && !LV.reset.__v3p) { var r0 = LV.reset; LV.reset = function () { wipe(); return r0.apply(this, arguments); }; LV.reset.__v3p = 1; } }
  wrapReset();

  var still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function st() { return LV.state || {}; }
  function getIni() { try { return JSON.parse(localStorage.getItem(KI) || 'null') || {}; } catch (e) { return {}; } }
  function setIni(o) { try { localStorage.setItem(KI, JSON.stringify(o)); } catch (e) {} }
  function clean(s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 200); }

  /* ---------- Datos y etiquetas (las mismas opciones que el perfil de la app) ---------- */
  var EXP = [{ id: 'nunca', l: 'Nunca' }, { id: 'dejado', l: 'Lo intenté y lo dejé' }, { id: 'pequeno', l: 'Tengo un negocio pequeño' }, { id: 'varios', l: 'Ya he montado varios' }];
  var EXPL = { nunca: 'Nunca ha emprendido', dejado: 'Lo intentó y lo dejó', pequeno: 'Tiene un negocio pequeño', varios: 'Ha montado varios', antes: 'Ya ha emprendido antes' };
  var HOURS = [{ id: 3, l: 'Hasta 3 h' }, { id: 6, l: '4 a 8 h' }, { id: 12, l: '9 a 15 h' }, { id: 22, l: '16 a 30 h' }, { id: 35, l: 'Más de 30 h' }];
  var CAP = [{ id: 'c0', l: 'Casi nada' }, { id: 'c1', l: 'Hasta 500 €' }, { id: 'c2', l: '500 a 3.000 €' }, { id: 'c3', l: 'Más de 3.000 €' }];
  var FIRST = [{ id: 'demanda', l: 'Comprobar si hay demanda' }, { id: 'clientes', l: 'Conseguir mis primeros clientes' }, { id: 'competencia', l: 'Entender a mi competencia' }, { id: 'nose', l: 'Aún no lo sé' }];
  var MODS = ['saas', 'shop', 'trade', 'serv', 'info', 'otro'];
  function lab(list, id) { for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i].l; return ''; }
  function mp(id) { return (LV.MP && LV.MP[id]) || null; }
  function modelName(id) { var m = mp(id); return m ? m.s : ''; }
  function parse(t) { try { return t && LV.intake && LV.intake.parse ? LV.intake.parse(t) : null; } catch (e) { return null; } }
  var MAPM = { saas: 'saas', trade: 'trade', serv: 'serv', shop: 'shop', info: 'info', crea: 'info' };
  function guessModel(idea) { var p = parse(idea); if (!p || p.empty || !p.model || p.model.weak) return ''; return MAPM[p.model.id] || ''; }
  function money(v) { try { return Math.round(v).toLocaleString('es-ES') + ' €'; } catch (e) { return v + ' €'; } }
  function capOf(v) { return v <= 100 ? 'c0' : v <= 500 ? 'c1' : v <= 3000 ? 'c2' : 'c3'; }
  function hoursOf(v) { return v <= 3 ? 3 : v <= 8 ? 6 : v <= 15 ? 12 : v <= 30 ? 22 : 35; }

  /* Perfil actual, leído de donde vive cada dato (también vale para quien rellenó el perfil antiguo). */
  function perfil() {
    var me = {}; try { me = (LV.me && LV.me.get && LV.me.get()) || {}; } catch (e) {}
    var S = st(), ini = getIni(), res = me.res || [];
    var exp = ini.exp || (res.indexOf('nov') >= 0 ? 'nunca' : res.indexOf('exp') >= 0 ? 'antes' : null);
    var mid = S.mdl && S.mdl.id || '', idea = clean(S.compite && S.compite.brief && S.compite.brief.text, 800) || null;
    var mlabel = mid ? (mid === 'otro' && S.mdl.custom ? 'Otro: ' + S.mdl.custom : modelName(mid)) : '';
    return {
      nombre: clean(me.name, 40) || null,
      experiencia: exp ? { id: exp, label: EXPL[exp] || '' } : null,
      modelo: mid ? { id: mid, label: mlabel, fuente: ini.modelo === 'deducido' ? 'deducido' : ini.modelo === 'nose' ? 'nose' : 'elegido' } : null,
      idea: idea,
      ideaNombre: clean(S.idea && S.idea.name, 60) || null,
      publico: clean(S.idea && S.idea.audience, 140) || null,
      horas: me.hours ? { v: Number(me.hours), label: lab(HOURS, me.hours) } : null,
      presupuesto: me.cap ? { id: me.cap, label: lab(CAP, me.cap) } : null,
      objetivo: ini.primero ? { id: ini.primero, label: lab(FIRST, ini.primero) } : null
    };
  }

  /* ---------- Preguntas ---------- */
  var Q = [
    { k: 'name', type: 'text', ph: 'Escribe tu nombre', max: 40, lab: 'Nombre' },
    { k: 'exp', type: 'choice', opts: EXP, lab: 'Experiencia' },
    { k: 'model', type: 'model', lab: 'Tipo de negocio', ph: 'O escríbelo con tus palabras' },
    { k: 'idea', type: 'text', ph: 'Qué ofreces, a quién y, si lo sabes, por cuánto', max: 600, lab: 'Tu idea' },
    { k: 'aud', type: 'text', ph: 'Por ejemplo: dueños de gimnasios pequeños', max: 140, lab: 'A quién' },
    { k: 'hours', type: 'choice', opts: HOURS, lab: 'Tiempo a la semana', ph: 'O escribe cuántas horas' },
    { k: 'cap', type: 'choice', opts: CAP, lab: 'Presupuesto', ph: 'O escribe una cantidad aproximada' },
    { k: 'first', type: 'choice', opts: FIRST, lab: 'Lo primero', ph: 'O cuéntamelo con tus palabras' }
  ];
  var NQ = Q.length;
  var A = {}, pre = {}, step = 0, M = [], mode = 'first', editing = false, fast = still, typing = null, bar = null, busy = false;
  function curOf(k) { return A[k] !== undefined ? A[k] : pre[k]; }

  function ask(i) {
    var q = Q[i], nm = A.name ? A.name : '';
    if (q.k === 'name') return '¿Cómo te llamo?';
    if (q.k === 'exp') return (nm ? nm + ', ¿has' : '¿Has') + ' emprendido alguna vez?';
    if (q.k === 'model') return '¿Qué tipo de negocio tienes en mente?';
    if (q.k === 'idea') return 'Cuéntame tu idea en una frase: qué ofreces, a quién y, si lo sabes, cuánto cobrarías.';
    if (q.k === 'aud') { var p = A.idea ? parse(A.idea) : null; return (p && p.audience ? 'En tu idea hablas de «' + p.audience + '». ' : '') + '¿A quién se la quieres ofrecer?'; }
    if (q.k === 'hours') return '¿Cuánto tiempo puedes dedicarle a la semana?';
    if (q.k === 'cap') { var b = ideaBudget(); return (b ? 'En tu idea mencionas ' + money(b) + '. ' : '') + '¿Con qué presupuesto de partida cuentas?'; }
    if (q.k === 'first') return '¿Qué quieres conseguir primero?';
    return '';
  }
  function ideaBudget() { var p = A.idea ? parse(A.idea) : null; return p && p.budget && p.budget.src === 'texto' && p.budget.v > 0 ? p.budget.v : 0; }
  function shown(k, v) {
    if (v === null) return 'Prefiero no decirlo';
    if (k === 'exp') return lab(EXP, v); if (k === 'hours') return lab(HOURS, v); if (k === 'cap') return lab(CAP, v); if (k === 'first') return lab(FIRST, v);
    if (k === 'model') return v === 'nose' ? 'Aún no lo sé' : v === 'otro' ? (A.modelTxt ? A.modelTxt : 'Otro') : modelName(v);
    return String(v || '');
  }
  function reaction(k, v) {
    if (k === 'name') return v ? '¡Encantado, ' + v + '!' : 'Sin problema, no hace falta.';
    if (v === null) return k === 'idea' ? 'Vale. Podrás escribirla después en «Tu proyecto».' : k === 'cap' ? 'Vale, lo dejo fuera.' : 'De acuerdo, no hace falta.';
    if (k === 'exp') return { nunca: 'Perfecto: empezamos desde la base e iremos paso a paso.', dejado: 'Bien. Esta vez comprobaremos la demanda antes de invertir.', pequeno: 'Genial: partimos de lo que ya sabes hacer.', varios: 'Estupendo, entonces iré al grano.' }[v] || 'Anotado.';
    if (k === 'model') return v === 'nose' ? 'No pasa nada: lo deduciré de tu idea.' : v === 'otro' ? 'Anotado' + (A.modelTxt ? ': «' + A.modelTxt + '»' : '') + '. Lo dejo como «Otro».' : 'Anotado: ' + modelName(v) + '.';
    if (k === 'idea') {
      var p = parse(v), out = 'Entendido.';
      if (A.model === 'nose') { var g = guessModel(v); if (g) out += ' Por cómo la cuentas, encaja con ' + modelName(g) + '.'; }
      if (p && p.price && p.price.v) out += ' Veo un precio de ' + money(p.price.v) + (p.price.per ? ' ' + ({ hora: 'la hora', mes: 'al mes', 'año': 'al año', unidad: 'la unidad' }[p.price.per] || p.price.per) : '') + '.';
      return out;
    }
    if (k === 'aud') return 'Bien: pensaré en ' + v + ' en cada paso.';
    if (k === 'hours') return v <= 3 ? 'Con poco tiempo iremos a lo esencial.' : v <= 6 ? 'Bien, da para avanzar cada semana.' : 'Con ese tiempo podemos avanzar rápido.';
    if (k === 'cap') return v === 'c0' ? 'Entonces validaremos sin gastar.' : 'Anotado. Para validar no hace falta gastarlo todo.';
    if (k === 'first') return { demanda: 'Genial, entonces vamos a mirar si hay demanda.', clientes: 'Vamos a por tus primeros clientes.', competencia: 'Empezaremos mirando a tu competencia.', nose: 'Sin problema: te propondré por dónde empezar.' }[v] || 'Anotado.';
    return 'Anotado.';
  }
  /* Respuestas escritas a una pregunta de opciones: reglas locales. Si no lo entiende, no lo supone. */
  function understand(k, t) {
    var n = norm(t), m;
    if (/^(saltar|paso|prefiero no decir(lo)?|no quiero decir(lo)?)\b/.test(n)) return { v: null };
    if (k === 'exp') { if (/nunca|primera vez|no he (emprendido|montado)|ninguna/.test(n)) return { v: 'nunca' }; if (/varios|varias|muchos|bastantes/.test(n)) return { v: 'varios' }; if (/dej|intente|cerr|fracas|no (me )?salio/.test(n)) return { v: 'dejado' }; if (/tengo (un|una|mi)|negocio|autonom|empresa|ya (vendo|facturo)/.test(n)) return { v: 'pequeno' }; return null; }
    if (k === 'model') {
      if (/no (lo )?se|ni idea|todavia no|aun no/.test(n)) return { v: 'nose' };
      if (/trading|invers|finanz|cripto|bolsa/.test(n)) return { v: 'trade' };
      if (/\bsaas\b|software|\bapps?\b|aplicaci|plataforma|programa/.test(n)) return { v: 'saas' };
      if (/curso|infoproducto|ebook|newsletter|comunidad de pago|creador|contenido|formacion/.test(n)) return { v: 'info' };
      if (/tienda|e-?commerce|producto fisico|ropa|dropshipping/.test(n)) return { v: 'shop' };
      if (/servicio|freelance|consultor|asesor|agencia|clases|coach/.test(n)) return { v: 'serv' };
      return { v: 'otro', txt: clean(t, 60) };
    }
    if (k === 'hours') { if (/poco|nada|casi nada/.test(n)) return { v: 3 }; if (/todo el dia|completa|full/.test(n)) return { v: 35 }; m = n.match(/(\d+(?:[.,]\d+)?)/); if (m) return { v: hoursOf(parseFloat(m[1].replace(',', '.'))) }; return null; }
    if (k === 'cap') { if (/nada|cero|sin (dinero|presupuesto)|ningun/.test(n)) return { v: 'c0' }; m = n.match(/(\d+(?:[.,]\d+)*)\s*(k|mil)?/); if (m) { var v = parseFloat(m[1].replace(/\.(?=\d{3})/g, '').replace(',', '.')); if (m[2]) v *= 1000; return { v: capOf(v) }; } return null; }
    if (k === 'first') { if (/no (lo )?se|ni idea/.test(n)) return { v: 'nose' }; if (/compet/.test(n)) return { v: 'competencia' }; if (/client|vend|venta/.test(n)) return { v: 'clientes' }; if (/demanda|interes|validar|comprobar|si funciona/.test(n)) return { v: 'demanda' }; return null; }
    return null;
  }

  /* ---------- Pantalla ---------- */
  var root = null, inn = null;
  function progHtml() {
    var pts = [], w = 168, i; for (i = 0; i < NQ + 1; i++) pts.push([8 + i * (w - 16) / NQ, i % 2 ? 9 : 19]);
    var line = pts.map(function (p, j) { return (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1]; }).join(' ');
    var dots = pts.map(function (p, j) { var c = j < step ? 'ok' : j === step ? 'now' : ''; return '<circle class="' + c + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1] + '" r="' + (j === step ? 3.6 : 2.6) + '"/>' + (j === step && !still ? '<circle class="ring" cx="' + p[0].toFixed(1) + '" cy="' + p[1] + '" r="7"/>' : ''); }).join('');
    var done = Math.min(step, NQ);
    var lit = pts.slice(0, done + 1).map(function (p, j) { return (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1]; }).join(' ');
    return '<svg class="v3h-prog" viewBox="0 0 ' + w + ' 28" aria-hidden="true" focusable="false"><path class="base" d="' + line + '"/><path class="lit" d="' + lit + '"/>' + dots + '</svg><span class="v3h-pn" aria-hidden="true">' + (step < NQ ? (step + 1) + '/' + NQ : '✓') + '</span>';
  }
  function frame() {
    var html = '<header class="v3u-top"><span class="v3u-brand"><i class="v3u-led" aria-hidden="true"></i>ASTRO<small>enlace local</small></span><span class="v3h-pw">' + progHtml() + '</span>' +
      '<button type="button" class="v3u-skip" data-h="skip">' + (mode === 'first' ? 'Saltar e ir al Centro' : 'Cerrar') + '</button></header>' +
      '<h2 class="v3-sr" id="v3h-title">Conversación con Astro</h2>' +
      '<div class="v3h-stage"><div class="v3h-slot" data-astro></div></div>' +
      '<div class="v3h-log" aria-hidden="false"></div>' +
      '<div class="v3-sr" aria-live="polite" aria-atomic="true" id="v3h-live"></div>' +
      '<div class="v3h-dock"><div class="v3h-opts" role="group" aria-label="Respuestas rápidas"></div><div class="v3h-bar"></div>' +
      '<div class="v3h-nav"><button type="button" class="v3h-nb" data-h="back">‹ Volver</button><button type="button" class="v3h-nb" data-h="pass">Prefiero no decirlo / Saltar</button><button type="button" class="v3h-nb v3h-fast" data-h="fast" hidden>Saltar animación</button></div></div>';
    inn = LV.v3uni.scene(html, 'v3h');
    root = LV.v3uni.root(); root.setAttribute('aria-labelledby', 'v3h-title');
    bar = LV.v3chat.create({ host: inn.querySelector('.v3h-bar'), label: 'Tu respuesta para Astro', placeholder: 'Escribe tu respuesta…', onSend: onText, maxLen: 600 });
    inn.addEventListener('click', onClick);
  }
  function setProg() { var w = inn && inn.querySelector('.v3h-pw'); if (w) w.innerHTML = progHtml(); var pn = 'Pregunta ' + Math.min(step + 1, NQ) + ' de ' + NQ; if (w) w.setAttribute('title', pn); }
  function renderLog() {
    var lg = inn.querySelector('.v3h-log');
    lg.innerHTML = M.map(function (m, i) { return msgHtml(m, i); }).join('');
    lg.scrollTop = lg.scrollHeight;
  }
  function msgHtml(m) {
    if (m.w === 'u') return '<div class="v3h-m u"><p>' + esc(m.t) + '</p></div>';
    if (m.w === 'sum') return sumHtml();
    return '<div class="v3h-m a"><span class="v3h-ava" aria-hidden="true"><svg viewBox="8 6 104 104"><use href="#ax-mini" width="120" height="120"></use></svg></span><p>' + esc(m.t) + '</p></div>';
  }
  function sumRows() {
    return Q.map(function (q) {
      var v = A[q.k], txt;
      if ((v === null || v === undefined) && pre[q.k] != null && /^(idea|aud|model)$/.test(q.k)) return { k: q.k, l: q.lab, t: shown(q.k, pre[q.k]) + ' (sin cambios)', none: false };
      if (q.k === 'model' && v === 'nose') { var g = A.idea ? guessModel(A.idea) : ''; txt = g ? modelName(g) + ' (lo deduzco de tu idea)' : 'Aún no lo sé (lo dejo como «Otro»)'; }
      else if (v === undefined || v === null || v === '') txt = 'No me lo has dicho';
      else txt = shown(q.k, v);
      if (q.k === 'idea' && v) { var p = parse(v), nm = p && p.name && p.name.v; if (nm) txt += ' · La llamaré «' + nm + '»'; }
      return { k: q.k, l: q.lab, t: txt, none: v === undefined || v === null || v === '' };
    });
  }
  function sumHtml() {
    return '<div class="v3h-sum" role="group" aria-labelledby="v3h-sumt"><b class="v3h-sum-t" id="v3h-sumt">Esto es lo que he entendido</b><ul>' +
      sumRows().map(function (r) { return '<li><button type="button" data-edit="' + r.k + '" aria-label="Cambiar ' + esc(r.l.toLowerCase()) + ': ' + esc(r.t) + '"><small>' + esc(r.l) + '</small><span class="' + (r.none ? 'none' : '') + '">' + esc(r.t) + '</span><i aria-hidden="true">Cambiar</i></button></li>'; }).join('') +
      '</ul></div>';
  }
  /* Astro escribe: efecto de escritura corto (sin él con «reducir movimiento» o tras «Saltar animación»). */
  function say(text, cb) {
    var lg = inn.querySelector('.v3h-log'), m = { w: 'a', t: text }; M.push(m);
    var div = document.createElement('div'); div.innerHTML = msgHtml(m); var node = div.firstChild; lg.appendChild(node);
    var p = node.querySelector('p'), live = inn.querySelector('#v3h-live');
    live.textContent = ''; setTimeout(function () { if (live.isConnected) live.textContent = text; }, 30);
    p.setAttribute('aria-hidden', 'true');
    LV.v3uni.talk(true);
    if (fast) { p.textContent = text; lg.scrollTop = lg.scrollHeight; setTimeout(function () { LV.v3uni.talk(false); cb && cb(); }, still ? 0 : 260); return; }
    var i = 0, per = Math.max(12, Math.min(26, 1100 / Math.max(1, text.length))), fb = inn.querySelector('.v3h-fast');
    fb.hidden = false; p.textContent = ''; p.classList.add('typing');
    function finish() { clearInterval(typing.id); typing = null; p.textContent = text; p.classList.remove('typing'); fb.hidden = true; lg.scrollTop = lg.scrollHeight; LV.v3uni.talk(false); cb && cb(); }
    typing = { id: setInterval(function () { i += 2; p.textContent = text.slice(0, i); lg.scrollTop = lg.scrollHeight; if (i >= text.length) finish(); }, per), end: finish };
  }
  function userSays(text) {
    var lg = inn.querySelector('.v3h-log'), m = { w: 'u', t: text, s: step }; M.push(m);
    var div = document.createElement('div'); div.innerHTML = msgHtml(m); var node = div.firstChild; lg.appendChild(node); lg.scrollTop = lg.scrollHeight;
    LV.v3uni.react(node.querySelector('p'));
    return node;
  }
  function chip(v, label, sub, extra) {
    var pressed = extra && extra.on;
    return '<button type="button" class="v3h-chip' + (extra && extra.cls ? ' ' + extra.cls : '') + '" data-v="' + esc(v) + '"' + (pressed ? ' aria-pressed="true"' : '') + '>' + (extra && extra.ic ? extra.ic : '') + '<span><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>';
  }
  function icon(id) { try { return LV.ic ? LV.ic(id, 'sm') : ''; } catch (e) { return ''; } }
  function examples() { try { var mid = A.model && A.model !== 'nose' ? A.model : (st().mdl && st().mdl.id) || 'otro'; return (LV.v3ux && LV.v3ux.examples) ? LV.v3ux.examples(mid) : []; } catch (e) { return []; } }
  function options() {
    var box = inn.querySelector('.v3h-opts'), h = '', q = Q[step], cur = q ? curOf(q.k) : undefined;
    if (step >= NQ) { box.innerHTML = '<button type="button" class="v3h-chip go" data-h="go"><span><b>¡Vamos!</b><small>Preparo tu Centro de control</small></span></button>'; box.className = 'v3h-opts one'; bar.el.hidden = true; navState(); pin(); return; }
    bar.el.hidden = false; box.className = 'v3h-opts';
    if (q.type === 'choice') { h = q.opts.map(function (o) { var hint = q.k === 'cap' && ideaBudget() && capOf(ideaBudget()) === o.id ? 'Lo mencionas en tu idea' : ''; return chip(o.id, o.l, hint, { on: String(cur) === String(o.id) }); }).join(''); if (q.k === 'first') h += '<button type="button" class="v3h-chip ghost" data-h="write"><span><b>Escribir yo mismo</b></span></button>'; }
    else if (q.type === 'model') { box.className = 'v3h-opts grid'; h = MODS.map(function (id) { var m = mp(id); return m ? chip(id, m.s, m.eg, { on: cur === id, ic: icon(m.ic), cls: 'm' }) : ''; }).join('') + chip('nose', 'Aún no lo sé', 'Lo deduzco de tu idea', { on: cur === 'nose', cls: 'm' }) + '<button type="button" class="v3h-chip ghost m" data-h="write"><span><b>Escribir yo mismo</b><small>Con tus palabras</small></span></button>'; }
    else if (q.k === 'idea') { box.className = 'v3h-opts ex'; h = examples().slice(0, 3).map(function (e, i) { return '<button type="button" class="v3h-chip ex" data-ex="' + i + '"><span><small>Ejemplo ' + (i + 1) + '</small><b>' + esc(e) + '</b></span></button>'; }).join(''); }
    else if (q.k === 'aud') { var p = A.idea ? parse(A.idea) : null; if (p && p.audience) h = chip(p.audience, p.audience.charAt(0).toUpperCase() + p.audience.slice(1), 'Lo dices en tu idea'); }
    box.innerHTML = h;
    bar.placeholder(q.ph || 'Escribe tu respuesta…'); bar.label(ask(step));
    if (q.type === 'text') bar.value(typeof cur === 'string' ? cur : ''); else bar.clear();
    navState(); pin();
  }
  function pin() {   // lo último que dice Astro siempre a la vista (en el resumen, desde el título de la tarjeta)
    var lg = inn && inn.querySelector('.v3h-log'); if (!lg) return;
    var sm = step >= NQ && lg.querySelector('.v3h-sum');
    lg.scrollTop = sm ? Math.max(0, sm.offsetTop - lg.offsetTop - 64) : lg.scrollHeight;
  }
  function navState() {
    var b = inn.querySelector('[data-h="back"]'), p = inn.querySelector('[data-h="pass"]');
    b.hidden = step === 0 && !editing; p.hidden = step >= NQ;
  }
  function focusNow() {
    var q = Q[step]; if (busy) return;
    var fine = false; try { fine = matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
    if (step >= NQ) { LV.v3uni.refocus('[data-h="go"]'); return; }
    if (q.type === 'text' && fine) { bar.focus(); return; }
    var c = inn.querySelector('.v3h-opts [aria-pressed="true"]') || inn.querySelector('.v3h-opts button'); if (c && q.type !== 'text') { try { c.focus({ preventScroll: true }); } catch (e) {} return; }
    if (fine) bar.focus(); else { var lg = inn.querySelector('.v3h-log'); lg.setAttribute('tabindex', '-1'); try { lg.focus({ preventScroll: true }); } catch (e) {} }
  }
  function askNow(prefix) {
    setProg(); busy = true; inn.querySelector('.v3h-opts').innerHTML = '';
    var text = step >= NQ ? 'Esto es lo que he entendido. Si algo no está bien, tócalo para cambiarlo. ¿Vamos?' : ask(step);
    function go() { say(text, function () { if (step >= NQ) { M.push({ w: 'sum' }); var lg = inn.querySelector('.v3h-log'), d = document.createElement('div'); d.innerHTML = sumHtml(); lg.appendChild(d.firstChild); lg.scrollTop = lg.scrollHeight; } busy = false; options(); focusNow(); }); }
    if (prefix) say(prefix, go); else go();
  }
  function saveDraft() { var ini = getIni(); if (ini.estado !== 'borrador') ini.antes = ini.estado || ''; ini.v = 1; ini.estado = 'borrador'; ini.paso = step; ini.r = A; ini.pre = pre; ini.modo = mode; ini.fecha = ini.fecha || new Date().toISOString(); setIni(ini); }
  function answer(v, txt) {
    if (typing) typing.end();
    if (busy) return; var q = Q[step]; if (!q) return;
    if (q.k === 'model') A.modelTxt = v === 'otro' ? (txt || '') : '';
    A[q.k] = v;
    userSays(v === null ? 'Prefiero no decirlo' : shown(q.k, v));
    var re = reaction(q.k, v);
    if (editing) { editing = false; step = NQ; } else step++;
    saveDraft(); busy = true; inn.querySelector('.v3h-opts').innerHTML = '';
    M = M.filter(function (m) { return m.w !== 'sum'; });
    setTimeout(function () { askNow(re); }, fast ? 60 : 380);
  }
  function onText(t) {
    if (busy) return false; var q = Q[step]; if (!q) return false;
    if (q.type === 'text') {
      var n = norm(t); if (/^(saltar|prefiero no decir(lo)?)$/.test(n)) { answer(null); return; }
      var v = clean(t, q.max);
      if (q.k === 'idea' && v.length < 8) { busy = true; say('Cuéntamela con un poco más de detalle: qué ofreces y a quién.', function () { busy = false; bar.focus(); }); return false; }
      answer(v); return;
    }
    var u = understand(q.k, t);
    if (!u) { userSays(clean(t, 120)); busy = true; say('No estoy seguro de haberte entendido. Elige la opción que más se parezca, o «Prefiero no decirlo».', function () { busy = false; focusNow(); }); return; }
    answer(u.v, u.txt);
  }
  function back() {
    if (busy && !typing) return; if (typing) typing.end();
    if (editing) { editing = false; step = NQ; }
    else if (step > 0) step--;
    else return;
    // quita de la conversación lo que venía después de esa pregunta
    var cut = -1; for (var i = 0; i < M.length; i++) if (M[i].w === 'u' && M[i].s >= step) { cut = i; break; }
    if (cut >= 0) { M = M.slice(0, cut); while (M.length && M[M.length - 1].w === 'a') M.pop(); }
    M = M.filter(function (m) { return m.w !== 'sum'; });
    renderLog(); saveDraft(); askNow();
  }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !inn.contains(b)) return;
    var h = b.getAttribute('data-h');
    if (h === 'skip') { skip(); return; }
    if (h === 'fast') { fast = true; if (typing) typing.end(); return; }
    if (h === 'back') { back(); return; }
    if (h === 'pass') { answer(null); return; }
    if (h === 'go') { confirm(); return; }
    if (h === 'write') { bar.focus(); return; }
    if (b.hasAttribute('data-edit')) { if (busy) return; var k = b.getAttribute('data-edit'); for (var i = 0; i < NQ; i++) if (Q[i].k === k) { editing = true; step = i; M = M.filter(function (m) { return m.w !== 'sum'; }); renderLog(); askNow(); break; } return; }
    if (b.hasAttribute('data-ex')) { var ex = examples()[+b.getAttribute('data-ex')]; if (ex) { bar.value(ex); bar.focus(); } return; }
    if (b.hasAttribute('data-v')) { var q = Q[step]; if (!q) return; var v = b.getAttribute('data-v'); if (q.k === 'hours') v = Number(v); if (q.k === 'aud') { answer(clean(v, 140)); return; } answer(v); }
  }

  /* ---------- Guardar en los campos de siempre ---------- */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function applyModel(id, custom) {
    var M0 = LV.model; if (!M0 || !id) return Promise.resolve();
    var S = st(), curId = S.mdl && S.mdl.id || '';
    if (curId === id && (id !== 'otro' || (S.mdl.custom || '') === (custom || ''))) return Promise.resolve();
    var gate = document.getElementById('mdl'); if (!gate) return Promise.resolve();
    if (!(M0.gateOpen && M0.gateOpen())) { try { M0.open(); } catch (e) {} }
    return wait(80).then(function () {
      var card = gate.querySelector('.mc[data-m="' + id + '"]'); if (!card) return;
      card.click();
      if (id === 'otro') {
        var c = gate.querySelector('#mdl-custom'); if (c) { c.value = custom || ''; c.dispatchEvent(new Event('input', { bubbles: true })); }
        var b = gate.querySelector('#mdl-base'); if (b) { b.value = 'auto'; b.dispatchEvent(new Event('change', { bubbles: true })); }
      }
      try { LV.ACT['model-go'] && LV.ACT['model-go'](); } catch (e) {}
      return wait(still ? 60 : 650);
    });
  }
  function applyAll() {
    var me = {}; try { me = LV.me.get() || {}; } catch (e) {}
    var patch = {};
    // «Prefiero no decirlo» borra ese dato del perfil; la idea, el público y el modelo no se borran nunca desde aquí
    if (A.name) patch.name = A.name; else if (A.name === null) patch.name = '';
    var keep = (me.res || []).filter(function (r) { return r !== 'nov' && r !== 'exp'; });
    if (A.exp) patch.res = (A.exp === 'nunca' ? ['nov'] : ['exp']).concat(keep); else if (A.exp === null) patch.res = keep;
    if (A.hours) patch.hours = A.hours; else if (A.hours === null) patch.hours = 0;
    if (A.cap) patch.cap = A.cap; else if (A.cap === null) patch.cap = '';
    if (A.first === 'demanda' && !me.goal) patch.goal = 'validar';
    try { LV.me.set(patch); LV.me.set({ done: true, skip: false }); } catch (e) {}
    try { LV.rt && LV.rt.ensure && LV.rt.ensure(true); } catch (e) {}
    var S = st();
    try {
      if (A.idea) {
        var prev = S.compite && S.compite.brief && S.compite.brief.text || '';
        S.compite = S.compite || {}; S.compite.brief = S.compite.brief || {}; S.compite.brief.text = A.idea;
        S.idea = S.idea || {}; S.idea.pitch = (A.idea.split(/(?<=[.!?])\s+/)[0] || A.idea).slice(0, 200);
        if (clean(prev) !== clean(A.idea) || !S.idea.name) { var p = parse(A.idea); if (p && p.name && p.name.v) S.idea.name = clean(p.name.v, 60); }
      }
      if (A.aud) { S.idea = S.idea || {}; S.idea.audience = A.aud; }
      LV.save && LV.save();
    } catch (e) {}
    var mid = A.model, custom = '';
    if (mid === 'nose') mid = (A.idea && guessModel(A.idea)) || 'otro';
    if (mid === 'otro') custom = A.model === 'otro' ? (A.modelTxt || '') : '';
    var source = A.model === 'nose' ? (mid !== 'otro' ? 'deducido' : 'nose') : A.model ? 'elegido' : null;
    setIni({ v: 1, estado: 'hecho', exp: A.exp || null, primero: A.first || null, modelo: source, fecha: new Date().toISOString() });
    var chain = Promise.resolve();
    if (LV.me && LV.me.active && LV.me.active()) { chain = chain.then(function () { try { LV.me.close(); } catch (e) {} return wait(still ? 40 : 430); }); }
    if (mode === 'first') chain = chain.then(function () { try { LV.agent && LV.agent.onboarded && LV.agent.onboarded('first'); } catch (e) {} });
    if (mid) chain = chain.then(function () { return applyModel(mid, custom); });   // sin respuesta, la ventana de modelos de siempre lo pregunta al cerrar
    return chain.then(function () {
      try { LV.refresh && LV.refresh(); } catch (e) {}
      try { LV.renderChrome && LV.renderChrome(); } catch (e) {}
      try { LV.agent && LV.agent.refreshCtx && LV.agent.refreshCtx(); } catch (e) {}
      try { if (st().view !== 'hub') LV.go('hub'); } catch (e) {}
    });
  }
  function confirm() {
    if (busy) return; busy = true;
    var b = inn.querySelector('[data-h="go"]'); if (b) { b.disabled = true; b.querySelector('b').textContent = 'Preparando…'; }
    LV.v3uni.think(true);
    applyAll().then(function () {
      LV.v3uni.think(false); busy = false; mode = 'redo';
      if (LV.v3profile && LV.v3profile.run) { LV.v3profile.run({ from: 'hello' }); return; }
      leave(true);
    });
  }
  function leave(dissolve) {
    LV.v3uni.close({ dissolve: dissolve }, function () {
      try { var t = document.getElementById('hd-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } } catch (e) {}
    });
  }
  function skip() {
    if (typing) typing.end();
    if (mode === 'first') {
      var ini = getIni(); setIni({ v: 1, estado: 'saltado', paso: step, r: A, fecha: ini.fecha || new Date().toISOString() });
      LV.v3uni.close({}, function () { try { if (LV.me && LV.me.active && LV.me.active() && LV.ACT['pf-skip']) LV.ACT['pf-skip'](); } catch (e) {} });
      return;
    }
    var d = getIni(); if (d.estado === 'borrador') { d.estado = d.antes || 'hecho'; delete d.r; delete d.pre; delete d.paso; delete d.modo; delete d.antes; setIni(d); }
    LV.v3uni.close({}, function () { LV.v3uni.restoreFocus(); });
  }

  /* Abre la conversación. how: 'first' (tras la bienvenida) o 'redo' (desde el menú). */
  function open(how) {
    if (!LV.v3uni || !LV.v3chat) return false;
    mode = how === 'redo' ? 'redo' : 'first';
    var ini = getIni(), resume = ini.estado === 'borrador' && ini.r && typeof ini.paso === 'number' && (mode === 'redo' || ini.modo !== 'redo');
    A = {}; pre = {}; step = 0; M = []; editing = false; fast = still; busy = false;
    if (resume) { A = ini.r || {}; pre = ini.pre || {}; step = Math.max(0, Math.min(NQ, ini.paso)); if (ini.modo === 'redo') mode = 'redo'; }
    else if (mode === 'redo') {
      // se vuelve a preguntar todo, con la respuesta actual marcada
      var P = perfil();
      if (P.nombre) pre.name = P.nombre;
      if (ini.exp) pre.exp = ini.exp; else if (P.experiencia && P.experiencia.id === 'nunca') pre.exp = 'nunca';
      if (P.modelo) { pre.model = ini.modelo === 'nose' || ini.modelo === 'deducido' ? 'nose' : P.modelo.id; }
      if (P.idea) pre.idea = P.idea; if (P.publico) pre.aud = P.publico;
      if (P.horas) pre.hours = P.horas.v; if (P.presupuesto) pre.cap = P.presupuesto.id; if (ini.primero) pre.first = ini.primero;
    }
    LV.v3uni.open('Conversación con Astro');
    frame();
    LV.v3uni.onkey = function (e) { if (e.key === 'Escape' && mode === 'redo') { e.preventDefault(); skip(); } };
    if (resume) {
      // reconstruye lo hablado sin animación
      for (var i = 0; i < step; i++) { M.push({ w: 'a', t: ask(i) }); var v = A[Q[i].k]; M.push({ w: 'u', t: v === null ? 'Prefiero no decirlo' : shown(Q[i].k, v), s: i }); }
      renderLog(); askNow('Seguimos donde lo dejamos.');
    } else {
      askNow(mode === 'first' ? '¡Hola! Soy Astro. Te haré 8 preguntas cortas para preparar tu Centro de control; puedes saltar cualquiera. Tus datos se quedan en este navegador.' : 'Hola de nuevo. Repasemos tus datos: lo que ya tengo aparece marcado. Tus datos se quedan en este navegador.');
    }
    return true;
  }

  function shouldAuto() {
    try {
      if (document.querySelector('#app.solo')) return false;
      if (LV.v3uni && LV.v3uni.isOpen()) return false;
      if (!(LV.me && LV.me.needsFirst && LV.me.needsFirst())) return false;
      if (LV.v3classic && LV.v3classic()) return false;
      var e = getIni().estado; return e !== 'saltado';
    } catch (e) { return false; }
  }
  function boot() {
    wrapReset();
    // datos viejos de esta pantalla sin proyecto detrás (se borró por otra vía): fuera
    try { var ini = getIni(); if (ini.estado === 'hecho' && LV.me && LV.me.needsFirst && LV.me.needsFirst()) wipe(); } catch (e) {}
    if (LV.me && LV.me.splashDone && !LV.me.splashDone.__v3h) {
      var base = LV.me.splashDone;
      LV.me.splashDone = function () { var r = base.apply(this, arguments); try { if (shouldAuto()) setTimeout(function () { if (shouldAuto()) open('first'); }, 0); } catch (e) {} return r; };
      LV.me.splashDone.__v3h = 1;
    }
    // Sin bienvenida (ya terminó o no existe): se abre ahora si toca
    try { var sp = document.getElementById('splash'); if ((!sp || sp.hidden || (LV.splash && LV.splash.state === 'done')) && shouldAuto()) open('first'); } catch (e) {}
    menu();
  }
  /* Entradas del menú de cuenta */
  function closeMenu() { var m = document.getElementById('menu-user'); if (m && !m.hidden) { m.hidden = true; var b = document.getElementById('btn-user'); b && b.setAttribute('aria-expanded', 'false'); } }
  function menu() {
    var me = document.getElementById('menu-me'); if (!me || document.getElementById('menu-v3-hello')) return;
    var a = document.createElement('button'); a.type = 'button'; a.setAttribute('role', 'menuitem'); a.id = 'menu-v3-hello'; a.setAttribute('data-act', 'v3-hello');
    a.innerHTML = '<svg class="i sm" aria-hidden="true"><use href="#i-msg"></use></svg>Hablar con Astro / rehacer mis datos';
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.id = 'menu-v3-perfil'; b.setAttribute('data-act', 'v3-perfil');
    b.innerHTML = '<svg class="i sm" aria-hidden="true"><use href="#i-target"></use></svg>Ver mi perfil';
    me.parentNode.insertBefore(b, me.nextSibling); me.parentNode.insertBefore(a, me.nextSibling);
  }
  if (LV.ACT) {
    LV.ACT['v3-hello'] = function () { closeMenu(); open('redo'); };
    LV.ACT['v3-perfil'] = function () { closeMenu(); if (LV.v3profile && LV.v3profile.show) LV.v3profile.show(); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  /* Vuelve del análisis al resumen, con las respuestas que se acaban de dar */
  function toSummary() {
    if (!LV.v3uni || !LV.v3uni.isOpen()) { open('redo'); return; }
    mode = 'redo'; editing = false; busy = false; fast = true; M = []; step = NQ;
    LV.v3uni.onkey = function (e) { if (e.key === 'Escape') { e.preventDefault(); skip(); } };
    frame();
    for (var i = 0; i < NQ; i++) { M.push({ w: 'a', t: ask(i) }); var v = A[Q[i].k]; M.push({ w: 'u', t: v === null || v === undefined ? 'Prefiero no decirlo' : shown(Q[i].k, v), s: i }); }
    renderLog(); saveDraft(); askNow();
  }
  LV.v3hello = {
    open: open, perfil: perfil, skip: skip, toSummary: toSummary,
    defs: { EXP: EXP, EXPL: EXPL, HOURS: HOURS, CAP: CAP, FIRST: FIRST, lab: lab, modelName: modelName, parse: parse, guessModel: guessModel, money: money, getIni: getIni },
    state: function () { return { step: step, answers: JSON.parse(JSON.stringify(A)), mode: mode, busy: busy, open: !!(LV.v3uni && LV.v3uni.isOpen()) }; }
  };
})();

/* ValidLance v3 · Astro procesa tu perfil (LV.v3profile)
   Tras la conversación, Astro enseña cómo analiza las respuestas: cada dato es una tarjeta que se ilumina y entra
   hacia Astro mientras él cuenta, en primera persona, la regla que está aplicando. El análisis es local y
   determinista (reglas escritas aquí, sin IA externa, sin cifras inventadas): si falta un dato, lo dice y no lo supone.
   Resultado en «lv_v3_perfil_analisis». Punto de enganche para el futuro: LV.v3profile.setProvider(fn). */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3profile) return;
  var KA = 'lv_v3_perfil_analisis', provider = null;
  var still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var NOTE_R = 'Análisis con las reglas de ValidLance, sin IA externa. Tus datos se quedan en este navegador.';
  var NOTE_P = 'Análisis con el proveedor conectado y las reglas de ValidLance. Tus datos se quedan en este navegador.';
  var MODN = { compite: 'Compite', genera: 'Genera', valida: 'Valida', lanza: 'Lanza' }, ORDER = ['compite', 'genera', 'valida', 'lanza'];
  var CARDS = [['nombre', 'Nombre'], ['experiencia', 'Experiencia'], ['modelo', 'Tipo de negocio'], ['idea', 'Idea'], ['publico', 'A quién'], ['horas', 'Tiempo'], ['presupuesto', 'Presupuesto'], ['objetivo', 'Lo primero']];
  var WHAT = { nombre: 'tu nombre', experiencia: 'si has emprendido', modelo: 'el tipo de negocio', idea: 'tu idea', publico: 'a quién va', horas: 'tu tiempo', presupuesto: 'tu presupuesto', objetivo: 'qué quieres conseguir primero' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function md(s) { return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>'); }
  function list(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' ni ' + a[a.length - 1]; }
  function listY(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
  function low(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function checks(t) { try { return LV.v3ux && LV.v3ux.checks ? LV.v3ux.checks(t) : []; } catch (e) { return []; } }
  var CAPP = { c0: 'casi nada', c1: 'hasta 500 €', c2: 'entre 500 y 3.000 €', c3: 'más de 3.000 €' };
  var OBJ = { demanda: 'comprobar si hay demanda', clientes: 'conseguir tus primeros clientes', competencia: 'entender a tu competencia' };

  /* ---------- Reglas: cada paso que cuenta Astro es una regla que se ha ejecutado con estos datos ---------- */
  function analyze(P) {
    var pasos = [], favor = [], frena = [], have = [], miss = [];
    CARDS.forEach(function (c) { (P[c[0]] ? have : miss).push(c[0]); });
    // R1 · lectura
    pasos.push({ r: 'lectura', t: (P.nombre ? 'Hola, ' + P.nombre + '. ' : '') + 'Leo lo que me has contado: ' + have.length + ' de 8 datos.', c: have });
    // R2 · datos que faltan: se dicen, no se suponen
    if (miss.length) pasos.push({ r: 'faltan', t: 'No me has contado ' + list(miss.map(function (k) { return WHAT[k]; })) + '; ' + (miss.length > 1 ? 'los dejo' : 'lo dejo') + ' fuera.', c: miss, falta: true });
    // R3 · experiencia
    var E = P.experiencia && P.experiencia.id;
    var expT = { nunca: 'Veo que nunca has emprendido: te acompaño con pasos pequeños.', dejado: 'Ya lo intentaste una vez: esta vez comprobaremos la demanda antes de invertir.', pequeno: 'Ya tienes un negocio: partimos de lo que ya sabes vender.', varios: 'Has montado varios negocios: voy al grano.', antes: 'Ya has emprendido antes: aprovecho esa experiencia.' }[E];
    if (expT) pasos.push({ r: 'experiencia', t: expT, c: ['experiencia'] });
    // R4 · tipo de negocio e idea (comprobación de qué ofrece, para quién y precio)
    var ck = P.idea ? checks(P.idea) : [], falta = ck.filter(function (c) { return !c[1]; }).map(function (c) { return low(c[0]); }), completa = !!P.idea && ck.length && !falta.length;
    if (P.idea || P.modelo) {
      var t4 = '';
      if (P.modelo && P.idea) t4 = (P.modelo.fuente === 'deducido' ? 'Por cómo cuentas tu idea, encaja con *' + P.modelo.label + '*' : P.modelo.fuente === 'nose' ? 'No tenías claro el tipo de negocio: lo dejo como *' + P.modelo.label + '*' : 'Tu idea es de tipo *' + P.modelo.label + '*') + (completa ? ', y ya dice qué ofreces, a quién y por cuánto.' : falta.length ? '; a tu idea le falta decir ' + listY(falta.map(function (f) { return f === 'qué ofreces' ? 'qué ofreces' : f === 'para quién' ? 'para quién es' : 'el precio'; })) + '.' : '.');
      else if (P.idea) t4 = 'Leo tu idea' + (completa ? ': ya dice qué ofreces, a quién y por cuánto.' : falta.length ? ': le falta decir ' + listY(falta.map(function (f) { return f === 'para quién' ? 'para quién es' : f === 'precio' ? 'el precio' : f; })) + '.' : '.');
      else t4 = 'Has elegido *' + P.modelo.label + '*, pero aún no me has contado tu idea.';
      pasos.push({ r: 'idea', t: t4, c: ['modelo', 'idea'].filter(function (k) { return P[k]; }) });
    }
    // R5 · público
    if (P.publico) pasos.push({ r: 'publico', t: 'Tu público: ' + P.publico + '. Lo tendré presente en cada paso.', c: ['publico'] });
    // R6 · tiempo y presupuesto
    if (P.horas || P.presupuesto) {
      var t6 = 'Cuento con ' + (P.horas ? low(P.horas.label) + ' a la semana' : '') + (P.horas && P.presupuesto ? ' y ' : '') + (P.presupuesto ? CAPP[P.presupuesto.id] + ' de presupuesto' : '') + '.';
      pasos.push({ r: 'recursos', t: t6, c: ['horas', 'presupuesto'].filter(function (k) { return P[k]; }) });
    }
    // R7 · cruce con el objetivo
    var O = P.objetivo && P.objetivo.id, rec = [P.horas ? 'tu tiempo' : '', P.presupuesto ? 'tu presupuesto' : ''].filter(Boolean);
    if (O && O !== 'nose') pasos.push({ r: 'cruce', t: 'Cruzo ' + (rec.length ? listY(rec) : 'lo que sé de ti') + ' con tu objetivo: ' + (OBJ[O] || low(P.objetivo.label)) + '.', c: ['horas', 'presupuesto', 'objetivo'].filter(function (k) { return P[k]; }) });
    else pasos.push({ r: 'cruce', t: 'Sin un objetivo concreto, sigo el orden de la ruta de ValidLance' + (rec.length ? ' y miro ' + listY(rec) : '') + '.', c: ['horas', 'presupuesto', 'objetivo'].filter(function (k) { return P[k]; }) });
    pasos.push({ r: 'fin', t: 'Esto es lo que concluyo.', c: [] });

    // Punto de partida
    var partida = { nunca: 'Principiante: es tu primer proyecto', dejado: 'Con un intento previo', pequeno: 'Con un negocio en marcha', varios: 'Con experiencia: has montado varios negocios', antes: 'Con experiencia previa' }[E] || 'Sin datos de experiencia (no me lo has contado)';
    // A favor (máx. 2), en este orden
    var H = P.horas && P.horas.v, C = P.presupuesto && P.presupuesto.id;
    if (H >= 12) favor.push('Tienes tiempo: ' + low(P.horas.label) + ' a la semana');
    if (E === 'pequeno' || E === 'varios') favor.push('Ya sabes lo que es vender y cobrar');
    if (completa) favor.push('Tu idea ya dice qué ofreces, a quién y por cuánto');
    if (P.publico) favor.push('Sabes a quién te diriges');
    if (C === 'c2' || C === 'c3') favor.push('Margen para probar: ' + P.presupuesto.label + ' de presupuesto');
    if (E === 'dejado' || E === 'antes') favor.push('Ya sabes lo que es poner algo en marcha');
    if (O && O !== 'nose') favor.push('Tienes claro qué conseguir primero');
    if (P.modelo && P.modelo.fuente === 'elegido') favor.push('Tienes claro el tipo de negocio');
    // Lo que frena (máx. 2), en este orden
    if (!P.idea) frena.push('Aún no hay idea escrita');
    else if (!completa && falta.length) frena.push('La idea aún es difusa: falta ' + listY(falta.map(function (f) { return f === 'para quién' ? 'para quién es' : f === 'precio' ? 'el precio' : f; })));
    if (H && H <= 3) frena.push('Poco tiempo: ' + low(P.horas.label) + ' a la semana');
    if (C === 'c0') frena.push('Presupuesto casi nulo: toca validar sin gastar');
    if (!P.modelo || P.modelo.fuente === 'nose') frena.push('Aún no está claro el tipo de negocio');
    if (E === 'nunca') frena.push('Primera vez: hay conceptos nuevos que aprender');
    favor = favor.slice(0, 2); frena = frena.slice(0, 2);

    // Ruta: por qué módulo empezar y un único siguiente paso
    var mod, why, next;
    if (!P.idea) { mod = 'compite'; why = 'Aún no me has contado tu idea: es lo primero que necesitamos.'; next = 'Escribe tu idea en una frase en «Tu proyecto»: qué ofreces, a quién y por cuánto.'; }
    else if (O === 'competencia') { mod = 'compite'; why = 'Quieres entender a tu competencia antes que nada.'; next = 'Abre Compite con tu idea y mira quién más ofrece algo parecido.'; }
    else if (O === 'demanda') { mod = 'valida'; why = 'Quieres comprobar si hay demanda antes de invertir' + (C === 'c0' ? ', y sin gastar.' : '.'); next = (C === 'c0' || (H && H <= 3)) ? 'En Valida, elige a quién quieres captar y pasa una encuesta corta a 10 personas de tu público.' : 'En Valida, elige a quién quieres captar y prepara tu landing para medir cuántas personas se apuntan.'; }
    else if (O === 'clientes') { mod = 'genera'; why = 'Quieres tus primeros clientes: necesitas algo claro que enseñarles.'; next = 'En Genera, crea la página de tu oferta y enséñasela a 5 posibles clientes.'; }
    else if ((E === 'pequeno' || E === 'varios') && completa) { mod = 'valida'; why = 'Tienes experiencia y una idea concreta: toca comprobar la demanda.'; next = 'En Valida, elige a quién quieres captar y pasa una encuesta corta a 10 personas de tu público.'; }
    else if (!completa) { mod = 'compite'; why = 'Tu idea aún es difusa: ver a la competencia te ayudará a concretarla.'; next = 'Abre Compite con tu idea: verás quién más la ofrece y a qué precio.'; }
    else { mod = 'compite'; why = 'Es el primer paso de la ruta de ValidLance: saber contra quién compites.'; next = 'Abre Compite con tu idea y mira quién más ofrece algo parecido.'; }

    // Resumen en 2–3 frases, solo con lo que ha contado
    var ini = { nunca: 'empiezas desde cero', dejado: 'vuelves a intentarlo', pequeno: 'ya tienes un negocio en marcha', varios: 'tienes experiencia montando negocios', antes: 'ya has emprendido antes' }[E] || 'empiezas';
    var s1 = !E && !P.modelo && !P.idea ? (P.nombre ? P.nombre + ', aún' : 'Aún') + ' sé poco de tu proyecto: no me has contado tu experiencia, el tipo de negocio ni tu idea.' : (P.nombre ? P.nombre + ', ' + ini : cap(ini)) + (P.modelo && P.modelo.fuente !== 'nose' ? ' con una idea de ' + P.modelo.label : P.idea ? ' con una idea propia' : '') + '.';
    var s2 = P.horas && P.presupuesto ? 'Cuentas con ' + low(P.horas.label) + ' a la semana y ' + CAPP[C] + ' de presupuesto.' : P.horas ? 'Cuentas con ' + low(P.horas.label) + ' a la semana; tu presupuesto no me lo has contado.' : P.presupuesto ? 'Cuentas con ' + CAPP[C] + ' de presupuesto; tu tiempo no me lo has contado.' : 'No me has contado ni tu tiempo ni tu presupuesto.';
    var s3 = (O && O !== 'nose' ? 'Tu objetivo es ' + (OBJ[O] || low(P.objetivo.label)) + ': ' : '') + 'te propongo empezar por ' + MODN[mod] + '.';
    return { pasos: pasos, resultado: { resumen: s1 + ' ' + s2 + ' ' + cap(s3), partida: partida, favor: favor, frena: frena, ruta: { mod: mod, nombre: MODN[mod], porque: why }, siguiente: next, fuente: 'reglas' } };
  }

  function save(res, pasos) { var o = { v: 1, fecha: new Date().toISOString(), fuente: res.fuente, resumen: res.resumen, partida: res.partida, favor: res.favor, frena: res.frena, ruta: res.ruta, siguiente: res.siguiente, pasos: pasos.map(function (p) { return p.t; }) }; try { localStorage.setItem(KA, JSON.stringify(o)); } catch (e) {} return o; }
  function load() { try { var o = JSON.parse(localStorage.getItem(KA) || 'null'); return o && o.v === 1 ? o : null; } catch (e) { return null; } }
  function sane(x, R) {   // lo que devuelva un proveedor futuro se acepta solo si tiene la forma esperada
    if (!x || typeof x !== 'object' || typeof x.resumen !== 'string') return null;
    var out = JSON.parse(JSON.stringify(R)); out.resumen = x.resumen.slice(0, 600); out.fuente = 'proveedor';
    if (typeof x.partida === 'string') out.partida = x.partida.slice(0, 120);
    if (Array.isArray(x.favor)) out.favor = x.favor.filter(function (s) { return typeof s === 'string'; }).slice(0, 2).map(function (s) { return s.slice(0, 140); });
    if (Array.isArray(x.frena)) out.frena = x.frena.filter(function (s) { return typeof s === 'string'; }).slice(0, 2).map(function (s) { return s.slice(0, 140); });
    if (x.ruta && MODN[x.ruta.mod]) out.ruta = { mod: x.ruta.mod, nombre: MODN[x.ruta.mod], porque: String(x.ruta.porque || '').slice(0, 200) };
    if (typeof x.siguiente === 'string') out.siguiente = x.siguiente.slice(0, 240);
    return out;
  }

  /* ---------- Pantalla ---------- */
  var inn = null, timers = [], beams = [], phase = '', P = null, AN = null, idx = 0, per = 1300, from = '', provOut = null;
  function T(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearAll() { timers.forEach(clearTimeout); timers = []; var C = LV.v3cosmos && LV.v3cosmos.current(); if (C) C.unbeam(); beams = []; }
  function val(k) {
    var v = P[k]; if (!v) return 'Sin dato';
    if (k === 'idea') return v.length > 70 ? v.slice(0, 68) + '…' : v;
    if (k === 'horas') return v.label + ' / semana';
    return v.label || v;
  }
  function cardHtml(c, i) { var miss = !P[c[0]]; return '<div class="v3p-card' + (miss ? ' miss' : '') + '" data-c="' + c[0] + '" style="--i:' + i + '"><small>' + esc(c[1]) + '</small><b>' + esc(val(c[0])) + '</b></div>'; }
  function stageHtml() {
    return '<header class="v3u-top"><span class="v3u-brand"><i class="v3u-led" aria-hidden="true"></i>ASTRO<small>analizando tu perfil</small></span>' +
      '<button type="button" class="v3u-skip" data-p="skip">Saltar</button></header>' +
      '<h2 class="v3-sr" id="v3p-title">Astro procesa tu perfil</h2>' +
      '<div class="v3p-stage"><div class="v3p-cards l">' + CARDS.slice(0, 4).map(cardHtml).join('') + '</div><div class="v3p-core"><div class="v3p-slot" data-astro></div></div><div class="v3p-cards r">' + CARDS.slice(4).map(function (c, i) { return cardHtml(c, i + 4); }).join('') + '</div></div>' +
      '<ol class="v3p-log" aria-live="polite" aria-relevant="additions"></ol>' +
      '<div class="v3p-res" hidden></div>' +
      '<p class="v3p-note">' + esc(provider ? NOTE_P : NOTE_R) + '</p>';
  }
  function resHtml(R, pasos, opts) {
    opts = opts || {};
    var nm = P && P.nombre;
    var route = ORDER.map(function (m) { var on = m === R.ruta.mod; return '<li class="' + (on ? 'on' : '') + '"><i aria-hidden="true"></i><b>' + MODN[m] + '</b>' + (on ? '<small>Empieza aquí</small>' : '') + '</li>'; }).join('');
    function ul(a, none) { return a.length ? '<ul>' + a.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p class="none">' + esc(none) + '</p>'; }
    return '<section class="v3p-card-res" aria-labelledby="v3p-rt">' +
      '<header><small>ASTRO · ANÁLISIS' + (opts.fecha ? ' · ' + esc(opts.fecha) : '') + '</small><h3 id="v3p-rt" tabindex="-1">Tu perfil' + (nm ? ', ' + esc(nm) : '') + '</h3></header>' +
      '<p class="v3p-sum">' + esc(R.resumen) + '</p>' +
      '<div class="v3p-kv"><small>Punto de partida</small><b>' + esc(R.partida) + '</b></div>' +
      '<div class="v3p-two"><div class="pro"><small>Lo que juega a tu favor</small>' + ul(R.favor, 'Con lo que me has contado aún no puedo decirlo.') + '</div><div class="con"><small>Lo que te frena</small>' + ul(R.frena, 'No veo nada que te frene en lo que me has contado.') + '</div></div>' +
      '<div class="v3p-route"><small>Ruta recomendada</small><ol class="v3p-rt" aria-label="Ruta: empieza por ' + esc(R.ruta.nombre) + '">' + route + '</ol><p>' + esc(R.ruta.porque) + '</p></div>' +
      '<div class="v3p-next"><small>Siguiente paso</small><b>' + esc(R.siguiente) + '</b></div>' +
      (pasos && pasos.length ? '<details class="v3p-how"><summary>Cómo lo he deducido</summary><ol>' + pasos.map(function (t) { return '<li>' + md(t) + '</li>'; }).join('') + '</ol></details>' : '') +
      '<div class="v3p-act"><button type="button" class="v3h-chip go" data-p="center"><span><b>Ir a mi Centro de control</b></span></button><button type="button" class="v3h-nb" data-p="change">‹ Cambiar mis respuestas</button></div>' +
      '</section>';
  }
  function cardEl(k) { return inn && inn.querySelector('.v3p-card[data-c="' + k + '"]'); }
  function core() { return inn && inn.querySelector('.v3p-slot'); }
  function doStep() {
    if (phase !== 'anim') return;
    var C = LV.v3cosmos && LV.v3cosmos.current();
    if (C) C.unbeam();
    inn.querySelectorAll('.v3p-card.lit').forEach(function (n) { n.classList.remove('lit'); n.classList.add('read'); });
    if (idx >= AN.pasos.length) { T(function () { finish(); }, still ? 0 : 500); return; }
    var p = AN.pasos[idx], log = inn.querySelector('.v3p-log');
    log.querySelectorAll('li.now').forEach(function (n) { n.classList.remove('now'); });
    var li = document.createElement('li'); li.className = 'now' + (p.falta ? ' falta' : ''); li.innerHTML = md(p.t); log.appendChild(li); log.scrollTop = log.scrollHeight;
    LV.v3uni.talk(true); T(function () { LV.v3uni.talk(false); }, Math.min(per - 200, 900));
    (p.c || []).forEach(function (k, j) {
      var el = cardEl(k); if (!el) return;
      el.classList.remove('read'); el.classList.add('lit');
      if (C) { C.beam(el, core, { hold: true, c: p.falta ? '225,60,110' : '168,85,247', dash: !!p.falta }); if (!p.falta) T(function () { C.stream(el, 10); }, 120 + j * 90); }
    });
    if (C && p.r !== 'faltan') C.pulse();
    idx++;
    T(doStep, per);
  }
  function finish() {
    if (phase === 'done') return;
    clearAll(); phase = 'done';
    LV.v3uni.think(false); LV.v3uni.talk(false);
    var R = AN.resultado;
    if (provOut) { var s = sane(provOut, R); if (s) R = s; }
    var saved = save(R, AN.pasos);
    // en «reducir movimiento» los pasos aparecen de golpe
    var log = inn.querySelector('.v3p-log');
    if (log && log.children.length < AN.pasos.length) log.innerHTML = AN.pasos.map(function (p) { return '<li class="' + (p.falta ? 'falta' : '') + '">' + md(p.t) + '</li>'; }).join('');
    inn.querySelectorAll('.v3p-card').forEach(function (n) { n.classList.remove('lit'); n.classList.add('read'); });
    var box = inn.querySelector('.v3p-res'); box.innerHTML = resHtml(R, saved.pasos); box.hidden = false;
    inn.classList.add('done');
    var note = inn.querySelector('.v3p-note'); if (note) note.textContent = R.fuente === 'proveedor' ? NOTE_P : NOTE_R;
    var sk = inn.querySelector('[data-p="skip"]'); if (sk) sk.hidden = true;
    var C = LV.v3cosmos && LV.v3cosmos.current(); if (C) C.pulse('214,190,255');
    LV.v3uni.react();
    setTimeout(function () { LV.v3uni.refocus('[data-p="center"]'); }, still ? 0 : 120);
  }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !inn || !inn.contains(b)) return;
    var a = b.getAttribute('data-p');
    if (a === 'skip') finish();
    else if (a === 'center') goCenter();
    else if (a === 'change') { clearAll(); phase = ''; if (from === 'hello' && LV.v3hello && LV.v3hello.toSummary) LV.v3hello.toSummary(); else if (LV.v3hello) LV.v3hello.open('redo'); }
  }
  function goCenter() {
    clearAll(); phase = '';
    LV.v3uni.close({ dissolve: true }, function () {
      try { if (LV.state && LV.state.view !== 'hub') LV.go('hub'); } catch (e) {}
      try { var t = document.getElementById('hd-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } } catch (e) {}
    });
  }
  function onKey(e) {
    if (!inn || !inn.isConnected) return;
    if (e.key === 'Escape') { e.preventDefault(); if (phase === 'anim') finish(); else if (from === 'menu') goCenterQuiet(); return; }
    if (e.key === 'Enter' && phase === 'anim') { var tg = e.target; if (tg && tg.closest && tg.closest('button')) return; e.preventDefault(); clearAll(); doStep(); }
  }
  function goCenterQuiet() { clearAll(); phase = ''; LV.v3uni.close({}, function () { LV.v3uni.restoreFocus(); }); }
  function perfil() { return LV.v3hello && LV.v3hello.perfil ? LV.v3hello.perfil() : null; }

  /* Animación completa (tras la conversación). */
  function run(opts) {
    opts = opts || {}; from = opts.from || 'hello';
    if (!LV.v3uni) return;
    P = perfil(); if (!P) return;
    AN = analyze(P); provOut = null; idx = 0; phase = 'anim';
    per = Math.max(1150, Math.min(2300, Math.round(8800 / AN.pasos.length)));
    save(AN.resultado, AN.pasos);   // si se recarga a mitad, el resultado ya está guardado
    LV.v3uni.open('Astro procesa tu perfil');
    inn = LV.v3uni.scene(stageHtml(), 'v3p');
    LV.v3uni.root().setAttribute('aria-labelledby', 'v3p-title');
    inn.addEventListener('click', onClick);
    LV.v3uni.onkey = onKey;
    LV.v3uni.think(true);
    if (provider) {
      AN.pasos.splice(AN.pasos.length - 1, 0, { r: 'proveedor', t: 'Le paso tu perfil al analizador conectado.', c: [] });
      try { Promise.race([Promise.resolve(provider(JSON.parse(JSON.stringify(P)))), new Promise(function (r) { setTimeout(function () { r(null); }, 6000); })]).then(function (x) { provOut = x; if (phase === 'done' && x) { var s = sane(x, AN.resultado); if (s) { save(s, AN.pasos); var box = inn && inn.querySelector('.v3p-res'); if (box) box.innerHTML = resHtml(s, AN.pasos.map(function (p) { return p.t; })); } } }).catch(function () {}); } catch (e) {}
    }
    var ttl = inn.querySelector('#v3p-title'); ttl.setAttribute('tabindex', '-1'); try { ttl.focus({ preventScroll: true }); } catch (e) {}
    if (still) { finish(); return; }
    T(doStep, 700);
  }
  /* «Ver mi perfil»: la tarjeta sin repetir la animación. */
  function show() {
    if (!LV.v3uni) return;
    P = perfil(); if (!P) return;
    var S = load(), pasos;
    if (!S) { var a = analyze(P); S = save(a.resultado, a.pasos); }
    pasos = S.pasos || [];
    from = 'menu'; phase = 'card'; AN = null;
    LV.v3uni.open('Tu perfil');
    inn = LV.v3uni.scene('<header class="v3u-top"><span class="v3u-brand"><i class="v3u-led" aria-hidden="true"></i>ASTRO<small>tu perfil</small></span><button type="button" class="v3u-skip" data-p="close">Cerrar</button></header><h2 class="v3-sr" id="v3p-title">Tu perfil</h2><div class="v3p-stage mini"><div class="v3p-core"><div class="v3p-slot" data-astro></div></div></div><div class="v3p-res"></div><p class="v3p-note">' + esc(S.fuente === 'proveedor' ? NOTE_P : NOTE_R) + '</p>', 'v3p done');
    var f = ''; try { f = new Date(S.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }); } catch (e) {}
    inn.querySelector('.v3p-res').innerHTML = resHtml(S, pasos, { fecha: f });
    LV.v3uni.root().setAttribute('aria-labelledby', 'v3p-title');
    inn.addEventListener('click', function (e) { var b = e.target.closest('[data-p="close"]'); if (b) goCenterQuiet(); else onClick(e); });
    LV.v3uni.onkey = onKey;
    setTimeout(function () { LV.v3uni.refocus('[data-p="center"]'); }, 60);
  }
  LV.v3profile = {
    run: run, show: show, analyze: analyze, load: load,
    /* Futuro: fn(perfil) → Promise<{ resumen, partida, favor[], frena[], ruta:{mod, porque}, siguiente }>. Sin proveedor, reglas. */
    setProvider: function (fn) { provider = typeof fn === 'function' ? fn : null; },
    state: function () { return { phase: phase, step: idx, steps: AN ? AN.pasos.length : 0 }; }
  };
})();
