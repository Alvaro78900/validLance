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
      b.innerHTML = [['tipos', 'Productos de inversión', 'ETF, fondos, renta fija…', '232,199,101'], ['cmp', 'Comparar', 'Dos tipos, cara a cara', '255,128,151']].map(function (x) { return '<button class="v3-mod" type="button" data-v3="open" data-id="' + x[0] + '" style="--mc:' + x[3] + '"><i aria-hidden="true"></i><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join('') +
        '<button class="v3-mod v3-news" type="button" data-v3="say" data-q="Noticias de hoy" style="--mc:160,200,255"><i aria-hidden="true"></i><span><b>Noticias de hoy</b><small>Qué pasa y por qué importa</small></span></button>';
    }
    try { var nb = b.querySelector('.v3-news'), fresh = localStorage.getItem('lv_v3_news_day') !== new Date().toDateString(); if (nb && nb.classList.contains('dot') !== fresh) nb.classList.toggle('dot', fresh); } catch (e) {}
    // Con el chat en un renglón (LV.v3ring), los módulos van siempre alrededor de Orión, nunca en la cabecera del chat.
    var rt = root(), flow = rt.classList.contains('v3one') || (rt.getBoundingClientRect().width < 900 && !rt.classList.contains('og-nomods')), panel = document.getElementById('op-panel'), hd = panel && panel.querySelector('.op-hd');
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
  // También la usa «Mi plan» (LV.v3plan) antes de añadir una línea desde el chat.
  try { if (!LV.v3confirm) LV.v3confirm = function (t, d) { return askConfirm(t, d); }; } catch (e) {}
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
    if (LV.v3astroExtra) { try { var ex = LV.v3astroExtra(text); if (ex) return ex; } catch (er) {} }   // p. ej. la comunidad (Fase 2)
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

/* ValidLance v3 · Orión · Inversión y Trading, con tu plan dentro (LV.v3plan)
   Alrededor de Orión hay dos planetas, Inversión y Trading. Cada uno abre sus subapartados en tarjetas,
   en tres pasos: Entiende (sectores para aprender), Monta tu plan (apartados que escribe la persona)
   y Sigue y revisa.
   Un espacio de trabajo dentro de la galaxia de Orión donde la persona organiza ella misma su plan
   de inversión y, si lo elige, su plan de trading. Orión explica cada apartado, avisa de qué debe
   informarse y revisa que el plan esté completo y sea coherente; nunca rellena importes, porcentajes
   ni elecciones. Sustituye al antiguo «Plan a medida» (retirado en la fusión): las peticiones de
   «plan a medida» o «plan perfecto» se redirigen aquí.
   - Guarda solo en «lv_v3_orion_plan» (autoguardado). No toca lv_orion_edu_v1 ni lv_v3_orion_ruta.
   - Los textos de Orión pasan por el filtro de salida de orion-edu.js; el chat, por su filtro de entrada.
   - Sin red, sin IA, sin librerías. Las fuentes llevan enlace y fecha de revisión. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3plan) return;
  var KEY = 'lv_v3_orion_plan';
  var REDUCED = false; try { REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var REVISADO = 'diciembre de 2026';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function txt(v) { return String(v == null ? '' : v).trim(); }
  function num(s) {
    s = String(s == null ? '' : s).replace(/[€%\s]/g, '').replace(/^\+/, '');
    if (!s) return NaN;
    if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = parseFloat(s); return isFinite(n) ? n : NaN;
  }
  function fmt(n, d) { return (Math.round(n * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d)).toLocaleString('es-ES', { maximumFractionDigits: d == null ? 2 : d }); }
  function eur(n) { return fmt(n, 2) + ' €'; }
  function edu() { return LV.orionEdu || null; }
  function PIE() { var E = edu(); return (E && E.PIE) || 'Orión enseña, no aconseja. Contenido educativo: no es asesoramiento financiero ni una recomendación de inversión.'; }
  // Texto de Orión → filtro de salida de orion-edu.js (plantilla fija: si una línea no pasa, se quita).
  var blocked = [];
  function oe(t) {
    var E = edu(); if (!E || !E.salida) return t;
    try { var r = E.salida(t, { plantilla: true, sinRiesgo: true, max: 7e3 }); if (r.blocked || r.text !== t) blocked.push(t.slice(0, 80)); return r.text; } catch (e) { return t; }
  }
  // Markdown mínimo: **negrita** y saltos de línea.
  function md(t) { return esc(oe(t)).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function menor() { try { return !!(edu() && edu().menor && edu().menor()); } catch (e) { return false; } }

  /* ---------------- Fuentes (comprobadas en diciembre de 2026) ---------------- */
  var FPT = 'Finanzas para todos (CNMV y Banco de España)';
  var F = {
    cnmvRF: ['CNMV', 'Guía «Los productos de renta fija»', 'https://www.cnmv.es/DocPortal/Publicaciones/Guias/guia_rentafija.pdf'],
    cnmvChir: ['CNMV', 'Decálogo del inversor: evitar chiringuitos', 'https://www.cnmv.es/DOCPortal/Inversor/Decalogo/C5_EvitarChiringuitos.pdf'],
    cnmvOrd: ['CNMV', 'Guía «Las órdenes de valores»', 'https://www.cnmv.es/docportal/publicaciones/guias/g05_ordenes_de_valores.pdf'],
    cnmvBolsa: ['CNMV', 'Guía «Cómo invertir en bolsa»', 'https://www.cnmv.es/DocPortal/Publicaciones/Guias/ComoInvertirEnBolsa.pdf'],
    cnmv2019: ['CNMV', 'Resolución de 27 de junio de 2019 sobre CFD (BOE de 29/06/2019)', 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2019-9737'],
    cnmv2023: ['CNMV', 'Resolución de 11 de julio de 2023 sobre CFD y productos apalancados (BOE de 14/07/2023)', 'https://www.boe.es/boe/dias/2023/07/14/pdfs/BOE-A-2023-16394.pdf'],
    cnmvFaq: ['CNMV', 'Preguntas y respuestas sobre la Resolución de CFD de 2023', 'https://www.cnmv.es/docportal/Legislacion/FAQ/FAQ_CFD.pdf'],
    esma2018: ['ESMA', 'Nota de prensa de marzo de 2018 sobre CFD y opciones binarias', 'https://www.esma.europa.eu/press-news/esma-news/esma-agrees-prohibit-binary-options-and-restrict-cfds-protect-retail-investors'],
    fpt3: [FPT, '«Los 3 pasos para tomar decisiones de inversión»', 'https://www.finanzasparatodos.es/los-3-pasos-para-tomar-decisiones-de-inversi-n'],
    fptHz: [FPT, '«¿De cuánto tiempo dispongo?»', 'https://www.finanzasparatodos.es/es/consejos/paso1/horizonte.html'],
    fptEm: [FPT, '«Cuánto debe tener tu fondo de emergencia»', 'https://www.finanzasparatodos.es/cuanto-debe-tener-tu-fondo-de-emergencia'],
    fptDeu: [FPT, '«¿Cómo gestionar mis deudas?»', 'https://www.finanzasparatodos.es/c-mo-gestionar-mis-deudas'],
    fptPoco: [FPT, '«Cómo empezar a invertir con poco dinero»', 'https://www.finanzasparatodos.es/como-empezar-a-invertir-con-poco-dinero'],
    fptFon: [FPT, '«Tipos de fondos de inversión»', 'https://www.finanzasparatodos.es/es/productosyservicios/productosinversioncolectiva/tiposfondos.html'],
    fptEtf: [FPT, '«¿Qué son los ETF y cómo funcionan?»', 'https://www.finanzasparatodos.es/que-son-los-etf-y-como-funcionan'],
    aeat: ['Agencia Tributaria', 'Manual práctico de Renta 2025: ganancias y pérdidas en la base del ahorro', 'https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c11-ganancias-perdidas-patrimoniales/declaracion-tributacion-ganancias-perdidas-patrimoniales/ganancias-perdidas-patrimoniales-que-integran-imponible.html'],
    sec: ['SEC de Estados Unidos (investor.gov)', 'Glosario del inversor', 'https://www.investor.gov/introduction-investing/investing-basics/glossary'],
    finraDca: ['FINRA de Estados Unidos', '«The Benefits and Limitations of Dollar-Cost Averaging»', 'https://www.finra.org/investors/insights/three-things-know-about-dollar-cost-averaging'],
    finraAcc: ['FINRA de Estados Unidos', '«Stocks»', 'https://www.finra.org/investors/investing/investment-products/stocks']
  };
  function fuentes(ids) {
    ids = (ids || []).filter(function (id) { return F[id]; }); if (!ids.length) return '';
    return '<p class="v3mp-src"><span>Fuente' + (ids.length > 1 ? 's' : '') + ':</span> ' + ids.map(function (id) { var f = F[id]; return '<a href="' + esc(f[2]) + '" target="_blank" rel="noopener noreferrer">' + esc(f[0] + ' · ' + f[1]) + '</a>'; }).join(' · ') + ' <small>(revisadas en ' + REVISADO + ')</small></p>';
  }
  function fuentesTxt(ids) { return (ids || []).filter(function (id) { return F[id]; }).map(function (id) { return F[id][0] + ', ' + F[id][1]; }).join('; '); }

  /* ---------------- Contenido de los apartados ---------------- */
  var PASOS = [
    { id: 'producto', t: 'Entender bien el producto antes de invertir', d: 'La CNMV recuerda que no es aconsejable invertir en productos que no se comprenden. Y los gastos y comisiones siempre restan rentabilidad.', f: ['cnmvRF', 'fpt3'], sec: 'plan' },
    { id: 'deudas', t: 'Revisar mis deudas', d: 'Finanzas para todos sitúa el control de las deudas antes de destinar dinero a invertir.', f: ['fptDeu'] },
    { id: 'colchon', t: 'Entender qué es un colchón de emergencia', d: 'Es dinero disponible y sin riesgo de mercado para imprevistos. Finanzas para todos habla de 3 a 6 meses de gastos básicos; lo que necesita cada persona depende de su situación.', f: ['fptEm'] },
    { id: 'objetivo', t: 'Definir mi objetivo y mi plazo', d: 'Finanzas para todos propone tres preguntas: ¿dónde estoy?, ¿a dónde quiero ir? y ¿de cuánto tiempo dispongo?', f: ['fpt3'], ap: 'inv.objetivo' },
    { id: 'entidad', t: 'Comprobar que la entidad está regulada', d: 'Antes de contratar, se comprueba en los registros de la CNMV (o del Banco de España, si son depósitos) que la entidad está autorizada. Y se desconfía de quien promete rentabilidades altas sin riesgo.', f: ['cnmvRF', 'cnmvChir'] },
    { id: 'aportar', t: 'Decidir cómo y cuándo aportar', d: 'Finanzas para todos habla de aportaciones periódicas y regulares, aunque sean pequeñas, en lugar de esperar el «momento oportuno».', f: ['fptPoco'], ap: 'inv.ahorro' },
    { id: 'revisar', t: 'Fijar cuándo revisaré mi plan', d: 'Finanzas para todos recomienda revisar periódicamente y replantear el plan si cambian tus objetivos, tu plazo o tu situación.', f: ['fpt3'], ap: 'inv.revision' }
  ];
  var PASO = {}; PASOS.forEach(function (p) { PASO[p.id] = p; });
  var OBJ = [['formarme', 'Formarme antes de invertir'], ['largo', 'Ahorrar a largo plazo'], ['concreto', 'Un objetivo concreto con fecha'], ['otro', 'Otro: lo escribo yo']];
  var PLAZOS = [['corto', 'Menos de 3 años'], ['medio', 'De 3 a 10 años'], ['largo', 'Más de 10 años'], ['nose', 'Aún no lo sé']];
  var METODOS = [
    { id: 'primero', n: 'Pagarte primero', c: 'Apartas tu ahorro en cuanto cobras, antes de empezar a gastar.', pro: 'El ahorro no depende de lo que sobre a fin de mes.', con: 'Si no conoces bien tus gastos fijos, puedes quedarte corto y tener que tocarlo.' },
    { id: 'aparte', n: 'Cuenta aparte', c: 'Llevas el ahorro a una cuenta distinta de la del día a día.', pro: 'Ves claro lo que llevas ahorrado y es menos tentador gastarlo.', con: 'Puede tener costes o condiciones: compáralos antes.' },
    { id: 'fija', n: 'Aportación fija mensual', c: 'La misma cantidad, el mismo día de cada mes.', pro: 'Es fácil de seguir y se puede automatizar.', con: 'No se adapta sola si un mes cambian tus ingresos o tus gastos.' },
    { id: 'objetivo', n: 'Aportación según objetivo', c: 'Divides lo que quieres reunir entre los meses de tu plazo.', pro: 'Cada aportación tiene un porqué y ves si vas al ritmo.', con: 'Necesitas un objetivo con cantidad y fecha; si cambian, hay que recalcular.' }
  ];
  var ESTR = [
    { id: 'periodicas', n: 'Aportaciones periódicas', como: 'Inviertes la misma cantidad cada cierto tiempo, pase lo que pase en el mercado.', supone: 'No tienes que adivinar el mejor momento: compras a precios distintos a lo largo del tiempo.', esf: 'Poco tiempo una vez montada; lo difícil es mantenerla cuando el mercado cae.', riesgo: 'No evita las pérdidas. Según FINRA, tiene menos riesgo que invertirlo todo de golpe, pero a menudo da menos rentabilidad, sobre todo a largo plazo. Cada compra puede tener comisión.', hz: 'Largo plazo', largo: 'fptPoco', f: ['sec', 'fptPoco', 'finraDca'] },
    { id: 'unica', n: 'Inversión única', como: 'Inviertes de una vez todo el importe que has decidido.', supone: 'Todo el dinero está expuesto al mercado desde el primer día.', esf: 'Una sola decisión, tomada de golpe.', riesgo: 'Si el mercado cae justo después, cae todo lo invertido. FINRA explica que, a largo plazo, a menudo da más rentabilidad que repartir las compras, con más riesgo.', hz: 'Depende del producto', largo: '', f: ['finraDca'] },
    { id: 'indexada', n: 'Gestión indexada (pasiva)', como: 'Usas fondos o ETF que reproducen un índice, en lugar de elegir valores uno a uno.', supone: 'Te llevas lo que haga el índice, para bien y para mal. Finanzas para todos señala que los ETF suelen tener comisiones de gestión y depósito más bajas que otros fondos.', esf: 'Bajo: entender el índice y revisar de vez en cuando.', riesgo: 'Si el índice cae, tu inversión cae con él. Puede haber otros gastos (compraventa, custodia).', hz: 'Si el índice es de bolsa: no para dinero que necesitarás en menos de 3 años', largo: 'rv', f: ['fptFon', 'fptEtf', 'fptHz'] },
    { id: 'activa', n: 'Gestión activa', como: 'Un gestor elige en qué invertir para intentar hacerlo mejor que un índice.', supone: 'Pagas por esa selección. Finanzas para todos indica que los ETF que replican índices suelen tener comisiones más bajas que los fondos tradicionales.', esf: 'Medio: entender la política del fondo y seguir sus resultados.', riesgo: 'Puede quedarse por detrás de su índice. Los gastos y comisiones siempre restan rentabilidad.', hz: 'Depende de en qué invierta el fondo', largo: '', f: ['fptEtf', 'fpt3'] },
    { id: 'dividendos', n: 'Dividendos', como: 'Te centras en empresas que reparten parte de sus beneficios a sus accionistas.', supone: 'Parte de lo que recibes llega como pagos, no solo como subida del precio.', esf: 'Alto si eliges empresas una a una; menor con fondos.', riesgo: 'Según FINRA, el dividendo no está garantizado: la empresa puede recortarlo o eliminarlo. Sigue siendo bolsa: el precio puede caer.', hz: 'Bolsa: no para dinero que necesitarás en menos de 3 años', largo: 'rv', f: ['finraAcc', 'fptHz'] },
    { id: 'valor', n: 'Inversión en valor', como: 'Buscas acciones que parecen baratas respecto a su historia o a su negocio.', supone: 'Pide paciencia: lo barato puede tardar mucho en recuperarse, o no hacerlo nunca.', esf: 'Alto: analizar empresas y sus cuentas.', riesgo: 'Según FINRA, un precio bajo puede deberse a problemas reales de la empresa, no a una ganga.', hz: 'Bolsa: no para dinero que necesitarás en menos de 3 años', largo: 'rv', f: ['finraAcc', 'fptHz'] },
    { id: 'crecimiento', n: 'Crecimiento', como: 'Te centras en empresas que crecen deprisa.', supone: 'La rentabilidad depende sobre todo de que el precio suba; suelen repartir pocos dividendos.', esf: 'Alto: seguir empresas y sus resultados.', riesgo: 'Según FINRA, suelen ser más volátiles que las acciones de valor.', hz: 'Bolsa: no para dinero que necesitarás en menos de 3 años', largo: 'rv', f: ['finraAcc', 'fptHz'] },
    { id: 'rebalanceo', n: 'Rebalanceo', como: 'Cada cierto tiempo se devuelve el conjunto de inversiones a la mezcla decidida al principio, porque unas partes crecen más que otras.', supone: 'Necesitas haber decidido antes tu mezcla y cada cuánto la revisas.', esf: 'Una revisión periódica.', riesgo: 'Vender puede tener comisiones e impuestos: en España, las ganancias al vender van a la base del ahorro del IRPF.', hz: 'Es un hábito de mantenimiento, no un producto', largo: '', f: ['sec', 'aeat'] }
  ];
  var ESTRB = {}; ESTR.forEach(function (s) { ESTRB[s.id] = s; });
  // «Mi cartera»: tipos para clasificar lo que la persona apunta. rv = renta variable (para la comprobación del plazo).
  var CART = [
    { id: 'liquidez', n: 'Efectivo y cuenta corriente', c: 'Efectivo' },
    { id: 'depositos', n: 'Depósitos y cuentas remuneradas', c: 'Depósitos' },
    { id: 'monetarios', n: 'Fondos monetarios', c: 'Monetarios' },
    { id: 'rentafija', n: 'Renta fija y Letras', c: 'Renta fija' },
    { id: 'mixtos', n: 'Fondos o ETF mixtos', c: 'Mixtos' },
    { id: 'fondosrv', n: 'Fondos o ETF de bolsa (renta variable)', c: 'Fondos o ETF de bolsa', rv: 1 },
    { id: 'acciones', n: 'Acciones', c: 'Acciones', rv: 1 },
    { id: 'pensiones', n: 'Planes de pensiones', c: 'Pensiones' },
    { id: 'inmobiliario', n: 'Inmobiliario cotizado y crowdfunding', c: 'Inmobiliario' },
    { id: 'oro', n: 'Oro y materias primas', c: 'Oro y materias primas' },
    { id: 'cripto', n: 'Criptoactivos', c: 'Criptoactivos' },
    { id: 'otro', n: 'Otro', c: 'Otro' }
  ];
  var CARTB = {}; CART.forEach(function (c) { CARTB[c.id] = c; });
  var INFO = [
    { id: 'producto', n: 'Mercados y productos', d: 'Qué se negocia en cada mercado y cómo gana o pierde dinero cada producto (acciones, futuros, CFD, divisas…). La CNMV recuerda que no es aconsejable invertir en lo que no se comprende.', f: ['cnmvRF'], q: 'Explícame qué productos se usan en trading y en qué se diferencian' },
    { id: 'apal', n: 'Apalancamiento y margen', d: 'Con apalancamiento mueves más dinero del que pones, así que ganancias y pérdidas se multiplican. Para los CFD de minoristas, ESMA limitó en 2018 el apalancamiento (de 30:1 a 2:1 según el activo), obligó a cerrar posiciones cuando el margen baja al 50 % del mínimo y a proteger de saldo negativo cada cuenta. La CNMV desaconseja las operaciones apalancadas a quien no tiene conocimientos, experiencia y capacidad de asumir pérdidas.', f: ['esma2018', 'cnmvBolsa'], q: 'Explícame qué es el apalancamiento y el margen' },
    { id: 'ordenes', n: 'Tipos de orden', d: 'De mercado (se ejecuta a los mejores precios disponibles), limitada (fijas un precio máximo para comprar o mínimo para vender) y por lo mejor. En la bolsa española, las órdenes stop no van directamente al mercado: si la entidad las ofrece, las gestiona ella.', f: ['cnmvOrd'], q: 'Explícame los tipos de orden: de mercado, limitada y stop' },
    { id: 'costes', n: 'Costes', d: 'Comisiones de compra y venta, custodia, cambio de divisa y otros gastos. Finanzas para todos recuerda que los gastos y comisiones siempre disminuyen la rentabilidad.', f: ['fpt3'], q: '¿Qué costes tiene operar en bolsa?' },
    { id: 'broker', n: 'Regulación del bróker', d: 'Comprueba en los registros de la CNMV que la entidad está autorizada. Y desconfía de promesas de rentabilidades altas sin riesgo: la rentabilidad va unida al riesgo.', f: ['cnmvRF', 'cnmvChir'], q: '¿Cómo compruebo si una entidad está regulada?' },
    { id: 'fiscal', n: 'Fiscalidad', d: 'En el IRPF, las ganancias y pérdidas al vender van a la base imponible del ahorro. Si vendes valores cotizados con pérdidas y recompras valores iguales en los dos meses anteriores o posteriores, esa pérdida no se aplica hasta que vendas los nuevos.', f: ['aeat'], q: '¿Cómo tributan las ganancias al vender acciones?' },
    { id: 'practica', n: 'Cuenta de práctica', d: 'Practicar sin dinero real antes de arriesgarlo. Ten en cuenta que desde 2023 la CNMV prohíbe hacer publicidad al público general de formación, seminarios web y cuentas demo de CFD: si te las ofrecen para captarte, es una señal de alerta.', f: ['cnmv2023', 'cnmvFaq'], q: '¿Cómo practico trading sin dinero real?' },
    { id: 'perder', n: 'Se puede perder todo el capital', d: 'Con productos apalancados se puede perder todo lo que pongas, y rápido. La advertencia obligatoria en España recuerda que los CFD son instrumentos complejos con un riesgo elevado de perder dinero rápidamente por el apalancamiento.', f: ['cnmv2019'], dato: true, q: '¿Por qué pierde dinero la mayoría de minoristas con CFD?' }
  ];
  var DATOS = [
    { t: 'Entre el 70 % y el 90 % de los clientes minoristas pierden dinero con CFD, según la entidad.', who: 'CNMV', when: 'julio de 2023', f: 'cnmv2023' },
    { t: 'Entre el 74 % y el 89 % de las cuentas minoristas suelen perder dinero con CFD, con pérdidas medias por cliente de 1.600 € a 29.000 €.', who: 'ESMA', when: 'marzo de 2018', f: 'esma2018' }
  ];
  var MARCOS = [['scalping', 'Scalping: segundos o minutos'], ['intradia', 'Intradía: dentro del mismo día'], ['swing', 'Swing: de días a semanas'], ['posicional', 'Posicional: de semanas a meses'], ['mensual', 'Mensual: una revisión al mes'], ['otro', 'Otro']];
  var ENFOQUES = [['tendencia', 'Seguimiento de tendencia'], ['ruptura', 'Ruptura de rango'], ['reversion', 'Reversión en rango'], ['mensual', 'Sistema mensual de tendencia'], ['otro', 'Otro: lo escribo yo']];
  var SECT = [
    { id: 'plan', n: 'Tipos de inversión', why: 'Para entender cada producto antes de elegir una estrategia.' },
    { id: 'trading', n: 'Estilos de trading', why: 'Para saber qué exige cada estilo antes de plantear uno.' },
    { id: 'riesgo', n: 'Gestión del riesgo', why: 'Para entender el stop, el tamaño de posición y las pérdidas máximas.' },
    { id: 'mercado', n: 'Mercados', why: 'Para leer datos con su fecha y su fuente, sin tomarlos como señales.' },
    { id: 'noticias', n: 'Noticias', why: 'Para entender qué mueve los mercados y por qué una noticia no es una orden.' },
    { id: 'psico', n: 'Psicotrading', why: 'Para conocer los sesgos que más dinero cuestan.' }
  ];

  /* Apartados: cada uno es una constelación (forma propia) dentro del sector «Mi plan». */
  var SH = {
    brujula: { p: [[50, 6], [86, 30], [50, 54], [14, 30], [50, 30]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 2]] },
    escalera: { p: [[8, 52], [24, 44], [40, 36], [56, 27], [72, 18], [90, 8]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
    hucha: { p: [[18, 40], [32, 18], [58, 12], [82, 22], [88, 42], [62, 54], [34, 52]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
    abanico: { p: [[50, 56], [10, 24], [28, 10], [50, 5], [72, 10], [90, 24]], e: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [3, 4], [4, 5]] },
    lupa: { p: [[40, 6], [58, 14], [62, 32], [48, 42], [30, 36], [24, 18], [84, 56]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6]] },
    reloj: { p: [[50, 4], [78, 16], [86, 40], [64, 56], [36, 56], [14, 40], [22, 16], [50, 30]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [7, 0], [7, 2]] },
    libro: { p: [[8, 14], [30, 8], [50, 16], [70, 8], [92, 14], [92, 50], [50, 56], [8, 50]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [2, 6]] },
    mente: { p: [[50, 56], [20, 34], [14, 16], [32, 5], [50, 16], [68, 5], [86, 16], [80, 34]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
    mapa: { p: [[6, 52], [24, 30], [42, 42], [60, 18], [78, 28], [94, 6]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
    escudo: { p: [[50, 4], [84, 12], [80, 36], [50, 57], [20, 36], [16, 12], [50, 28]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 3]] },
    bitacora: { p: [[8, 52], [24, 38], [40, 44], [56, 24], [72, 30], [92, 8]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
    corona: { p: [[10, 52], [14, 20], [32, 36], [50, 8], [68, 36], [86, 20], [90, 52]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
    espiral: { p: [[50, 30], [60, 24], [66, 36], [52, 46], [36, 38], [34, 20], [52, 8], [80, 16], [88, 44]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] }
  };
  var AP = [
    { id: 'inv.objetivo', pl: 'inv', n: 'Objetivo y plazo', sh: 'brujula', cn: 'Brújula', f: ['fpt3', 'fptHz'],
      ex: 'Un objetivo concreto dice para qué es el dinero, cuánto y para cuándo. El plazo es el tiempo durante el que no vas a necesitar ese dinero, y cambia qué tiene sentido estudiar: Finanzas para todos recuerda que no es aconsejable invertir en renta variable dinero que vas a necesitar en menos de 3 años.' },
    { id: 'inv.pasos', pl: 'inv', n: 'Orden de pasos', sh: 'escalera', cn: 'Escalera', f: [],
      ex: 'Estos son los pasos que la educación financiera suele plantear antes de invertir, cada uno con su fuente. Es tu lista: cambia el orden, márcalos, edítalos y añade los tuyos.' },
    { id: 'inv.ahorro', pl: 'inv', n: 'Cuándo y cómo ahorrar', sh: 'hucha', cn: 'Hucha', f: ['fptPoco'],
      ex: 'Aquí decides tú cuánto, cuándo y cómo apartar dinero. Orión te enseña métodos con sus pros y sus contras, pero no elige por ti ni propone cifras.' },
    { id: 'inv.estr', pl: 'inv', n: 'Estrategias de inversión', sh: 'abanico', cn: 'Abanico', f: [],
      ex: 'Fichas para comparar estrategias. Ninguna es «la mejor»: cada una exige un esfuerzo distinto y tiene sus riesgos. Marca la que quieres estudiar o usar y escribe por qué.' },
    { id: 'inv.cartera', pl: 'inv', n: 'Mi cartera', sh: 'corona', cn: 'Corona', f: ['fptHz'],
      ex: 'Aquí apuntas tú en qué inviertes, o en qué quieres invertir, y en qué proporción. Con esos datos se dibuja un gráfico: lo que tienes ahora y la mezcla que quieres. Orión no valora la mezcla ni propone otra; solo comprueba que los porcentajes sumen 100 y que encajen con el plazo de tu objetivo.' },
    { id: 'inv.saber', pl: 'inv', n: 'Qué debo saber todavía', sh: 'lupa', cn: 'Lupa', f: [],
      ex: 'Los sectores de la galaxia de Orión que aún no has abierto. Cada uno enseña algo que tu plan necesita.' },
    { id: 'inv.revision', pl: 'inv', n: 'Revisión', sh: 'reloj', cn: 'Reloj', f: ['fpt3'],
      ex: 'Decide hoy cuándo revisarás tu plan y qué te haría replantearlo. Escribirlo con calma ayuda a no decidir en caliente cuando el mercado se mueve mucho. Finanzas para todos recomienda revisar periódicamente y replantear si cambian tus objetivos, tu plazo o tu situación.' },
    { id: 'trd.info', pl: 'trd', n: 'Información previa', sh: 'libro', cn: 'Libro', f: [],
      ex: 'Antes de plantear una estrategia de trading conviene conocer estos puntos. Márcalos cuando te hayas informado: es tu lista, Orión no la marca por ti.' },
    { id: 'trd.psico', pl: 'trd', n: 'Psicotrading', sh: 'mente', cn: 'Mente', f: [],
      ex: 'Las emociones cambian las decisiones: tras una pérdida aparece la tentación de recuperarla rápido (operar por revancha). Escribir tus reglas antes de operar, con calma, te da un plan para ese momento.' },
    { id: 'trd.tecnico', pl: 'trd', n: 'Plan técnico', sh: 'mapa', cn: 'Mapa', f: [],
      ex: 'Qué vas a estudiar, en qué marco temporal, con qué enfoque y con qué condiciones exactas de entrada y de salida. Si las condiciones no están escritas, no hay plan: hay intuición.' },
    { id: 'trd.riesgo', pl: 'trd', n: 'Gestión del riesgo', sh: 'escudo', cn: 'Escudo', f: [],
      ex: 'Cuánto puedes perder por operación, por día y por semana, y cómo se calcula el tamaño de cada posición. Los valores los escribes tú; Orión explica cada concepto.' },
    { id: 'trd.diario', pl: 'trd', n: 'Operativa y registro', sh: 'bitacora', cn: 'Bitácora', f: [],
      ex: 'Tu diario de operaciones. Con tus datos se calculan tus estadísticas: describen lo que ya pasó, no predicen lo que pasará.' },
    { id: 'trd.revision', pl: 'trd', n: 'Revisión y mejora', sh: 'espiral', cn: 'Espiral', f: [],
      ex: 'Qué revisarás cada semana y cada mes, y los criterios escritos de antemano para pasar de la práctica al dinero real o para parar.' }
  ];
  var APB = {}; AP.forEach(function (a) { APB[a.id] = a; });

  /* ---------------- Inversión y Trading: los dos apartados de la galaxia ----------------
     Alrededor de Orión solo hay dos planetas. Cada uno reúne sus subapartados en tres pasos
     (Entiende · Monta tu plan · Sigue y revisa). Una tarjeta es un apartado del plan ({ap})
     o un sector para aprender ({go}): las guías de la app o la de Orión Pro. */
  var ICON = {
    inv: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    trd: '<path d="M7 3v4M7 17v4M17 3v6M17 15v6"/><rect x="5" y="7" width="4" height="10" rx="1"/><rect x="15" y="9" width="4" height="6" rx="1"/>',
    capas: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    balanza: '<path d="M12 4v16M6 20h12M5 8h14"/><path d="M7 8l-3 6h6l-3-6zM17 8l-3 6h6l-3-6z"/>',
    perfiles: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.5 5 2.7 5 5.8"/>',
    mercado: '<path d="M4 19V5M4 19h16"/><path d="M7.5 15.5l3.5-4 3 2.5 4.5-6"/>',
    noticias: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="M17 9h3v8a2 2 0 0 1-2 2H5M7 9h6M7 12.5h6M7 16h4"/>',
    estilos: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    riesgo: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
    psico: '<path d="M3 12h4l2-5 4 10 2-5h6"/>'
  };
  function ico(k, cls) { return '<svg class="v3hub-svg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICON[k] || '') + '</svg>'; }
  // Sectores para aprender. «tipos» y «cmp» son la guía de Orión Pro; el resto, la Mesa de Orión de la app.
  var INF = {
    tipos: { n: 'Productos de inversión', d: 'Qué es cada uno, su riesgo, costes e impuestos', ic: 'capas' },
    cmp: { n: 'Comparar productos', d: 'Dos productos cara a cara', ic: 'balanza' },
    plan: { n: 'Planes de ejemplo', d: 'Cómo se organizan perfiles ficticios', ic: 'perfiles' },
    trading: { n: 'Estilos de trading', d: 'Qué exige cada estilo antes de elegir', ic: 'estilos' },
    riesgo: { n: 'Cómo se gestiona el riesgo', d: 'Stop, tamaño de posición y pérdidas máximas, con ejemplos', ic: 'riesgo' },
    psico: { n: 'Sesgos y práctica', d: 'Psicotrading en simulado', ic: 'psico' },
    mercado: { n: 'Mercados', d: 'Lecciones con datos, su fecha y su fuente', ic: 'mercado' },
    noticias: { n: 'Noticias', d: 'Qué mueve hoy el mercado y por qué', ic: 'noticias' }
  };
  var HUB = {
    inv: { n: 'Inversión', c: '232,199,101', sub: 'Aprende, compara y monta tu plan de inversión', g: [
      { n: 'Entiende', d: 'antes de decidir nada', it: [{ go: 'tipos' }, { go: 'cmp' }, { go: 'plan' }, { ap: 'inv.pasos', d: 'Lo que se suele hacer antes de invertir' }] },
      { n: 'Monta tu plan', d: 'lo escribes tú; Orión explica y revisa', it: [{ ap: 'inv.objetivo', d: 'Para qué es el dinero, cuánto y para cuándo' }, { ap: 'inv.ahorro', d: 'Métodos y una calculadora con tus números' }, { ap: 'inv.estr', d: '8 fichas para comparar, sin ranking' }, { ap: 'inv.cartera', d: 'En qué inviertes y en qué proporción, con gráfico' }] },
      { n: 'Sigue y revisa', d: 'el mercado y tu plan', it: [{ go: 'mercado' }, { go: 'noticias' }, { ap: 'inv.saber', d: 'Lo que aún no has abierto' }, { ap: 'inv.revision', d: 'Cuándo revisarás tu plan y qué te haría cambiarlo' }] }
    ] },
    trd: { n: 'Trading', c: '120,240,220', sub: 'Conoce los riesgos y monta tu plan de trading', g: [
      { n: 'Entiende', d: 'antes de operar', it: [{ ap: 'trd.info', d: 'Apalancamiento, órdenes, costes y datos de pérdidas' }, { go: 'trading' }, { go: 'riesgo' }, { go: 'psico' }] },
      { n: 'Monta tu plan', d: 'lo escribes tú; Orión explica y revisa', it: [{ ap: 'trd.psico', d: 'Tus reglas para cuando aprieten las emociones' }, { ap: 'trd.tecnico', d: 'Mercado, marco temporal, entrada y salida' }, { ap: 'trd.riesgo', d: 'Tus límites de pérdida y una calculadora' }, { ap: 'trd.diario', d: 'Tu diario y tus estadísticas, con tus datos' }] },
      { n: 'Sigue y revisa', d: 'el mercado y tu plan', it: [{ go: 'mercado' }, { go: 'noticias' }, { ap: 'trd.revision', d: 'Qué revisas cada semana y cuándo parar' }] }
    ] }
  };
  // «Aprende más» dentro de cada apartado del plan: el sector que lo explica.
  var REL = { 'inv.objetivo': ['plan'], 'inv.pasos': ['tipos'], 'inv.ahorro': ['plan'], 'inv.estr': ['tipos', 'cmp'], 'inv.cartera': ['tipos', 'cmp'], 'inv.revision': ['noticias'],
    'trd.info': ['trading', 'riesgo'], 'trd.psico': ['psico'], 'trd.tecnico': ['trading', 'mercado'], 'trd.riesgo': ['riesgo'], 'trd.diario': ['psico'], 'trd.revision': ['psico'] };
  function ruta(a) { return (a.pl === 'inv' ? 'Inversión' : 'Trading') + ' › ' + a.n; }
  function temas(pl) { var n = 0; HUB[pl].g.forEach(function (g) { n += g.it.length; }); return n; }

  /* ---------------- Estado ---------------- */
  function blank() {
    return { v: 1, creado: 0, act: 0, quiere: { inv: false, trd: false }, vistos: {}, lineas: {}, ultimo: '',
      inv: { objetivo: { tipo: '', texto: '', plazo: '', fecha: '', cuantia: '' },
        pasos: PASOS.map(function (p) { return { id: p.id, t: p.t, hecho: false }; }),
        ahorro: { metodos: {}, otro: '', filas: [], calc: { importe: '', periodos: '', rent: '' } },
        estr: { marcas: {}, porque: '' },
        cartera: { filas: [], notas: '' },
        revision: { cada: '', proxima: '', criterios: [] } },
      trd: { info: {}, psico: { reglas: [{ si: '', hago: '' }], rutina: '', limites: '', diario: '', racha: '' },
        tecnico: { mercado: '', activo: '', marco: '', enfoque: '', enfoqueOtro: '', entrada: '', salidaMal: '', salidaBien: '', horario: '' },
        riesgo: { porOp: '', diaria: '', semanal: '', metodo: '', br: '', apal: '', calc: { capital: '', pct: '', ent: '', stop: '' } },
        diario: [], revision: { semanal: '', mensual: '', aReal: '', parar: '' } } };
  }
  function merge(def, o) {
    if (Array.isArray(def)) return Array.isArray(o) ? o : def;
    if (!def || typeof def !== 'object') return o === undefined || o === null || typeof o === 'object' ? def : o;
    var r = {}; Object.keys(def).forEach(function (k) { r[k] = merge(def[k], o ? o[k] : undefined); });
    if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (!(k in r)) r[k] = o[k]; });
    return r;
  }
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.v === 1 ? merge(blank(), o) : blank(); } catch (e) { return blank(); } }
  var P = load();
  var sT = 0;
  function save(now) {
    clearTimeout(sT);
    var go = function () { try { if (!P.creado) P.creado = Date.now(); P.act = Date.now(); localStorage.setItem(KEY, JSON.stringify(P)); status('Guardado en este navegador'); } catch (e) { status('No se ha podido guardar: el navegador no deja escribir datos.'); } planet(); };
    if (now) go(); else sT = setTimeout(go, 350);
  }
  function getP(o, path) { return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setP(o, path, v) { var ks = path.split('.'), a = o; for (var i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null) a[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[ks[i]]; } a[ks[ks.length - 1]] = v; }
  function lk(ap) { return String(ap).replace('.', '_'); }
  function lineas(ap) { var k = lk(ap); return (P.lineas[k] = P.lineas[k] || []); }

  /* ---------------- Progreso y comprobaciones ---------------- */
  function testHecho() { try { return !!(LV.orion && LV.orion.profile && LV.orion.profile()); } catch (e) { return false; } }
  function checks(id) {
    var o = P.inv, t = P.trd, c = [];
    switch (id) {
      case 'inv.objetivo': c = [!!o.objetivo.tipo, !!txt(o.objetivo.texto), !!o.objetivo.plazo]; if (o.objetivo.tipo === 'concreto') c.push(!!txt(o.objetivo.fecha)); break;
      case 'inv.pasos': c = o.pasos.map(function (p) { return !!p.hecho; }); if (!c.length) c = [false]; break;
      case 'inv.ahorro': c = [Object.keys(o.ahorro.metodos).some(function (k) { return o.ahorro.metodos[k]; }) || !!txt(o.ahorro.otro), o.ahorro.filas.some(function (f) { return isFinite(num(f.importe)); }), o.ahorro.filas.some(function (f) { return !!txt(f.mes); })]; break;
      case 'inv.estr': c = [Object.keys(o.estr.marcas).some(function (k) { return o.estr.marcas[k]; }), !!txt(o.estr.porque)]; break;
      case 'inv.cartera': var cd0 = cartData(), CF0 = o.cartera.filas; c = [cd0.ok > 0, CF0.length > 0 && cd0.ok === CF0.length, cd0.ok > 0 && (!cd0.hasQ || Math.abs(cd0.sumQ - 100) < 0.5)]; break;
      case 'inv.saber': c = SECT.map(function (s) { return !!P.vistos[s.id]; }).concat([testHecho()]); break;
      case 'inv.revision': c = [!!o.revision.cada, !!txt(o.revision.proxima), o.revision.criterios.some(function (x) { return !!txt(x.t); })]; break;
      case 'trd.info': c = INFO.map(function (i) { return !!t.info[i.id]; }); break;
      case 'trd.psico': c = [t.psico.reglas.some(function (r) { return txt(r.si) && txt(r.hago); }), !!txt(t.psico.rutina), !!txt(t.psico.limites), !!txt(t.psico.diario), !!txt(t.psico.racha)]; break;
      case 'trd.tecnico': var k = t.tecnico; c = [!!txt(k.mercado), !!txt(k.activo), !!k.marco, !!k.enfoque && (k.enfoque !== 'otro' || !!txt(k.enfoqueOtro)), !!txt(k.entrada), !!txt(k.salidaMal), !!txt(k.salidaBien), !!txt(k.horario)]; break;
      case 'trd.riesgo': var r = t.riesgo; c = [!!txt(r.porOp), !!txt(r.diaria), !!txt(r.semanal), !!r.metodo, !!txt(r.br), !!txt(r.apal)]; break;
      case 'trd.diario': c = [t.diario.length > 0, t.diario.length > 0 && t.diario.every(function (d) { return isFinite(rOf(d)); })]; break;
      case 'trd.revision': var v = t.revision; c = [!!txt(v.semanal), !!txt(v.mensual), menor() || !!txt(v.aReal), !!txt(v.parar)]; break;
    }
    return c;
  }
  function prog(id) { var c = checks(id), d = c.filter(Boolean).length; return { d: d, n: c.length, p: c.length ? d / c.length : 0 }; }
  function activos() { return AP.filter(function (a) { return P.quiere[a.pl]; }); }
  function total() { var a = activos(); if (!a.length) return 0; var s = 0; a.forEach(function (x) { s += prog(x.id).p; }); return Math.round(s / a.length * 100); }
  function totalPl(pl) { if (!P.quiere[pl]) return 0; var a = AP.filter(function (x) { return x.pl === pl; }), s = 0; a.forEach(function (x) { s += prog(x.id).p; }); return Math.round(s / a.length * 100); }

  /* ---------------- Cálculos con los datos de la persona ---------------- */
  function rOf(d) {
    var e = num(d.ent), s = num(d.stop), x = num(d.sal); if (!isFinite(e) || !isFinite(s) || !isFinite(x)) return NaN;
    var risk = d.dir === 'corta' ? s - e : e - s; if (!(risk > 0)) return NaN;
    return (d.dir === 'corta' ? e - x : x - e) / risk;
  }
  function stats() {
    var rs = P.trd.diario.map(rOf).filter(isFinite); var n = rs.length; if (!n) return null;
    var w = rs.filter(function (r) { return r > 0; }), l = rs.filter(function (r) { return r < 0; });
    var sum = rs.reduce(function (a, b) { return a + b; }, 0), aw = w.length ? w.reduce(function (a, b) { return a + b; }, 0) / w.length : 0, al = l.length ? -l.reduce(function (a, b) { return a + b; }, 0) / l.length : 0;
    var acc = 0, peak = 0, dd = 0; rs.forEach(function (r) { acc += r; if (acc > peak) peak = acc; if (peak - acc > dd) dd = peak - acc; });
    return { n: n, total: P.trd.diario.length, pw: w.length / n, media: sum / n, aw: aw, al: al, exp: (w.length / n) * aw - (l.length / n) * al, dd: dd, acc: acc };
  }
  function outAhorro() {
    var c = P.inv.ahorro.calc, i = num(c.importe), n = num(c.periodos), r = num(c.rent), h = '';
    var tabla = P.inv.ahorro.filas.reduce(function (a, f) { var v = num(f.importe); return isFinite(v) ? a + v : a; }, 0), conImp = P.inv.ahorro.filas.filter(function (f) { return isFinite(num(f.importe)); }).length;
    if (conImp) h += '<p><b>Suma de tu tabla:</b> ' + eur(tabla) + ' en ' + conImp + ' fila' + (conImp > 1 ? 's' : '') + ' con importe.</p>';
    if (isFinite(i) && isFinite(n) && n > 0) {
      var tot = i * Math.round(n);
      h += '<p><b>Total aportado</b> = ' + eur(i) + ' × ' + fmt(Math.round(n), 0) + ' = <b>' + eur(tot) + '</b></p>';
      if (isFinite(r)) {
        var m = Math.pow(1 + r / 100, 1 / 12) - 1, fv = m ? i * (Math.pow(1 + m, Math.round(n)) - 1) / m : tot;
        h += '<div class="v3mp-sim"><span class="oe-tag oe-tag-sim">SIMULACIÓN: no es una previsión</span><p>Con la rentabilidad hipotética que has escrito tú (' + fmt(r, 2) + ' % al año, aplicada cada mes) el valor sería de unos <b>' + eur(fv) + '</b> tras ' + fmt(Math.round(n), 0) + ' meses, habiendo aportado ' + eur(tot) + '. No incluye comisiones ni impuestos, y la rentabilidad real puede ser menor o negativa: se puede perder dinero.</p></div>';
      }
    } else h += '<p class="v3mp-mut">Escribe tu importe y el número de meses para ver el total aportado.</p>';
    return h;
  }
  function outRiesgo() {
    var c = P.trd.riesgo.calc, cap = num(c.capital), p = num(c.pct), e = num(c.ent), s = num(c.stop);
    if (!(isFinite(cap) && isFinite(p) && isFinite(e) && isFinite(s))) return '<p class="v3mp-mut">Escribe tus cuatro datos para ver el cálculo.</p>';
    var dist = Math.abs(e - s); if (!dist) return '<p class="v3mp-mut">La entrada y el stop no pueden ser iguales.</p>';
    var re = cap * p / 100, u = re / dist;
    return '<p><span class="v3mp-mine">Con tus datos</span> Riesgo en euros = ' + eur(cap) + ' × ' + fmt(p, 2) + ' % = <b>' + eur(re) + '</b>. Distancia al stop = ' + fmt(dist, 4) + '. Tamaño = ' + eur(re) + ' ÷ ' + fmt(dist, 4) + ' = <b>' + fmt(u, 2) + ' unidades</b>.</p>';
  }
  // Suma por tipo, en el orden fijo de CART (el color sigue a la serie, nunca al puesto).
  function cartData() {
    var by = {}, tA = 0, sQ = 0, hasA = false, hasQ = false, ok = 0;
    P.inv.cartera.filas.forEach(function (f) {
      var a = num(f.importe), q = num(f.pct), va = isFinite(a) && a >= 0, vq = isFinite(q) && q >= 0;
      if (!f.tipo || !CARTB[f.tipo] || (!va && !vq)) return; ok++;
      var r = by[f.tipo] = by[f.tipo] || { id: f.tipo, eur: 0, q: 0, hasQ: false };
      if (va) { r.eur += a; tA += a; hasA = true; } if (vq) { r.q += q; r.hasQ = true; sQ += q; hasQ = true; }
    });
    var rows = CART.filter(function (c) { return by[c.id]; }).map(function (c) { var r = by[c.id]; return { id: c.id, eur: r.eur, a: tA > 0 ? r.eur / tA * 100 : 0, q: r.q, hasQ: r.hasQ }; });
    return { rows: rows, totalA: tA, sumQ: sQ, hasA: hasA && tA > 0, hasQ: hasQ, ok: ok };
  }
  function outCartera() {
    var d = cartData();
    if (!d.rows.length) return '<p class="v3mp-mut">Cuando apuntes una fila con su tipo y un importe o un porcentaje, aquí verás el gráfico con tus datos.</p>';
    var two = d.hasA && d.hasQ, max = 0;
    d.rows.forEach(function (r) { if (d.hasA) max = Math.max(max, r.a); if (d.hasQ) max = Math.max(max, r.q); });
    max = Math.max(max, 1);
    var h = '<div class="v3mp-cart"><span class="v3mp-mine">Con tus datos, no es una recomendación</span>';
    h += '<p>' + (d.hasA ? '<b>Total apuntado ahora:</b> ' + eur(d.totalA) + '. ' : '') + (d.hasQ ? '<b>Suma de los porcentajes que quieres:</b> ' + fmt(d.sumQ, 1) + ' %.' : '') + '</p>';
    if (d.hasQ && Math.abs(d.sumQ - 100) >= 0.5) h += '<p class="v3mp-warn">' + md('Los porcentajes que quieres suman **' + fmt(d.sumQ, 1) + ' %**: para que la mezcla cuadre deben sumar 100 %.') + '</p>';
    if (two) h += '<ul class="v3mp-leg" aria-hidden="true"><li><i class="a"></i>Ahora (según tus importes)</li><li><i class="q"></i>Lo que quiero</li></ul>';
    var cap = two ? 'Ahora y lo que quieres, en % de cada tipo' : d.hasA ? 'Lo que tienes ahora, en % de cada tipo (según tus importes)' : 'La mezcla que quieres, en % de cada tipo';
    h += '<figure class="v3mp-bars"><figcaption class="v3mp-sr">' + esc(cap) + '</figcaption>';
    d.rows.forEach(function (r) {
      var n = CARTB[r.id].c, tt = n + ': ' + (d.hasA ? 'ahora ' + fmt(r.a, 1) + ' % (' + eur(r.eur) + ')' : '') + (two ? ', ' : '') + (d.hasQ ? 'lo que quiero ' + (r.hasQ ? fmt(r.q, 1) + ' %' : 'sin escribir') : '');
      h += '<div class="v3mp-br" title="' + esc(tt) + '" aria-label="' + esc(tt) + '" role="group"><span class="v3mp-brn">' + esc(n) + '</span><span class="v3mp-brs">';
      if (d.hasA) h += '<span class="v3mp-bri"><i class="a" style="--f:' + (r.a / max).toFixed(4) + '"></i><b>' + fmt(r.a, 1) + ' %</b></span>';
      if (d.hasQ) h += '<span class="v3mp-bri"><i class="q" style="--f:' + ((r.hasQ ? r.q : 0) / max).toFixed(4) + '"></i><b>' + (r.hasQ ? fmt(r.q, 1) + ' %' : '—') + '</b></span>';
      h += '</span></div>';
    });
    h += '</figure>';
    h += '<details class="v3mp-det"><summary>Ver los datos en una tabla</summary><table class="v3mp-tb"><thead><tr><th scope="col">Tipo</th>' + (d.hasA ? '<th scope="col">Ahora</th>' : '') + (d.hasQ ? '<th scope="col">Lo que quiero</th>' : '') + (two ? '<th scope="col">Diferencia</th>' : '') + '</tr></thead><tbody>' +
      d.rows.map(function (r) {
        var df = r.hasQ ? r.q - r.a : NaN;
        return '<tr><th scope="row" data-l="Tipo">' + esc(CARTB[r.id].n) + '</th>' + (d.hasA ? '<td data-l="Ahora">' + fmt(r.a, 1) + ' % · ' + eur(r.eur) + '</td>' : '') + (d.hasQ ? '<td data-l="Lo que quiero">' + (r.hasQ ? fmt(r.q, 1) + ' %' : '—') + '</td>' : '') +
          (two ? '<td data-l="Diferencia">' + (isFinite(df) ? (df > 0 ? '+' : df < 0 ? '−' : '') + fmt(Math.abs(df), 1) + ' puntos' : '—') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table>' + (two ? '<p class="v3mp-fine">Diferencia = lo que quiero − ahora, en puntos porcentuales. Es una resta con tus datos: no es una orden de compra o venta.</p>' : '') + '</details>';
    return h + '</div>';
  }
  function outDiario() {
    var s = stats(); if (!s) return '<p class="v3mp-mut">Cuando registres operaciones con entrada, stop y salida, aquí verás tus estadísticas.</p>';
    return '<div class="v3mp-stats"><span class="v3mp-mine">Con tus datos, no es una predicción</span><dl>' +
      '<div><dt>Operaciones con R</dt><dd>' + s.n + (s.total > s.n ? ' de ' + s.total : '') + '</dd></div>' +
      '<div><dt>Porcentaje de aciertos</dt><dd>' + fmt(s.pw * 100, 1) + ' %</dd></div>' +
      '<div><dt>Resultado medio</dt><dd>' + fmt(s.media, 2) + ' R</dd></div>' +
      '<div><dt>Expectativa</dt><dd>' + fmt(s.exp, 2) + ' R</dd></div>' +
      '<div><dt>Drawdown máximo</dt><dd>' + fmt(s.dd, 2) + ' R</dd></div>' +
      '<div><dt>Resultado acumulado</dt><dd>' + fmt(s.acc, 2) + ' R</dd></div></dl></div>';
  }

  /* ---------------- Revisión de Orión: completitud y coherencia, sin opinar sobre la inversión ---------------- */
  function pctOf(s) { var m = /(-?\d+(?:[.,]\d+)?)\s*%/.exec(String(s || '')); return m ? num(m[1]) : NaN; }
  function sinApal(s) { return /^(no|ninguno|nada|sin|0|x ?1|1 ?x|1:1)\b|sin apalanca|no uso|no lo uso|ninguno/.test(norm(s)); }
  function mesesHasta(ym) { var m = /^(\d{4})-(\d{2})/.exec(String(ym || '')); if (!m) return NaN; var d = new Date(), a = (+m[1] - d.getFullYear()) * 12 + (+m[2] - 1 - d.getMonth()); return a; }
  function review() {
    var falta = [], cohe = [], saber = [], o = P.inv, t = P.trd;
    function F1(ap, s) { falta.push({ ap: ap, t: s }); } function C1(ap, s, f) { cohe.push({ ap: ap, t: s, f: f || [] }); }
    if (!P.quiere.inv && !P.quiere.trd) { F1('', 'Aún no has empezado tu plan: entra en Inversión o en Trading y abre un apartado de «Monta tu plan».'); return { falta: falta, cohe: cohe, saber: saber }; }
    if (P.quiere.inv) {
      if (!o.objetivo.tipo) F1('inv.objetivo', 'Objetivo y plazo: elige o escribe tu objetivo.');
      else if (!txt(o.objetivo.texto)) F1('inv.objetivo', 'Objetivo y plazo: describe tu objetivo con tus palabras.');
      if (!o.objetivo.plazo) F1('inv.objetivo', 'Objetivo y plazo: falta el plazo.');
      if (o.objetivo.tipo === 'concreto' && !txt(o.objetivo.fecha)) C1('inv.objetivo', 'Has elegido «un objetivo concreto con fecha», pero no has escrito la fecha.');
      var mh = mesesHasta(o.objetivo.fecha);
      if (isFinite(mh) && o.objetivo.plazo && o.objetivo.plazo !== 'nose') { var pz = mh < 36 ? 'corto' : mh <= 120 ? 'medio' : 'largo'; if (pz !== o.objetivo.plazo) C1('inv.objetivo', 'La fecha de tu objetivo queda a ' + Math.max(0, mh) + ' meses, pero has marcado el plazo «' + lab(PLAZOS, o.objetivo.plazo) + '». Revisa cuál de los dos es el correcto.'); }
      if (isFinite(mh) && mh < 0) C1('inv.objetivo', 'La fecha de tu objetivo ya ha pasado. Actualízala si tu objetivo sigue en pie.');
      if (!o.pasos.some(function (p) { return p.hecho; })) F1('inv.pasos', 'Orden de pasos: aún no has marcado ningún paso como hecho.');
      var met = Object.keys(o.ahorro.metodos).filter(function (k) { return o.ahorro.metodos[k]; });
      if (!met.length && !txt(o.ahorro.otro)) F1('inv.ahorro', 'Cuándo y cómo ahorrar: elige tu método o escribe el tuyo.');
      if (!o.ahorro.filas.length) F1('inv.ahorro', 'Cuándo y cómo ahorrar: tu tabla de meses está vacía.');
      else if (!o.ahorro.filas.some(function (f) { return isFinite(num(f.importe)); })) F1('inv.ahorro', 'Cuándo y cómo ahorrar: tu tabla no tiene importes todavía.');
      if (o.ahorro.metodos.objetivo && !(txt(o.objetivo.cuantia) && txt(o.objetivo.fecha))) C1('inv.ahorro', 'Has elegido «aportación según objetivo», pero en «Objetivo y plazo» falta la cantidad o la fecha: sin ellas no se puede calcular.');
      var marc = Object.keys(o.estr.marcas).filter(function (k) { return o.estr.marcas[k]; });
      if (!marc.length) F1('inv.estr', 'Estrategias: aún no has marcado ninguna para estudiar o usar.');
      else if (!txt(o.estr.porque)) F1('inv.estr', 'Estrategias: escribe por qué has elegido ' + (marc.length > 1 ? 'esas estrategias' : 'esa estrategia') + '.');
      if (o.objetivo.plazo === 'corto' || (isFinite(mh) && mh >= 0 && mh < 36)) {
        marc.forEach(function (k) { var s = ESTRB[k]; if (!s) return;
          if (s.largo === 'rv') C1('inv.estr', 'Tu plazo es de menos de 3 años y has marcado «' + s.n + '», que suele invertir en bolsa. Finanzas para todos indica que no es aconsejable invertir en renta variable el dinero que se va a necesitar en menos de 3 años. Revisa si las dos cosas encajan en tu plan.', ['fptHz']);
          else if (s.largo) C1('inv.estr', 'Tu plazo es de menos de 3 años y has marcado «' + s.n + '», que la fuente plantea para el largo plazo. Revisa si las dos cosas encajan en tu plan.', [s.largo]);
        });
      }
      if (o.estr.marcas.periodicas === 'usar' && !o.ahorro.filas.some(function (f) { return txt(f.mes); })) C1('inv.estr', 'Quieres usar «aportaciones periódicas», pero tu tabla de ahorro aún no tiene fechas.');
      if (o.estr.marcas.rebalanceo === 'usar' && !o.revision.cada) C1('inv.revision', 'Quieres usar el rebalanceo, pero no has fijado cada cuánto revisarás el plan.');
      var CF = o.cartera.filas, cdr = cartData();
      if (!CF.length) F1('inv.cartera', 'Mi cartera: aún no has apuntado ninguna inversión, ni las que tienes ni las que quieres.');
      else {
        var sinTipo = CF.filter(function (f) { return !f.tipo && (txt(f.nombre) || txt(f.importe) || txt(f.pct)); }).length;
        if (sinTipo) F1('inv.cartera', 'Mi cartera: ' + sinTipo + (sinTipo > 1 ? ' filas no tienen' : ' fila no tiene') + ' tipo de producto.');
        var sinDato = CF.filter(function (f) { return f.tipo && !isFinite(num(f.importe)) && !isFinite(num(f.pct)); }).length;
        if (sinDato) F1('inv.cartera', 'Mi cartera: ' + sinDato + (sinDato > 1 ? ' filas no tienen' : ' fila no tiene') + ' importe ni porcentaje.');
        if (!CF.some(function (f) { return f.tipo || txt(f.importe) || txt(f.pct); })) F1('inv.cartera', 'Mi cartera: tus filas están vacías.');
        if (cdr.hasQ && Math.abs(cdr.sumQ - 100) >= 0.5) C1('inv.cartera', 'En Mi cartera, los porcentajes que quieres suman ' + fmt(cdr.sumQ, 1) + ' %: para que la mezcla cuadre deben sumar 100 %.');
        if (o.objetivo.plazo === 'corto' || (isFinite(mh) && mh >= 0 && mh < 36)) {
          var rvs = cdr.rows.filter(function (r) { return CARTB[r.id].rv && (r.eur > 0 || r.q > 0); });
          if (rvs.length) C1('inv.cartera', 'Tu plazo es de menos de 3 años y en Mi cartera has apuntado ' + rvs.map(function (r) { return '«' + CARTB[r.id].n + '»'; }).join(' y ') + '. Finanzas para todos indica que no es aconsejable invertir en renta variable el dinero que se va a necesitar en menos de 3 años. Revisa si las dos cosas encajan en tu plan.', ['fptHz']);
        }
        if (o.estr.marcas.rebalanceo === 'usar' && !cdr.hasQ) C1('inv.cartera', 'Has marcado que quieres usar el rebalanceo, pero en Mi cartera no has escrito el porcentaje que quieres para cada parte: sin esa mezcla no hay a qué volver.');
      }
      if (!o.revision.cada) F1('inv.revision', 'Revisión: elige cada cuánto revisarás tu plan.');
      if (!txt(o.revision.proxima)) F1('inv.revision', 'Revisión: falta la fecha de la próxima revisión.');
      else if (new Date(o.revision.proxima + 'T23:59:59') < new Date()) C1('inv.revision', 'La fecha de tu próxima revisión ya ha pasado.');
      if (!o.revision.criterios.some(function (x) { return txt(x.t); })) F1('inv.revision', 'Revisión: escribe al menos un criterio que te haría replantear el plan.');
    }
    if (P.quiere.trd) {
      var r = t.riesgo, k = t.tecnico, v = t.revision;
      var noInfo = INFO.filter(function (i) { return !t.info[i.id]; });
      if (noInfo.length) saber.push({ ap: 'trd.info', t: 'Información previa: te falta marcar ' + noInfo.length + ' de ' + INFO.length + ' (' + noInfo.map(function (i) { return i.n.toLowerCase(); }).join(', ') + ').' });
      if (!t.psico.reglas.some(function (x) { return txt(x.si) && txt(x.hago); })) F1('trd.psico', 'Psicotrading: escribe al menos una regla «si pasa esto, hago esto».');
      if (!txt(t.psico.racha)) F1('trd.psico', 'Psicotrading: falta qué harás tras una racha mala.');
      if (!txt(k.mercado) || !txt(k.activo)) F1('trd.tecnico', 'Plan técnico: falta el mercado o el activo que vas a estudiar.');
      if (!k.marco) F1('trd.tecnico', 'Plan técnico: falta el marco temporal.');
      if (!k.enfoque) F1('trd.tecnico', 'Plan técnico: falta el enfoque.');
      if (!txt(k.entrada)) F1('trd.tecnico', 'Plan técnico: faltan las condiciones de entrada.');
      var sm = txt(k.salidaMal), sb = txt(k.salidaBien);
      if (!sm && !sb) { if (k.enfoque) C1('trd.tecnico', 'Has elegido un enfoque, pero no has escrito condiciones de salida: ni para cuando sale mal ni para cuando sale bien.'); else F1('trd.tecnico', 'Plan técnico: faltan las condiciones de salida.'); }
      else { if (!sm) C1('trd.tecnico', 'Tienes condición de salida para cuando sale bien, pero no para cuando sale mal (stop).'); if (!sb) F1('trd.tecnico', 'Plan técnico: falta cuándo sales si la operación sale bien.'); }
      if (!txt(k.horario)) F1('trd.tecnico', 'Plan técnico: faltan los días y horas en que operarás.');
      if (txt(r.porOp) && !txt(r.diaria)) C1('trd.riesgo', 'Has definido tu riesgo por operación, pero no tu pérdida máxima diaria.');
      if (txt(r.diaria) && !txt(r.semanal)) C1('trd.riesgo', 'Tienes pérdida máxima diaria, pero no semanal.');
      if (!txt(r.porOp)) F1('trd.riesgo', 'Gestión del riesgo: falta tu riesgo máximo por operación.');
      var po = pctOf(r.porOp), pd = pctOf(r.diaria), ps = pctOf(r.semanal);
      if (isFinite(po) && isFinite(pd) && pd < po) C1('trd.riesgo', 'Tu pérdida máxima diaria (' + fmt(pd, 2) + ' %) es menor que tu riesgo por operación (' + fmt(po, 2) + ' %): una sola operación perdida superaría tu límite del día.');
      if (isFinite(pd) && isFinite(ps) && ps < pd) C1('trd.riesgo', 'Tu pérdida máxima semanal (' + fmt(ps, 2) + ' %) es menor que la diaria (' + fmt(pd, 2) + ' %).');
      if (!r.metodo) F1('trd.riesgo', 'Gestión del riesgo: elige cómo calcularás el tamaño de posición.');
      if (!txt(r.br)) F1('trd.riesgo', 'Gestión del riesgo: falta la relación beneficio/riesgo mínima.');
      if (!txt(r.apal)) F1('trd.riesgo', 'Gestión del riesgo: escribe qué apalancamiento te permites (o «sin apalancamiento»).');
      else if (!sinApal(r.apal) && !t.info.apal) C1('trd.riesgo', 'Has escrito un apalancamiento permitido, pero en «Información previa» no has marcado que te has informado sobre apalancamiento y margen.');
      var sinR = t.diario.filter(function (d) { return !isFinite(rOf(d)); }).length;
      if (sinR) C1('trd.diario', sinR + (sinR > 1 ? ' operaciones de tu diario no tienen' : ' operación de tu diario no tiene') + ' entrada, stop y salida válidos: su R no se puede calcular.');
      if (t.diario.some(function (d) { return d.modo === 'real'; }) && !txt(v.aReal) && !menor()) C1('trd.revision', 'Tu diario tiene operaciones con dinero real, pero no has escrito tus criterios para pasar de la práctica al dinero real.');
      if (!txt(v.semanal) && !txt(v.mensual)) F1('trd.revision', 'Revisión y mejora: falta qué revisarás cada semana y cada mes.');
      if (!menor() && !txt(v.aReal)) F1('trd.revision', 'Revisión y mejora: faltan tus criterios para pasar de la práctica al dinero real.');
      if (!txt(v.parar)) F1('trd.revision', 'Revisión y mejora: faltan tus criterios para parar.');
    }
    SECT.forEach(function (s) { if (!P.vistos[s.id]) saber.push({ sec: s.id, t: '«' + (INF[s.id] ? INF[s.id].n : s.n) + '»: aún no lo has abierto. ' + s.why }); });
    if (!testHecho()) saber.push({ sec: 'test', t: 'Test de conocimiento: aún no lo has hecho. Te dice qué conceptos repasar.' });
    return { falta: falta, cohe: cohe, saber: saber };
  }
  function lab(list, id) { for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i][1]; return id || ''; }

  /* ---------------- Constelaciones ---------------- */
  function constel(a, pr) {
    var s = SH[a.sh], n = s.p.length, lit = Math.round(pr.p * n), h = '';
    s.e.forEach(function (e, i) { var A = s.p[e[0]], B = s.p[e[1]], on = e[0] < lit && e[1] < lit; h += '<line class="' + (on ? 'on' : '') + '" pathLength="1" style="--i:' + i + '" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '"/>'; });
    s.p.forEach(function (p, i) { var on = i < lit; h += '<circle class="' + (on ? 'on' : '') + '" style="--i:' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (on ? 2.9 : 2.1) + '"/>'; });
    return '<svg viewBox="-4 -4 108 68" aria-hidden="true" focusable="false">' + h + '</svg>';
  }

  /* ---------------- Interfaz ---------------- */
  var root = null, view = 'mapa', cur = '', hub = 'inv', lastFocus = null, rev = null;
  function status(m) { var s = root && root.querySelector('.v3mp-saved'); if (s) { s.textContent = ''; setTimeout(function () { s.textContent = m; }, 30); } }
  function ensureRoot() {
    if (root && root.isConnected) return root;
    root = document.createElement('div'); root.className = 'v3mp'; root.id = 'v3mp';
    root.innerHTML = '<div class="v3mp-box" role="dialog" aria-modal="true" aria-labelledby="v3mp-t"><header class="v3mp-hd"></header><div class="v3mp-bd" tabindex="-1"></div><footer class="v3mp-ft"><p class="v3mp-saved" role="status" aria-live="polite"></p><p class="v3mp-pie"></p></footer></div>';
    document.body.appendChild(root);
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onInput); root.addEventListener('keydown', onKey);
    root.addEventListener('mousedown', function (e) { if (e.target === root) close(); });
    return root;
  }
  function hd() {
    var a = APB[cur], H = HUB[hub], t = totalPl(hub);
    var back = view !== 'mapa' ? '<button type="button" class="v3mp-ib" data-mp="mapa" aria-label="Volver a ' + H.n + '">‹</button>' : '<span class="v3hub-hio" aria-hidden="true">' + ico(hub) + '</span>';
    var tt = view === 'ap' && a ? a.n : view === 'rev' ? 'Revisión de tu plan' : H.n;
    var sub = view === 'ap' && a ? H.n + ' · ' + (a.id === 'trd.info' || a.id === 'inv.pasos' ? 'Entiende' : a.id === 'inv.saber' || /revision$/.test(a.id) ? 'Sigue y revisa' : 'Monta tu plan') : view === 'rev' ? H.n + ' · Orión revisa, tú decides' : H.sub;
    return back + '<div class="v3mp-tt"><small>' + esc(sub) + '</small><h2 id="v3mp-t">' + esc(tt) + '</h2></div>' +
      (P.quiere[hub] ? '<span class="v3mp-pct" style="--p:' + t + '" role="img" aria-label="Tu plan de ' + (hub === 'inv' ? 'inversión' : 'trading') + ' completado al ' + t + ' %"><b>' + t + '</b><small>%</small></span>' : '') +
      '<button type="button" class="v3mp-ib v3mp-x" data-mp="close" aria-label="Cerrar ' + H.n + '">×</button>';
  }
  function render(focusSel) {
    if (!root) return;
    var bd = root.querySelector('.v3mp-bd'), keep = bd.scrollTop;
    root.querySelector('.v3mp-hd').innerHTML = hd();
    root.querySelector('.v3mp-pie').textContent = PIE() + ' Tus datos se quedan en este navegador.';
    root.setAttribute('data-hub', hub);
    bd.innerHTML = view === 'ap' ? vAp(APB[cur]) : view === 'rev' ? vRev() : vHub(hub);
    if (focusSel === 'top') { bd.scrollTop = 0; var h = root.querySelector('#v3mp-t'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    else { bd.scrollTop = keep; if (focusSel) { var f = root.querySelector(focusSel); if (f) f.focus({ preventScroll: false }); } }
  }
  // Pantalla de Inversión o de Trading: «sigue por aquí» y los subapartados en tres pasos.
  function nextAp(pl) {
    var ids = []; HUB[pl].g.forEach(function (g) { g.it.forEach(function (x) { if (x.ap && x.ap !== 'inv.saber') ids.push(x.ap); }); });
    var order = pl === 'inv' ? ['inv.objetivo', 'inv.pasos', 'inv.ahorro', 'inv.estr', 'inv.cartera', 'inv.revision'] : ids;
    for (var i = 0; i < order.length; i++) if (prog(order[i]).p < 1) return order[i];
    return null;
  }
  function tile(x, i) {
    if (x.ap) {
      var a = APB[x.ap], pr = prog(a.id), st = P.quiere[a.pl] ? pr.d + ' de ' + pr.n : 'Sin empezar';
      return '<button type="button" class="v3hub-t' + (P.quiere[a.pl] && pr.p >= 1 ? ' full' : '') + '" data-mp="ap" data-id="' + a.id + '" style="--d:' + i + '" aria-label="' + esc(a.n + '. ' + x.d + '. Tu plan: ' + st) + '">' +
        '<span class="v3hub-v">' + constel(a, P.quiere[a.pl] ? pr : { p: 0 }) + '</span><b>' + esc(a.n) + '</b><small>' + esc(x.d) + '</small>' +
        '<span class="v3hub-st"><em class="v3hub-tag plan">Tu plan</em><span>' + esc(st) + '</span></span><i class="v3mp-bar" aria-hidden="true"><i style="width:' + (P.quiere[a.pl] ? Math.round(pr.p * 100) : 0) + '%"></i></i></button>';
    }
    var f = INF[x.go], v = !!P.vistos[x.go];
    return '<button type="button" class="v3hub-t info" data-mp="info" data-id="' + x.go + '" style="--d:' + i + '" aria-label="' + esc(f.n + '. ' + f.d + '. Para aprender' + (v ? ', ya lo has abierto' : '')) + '">' +
      '<span class="v3hub-v"><i class="v3hub-io">' + ico(f.ic) + '</i></span><b>' + esc(f.n) + '</b><small>' + esc(f.d) + '</small>' +
      '<span class="v3hub-st"><em class="v3hub-tag info">Aprender</em><span>' + (v ? 'Visto' : 'Sin abrir') + '</span></span></button>';
  }
  function vHub(pl) {
    var H = HUB[pl], on = !!P.quiere[pl], nx = nextAp(pl), i = 0;
    var h = '<div class="v3hub v3hub-' + pl + (pl === 'trd' ? ' v3mp-trd' : '') + '">';
    h += '<p class="v3mp-intro">' + md(pl === 'inv' ? 'Todo lo que necesitas para invertir, en un sitio. **Entiende** los productos, **monta tu plan** con tus datos y **sigue** el mercado. Orión explica y revisa; **no rellena cifras ni elige por ti.**' : 'Todo lo que necesitas para el trading, en un sitio. **Entiende** los riesgos, **monta tu plan** con tus reglas y **revísalo** con tus datos. Orión explica y revisa; **no rellena cifras ni elige por ti.**') + '</p>';
    if (pl === 'trd' && menor()) h += '<p class="v3mp-warn">' + md('Has indicado que eres menor de edad: tu plan de trading es **para practicar en simulado**. En España, por lo general, para operar con dinero real hace falta ser mayor de edad.') + '</p>';
    if (nx) {
      var a = APB[nx], pr = prog(nx);
      h += '<div class="v3hub-next"><span class="v3hub-nv">' + constel(a, on ? pr : { p: 0 }) + '</span><div><small>' + (on ? 'Sigue por aquí' : 'Empieza por aquí') + '</small><b>' + esc(a.n) + '</b><span>' + (on ? pr.d + ' de ' + pr.n + ' completado' : 'El primer paso de tu plan') + '</span></div>' +
        '<button type="button" class="v3mp-btn pri" data-mp="ap" data-id="' + nx + '">' + (on ? 'Continuar' : 'Empezar') + '</button></div>';
    } else h += '<div class="v3hub-next ok"><div><small>Tu plan</small><b>Has completado todos los apartados</b><span>Revísalo y fija cuándo volverás a mirarlo.</span></div><button type="button" class="v3mp-btn pri" data-mp="revisar">Revisar</button></div>';
    H.g.forEach(function (g, gi) {
      h += '<section class="v3hub-g" aria-label="' + esc((gi + 1) + '. ' + g.n) + '"><h3><i aria-hidden="true">' + (gi + 1) + '</i>' + esc(g.n) + '<small>' + esc(g.d) + '</small></h3><div class="v3hub-grid">';
      g.it.forEach(function (x) { h += tile(x, i++); });
      h += '</div></section>';
    });
    if (on) h += '<div class="v3mp-acts"><button type="button" class="v3mp-btn pri" data-mp="revisar">Revisar mi plan de ' + (pl === 'inv' ? 'inversión' : 'trading') + '</button><button type="button" class="v3mp-btn" data-mp="copiar">Copiar plan</button><button type="button" class="v3mp-btn" data-mp="txt">Descargar texto</button><button type="button" class="v3mp-btn" data-mp="csv">Descargar CSV</button></div>';
    var o = pl === 'inv' ? 'trd' : 'inv';
    h += '<button type="button" class="v3hub-sw" data-mp="hub" data-id="' + o + '" style="--hc:' + HUB[o].c + '"><i class="v3hub-io">' + ico(o) + '</i><span><small>Ir al otro apartado</small><b>' + HUB[o].n + '</b></span><em aria-hidden="true">›</em></button>';
    return h + '</div>';
  }
  function field(path, label, opt) {
    opt = opt || {}; var v = getP(P, path); v = v == null ? '' : v; var id = 'v3mp-' + path.replace(/\./g, '-');
    var lab = '<label for="' + id + '">' + esc(label) + '</label>' + (opt.ex ? '<p class="v3mp-ex">' + md(opt.ex) + '</p>' : '');
    var inp = opt.area ? '<textarea id="' + id + '" data-k="' + path + '" rows="' + (opt.rows || 3) + '" placeholder="' + esc(opt.ph || 'Escríbelo con tus palabras') + '">' + esc(v) + '</textarea>'
      : opt.sel ? '<select id="' + id + '" data-k="' + path + '"><option value="">Elige…</option>' + opt.sel.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'
      : '<input id="' + id + '" data-k="' + path + '" type="' + (opt.type || 'text') + '"' + (opt.mode ? ' inputmode="' + opt.mode + '"' : '') + ' value="' + esc(v) + '" placeholder="' + esc(opt.ph || 'Escríbelo tú') + '" autocomplete="off">';
    return '<div class="v3mp-f">' + lab + inp + '</div>';
  }
  function askBtn(a) { return '<button type="button" class="v3mp-btn gh v3mp-ask" data-mp="ask" data-id="' + a.id + '">Preguntar a Orión sobre esto</button>'; }
  function misLineas(id) {
    var L = lineas(id);
    return '<div class="v3mp-lines"><h4>Mis líneas</h4>' + (L.length ? '<ul>' + L.map(function (l, i) { return '<li><input type="text" data-k="lineas.' + lk(id) + '.' + i + '.t" value="' + esc(l.t) + '" aria-label="Línea ' + (i + 1) + '"><button type="button" class="v3mp-ib sm" data-mp="dline" data-id="' + id + '" data-i="' + i + '" aria-label="Borrar la línea ' + (i + 1) + '">×</button></li>'; }).join('') + '</ul>' : '<p class="v3mp-mut">Aún no has añadido líneas. También puedes pedírselo a Orión en el chat: «añade una línea: …».</p>') +
      '<button type="button" class="v3mp-btn gh" data-mp="aline" data-id="' + id + '">+ Añadir una línea</button></div>';
  }
  function vAp(a) {
    if (!a) return vHub(hub);
    var pr = prog(a.id), h = '<div class="v3mp-aph' + (a.pl === 'trd' ? ' trd' : '') + '">' + constel(a, pr) + '<div><p class="v3mp-prog"><b>' + pr.d + ' de ' + pr.n + '</b> completado</p><i class="v3mp-bar" aria-hidden="true"><i style="width:' + Math.round(pr.p * 100) + '%"></i></i></div></div>';
    h += '<div class="v3mp-orion"><small>Orión te explica</small><p>' + md(a.ex) + '</p>' + fuentes(a.f) + '</div>';
    if (REL[a.id]) h += '<div class="v3hub-rel"><span>Aprende más</span>' + REL[a.id].map(function (k) { var f = INF[k]; return '<button type="button" class="v3hub-chip" data-mp="info" data-id="' + k + '">' + ico(f.ic) + esc(f.n) + '<em aria-hidden="true">›</em></button>'; }).join('') + '</div>';
    h += AREN[a.id]();
    if (a.id !== 'inv.pasos' && a.id !== 'inv.saber') h += misLineas(a.id);
    h += '<div class="v3mp-foot">' + askBtn(a) + '<button type="button" class="v3mp-btn gh" data-mp="mapa">‹ Volver a ' + HUB[a.pl].n + '</button></div>';
    return h;
  }
  var AREN = {
    'inv.objetivo': function () {
      var o = P.inv.objetivo;
      return '<fieldset class="v3mp-fs"><legend>Mi objetivo</legend><div class="v3mp-chips">' + OBJ.map(function (x) { return '<button type="button" class="v3mp-chip" data-mp="set" data-k="inv.objetivo.tipo" data-v="' + x[0] + '" aria-pressed="' + (o.tipo === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></fieldset>' +
        field('inv.objetivo.texto', 'Mi objetivo, con mis palabras', { area: true, rows: 2, ph: 'Por ejemplo: para qué quieres este dinero' }) +
        '<fieldset class="v3mp-fs"><legend>Mi plazo</legend><div class="v3mp-chips">' + PLAZOS.map(function (x) { return '<button type="button" class="v3mp-chip" data-mp="set" data-k="inv.objetivo.plazo" data-v="' + x[0] + '" aria-pressed="' + (o.plazo === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></fieldset>' +
        '<div class="v3mp-2">' + field('inv.objetivo.fecha', 'Fecha del objetivo (si la tiene)', { type: 'month' }) + field('inv.objetivo.cuantia', 'Cantidad que quiero reunir (si la sé)', { mode: 'decimal', ph: 'Tu cifra, si la tienes' }) + '</div>';
    },
    'inv.pasos': function () {
      var L = P.inv.pasos;
      return '<ol class="v3mp-steps">' + L.map(function (p, i) {
        var d = PASO[p.id];
        return '<li class="' + (p.hecho ? 'ok' : '') + '"><div class="v3mp-row"><label class="v3mp-ck"><input type="checkbox" data-k="inv.pasos.' + i + '.hecho"' + (p.hecho ? ' checked' : '') + '><span class="v3mp-sr">Hecho</span></label>' +
          '<input type="text" class="v3mp-stin" data-k="inv.pasos.' + i + '.t" value="' + esc(p.t) + '" aria-label="Paso ' + (i + 1) + '">' +
          '<span class="v3mp-mv"><button type="button" class="v3mp-ib sm" data-mp="up" data-i="' + i + '" aria-label="Subir el paso ' + (i + 1) + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="v3mp-ib sm" data-mp="down" data-i="' + i + '" aria-label="Bajar el paso ' + (i + 1) + '"' + (i < L.length - 1 ? '' : ' disabled') + '>↓</button>' +
          (d ? '' : '<button type="button" class="v3mp-ib sm" data-mp="dpaso" data-i="' + i + '" aria-label="Borrar el paso ' + (i + 1) + '">×</button>') + '</span></div>' +
          (d ? '<p class="v3mp-ex">' + md(d.d) + '</p>' + fuentes(d.f) + (d.ap ? '<button type="button" class="v3mp-lnk" data-mp="ap" data-id="' + d.ap + '">Ir a «' + esc(APB[d.ap].n) + '»</button>' : '') : '<p class="v3mp-ex v3mp-mut">Paso tuyo.</p>') + '</li>';
      }).join('') + '</ol><button type="button" class="v3mp-btn gh" data-mp="apaso">+ Añadir un paso mío</button>';
    },
    'inv.ahorro': function () {
      var A = P.inv.ahorro, h = '<h4>Métodos para ahorrar</h4><p class="v3mp-ex">' + md('Marca los que vas a usar. Orión no elige por ti.') + '</p><div class="v3mp-cards">';
      METODOS.forEach(function (m) { h += '<div class="v3mp-card"><label class="v3mp-ck2"><input type="checkbox" data-k="inv.ahorro.metodos.' + m.id + '"' + (A.metodos[m.id] ? ' checked' : '') + '><b>' + esc(m.n) + '</b></label><p>' + md(m.c) + '</p><p><span class="v3mp-pro">A favor</span> ' + md(m.pro) + '</p><p><span class="v3mp-con">En contra</span> ' + md(m.con) + '</p></div>'; });
      h += '</div>' + field('inv.ahorro.otro', 'Otro método (si usas uno distinto)', { ph: 'Descríbelo con tus palabras' });
      h += '<h4>Mi calendario de ahorro</h4><p class="v3mp-ex">' + md('Una fila por mes. **Los importes y las fechas los pones tú.**') + '</p>';
      h += '<table class="v3mp-tb"><thead><tr><th scope="col">Mes</th><th scope="col">Día</th><th scope="col">Importe</th><th scope="col">Dónde o cómo</th><th scope="col">Hecho</th><th scope="col"><span class="v3mp-sr">Borrar</span></th></tr></thead><tbody>' +
        (A.filas.length ? A.filas.map(function (f, i) {
          var p = 'inv.ahorro.filas.' + i + '.', n = ' de la fila ' + (i + 1);
          return '<tr><td data-l="Mes"><input type="month" data-k="' + p + 'mes" value="' + esc(f.mes) + '" aria-label="Mes' + n + '"></td><td data-l="Día"><input type="text" inputmode="numeric" data-k="' + p + 'dia" value="' + esc(f.dia) + '" placeholder="Día" aria-label="Día' + n + '"></td><td data-l="Importe"><input type="text" inputmode="decimal" data-k="' + p + 'importe" value="' + esc(f.importe) + '" placeholder="Tu importe" aria-label="Importe' + n + '"></td><td data-l="Dónde o cómo"><input type="text" data-k="' + p + 'donde" value="' + esc(f.donde) + '" placeholder="Tus palabras" aria-label="Dónde o cómo' + n + '"></td><td data-l="Hecho"><input type="checkbox" data-k="' + p + 'hecho"' + (f.hecho ? ' checked' : '') + ' aria-label="Hecho' + n + '"></td><td data-l=""><button type="button" class="v3mp-ib sm" data-mp="drow" data-t="inv.ahorro.filas" data-i="' + i + '" aria-label="Borrar la fila ' + (i + 1) + '">×</button></td></tr>';
        }).join('') : '<tr class="v3mp-empty"><td colspan="6">Tu tabla está vacía. Añade tu primer mes.</td></tr>') + '</tbody></table>' +
        '<button type="button" class="v3mp-btn gh" data-mp="arow" data-t="inv.ahorro.filas">+ Añadir un mes</button>';
      h += '<h4>Calculadora neutra</h4><p class="v3mp-ex">' + md('**Total aportado = importe × número de meses.** Si quieres ver el efecto del tiempo, puedes escribir **tu propia** rentabilidad hipotética: el resultado es una simulación, no una previsión. Orión no propone ninguna cifra.') + '</p>' +
        '<div class="v3mp-3">' + field('inv.ahorro.calc.importe', 'Mi importe por mes (€)', { mode: 'decimal', ph: 'Tu importe' }) + field('inv.ahorro.calc.periodos', 'Número de meses', { mode: 'numeric', ph: 'Tus meses' }) + field('inv.ahorro.calc.rent', 'Rentabilidad hipotética anual (%), opcional', { mode: 'decimal', ph: 'Solo si quieres simular' }) + '</div>' +
        '<div class="v3mp-out" data-out="ahorro" aria-live="polite">' + outAhorro() + '</div>';
      return h;
    },
    'inv.estr': function () {
      var M = P.inv.estr.marcas, h = '<div class="v3mp-tw"><table class="v3mp-tb v3mp-cmp"><caption class="v3mp-sr">Comparativa de estrategias, sin orden de preferencia</caption><thead><tr><th scope="col">Estrategia</th><th scope="col">Cómo funciona</th><th scope="col">Qué supone</th><th scope="col">Esfuerzo y tiempo</th><th scope="col">Riesgos y límites</th><th scope="col">Plazo según la fuente</th><th scope="col">Mi elección</th></tr></thead><tbody>';
      ESTR.forEach(function (s) {
        var m = M[s.id] || '';
        h += '<tr' + (m ? ' class="on"' : '') + '><th scope="row" data-l="Estrategia">' + esc(s.n) + '</th><td data-l="Cómo funciona">' + md(s.como) + '</td><td data-l="Qué supone">' + md(s.supone) + '</td><td data-l="Esfuerzo y tiempo">' + md(s.esf) + '</td><td data-l="Riesgos y límites">' + md(s.riesgo) + fuentes(s.f) + '</td><td data-l="Plazo según la fuente">' + md(s.hz) + '</td>' +
          '<td data-l="Mi elección"><div class="v3mp-seg" role="group" aria-label="Mi elección para ' + esc(s.n) + '">' + [['', 'Nada'], ['estudiar', 'Estudiarla'], ['usar', 'Usarla']].map(function (o) { return '<button type="button" class="v3mp-chip sm" data-mp="set" data-k="inv.estr.marcas.' + s.id + '" data-v="' + o[0] + '" aria-pressed="' + (m === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></td></tr>';
      });
      h += '</tbody></table></div><p class="v3mp-fine">Las estrategias aparecen sin orden de preferencia. Ninguna es «la mejor».</p>';
      return h + field('inv.estr.porque', 'Por qué elijo esta estrategia (con mis palabras)', { area: true, rows: 3, ph: 'Qué te ha convencido y qué dudas tienes' });
    },
    'inv.cartera': function () {
      var C = P.inv.cartera, h = '<p class="v3mp-ex">' + md('Una fila por inversión. **Los productos, los importes y los porcentajes los escribes tú.** Si aún no inviertes, deja el importe vacío y escribe solo el porcentaje que quieres.') + '</p>';
      h += '<div class="v3mp-tw"><table class="v3mp-tb v3mp-car"><thead><tr><th scope="col">Tipo</th><th scope="col">Qué es (con tus palabras)</th><th scope="col">Importe ahora (€)</th><th scope="col">% que quiero</th><th scope="col"><span class="v3mp-sr">Borrar</span></th></tr></thead><tbody>' +
        (C.filas.length ? C.filas.map(function (f, i) {
          var p = 'inv.cartera.filas.' + i + '.', n = ' de la fila ' + (i + 1);
          return '<tr><td data-l="Tipo"><select data-k="' + p + 'tipo" aria-label="Tipo' + n + '"><option value="">Elige el tipo…</option>' + CART.map(function (c) { return '<option value="' + c.id + '"' + (f.tipo === c.id ? ' selected' : '') + '>' + esc(c.n) + '</option>'; }).join('') + '</select></td>' +
            '<td data-l="Qué es (con tus palabras)"><input type="text" data-k="' + p + 'nombre" value="' + esc(f.nombre) + '" placeholder="Descríbelo con tus palabras" aria-label="Qué es' + n + '"></td>' +
            '<td data-l="Importe ahora (€)"><input type="text" inputmode="decimal" data-k="' + p + 'importe" value="' + esc(f.importe) + '" placeholder="Tu importe" aria-label="Importe ahora en euros' + n + '"></td>' +
            '<td data-l="% que quiero"><input type="text" inputmode="decimal" data-k="' + p + 'pct" value="' + esc(f.pct) + '" placeholder="Tu %" aria-label="Porcentaje que quiero' + n + '"></td>' +
            '<td data-l=""><button type="button" class="v3mp-ib sm" data-mp="drow" data-t="inv.cartera.filas" data-i="' + i + '" aria-label="Borrar la fila ' + (i + 1) + '">×</button></td></tr>';
        }).join('') : '<tr class="v3mp-empty"><td colspan="5">Aún no has apuntado nada. Añade tu primera fila.</td></tr>') + '</tbody></table></div>' +
        '<button type="button" class="v3mp-btn gh" data-mp="arow" data-t="inv.cartera.filas">+ Añadir una fila</button>';
      h += '<h4>Mi mezcla en un gráfico</h4><div class="v3mp-out" data-out="cartera" aria-live="polite">' + outCartera() + '</div>';
      h += '<p class="v3mp-ex">' + md('Orión no valora la mezcla que escribes ni propone otra: es una decisión tuya. Solo comprueba que los porcentajes sumen 100 y que encajen con el plazo de tu objetivo. Para entender cada tipo de producto, ábrelo en el sector **Tipos de inversión**.') + '</p>';
      return h + field('inv.cartera.notas', 'Mis notas (por qué esta mezcla y qué dudas tengo)', { area: true, rows: 3, ph: 'Escríbelo con tus palabras' });
    },
    'inv.saber': function () {
      var h = '<ul class="v3mp-know">';
      SECT.forEach(function (s) { var ok = !!P.vistos[s.id]; h += '<li class="' + (ok ? 'ok' : '') + '"><span class="v3mp-dot" aria-hidden="true"></span><div><b>' + esc(s.n) + '</b><p>' + md(s.why) + '</p></div>' + (ok ? '<span class="v3mp-okt">Abierto</span>' : '<button type="button" class="v3mp-btn sm" data-mp="go" data-id="' + s.id + '">Ir al sector</button>') + '</li>'; });
      var th = testHecho(); h += '<li class="' + (th ? 'ok' : '') + '"><span class="v3mp-dot" aria-hidden="true"></span><div><b>Test de conocimiento</b><p>Seis preguntas para saber qué conceptos repasar.</p></div>' + (th ? '<span class="v3mp-okt">Hecho</span>' : '<button type="button" class="v3mp-btn sm" data-mp="go" data-id="test">Hacer el test</button>') + '</li></ul>';
      var pend = SECT.filter(function (s) { return !P.vistos[s.id]; }).length + (th ? 0 : 1);
      return '<p class="v3mp-ex">' + (pend ? md('Te quedan **' + pend + '** por ver. La lista se actualiza sola cuando abres cada sector.') : md('Has abierto todos los sectores. Puedes volver a cualquiera cuando quieras.')) + '</p>' + h;
    },
    'inv.revision': function () {
      var R = P.inv.revision;
      var h = '<div class="v3mp-2">' + field('inv.revision.cada', 'Cada cuánto revisaré mi plan', { sel: [['mes', 'Cada mes'], ['trimestre', 'Cada 3 meses'], ['semestre', 'Cada 6 meses'], ['anio', 'Cada año'], ['otra', 'Otra frecuencia (la escribo en mis líneas)']] }) + field('inv.revision.proxima', 'Próxima revisión', { type: 'date' }) + '</div>';
      h += '<h4>Mis criterios para replantear el plan</h4><p class="v3mp-ex">' + md('Escribe hoy qué te haría replantearlo. Los pones tú: Orión solo explica por qué conviene fijarlos antes.') + '</p><ul class="v3mp-crit">' +
        R.criterios.map(function (c, i) { return '<li><input type="text" data-k="inv.revision.criterios.' + i + '.t" value="' + esc(c.t) + '" placeholder="Tu criterio" aria-label="Criterio ' + (i + 1) + '"><button type="button" class="v3mp-ib sm" data-mp="drow" data-t="inv.revision.criterios" data-i="' + i + '" aria-label="Borrar el criterio ' + (i + 1) + '">×</button></li>'; }).join('') + '</ul>' +
        '<button type="button" class="v3mp-btn gh" data-mp="arow" data-t="inv.revision.criterios">+ Añadir un criterio</button>';
      return h;
    },
    'trd.info': function () {
      var I = P.trd.info, h = '<ul class="v3mp-info">';
      INFO.forEach(function (it) {
        h += '<li class="' + (I[it.id] ? 'ok' : '') + '"><label class="v3mp-ck2"><input type="checkbox" data-k="trd.info.' + it.id + '"' + (I[it.id] ? ' checked' : '') + '><b>' + esc(it.n) + '</b><small>Ya me he informado</small></label><p>' + md(it.d) + '</p>';
        if (it.dato) h += DATOS.map(function (d) { return '<div class="v3mp-dato"><span class="oe-tag oe-tag-real">DATO REAL · ' + esc(d.who) + ' · ' + esc(d.when) + '</span><p>' + md(d.t) + '</p>' + fuentes([d.f]) + '</div>'; }).join('');
        h += fuentes(it.f) + '<button type="button" class="v3mp-lnk" data-mp="askq" data-q="' + esc(it.q) + '">Preguntar a Orión: ' + esc(it.q) + '</button></li>';
      });
      return h + '</ul>';
    },
    'trd.psico': function () {
      var S = P.trd.psico;
      var h = '<h4>Mis reglas «si pasa esto, hago esto»</h4><div class="v3mp-dato"><span class="oe-tag oe-tag-ej">EJEMPLO · Sara, perfil ficticio</span><p>' + md('Sara escribió: «Si pierdo varias operaciones seguidas, paro hasta el día siguiente y anoto qué pasó». Es un ejemplo del formato, no de lo que tú debes escribir.') + '</p></div>';
      h += '<table class="v3mp-tb"><thead><tr><th scope="col">Si pasa esto…</th><th scope="col">…entonces hago esto</th><th scope="col"><span class="v3mp-sr">Borrar</span></th></tr></thead><tbody>' + S.reglas.map(function (r, i) {
        var p = 'trd.psico.reglas.' + i + '.'; return '<tr><td data-l="Si pasa esto…"><input type="text" data-k="' + p + 'si" value="' + esc(r.si) + '" placeholder="La situación" aria-label="Situación de la regla ' + (i + 1) + '"></td><td data-l="…entonces hago esto"><input type="text" data-k="' + p + 'hago" value="' + esc(r.hago) + '" placeholder="Lo que harás" aria-label="Acción de la regla ' + (i + 1) + '"></td><td data-l=""><button type="button" class="v3mp-ib sm" data-mp="drow" data-t="trd.psico.reglas" data-i="' + i + '" aria-label="Borrar la regla ' + (i + 1) + '">×</button></td></tr>';
      }).join('') + '</tbody></table><button type="button" class="v3mp-btn gh" data-mp="arow" data-t="trd.psico.reglas">+ Añadir una regla</button>';
      h += field('trd.psico.rutina', 'Mi rutina antes, durante y después de operar', { area: true, ex: 'Una rutina fija reduce las decisiones improvisadas.' });
      h += field('trd.psico.limites', 'Mis límites emocionales: cuándo no opero', { area: true, ex: 'Por ejemplo, el estado en que sabes que decides peor (cansancio, enfado, prisa).' });
      h += field('trd.psico.diario', 'Cómo llevaré mi diario emocional', { area: true, ex: 'Qué apuntarás de cada operación además del resultado: qué sentías y si seguiste tu plan.' });
      h += field('trd.psico.racha', 'Qué haré tras una racha mala', { area: true, ex: 'Decidirlo ahora, con calma, evita decidirlo en caliente después de perder.' });
      return h;
    },
    'trd.tecnico': function () {
      var h = '<div class="v3mp-2">' + field('trd.tecnico.mercado', 'Mercado que estudiaré', { ph: 'Por ejemplo: bolsa, divisas…' }) + field('trd.tecnico.activo', 'Activo', { ph: 'El que tú elijas' }) + '</div>';
      h += field('trd.tecnico.marco', 'Marco temporal', { sel: MARCOS, ex: 'Cuánto dura cada operación. Cuanto más corto, más decisiones y más presión. Los estilos se explican en el sector «Estilos de trading».' });
      h += field('trd.tecnico.enfoque', 'Enfoque', { sel: ENFOQUES, ex: 'Los enfoques que Orión enseña con casos simulados. Pregúntale por cualquiera antes de elegir.' });
      if (P.trd.tecnico.enfoque === 'otro') h += field('trd.tecnico.enfoqueOtro', 'Mi enfoque, con mis palabras', { area: true, rows: 2 });
      h += field('trd.tecnico.entrada', 'Condiciones de entrada', { area: true, ex: 'Qué tiene que pasar, exactamente, para que entres. Si no se cumplen todas, no hay operación.' });
      h += '<div class="v3mp-2">' + field('trd.tecnico.salidaMal', 'Salida si sale mal (stop)', { area: true, ex: 'Dónde y por qué cierras si el precio va en tu contra.' }) + field('trd.tecnico.salidaBien', 'Salida si sale bien', { area: true, ex: 'Cuándo recoges el resultado si el precio va a tu favor.' }) + '</div>';
      h += field('trd.tecnico.horario', 'Días y horas en que opero', { ph: 'Tu horario' });
      return h;
    },
    'trd.riesgo': function () {
      var h = '<div class="v3mp-2">' + field('trd.riesgo.porOp', 'Riesgo máximo por operación', { ph: 'Tu valor (por ejemplo, en % de tu cuenta)', ex: 'Lo que perderías si salta tu stop, normalmente como porcentaje de tu cuenta.' }) +
        field('trd.riesgo.br', 'Relación beneficio/riesgo mínima que exijo', { ph: 'Tu valor', ex: 'Cuánto esperas ganar si sale bien comparado con lo que arriesgas. Se suele expresar en R: 1R es lo que arriesgas en esa operación.' }) + '</div>';
      h += '<div class="v3mp-2">' + field('trd.riesgo.diaria', 'Pérdida máxima diaria', { ph: 'Tu tope del día', ex: 'Al llegar a ella, dejas de operar ese día.' }) + field('trd.riesgo.semanal', 'Pérdida máxima semanal', { ph: 'Tu tope de la semana', ex: 'Al llegar a ella, dejas de operar esa semana.' }) + '</div>';
      h += field('trd.riesgo.metodo', 'Cómo calcularé el tamaño de posición', { sel: [['fijo', 'Riesgo fijo por operación (el tamaño depende de la distancia al stop)'], ['tamano', 'Tamaño fijo por operación'], ['otro', 'Otro (lo explico en mis líneas)']], ex: 'Con riesgo fijo: **tamaño = (cuenta × riesgo por operación) ÷ distancia entre la entrada y el stop.** Así, si el stop está más lejos, la posición es más pequeña y lo que arriesgas no cambia.' });
      h += field('trd.riesgo.apal', 'Apalancamiento que me permito', { ph: 'Tu límite, o «sin apalancamiento»', ex: 'El apalancamiento multiplica ganancias y pérdidas: con él se puede perder todo lo que pongas, y rápido.' });
      h += '<h4>Calcula el tamaño con tus datos</h4><div class="v3mp-4">' + field('trd.riesgo.calc.capital', 'Mi cuenta (€)', { mode: 'decimal', ph: 'Tu cifra' }) + field('trd.riesgo.calc.pct', 'Mi riesgo por operación (%)', { mode: 'decimal', ph: 'Tu cifra' }) + field('trd.riesgo.calc.ent', 'Entrada', { mode: 'decimal', ph: 'Precio' }) + field('trd.riesgo.calc.stop', 'Stop', { mode: 'decimal', ph: 'Precio' }) + '</div><div class="v3mp-out" data-out="riesgo" aria-live="polite">' + outRiesgo() + '</div>';
      h += '<div class="v3mp-dato"><span class="oe-tag oe-tag-ej">EJEMPLO · Marcos, perfil ficticio</span><p>' + md('Marcos practica con una cuenta simulada de 1.000 € y en su plan escribió un 1 % por operación: arriesgaría 10 €. Si entra a 50 € con el stop en 48 €, la distancia es de 2 €, así que su tamaño sería 10 ÷ 2 = 5 unidades. **El 1 % es la cifra de un personaje inventado para el ejemplo, no una recomendación: la tuya la decides tú.**') + '</p></div>';
      return h;
    },
    'trd.diario': function () {
      var D = P.trd.diario, mn = menor();
      var h = '<p class="v3mp-ex">' + md('**R de una operación** = resultado ÷ riesgo inicial. Compra: (salida − entrada) ÷ (entrada − stop). Venta: (entrada − salida) ÷ (stop − entrada).') + '</p>';
      h += '<div class="v3mp-tw"><table class="v3mp-tb v3mp-dia"><thead><tr><th scope="col">Fecha</th><th scope="col">Activo</th><th scope="col">Dirección</th><th scope="col">Entrada</th><th scope="col">Stop</th><th scope="col">Salida</th><th scope="col">R</th><th scope="col">Modo</th><th scope="col">Nota</th><th scope="col"><span class="v3mp-sr">Borrar</span></th></tr></thead><tbody>' +
        (D.length ? D.map(function (d, i) {
          var p = 'trd.diario.' + i + '.', n = ' de la operación ' + (i + 1), r = rOf(d);
          return '<tr><td data-l="Fecha"><input type="date" data-k="' + p + 'fecha" value="' + esc(d.fecha) + '" aria-label="Fecha' + n + '"></td><td data-l="Activo"><input type="text" data-k="' + p + 'activo" value="' + esc(d.activo) + '" aria-label="Activo' + n + '"></td>' +
            '<td data-l="Dirección"><select data-k="' + p + 'dir" aria-label="Dirección' + n + '"><option value="larga"' + (d.dir !== 'corta' ? ' selected' : '') + '>Compra</option><option value="corta"' + (d.dir === 'corta' ? ' selected' : '') + '>Venta</option></select></td>' +
            '<td data-l="Entrada"><input type="text" inputmode="decimal" data-k="' + p + 'ent" value="' + esc(d.ent) + '" aria-label="Entrada' + n + '"></td><td data-l="Stop"><input type="text" inputmode="decimal" data-k="' + p + 'stop" value="' + esc(d.stop) + '" aria-label="Stop' + n + '"></td><td data-l="Salida"><input type="text" inputmode="decimal" data-k="' + p + 'sal" value="' + esc(d.sal) + '" aria-label="Salida' + n + '"></td>' +
            '<td data-l="R"><output data-out="r-' + i + '">' + (isFinite(r) ? fmt(r, 2) : '—') + '</output></td>' +
            '<td data-l="Modo">' + (mn ? '<span class="v3mp-mut">Simulado</span>' : '<select data-k="' + p + 'modo" aria-label="Modo' + n + '"><option value="simulado"' + (d.modo !== 'real' ? ' selected' : '') + '>Simulado</option><option value="real"' + (d.modo === 'real' ? ' selected' : '') + '>Real</option></select>') + '</td>' +
            '<td data-l="Nota"><input type="text" data-k="' + p + 'nota" value="' + esc(d.nota) + '" placeholder="Qué pasó y qué sentí" aria-label="Nota' + n + '"></td><td data-l=""><button type="button" class="v3mp-ib sm" data-mp="drow" data-t="trd.diario" data-i="' + i + '" aria-label="Borrar la operación ' + (i + 1) + '">×</button></td></tr>';
        }).join('') : '<tr class="v3mp-empty"><td colspan="10">Aún no hay operaciones. Añade la primera cuando practiques.</td></tr>') + '</tbody></table></div><button type="button" class="v3mp-btn gh" data-mp="arow" data-t="trd.diario">+ Añadir una operación</button>';
      h += '<h4>Mis estadísticas</h4><div class="v3mp-out" data-out="diario" aria-live="polite">' + outDiario() + '</div>';
      h += '<p class="v3mp-ex">' + md('**Porcentaje de aciertos** = operaciones con R positivo ÷ total. **Resultado medio** = suma de R ÷ número de operaciones. **Expectativa** = % de aciertos × ganancia media − % de fallos × pérdida media (en R). **Drawdown máximo** = la mayor caída del resultado acumulado desde un máximo anterior (en R).') + '</p>';
      return h;
    },
    'trd.revision': function () {
      var h = field('trd.revision.semanal', 'Qué revisaré cada semana', { area: true, ex: 'Por ejemplo, si seguiste tus reglas en cada operación, no solo el resultado.' });
      h += field('trd.revision.mensual', 'Qué revisaré cada mes', { area: true, ex: 'Tus estadísticas con tus datos y qué regla quieres mejorar.' });
      h += menor() ? '<div class="v3mp-warn">' + md('**Pasar de la práctica al dinero real:** en España, por lo general, hace falta ser mayor de edad para operar con dinero real. De momento, tu plan es para practicar en simulado.') + '</div>'
        : field('trd.revision.aReal', 'Mis criterios para pasar de la práctica al dinero real', { area: true, ex: 'Escríbelos antes de empezar, para que la decisión no dependa de una buena racha.' });
      h += field('trd.revision.parar', 'Mis criterios para parar', { area: true, ex: 'Qué te haría dejar de operar (o volver a la práctica) aunque tengas ganas de seguir.' });
      return h;
    }
  };
  function vRev() {
    rev = review(); var pre = hub + '.', mine = function (x) { return !x.ap || x.ap.indexOf(pre) === 0; };
    rev = { falta: rev.falta.filter(mine), cohe: rev.cohe.filter(mine), saber: rev.saber };
    var h = '<p class="v3mp-intro">' + md('Orión solo revisa **si tu plan está completo** y **si sus partes encajan entre sí**. No juzga si tu estrategia es buena, no predice resultados y no te dice qué cambiar en tu inversión.') + '</p>';
    function list(arr, cls, title) {
      if (!arr.length) return '';
      return '<section class="v3mp-rv ' + cls + '"><h3>' + title + ' <span>' + arr.length + '</span></h3><ul>' + arr.map(function (x) {
        var go = x.ap ? '<button type="button" class="v3mp-lnk" data-mp="ap" data-id="' + x.ap + '">Ir a «' + esc(APB[x.ap].n) + '»</button>' : x.sec ? '<button type="button" class="v3mp-lnk" data-mp="go" data-id="' + x.sec + '">' + (x.sec === 'test' ? 'Hacer el test' : 'Abrir «' + esc(INF[x.sec] ? INF[x.sec].n : x.sec) + '»') + '</button>' : '';
        return '<li><p>' + md(x.t) + '</p>' + (x.f && x.f.length ? fuentes(x.f) : '') + go + '</li>';
      }).join('') + '</ul></section>';
    }
    var body = list(rev.cohe, 'cohe', 'Revisa la coherencia') + list(rev.falta, 'falta', 'Falta por completar') + list(rev.saber, 'saber', 'Te falta informarte de');
    if (!body) body = '<p class="v3mp-okbig">' + md('Tu plan está completo y sus partes encajan entre sí. Recuerda revisarlo en la fecha que fijaste.') + '</p>';
    return h + body + '<div class="v3mp-foot"><button type="button" class="v3mp-btn gh" data-mp="mapa">‹ Volver a ' + HUB[hub].n + '</button></div>';
  }

  /* ---------------- Exportar ---------------- */
  function rowsExport() {
    var R = [], o = P.inv, t = P.trd;
    function add(pl, ap, campo, val) { val = txt(val); if (val) R.push([pl, ap, campo, val]); }
    var I = 'Inversión', T = 'Trading';
    if (P.quiere.inv) {
      add(I, 'Objetivo y plazo', 'Tipo', lab(OBJ, o.objetivo.tipo)); add(I, 'Objetivo y plazo', 'Mi objetivo', o.objetivo.texto); add(I, 'Objetivo y plazo', 'Plazo', lab(PLAZOS, o.objetivo.plazo)); add(I, 'Objetivo y plazo', 'Fecha', o.objetivo.fecha); add(I, 'Objetivo y plazo', 'Cantidad', o.objetivo.cuantia);
      o.pasos.forEach(function (p, i) { add(I, 'Orden de pasos', 'Paso ' + (i + 1) + (p.hecho ? ' (hecho)' : ''), p.t); });
      METODOS.forEach(function (m) { if (o.ahorro.metodos[m.id]) add(I, 'Cuándo y cómo ahorrar', 'Método', m.n); }); add(I, 'Cuándo y cómo ahorrar', 'Otro método', o.ahorro.otro);
      o.ahorro.filas.forEach(function (f, i) { add(I, 'Cuándo y cómo ahorrar', 'Mes ' + (i + 1), [f.mes, f.dia ? 'día ' + f.dia : '', f.importe ? f.importe + ' €' : '', f.donde, f.hecho ? 'hecho' : ''].filter(Boolean).join(' · ')); });
      ESTR.forEach(function (s) { var m = o.estr.marcas[s.id]; if (m) add(I, 'Estrategias de inversión', s.n, m === 'usar' ? 'La quiero usar' : 'La quiero estudiar'); }); add(I, 'Estrategias de inversión', 'Por qué', o.estr.porque);
      o.cartera.filas.forEach(function (f, i) { if (f.tipo || txt(f.nombre) || txt(f.importe) || txt(f.pct)) add(I, 'Mi cartera', 'Fila ' + (i + 1), [CARTB[f.tipo] ? CARTB[f.tipo].n : '', txt(f.nombre), txt(f.importe) ? txt(f.importe) + ' € ahora' : '', txt(f.pct) ? txt(f.pct) + ' % que quiero' : ''].filter(Boolean).join(' · ')); });
      add(I, 'Mi cartera', 'Notas', o.cartera.notas);
      add(I, 'Revisión', 'Cada cuánto', lab([['mes', 'Cada mes'], ['trimestre', 'Cada 3 meses'], ['semestre', 'Cada 6 meses'], ['anio', 'Cada año'], ['otra', 'Otra frecuencia']], o.revision.cada)); add(I, 'Revisión', 'Próxima revisión', o.revision.proxima);
      o.revision.criterios.forEach(function (c, i) { add(I, 'Revisión', 'Criterio ' + (i + 1), c.t); });
    }
    if (P.quiere.trd) {
      INFO.forEach(function (i) { add(T, 'Información previa', i.n, t.info[i.id] ? 'Informado' : 'Pendiente'); });
      t.psico.reglas.forEach(function (r, i) { if (txt(r.si) || txt(r.hago)) add(T, 'Psicotrading', 'Regla ' + (i + 1), 'Si ' + txt(r.si) + ' → ' + txt(r.hago)); });
      add(T, 'Psicotrading', 'Rutina', t.psico.rutina); add(T, 'Psicotrading', 'Límites', t.psico.limites); add(T, 'Psicotrading', 'Diario emocional', t.psico.diario); add(T, 'Psicotrading', 'Tras una racha mala', t.psico.racha);
      var k = t.tecnico; add(T, 'Plan técnico', 'Mercado', k.mercado); add(T, 'Plan técnico', 'Activo', k.activo); add(T, 'Plan técnico', 'Marco temporal', lab(MARCOS, k.marco)); add(T, 'Plan técnico', 'Enfoque', k.enfoque === 'otro' ? k.enfoqueOtro : lab(ENFOQUES, k.enfoque));
      add(T, 'Plan técnico', 'Entrada', k.entrada); add(T, 'Plan técnico', 'Salida si sale mal', k.salidaMal); add(T, 'Plan técnico', 'Salida si sale bien', k.salidaBien); add(T, 'Plan técnico', 'Horario', k.horario);
      var r = t.riesgo; add(T, 'Gestión del riesgo', 'Riesgo por operación', r.porOp); add(T, 'Gestión del riesgo', 'Pérdida máxima diaria', r.diaria); add(T, 'Gestión del riesgo', 'Pérdida máxima semanal', r.semanal);
      add(T, 'Gestión del riesgo', 'Tamaño de posición', lab([['fijo', 'Riesgo fijo por operación'], ['tamano', 'Tamaño fijo'], ['otro', 'Otro']], r.metodo)); add(T, 'Gestión del riesgo', 'Beneficio/riesgo mínimo', r.br); add(T, 'Gestión del riesgo', 'Apalancamiento permitido', r.apal);
      t.diario.forEach(function (d, i) { var rr = rOf(d); add(T, 'Operativa y registro', 'Operación ' + (i + 1), [d.fecha, d.activo, d.dir === 'corta' ? 'venta' : 'compra', 'entrada ' + txt(d.ent), 'stop ' + txt(d.stop), 'salida ' + txt(d.sal), isFinite(rr) ? fmt(rr, 2) + ' R' : 'R sin calcular', menor() ? 'simulado' : (d.modo || 'simulado'), d.nota].filter(Boolean).join(' · ')); });
      var s = stats(); if (s) add(T, 'Operativa y registro', 'Estadísticas (con tus datos, no es una predicción)', 'aciertos ' + fmt(s.pw * 100, 1) + ' % · medio ' + fmt(s.media, 2) + ' R · expectativa ' + fmt(s.exp, 2) + ' R · drawdown ' + fmt(s.dd, 2) + ' R');
      var v = t.revision; add(T, 'Revisión y mejora', 'Cada semana', v.semanal); add(T, 'Revisión y mejora', 'Cada mes', v.mensual); if (!menor()) add(T, 'Revisión y mejora', 'Pasar a dinero real', v.aReal); add(T, 'Revisión y mejora', 'Parar', v.parar);
    }
    Object.keys(P.lineas).forEach(function (k) { var a = APB[k.replace('_', '.')]; if (!a || !P.quiere[a.pl]) return; P.lineas[k].forEach(function (l, i) { add(a.pl === 'inv' ? I : T, a.n, 'Mi línea ' + (i + 1), l.t); }); });
    return R;
  }
  function exportText() {
    var R = rowsExport(), d = new Date(), out = ['MI PLAN · ValidLance · Galaxia de Orión', 'Fecha: ' + d.toLocaleDateString('es-ES'), 'Plan escrito por ti. Orión solo explica y revisa: no rellena cifras ni elige por ti.', ''];
    var pl = '', ap = '';
    R.forEach(function (r) { if (r[0] !== pl) { pl = r[0]; ap = ''; out.push('', '== PLAN DE ' + pl.toUpperCase() + ' =='); } if (r[1] !== ap) { ap = r[1]; out.push('', ap); } out.push('- ' + r[2] + ': ' + r[3]); });
    if (!R.length) out.push('(Tu plan aún está vacío.)');
    out.push('', PIE()); return out.join('\n');
  }
  function exportCSV() { var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }; return ['Plan;Apartado;Campo;Valor'].concat(rowsExport().map(function (r) { return r.map(q).join(';'); })).concat([q('Nota') + ';;;' + q(PIE())]).join('\r\n'); }
  function download(name, data, type) {
    try { var b = new Blob([data], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 800); status('Descargado: ' + name); } catch (e) { status('No se ha podido descargar.'); }
  }
  function copy() {
    var t = exportText(), done = function () { status('Plan copiado. Puedes pegarlo donde quieras.'); }, fb = function () { try { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; root.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (e) { status('No se ha podido copiar.'); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fb); else fb(); } catch (e) { fb(); }
  }

  /* ---------------- Eventos ---------------- */
  function onInput(e) {
    var el = e.target, k = el && el.getAttribute && el.getAttribute('data-k'); if (!k) return;
    var v = el.type === 'checkbox' ? el.checked : el.value;
    setP(P, k, v); save();
    if (e.type === 'change' && (el.tagName === 'SELECT' || el.type === 'checkbox')) {
      var rr = /^inv\.pasos\.\d+\.hecho$|^trd\.info\.|^trd\.tecnico\.enfoque$|^inv\.ahorro\.metodos\./.test(k);
      if (rr) { var sel = el.id ? '#' + el.id : '[data-k="' + k + '"]'; render(sel); return; }
    }
    refresh();
  }
  function refresh() {
    if (!root) return;
    // Solo se redibuja si el resultado cambia: así un toque que llega justo tras escribir no cae sobre un elemento sustituido.
    function put(sel, html) { var o = root.querySelector(sel); if (!o || o.__h === html) return; var dt = o.querySelector('details'), op = !!(dt && dt.open); o.innerHTML = html; o.__h = html; if (op) { dt = o.querySelector('details'); if (dt) dt.open = true; } }
    put('[data-out="ahorro"]', outAhorro()); put('[data-out="cartera"]', outCartera()); put('[data-out="riesgo"]', outRiesgo()); put('[data-out="diario"]', outDiario());
    P.trd.diario.forEach(function (d, i) { var x = root.querySelector('[data-out="r-' + i + '"]'); if (x) { var r = rOf(d); x.textContent = isFinite(r) ? fmt(r, 2) : '—'; } });
    if (view === 'ap' && APB[cur]) { var pr = prog(cur), pp = root.querySelector('.v3mp-prog b'), bar = root.querySelector('.v3mp-aph .v3mp-bar i'); if (pp) pp.textContent = pr.d + ' de ' + pr.n; if (bar) bar.style.width = Math.round(pr.p * 100) + '%'; var sv = root.querySelector('.v3mp-aph svg'); if (sv) sv.outerHTML = constel(APB[cur], pr); }
    var pc = root.querySelector('.v3mp-pct'); if (pc) { var t = totalPl(hub); pc.style.setProperty('--p', t); pc.querySelector('b').textContent = t; pc.setAttribute('aria-label', 'Tu plan de ' + (hub === 'inv' ? 'inversión' : 'trading') + ' completado al ' + t + ' %'); }
  }
  function newRow(path) {
    if (path === 'inv.ahorro.filas') { var F2 = P.inv.ahorro.filas, last = F2.length ? F2[F2.length - 1].mes : '', m = /^(\d{4})-(\d{2})$/.exec(last), d = new Date(), y = d.getFullYear(), mo = d.getMonth() + 1; if (m) { y = +m[1]; mo = +m[2] + 1; if (mo > 12) { mo = 1; y++; } } return { mes: y + '-' + ('0' + mo).slice(-2), dia: '', importe: '', donde: '', hecho: false }; }
    if (path === 'inv.cartera.filas') return { tipo: '', nombre: '', importe: '', pct: '' };
    if (path === 'trd.psico.reglas') return { si: '', hago: '' };
    if (path === 'trd.diario') return { fecha: '', activo: '', dir: 'larga', ent: '', stop: '', sal: '', modo: 'simulado', nota: '' };
    return { t: '' };
  }
  function onClick(e) {
    var b = e.target.closest && e.target.closest('[data-mp]'); if (!b || !root.contains(b)) return;
    var a = b.getAttribute('data-mp'), id = b.getAttribute('data-id'), i = +b.getAttribute('data-i'), t = b.getAttribute('data-t');
    if (a === 'close') return close();
    if (a === 'mapa') { view = 'mapa'; render('top'); return; }
    if (a === 'ap') { openAp(id); return; }
    if (a === 'hub') { if (HUB[id]) { hub = id; view = 'mapa'; render('top'); } return; }
    if (a === 'info') return goInfo(id);
    if (a === 'set') { var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'); setP(P, k, getP(P, k) === v && /objetivo\./.test(k) ? '' : v); save(); render('[data-k="' + k + '"][data-v="' + v + '"]'); return; }
    if (a === 'up' || a === 'down') { var L = P.inv.pasos, j = a === 'up' ? i - 1 : i + 1; if (j < 0 || j >= L.length) return; var x = L[i]; L[i] = L[j]; L[j] = x; save(); render('[data-mp="' + a + '"][data-i="' + j + '"]'); status('Paso movido a la posición ' + (j + 1)); return; }
    if (a === 'apaso') { P.inv.pasos.push({ id: 'mio' + Date.now().toString(36), t: '', hecho: false }); save(); render('[data-k="inv.pasos.' + (P.inv.pasos.length - 1) + '.t"]'); return; }
    if (a === 'dpaso') { P.inv.pasos.splice(i, 1); save(); render('[data-mp="apaso"]'); status('Paso borrado'); return; }
    if (a === 'arow') { var arr = getP(P, t); if (!Array.isArray(arr)) { arr = []; setP(P, t, arr); } arr.push(newRow(t)); save(); render('[data-k^="' + t + '.' + (arr.length - 1) + '."]'); status('Fila añadida'); return; }
    if (a === 'drow') { var arr2 = getP(P, t); if (Array.isArray(arr2)) arr2.splice(i, 1); save(); render('[data-mp="arow"][data-t="' + t + '"]'); status('Fila borrada'); return; }
    if (a === 'aline') { lineas(id).push({ t: '' }); save(); render('[data-k="lineas.' + lk(id) + '.' + (lineas(id).length - 1) + '.t"]'); return; }
    if (a === 'dline') { lineas(id).splice(i, 1); save(); render('[data-mp="aline"][data-id="' + id + '"]'); status('Línea borrada'); return; }
    if (a === 'revisar') { view = 'rev'; render('top'); return; }
    if (a === 'copiar') return copy();
    if (a === 'txt') return download('mi-plan.txt', '﻿' + exportText(), 'text/plain;charset=utf-8');
    if (a === 'csv') return download('mi-plan.csv', '﻿' + exportCSV(), 'text/csv;charset=utf-8');
    if (a === 'go') return goSector(id);
    if (a === 'ask') { var ap = APB[id]; return toChat('Sobre «' + ap.n + '» de mi plan: ', false, ap); }
    if (a === 'askq') return toChat(b.getAttribute('data-q'), true, APB[cur]);
  }
  function focusables() { return Array.prototype.filter.call(root.querySelectorAll('button:not([disabled]),input,select,textarea,a[href]'), function (x) { return x.offsetParent !== null || x === document.activeElement; }); }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view !== 'mapa') { view = 'mapa'; render('top'); } else close(); return; }
    if (e.key === 'Tab') { var f = focusables(); if (!f.length) return; var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
  }
  function vvFit() { if (!root) return; var vv = window.visualViewport; if (!vv) return; root.style.height = Math.round(vv.height) + 'px'; root.style.top = Math.round(vv.offsetTop) + 'px'; }
  // open(apartado) abre ese apartado; open(null, 'inv' | 'trd') abre Inversión o Trading.
  function open(apId, pl) {
    lastFocus = document.activeElement; ensureRoot(); hideBack();
    view = apId && APB[apId] ? 'ap' : 'mapa'; cur = apId && APB[apId] ? apId : cur;
    if (view === 'ap') { hub = APB[cur].pl; P.ultimo = cur; if (!P.quiere[hub]) { P.quiere[hub] = true; save(true); } }
    else hub = HUB[pl] ? pl : APB[P.ultimo] ? APB[P.ultimo].pl : hub;
    root.classList.add('on'); document.documentElement.classList.add('v3mp-open'); render('top');   // visible antes de enfocar el título
    vvFit(); if (window.visualViewport && !open.__vv) { open.__vv = 1; visualViewport.addEventListener('resize', vvFit); visualViewport.addEventListener('scroll', vvFit); }
    // La galaxia se queda como está: al cerrar se vuelven a ver los planetas Inversión y Trading.
  }
  function openAp(id) { if (!APB[id]) return; if (!root || !root.classList.contains('on')) return open(id); view = 'ap'; cur = id; hub = APB[id].pl; P.ultimo = id; P.quiere[hub] = true; save(); render('top'); }
  function close() {
    if (!root || !root.classList.contains('on')) return; root.classList.remove('on'); document.documentElement.classList.remove('v3mp-open');
    var to = lastFocus && lastFocus.isConnected && !root.contains(lastFocus) ? lastFocus : document.getElementById('v3hub-' + hub); try { to && to.focus({ preventScroll: true }); } catch (e) {}
  }
  function isOpen() { return !!(root && root.classList.contains('on')); }

  /* ---------------- Ir a un sector, preguntar a Orión y volver ---------------- */
  var SECT_TAB = { plan: 'plan', trading: 'ts', mercado: 'mkt', noticias: 'news', psico: 'ps' };
  function goSector(id) {
    if (id === 'test') { close(); return send('Repetir el test'); }
    return goInfo(id);
  }
  // Abre un sector para aprender y deja un botón para volver al mismo sitio (Inversión o Trading, o el apartado).
  function goInfo(id) {
    var apId = view === 'ap' && APB[cur] ? cur : null, pl = hub;
    close(); seen(id); showBack(apId, pl);
    if (id === 'tipos' || id === 'cmp') { try { LV.orionPro && LV.orionPro.open && LV.orionPro.open(id === 'cmp' ? 'cmp' : 'tipos', null); } catch (e) {} return; }
    var btn = Array.prototype.find.call(document.querySelectorAll('#og-mods .og-mod'), function (x) { return sectOf(x) === id; });
    if (btn) btn.click(); else if (id === 'riesgo') send('¿Cómo funciona la gestión del riesgo?');
  }
  function send(q) { return toChat(q, true, null); }
  function toChat(q, sendNow, ap) {
    close(); if (ap) showBack(ap.id);
    var go = function () { var inp = document.getElementById('op-in'); if (!inp) return false; inp.value = q; inp.dispatchEvent(new Event('input', { bubbles: true })); try { inp.focus(); inp.setSelectionRange(q.length, q.length); } catch (e) {} if (sendNow) { var f = document.getElementById('op-form'); if (f) { if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } } return true; };
    if (!go()) { try { LV.orionGalaxy && LV.orionGalaxy.talk && LV.orionGalaxy.talk(); } catch (e) {} setTimeout(go, 500); }
  }
  var backEl = null, backT = 0;
  function showBack(apId, plArg) {
    var a = APB[apId], pl = a ? a.pl : HUB[plArg] ? plArg : hub;
    if (!backEl) { backEl = document.createElement('button'); backEl.type = 'button'; backEl.className = 'v3mp-back'; backEl.addEventListener('click', function () { var id = backEl.getAttribute('data-id'), h = backEl.getAttribute('data-hub'); hideBack(); open(id || null, h); }); }
    backEl.setAttribute('data-id', a ? a.id : ''); backEl.setAttribute('data-hub', pl); backEl.textContent = '‹ Volver a ' + HUB[pl].n + (a ? ' · ' + a.n : '');
    var v = document.getElementById('v-orion'); (v || document.body).appendChild(backEl); backEl.hidden = false;
    clearTimeout(backT); backT = setTimeout(hideBack, 180000);
  }
  function hideBack() { if (backEl) backEl.hidden = true; }

  /* ---------------- Planetas Inversión y Trading en la galaxia, y sectores vistos ---------------- */
  function sectOf(b) { var t = norm(b.textContent); return /tipos de inversion/.test(t) ? 'plan' : /estilos/.test(t) ? 'trading' : /gestion del riesgo/.test(t) ? 'riesgo' : /^mercados|mercados/.test(t) ? 'mercado' : /noticias/.test(t) ? 'noticias' : /psico/.test(t) ? 'psico' : null; }
  function seen(id) { if (!id || P.vistos[id]) return; P.vistos[id] = Date.now(); save(); }
  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('#og-mods .og-mod,[data-act="od-open"],[data-act="od-tab"]'); if (!m) return;
    if (m.classList.contains('og-mod')) seen(sectOf(m));
    else { var tab = m.getAttribute('data-tab') || m.getAttribute('data-t'); for (var k in SECT_TAB) if (SECT_TAB[k] === tab) seen(k); }
  }, true);
  // Dos planetas alrededor de Orión: Inversión y Trading. LV.v3ring los coloca a cada lado del avatar.
  var hubEl = {};
  function planet() {
    var nav = document.getElementById('og-mods'); if (!nav) return;
    ['inv', 'trd'].forEach(function (pl) {
      var H = HUB[pl], el = hubEl[pl];
      if (!el) {
        el = hubEl[pl] = document.createElement('button'); el.type = 'button'; el.id = 'v3hub-' + pl; el.className = 'v3hub-p v3hub-p-' + pl; el.style.setProperty('--mc', H.c);
        el.innerHTML = '<i class="v3hub-o" aria-hidden="true"><i>' + ico(pl) + '</i></i><span><b>' + H.n + '</b><small></small></span>';
        el.addEventListener('click', function () { open(null, pl); });
      }
      var on = !!P.quiere[pl], t = totalPl(pl), pv = String(on ? t : 0), lbl = on ? t + ' % de tu plan' : temas(pl) + ' temas';
      if (el.__p !== pv) { el.__p = pv; el.style.setProperty('--p', pv); }
      var sm = el.querySelector('small'); if (sm.textContent !== lbl) sm.textContent = lbl;
      var al = H.n + ': ' + H.sub.toLowerCase() + '. ' + lbl; if (el.getAttribute('aria-label') !== al) el.setAttribute('aria-label', al);
      if (el.parentNode !== nav) nav.appendChild(el);
    });
  }
  var pT = 0; function soon() { clearTimeout(pT); pT = setTimeout(planet, 120); }

  /* ---------------- Chat: líneas con confirmación y peticiones de «hazlo tú» ---------------- */
  function apByName(s) { var n = norm(s); for (var i = 0; i < AP.length; i++) if (norm(AP[i].n) === n) return AP[i]; return null; }
  function target(n) {
    // Primero, el destino que la persona nombra antes de los dos puntos («añade a mi cartera: …»).
    var head = n.split(':')[0], hit = AP.filter(function (a) { return a.id !== 'inv.saber' && head.indexOf(norm(a.n)) >= 0; }).sort(function (x, y) { return y.n.length - x.n.length; })[0];
    if (hit) return hit.id;
    if (/\bcartera\b/.test(head)) return 'inv.cartera';
    if (/\bpaso\b/.test(n)) return 'inv.pasos';
    if (/(si pierdo|regla|emocion|racha|psico|rutina)/.test(n)) return 'trd.psico';
    if (/(stop|condicion de entrada|condiciones de entrada|salgo|salida|horario|marco temporal|grafico)/.test(n)) return 'trd.tecnico';
    if (/(riesgo|perdida maxima|apalanca|tamano de posicion)/.test(n)) return 'trd.riesgo';
    if (/(practica|dinero real|parar|cada semana|semanal)/.test(n) && P.quiere.trd) return 'trd.revision';
    if (/(revis|criterio|replante)/.test(n)) return 'inv.revision';
    if (/(cartera|repart|mezcla|proporcion)/.test(n)) return 'inv.cartera';
    if (/(ahorr|aport|apart|cada mes|el dia \d|nomina|cobro|mensual|transferencia)/.test(n)) return 'inv.ahorro';
    if (/(objetivo|meta|plazo)/.test(n)) return 'inv.objetivo';
    if (/estrategia/.test(n)) return 'inv.estr';
    return APB[P.ultimo] && P.ultimo !== 'inv.saber' ? P.ultimo : 'inv.pasos';
  }
  function confirmar(title, detail) {
    if (LV.v3confirm) return LV.v3confirm(title, detail);
    return Promise.resolve(window.confirm(title + '\n\n' + detail));
  }
  function reply(text, qr, steps, cb) {
    var tr = (steps || ['Observo: hablas de tu plan', 'Actúo: uso tu plan de Inversión o de Trading', 'Evalúo: sin cifras ni elecciones por ti']).map(function (s) { return { t: s, s: 'ok' }; });
    try { cb && cb.step && cb.step(tr); } catch (e) {}
    return { t: text, qr: qr || [], who: 'trade', id: 'v3-plan', via: 'Orión · Mi plan', tr: tr, run: 'v3mp' + Date.now().toString(36) };
  }
  var QA = { l: 'Abrir mi plan', q: 'Abrir mi plan' };
  function qOpen(ap) { return { l: 'Abrir «' + APB[ap].n + '»', q: 'Abrir ' + ruta(APB[ap]) }; }
  function explain(a) {
    var x = a.ex + '\n\nEscríbelo en **' + ruta(a) + '**: los datos y las elecciones son tuyos.';
    if (a.id === 'trd.info') x += '\n\nPuntos de la lista: ' + INFO.map(function (i) { return i.n.toLowerCase(); }).join(', ') + '.';
    if (a.id === 'inv.estr') x += '\n\nFichas sin orden de preferencia: ' + ESTR.map(function (s) { return s.n.toLowerCase(); }).join(', ') + '.';
    if (a.f && a.f.length) x += '\n\nFuente: ' + fuentesTxt(a.f) + '.';
    return '## ' + a.n + '\n\n' + x;
  }
  async function chat(text, cb) {
    var n = norm(text), m;
    if ((m = /^abrir (mi plan|inversion|trading)(?: › (.+))?$/.exec(n)) || (m = /^(?:abre|abrir|ver|ensename|muestrame) (?:el sector |el apartado |mi plan de )?(mi plan|inversion|trading)$/.exec(n))) {
      var ap = m[2] ? apByName(m[2]) : null, hp = m[1] === 'inversion' ? 'inv' : m[1] === 'trading' ? 'trd' : null; if (ap) { P.quiere[ap.pl] = true; save(true); }
      setTimeout(function () { open(ap ? ap.id : null, hp); }, 250);
      var dest = ap ? ruta(ap) : hp ? HUB[hp].n : APB[P.ultimo] ? HUB[APB[P.ultimo].pl].n : 'Inversión';
      return reply('Te abro **' + dest + '**. Lo que escribas allí es tuyo y se guarda solo en este navegador.', [], ['Observo: quieres abrir tu plan', 'Actúo: abro ' + dest.replace(/ › .*/, '')], cb);
    }
    if ((m = /^sobre «(.+)» de mi plan:?\s*$/i.exec(text.trim()))) { var a2 = apByName(m[1]); if (a2) return reply(explain(a2), [qOpen(a2.id)], ['Observo: preguntas por un apartado de tu plan', 'Actúo: te explico el apartado', 'Evalúo: sin rellenarlo por ti'], cb); }
    // Solo si la frase dice qué se añade («una línea», «un paso», «una regla»…) o dónde («a mi plan», «al plan»).
    // «Apunta operación: +1R… seguí el plan» es para el diario de app.js y no entra aquí.
    var objeto = /^(anade|agrega|apunta|anota|incluye|pon|mete|escribe)( me)? (una |otra |un |otro |esta |este |la |el )?(nueva |nuevo )?(linea|paso|regla|criterio|fila)\b/.test(n);
    var destino = /\b(a|en|de) mi plan\b|\bal plan\b|\ben el plan\b/.test(n);
    if (/^(anade|agrega|apunta|anota|incluye|pon|mete|escribe)\b/.test(n) && (objeto || destino)) {
      var raw = text.replace(/^\s*\S+\s+/, ''), c = raw.indexOf(':'), cont = c >= 0 ? raw.slice(c + 1) : raw.replace(/^(una |otra |la |esta )?(linea|línea|nota|regla|fila|paso|criterio)( nueva)?( a mi plan| en mi plan| al plan)?( que diga| que ponga| diciendo)?\s*/i, '');
      cont = txt(cont).replace(/^["«“']|["»”']$/g, '').trim();
      if (!cont || cont.length < 3) return reply('¿Qué línea quieres añadir? Escríbemela así: «añade una línea: aportar el día 1 de cada mes». La guardo en tu plan cuando me confirmes.', [QA], null, cb);
      var tg = target(norm(text)), a3 = APB[tg];
      var ok = false; try { ok = await confirmar('¿Añado esta línea a tu plan?', '«' + cont.slice(0, 200) + '» → ' + ruta(a3) + '. Es un dato tuyo, no de Orión. Se guarda solo en este navegador.'); } catch (e) { ok = false; }
      if (!ok) return reply('No la he guardado. Si quieres, dime en qué apartado la pongo o escríbela tú en **Inversión** o en **Trading**.', [QA], ['Observo: quieres añadir una línea', 'Actúo: te pido confirmación', 'Evalúo: no confirmada, no guardo nada'], cb);
      P.quiere[a3.pl] = true;
      if (tg === 'inv.pasos') P.inv.pasos.push({ id: 'mio' + Date.now().toString(36), t: cont, hecho: false }); else lineas(tg).push({ t: cont, chat: Date.now() });
      save(true);
      return reply('Hecho: he añadido tu línea en **' + ruta(a3) + '**. Es tuya: puedes editarla o borrarla cuando quieras.', [qOpen(tg)], ['Observo: quieres añadir una línea a tu plan', 'Actúo: te pido confirmación y la guardo', 'Evalúo: el dato es tuyo, Orión no lo cambia'], cb);
    }
    if (/\b(plan perfecto|plan ideal|plan a medida)\b|\b(hazme|haz|rellena|rellename|completa|completame|escribe|escribeme|prepara|preparame|disena|disename)( tu)? (el|un|mi) plan\b|\bme (haces|rellenas|preparas|escribes) (el|un|mi) plan\b|\b(rellena|completa|haz)(melo|mela|lo|la) (tu|tu mismo|por mi)\b|\brellen[ae]melo\b|\bcompletamelo\b/.test(n)) {
      return reply('## Tu plan lo escribes tú\n\nNo existe un plan perfecto que sirva a todo el mundo, y no voy a rellenarlo por ti: los importes, los porcentajes y las elecciones tienen que ser tuyos. Lo que sí hago en **Inversión** y en **Trading**, en «Monta tu plan»:\n\n- Te **explico cada apartado** y qué significa.\n- Te **aviso de qué informarte** antes de empezar.\n- **Reviso** que esté completo y que sus partes encajen entre sí, con el botón «Revisar mi plan».', [QA, { l: 'Revisar mi plan', q: 'Revisa mi plan' }], ['Observo: me pides que haga tu plan', 'Actúo: te enseño el método', 'Evalúo: sin cifras ni elecciones por ti'], cb);
    }
    if (/\bcuanto (debo|deberia|tengo que|hay que|me conviene|puedo)? ?(ahorrar|aportar|apartar|guardar)\b|\bcuanto (ahorro|aporto|aparto|guardo)\b/.test(n)) {
      return reply('## Esa cifra la decides tú\n\nNo te voy a decir cuánto ahorrar: depende de tu situación completa y no es mi papel. Te enseño **el método** para decidirlo:\n\n1. **Anota tus ingresos y tus gastos fijos** de un mes normal.\n2. **Revisa tus deudas** y el concepto de **colchón de emergencia** (Finanzas para todos habla de 3 a 6 meses de gastos básicos).\n3. **Si tienes un objetivo con cantidad y fecha**, divide la cantidad entre los meses que faltan: la calculadora de tu plan lo hace con tus números.\n4. **Escribe tu importe** en **Inversión › Cuándo y cómo ahorrar** y revísalo cuando cambie tu situación.', [qOpen('inv.ahorro'), { l: '¿Qué es un colchón de emergencia?', q: '¿Qué es un colchón de emergencia?' }], ['Observo: preguntas cuánto ahorrar', 'Actúo: te enseño el método para decidirlo', 'Evalúo: sin darte una cifra'], cb);
    }
    if (/\b(que|cual|cuales) (es la |son las )?(estrategia|estrategias) (me conviene|me convienen|elijo|uso|deberia|debo|es mejor|son mejores|me recomiendas)\b|\b(la )?mejor estrategia\b|\bque estrategia (me va|me iria|encaja)/.test(n)) {
      var tr2 = /(trading|operar|tradear)/.test(n);
      return reply('## No elijo la estrategia por ti\n\nNo hay una estrategia mejor para todo el mundo y no conozco tu situación. ' + (tr2 ? 'En **Trading › Plan técnico** eliges tu enfoque entre los que Orión enseña con casos simulados, y puedes preguntarme por cada uno.' : 'En **Inversión › Estrategias de inversión** tienes fichas para comparar, sin orden de preferencia: cómo funciona cada una, qué supone, el esfuerzo que exige y sus riesgos.') + '\n\n**Método:** compáralas con tu objetivo, tu plazo y el tiempo que puedes dedicar; marca la que quieres estudiar y escribe por qué. Después, «Revisar mi plan» te dirá si encaja con el resto de tu plan.', [qOpen(tr2 ? 'trd.tecnico' : 'inv.estr')], ['Observo: preguntas qué estrategia elegir', 'Actúo: te enseño cómo compararlas', 'Evalúo: sin elegir por ti'], cb);
    }
    if (/\bque (porcentaje|%|riesgo) (arriesgo|pongo|uso|me pongo|deberia arriesgar|debo arriesgar|arriesgar)\b|\b(porcentaje|riesgo) (debo|deberia|tengo que) (arriesgar|poner|usar)\b|\bque porcentaje de riesgo\b/.test(n)) {
      return reply('## Ese porcentaje lo decides tú\n\nNo te voy a dar un porcentaje. Te enseño **cómo se decide**:\n\n1. Piensa en una **racha mala** de varias operaciones seguidas en contra: ¿cuánto podrías perder sin que afecte a tu vida ni a tus decisiones?\n2. Fija también tu **pérdida máxima diaria y semanal**, para que una racha mala tenga tope.\n3. Con tu riesgo por operación y la distancia a tu stop, el **tamaño de posición** sale solo: la calculadora de tu plan lo hace con tus datos.\n4. Escríbelo en **Trading › Gestión del riesgo**. Recuerda: con apalancamiento se puede perder todo lo que pongas.', [qOpen('trd.riesgo'), { l: '¿Qué es el tamaño de posición?', q: 'Explícame el tamaño de posición' }], ['Observo: preguntas cuánto arriesgar', 'Actúo: te enseño cómo se decide', 'Evalúo: sin darte un porcentaje'], cb);
    }
    if (/\b(revisa|revisame|comprueba|repasa)\b.*\bmi plan\b|\bcomo va mi plan\b|\besta completo mi plan\b/.test(n)) {
      var R = review(), L = [];
      if (R.cohe.length) L.push('**Revisa la coherencia (' + R.cohe.length + '):**\n' + R.cohe.slice(0, 4).map(function (x) { return '- ' + x.t; }).join('\n'));
      if (R.falta.length) L.push('**Falta por completar (' + R.falta.length + '):**\n' + R.falta.slice(0, 5).map(function (x) { return '- ' + x.t; }).join('\n'));
      if (R.saber.length) L.push('**Te falta informarte de (' + R.saber.length + '):**\n' + R.saber.slice(0, 4).map(function (x) { return '- ' + x.t; }).join('\n'));
      if (!L.length) L.push('Tu plan está completo y sus partes encajan entre sí.');
      return reply('## Revisión de tu plan\n\n' + L.join('\n\n') + '\n\nSolo reviso si está completo y si sus partes encajan. No juzgo si tu estrategia es buena ni predigo resultados.', [QA], ['Observo: quieres revisar tu plan', 'Actúo: compruebo apartados vacíos e incoherencias', 'Evalúo: sin opinar sobre tu inversión'], cb);
    }
    return null;
  }
  function wireAgent() {
    var A = LV.orionAgent; if (!A || !A.run || A.__v3plan) return true;
    if (!A.__v3core && wireAgent.n++ < 80) return false;   // espera a la última capa de v3; la capa educativa se pone siempre encima
    A.__v3plan = 1; var inner = A.run;
    A.run = async function (text, cb, opts) {
      if (typeof text === 'string' && !(opts && opts.resume)) {
        if (/gestion del riesgo/.test(norm(text))) seen('riesgo');
        var r = null; try { r = await chat(text, cb); } catch (e) { r = null; }
        if (r) { try { LV.orionMemory && LV.orionMemory.storeTurn && LV.orionMemory.storeTurn(text, r.t, {}).catch(function () {}); } catch (e) {} return r; }
      }
      return inner.apply(this, arguments);
    };
    return true;
  }
  wireAgent.n = 0;

  // Cuando la capa educativa frena un «¿cuánto pongo?» o «¿dónde pongo el stop?», su respuesta
  // (que no cambia) gana una línea final con el apartado del plan donde la persona lo escribe.
  // Se pone encima de LV.orionGuard.input después de orion-edu.js; no relaja ningún filtro.
  function pista(t, tipo) {
    var n = norm(t), id, s;
    if (tipo === 'precio o stop') { id = 'trd.tecnico'; s = 'Si estás preparando tu plan de trading, tus condiciones de salida y tu stop los decides y los escribes tú en **Trading › Plan técnico**. Orión solo revisa que no falten.'; }
    else if (/(repart|distribu|cartera|mezcla|proporcion)/.test(n)) { id = 'inv.cartera'; s = 'Si estás organizando tu plan, esa mezcla la decides y la escribes tú en **Inversión › Mi cartera**, donde ves un gráfico con tus propios datos.'; }
    else if (/(arriesg|operacion|trade|trading|stop|apalanc|posicion|cfd)/.test(n)) { id = 'trd.riesgo'; s = 'Si estás preparando tu plan de trading, tu riesgo por operación y tus pérdidas máximas los decides y los escribes tú en **Trading › Gestión del riesgo**, donde una calculadora hace las cuentas con tus datos.'; }
    else { id = 'inv.ahorro'; s = 'Si estás organizando tu plan, esa cifra la decides y la escribes tú en **Inversión › Cuándo y cómo ahorrar**: allí tienes el método y una calculadora que hace las cuentas con tus números.'; }
    return { t: s, q: qOpen(id) };
  }
  function antesDelPie(reply, add) {
    var s = String(reply || ''), i = s.lastIndexOf(PIE()), j = i > 0 ? s.lastIndexOf('\n', i) : -1;
    if (j < 0) return s.replace(/\s+$/, '') + '\n\n' + add;
    return s.slice(0, j).replace(/\s+$/, '') + '\n\n' + add + '\n\n' + s.slice(j).replace(/^\s+/, '');
  }
  function wireGuard() {
    var g = LV.orionGuard; if (!g || typeof g.input !== 'function' || g.input.__v3mp || !LV.orionEdu) return;
    var inner = g.input;
    var w = function (t) {
      var r = inner.apply(this, arguments);
      try {
        if (r && r.block && !r.__v3mp && typeof r.reply === 'string' && (r.edu === 'cuánto o reparto' || (r.edu === 'precio o stop' && /\bstop\b/.test(norm(t))))) {
          r.__v3mp = 1; var x = pista(t, r.edu); r.reply = antesDelPie(r.reply, x.t); r.qr = (r.qr || []).slice(0, 3).concat([x.q]);
        }
      } catch (e) {}
      return r;
    };
    w.__v3mp = 1; g.input = w;
  }

  function boot() {
    (function w() { if (!wireAgent()) setTimeout(w, 500); })();
    wireGuard(); setTimeout(wireGuard, 0);
    planet();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    addEventListener('resize', soon);
    setInterval(function () { wireGuard(); var v = document.getElementById('v-orion'); if (v && v.classList.contains('is-on')) planet(); else hideBack(); }, 1200);
    addEventListener('storage', function (e) { if (e.key === KEY) { P = load(); if (isOpen()) render(); planet(); } });
  }
  LV.v3plan = { open: open, openHub: function (pl) { open(null, pl); }, close: close, isOpen: isOpen, hub: function () { return hub; }, review: review, total: total, prog: prog, chat: chat, exportText: exportText, exportCSV: exportCSV,
    state: function () { return JSON.parse(JSON.stringify(P)); }, reload: function () { P = load(); if (isOpen()) render(); planet(); },
    _blocked: blocked, _textos: function () { var t = []; AP.forEach(function (a) { t.push(a.ex); }); Object.keys(INF).forEach(function (k) { t.push(INF[k].n + ': ' + INF[k].d + '.'); }); Object.keys(HUB).forEach(function (k) { t.push(HUB[k].sub + '.'); HUB[k].g.forEach(function (g) { g.it.forEach(function (x) { if (x.d) t.push(APB[x.ap].n + ': ' + x.d + '.'); }); }); }); PASOS.forEach(function (p) { t.push(p.d); }); METODOS.forEach(function (m) { t.push(m.c, m.pro, m.con); }); ESTR.forEach(function (s) { t.push(s.como, s.supone, s.esf, s.riesgo, s.hz); }); INFO.forEach(function (i) { t.push(i.d); }); DATOS.forEach(function (d) { t.push(d.t); }); return t; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();

/* =====================================================================
   ValidLance v3 · Orión · Chat en un renglón y opciones alrededor (LV.v3ring)
   - Plegado, el chat de Orión es un solo renglón abajo para escribir.
     Al enviar (o con el botón ˄) sube el panel con la conversación;
     con ˅ vuelve a bajar.
   - Las opciones de la galaxia (los planetas Inversión y Trading) se reparten
     a los dos lados de Orión, en móvil y en escritorio.
   No toca app.js: añade la clase «v3one» a #v-orion y coloca los botones
   con variables CSS (--rx, --ry) que v3.css aplica con !important.
   ===================================================================== */
(function () {
  'use strict';
  var LV = window.LV; if (!LV || LV.v3ring) return;

  function view() { return document.getElementById('v-orion'); }
  function testHecho() { try { return !!(LV.orion && LV.orion.profile && LV.orion.profile()); } catch (e) { return false; } }
  // El chat de app.js tiene tres alturas (plegado «min», intermedio y alto «tall»). Aquí solo hay dos:
  // un renglón (min) o la conversación arriba (tall). El intermedio se convierte en uno de los dos.
  function G() { return LV.orionGalaxy || {}; }
  function fold() { var v = view(); if (!v || v.classList.contains('min')) return; try { G().min(); } catch (e) {} }   // desde «tall», min() baja al intermedio y normalize() termina de plegar
  function expand() { try { G().talk(); } catch (e) {} }
  var nT = 0;
  function normalize() {
    clearTimeout(nT);
    nT = setTimeout(function () {
      var v = view(); if (!v || !v.classList.contains('is-on') || !v.classList.contains('docked') || !v.classList.contains('v3one')) return;
      if (v.classList.contains('arriving') || v.classList.contains('pre')) return;
      if (v.classList.contains('min') || v.classList.contains('tall')) return;
      // intermedio: se pliega a un renglón para que se vean los planetas; solo sube entera
      // durante el test inicial si la persona ya está usando el chat en esta visita.
      if (testHecho() || Date.now() - userFold < 1500 || !engaged()) { try { G().min(); } catch (e) {} } else expand();
    }, 80);
  }
  // ¿Ha usado la persona el chat (o un planeta) en esta visita? Si no, Orión se queda plegado:
  // al entrar se ven Orión, Inversión y Trading a un toque, y no una conversación larga.
  var enteredAt = 0, userOpen = 0;
  function engaged() { return userOpen > enteredAt; }
  document.addEventListener('click', function (e) {
    if (!e.isTrusted || !e.target || !e.target.closest) return;
    var v = view(); if (!v || !v.contains(e.target)) return;
    if (e.target.closest('[data-act="op-close"], [data-act="og-leave"], .oe-modal, .oe-aviso')) return;
    if (e.target.closest('button, a, input, textarea, [role="button"]')) userOpen = Date.now();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.isTrusted && e.target && e.target.id === 'op-in') userOpen = Date.now(); }, true);
  // Botón «Haz el test de nivel»: con el chat plegado y el test sin hacer, el test queda a un toque.
  function testBtn() {
    var v = view(), me = document.getElementById('og-me'); if (!v || !me) return;
    var b = document.getElementById('v3o-test');
    var show = v.classList.contains('min') && !testHecho() && !document.documentElement.classList.contains('oe-bloqueo');
    if (!b && show) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'v3o-test'; b.className = 'v3o-test';
      b.innerHTML = '<svg class="i sm" aria-hidden="true"><use href="#i-check"></use></svg><span>Haz el test de nivel</span><small>6 preguntas</small>';
      b.addEventListener('click', function () { userOpen = Date.now(); expand(); setTimeout(function () { var m = document.querySelector('#op-panel .op-min'); if (m) try { m.focus({ preventScroll: true }); } catch (e) {} }, 160); });
      var av = me.querySelector('.oe-aviso'); if (av) me.insertBefore(b, av); else me.appendChild(b);
    }
    if (b && b.hidden === show) { b.hidden = !show; soon(); }
  }
  // Si la persona pulsa ˅, se pliega a un renglón aunque el test inicial esté a medias.
  var userFold = 0;
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('#op-panel [data-act="op-close"]'); if (b && e.isTrusted) userFold = Date.now(); }, true);

  // Botón ˄ del renglón: abre la conversación (solo se ve con el chat plegado).
  function upBtn() {
    var f = document.getElementById('op-form'), inp = document.getElementById('op-in'); if (!f || !inp || f.querySelector('.v3one-up')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'op-mic v3one-up';
    b.setAttribute('aria-label', 'Abrir la conversación con Orión'); b.title = 'Ver la conversación';
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none"></path></svg>';
    b.addEventListener('click', function () { expand(); setTimeout(function () { var m = document.querySelector('#op-panel .op-min'); if (m) try { m.focus({ preventScroll: true }); } catch (e) {} }, 120); });
    f.insertBefore(b, inp);
  }

  function items(nav) {
    return Array.prototype.filter.call(nav.querySelectorAll('.v3hub-p'), function (x) { return getComputedStyle(x).display !== 'none'; });
  }
  function setVar(el, k, v) { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); }

  // Reparte las opciones: la primera mitad a la izquierda (de arriba abajo) y el resto a la derecha,
  // en un arco alrededor del avatar. El orden de tabulación coincide con el de lectura.
  function ring() {
    var v = view(); if (!v || !v.classList.contains('is-on')) return;
    if (!v.classList.contains('v3one')) v.classList.add('v3one');
    upBtn();
    // subtítulo corto: en el móvil «Inversión y trading · un espacio aparte» salía cortado
    var st = v.querySelector('.og-tt small'), stx = innerWidth < 380 ? 'Inversión y trading' : 'Aprende inversión y trading';
    if (st && st.textContent !== stx) st.textContent = stx;
    if (v.classList.contains('og-nomods')) return;   // panel arriba: las opciones están ocultas
    var nav = document.getElementById('og-mods'), av = document.getElementById('og-av'); if (!nav || !av) return;
    var nr = nav.getBoundingClientRect(); if (!nr.width || !nr.height) return;
    var sm = nr.width < 700; if (v.classList.contains('v3one-sm') !== sm) v.classList.toggle('v3one-sm', sm);
    if (sm) {   // móvil: avatar y pastillas a la medida de la pantalla, para que no se toquen
      var aw = nr.width < 380 ? 108 : 120, pw = Math.max(100, Math.min(124, Math.floor((nr.width - aw - 22) / 2)));
      setVar(v, '--v3aw', aw + 'px'); setVar(v, '--v3pw', pw + 'px');
    }
    var it = items(nav); if (!it.length) return;
    var nl = Math.ceil(it.length / 2), L = it.slice(0, nl), R = it.slice(nl), k = Math.max(L.length, R.length);
    it.forEach(function (x, i) { var l = i < nl; x.classList.add('v3r'); x.classList.toggle('v3r-l', l); x.classList.toggle('v3r-r', !l); });
    var ar = av.getBoundingClientRect(), cx = ar.left + ar.width / 2 - nr.left, cy = ar.top + ar.height / 2 - nr.top, rA = ar.width / 2;
    // aviso «Orión enseña, no aconseja»: en móvil baja al pie de la galaxia, encima del renglón
    try { testBtn(); } catch (e) {}
    var ap = document.querySelector('#v-orion .oe-aviso'), bot = nr.height - 8;
    if (ap) {
      if (sm) { setVar(v, '--v3avy', '0px'); var a0 = ap.getBoundingClientRect(), dy = Math.round((nr.bottom - 10 - a0.height) - a0.top); setVar(v, '--v3avy', Math.max(0, dy) + 'px'); }
      else setVar(v, '--v3avy', '0px');
      var a1 = ap.getBoundingClientRect(); if (a1.height && a1.top - nr.top > cy) bot = a1.top - nr.top - 10;
    }
    var tb = document.getElementById('v3o-test');
    if (tb && !tb.hidden) { var t1 = tb.getBoundingClientRect(); if (t1.height && t1.top - nr.top > cy) bot = Math.min(bot, t1.top - nr.top - 10); }
    var hs = it.map(function (x) { return x.offsetHeight || 44; }), hMax = Math.max.apply(null, hs), top = 10;
    var s = k > 1 ? Math.min(sm ? 108 : 76, (bot - top - hMax) / (k - 1)) : 0; s = Math.max(s, hMax + 4);
    var span = (k - 1) * s, c0 = Math.min(Math.max(cy, top + span / 2 + hMax / 2), bot - span / 2 - hMax / 2);
    var RX = sm ? rA + 10 : rA + 70, RY = span / 2 + (sm ? 140 : 170);
    function place(list, left) {
      list.forEach(function (x, j) {
        var yc = c0 - span / 2 + j * s + (k - list.length) * s / 2, d = yc - cy, off = RX * Math.sqrt(Math.max(0.2, 1 - (d * d) / (RY * RY)));
        if (sm) off = Math.max(off, Math.min(rA + 6, Math.abs(d) < rA + 30 ? rA + 6 : 40));
        var w = x.offsetWidth, h = x.offsetHeight, xx = left ? cx - off - w : cx + off;
        xx = Math.max(6, Math.min(nr.width - w - 6, xx));
        setVar(x, '--rx', Math.round(xx) + 'px'); setVar(x, '--ry', Math.round(yc - h / 2) + 'px');
      });
    }
    place(L, true); place(R, false);
  }

  var rq = 0; function soon() { if (rq) return; rq = requestAnimationFrame(function () { rq = 0; try { ring(); } catch (e) {} }); }
  var wasOn = false, folded = false;
  function tick() {
    var v = view(), on = !!(v && v.classList.contains('is-on'));
    if (on && !wasOn) {
      folded = false; enteredAt = Date.now();
      // al entrar en la galaxia: el chat empieza en un renglón y se ven los planetas
      setTimeout(function () { var w = view(); if (!folded && w && w.classList.contains('is-on') && !w.classList.contains('min') && !engaged()) { folded = true; fold(); } soon(); }, 700);
    }
    // si el chat sube solo (saludo, aviso aceptado…) sin que la persona lo haya abierto, vuelve a plegarse
    if (on && v.classList.contains('tall') && !engaged() && !v.classList.contains('arriving') && !v.classList.contains('pre')) fold();
    wasOn = on; if (on) { normalize(); soon(); try { testBtn(); } catch (e) {} }
  }
  function boot() {
    var v = view(); if (!v) return setTimeout(boot, 400);
    v.classList.add('v3one');
    try { new MutationObserver(function () { tick(); }).observe(v, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    try { var n = document.getElementById('og-mods'); if (n) new MutationObserver(soon).observe(n, { childList: true, subtree: true }); } catch (e) {}
    addEventListener('resize', soon); if (window.visualViewport) visualViewport.addEventListener('resize', soon);
    setInterval(tick, 1000); tick();
  }
  LV.v3ring = { ring: ring, fold: fold, expand: expand, engaged: engaged };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* =====================================================================
   ValidLance v3 · Aviso educativo sin guiones bajos (LV.v3pie)
   La capa educativa añade el aviso como «_Orión enseña, no aconseja. …_»
   (cursiva en Markdown), pero el chat de Orión solo entiende **negrita** y
   mostraba los guiones bajos. Aquí se quitan al pintarse el mensaje y el
   párrafo del aviso recibe la clase «v3-pie» (nota pequeña en cursiva).
   El texto del aviso no cambia. No toca app.js ni orion-edu.js.
   ===================================================================== */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {}; if (LV.v3pie) return;
  var RE = /_\s*(Ori[oó]n ense[nñ]a, no aconseja\.[^_]{0,240}?)\s*_/g;
  function fixNode(t) {
    var v = t.nodeValue; if (!v || v.indexOf('_') < 0) return 0;
    RE.lastIndex = 0; if (!RE.test(v)) return 0;
    RE.lastIndex = 0; t.nodeValue = v.replace(RE, '$1');
    var p = t.parentElement;
    if (p && /^(P|DIV|SPAN|EM|I)$/.test(p.tagName) && p.textContent.trim() === t.nodeValue.trim()) p.classList.add('v3-pie');
    return 1;
  }
  function scan(root) {
    if (!root || (root.nodeType !== 1 && root.nodeType !== 3)) return;
    if (root.nodeType === 3) { fixNode(root); return; }
    if ((root.textContent || '').indexOf('_Ori') < 0 && !/_\s*Ori[oó]n ense/.test(root.textContent || '')) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('_') >= 0) list.push(n);
    list.forEach(fixNode);
  }
  function boot() {
    scan(document.body);
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === 'characterData') fixNode(m.target);
          else for (var i = 0; i < m.addedNodes.length; i++) scan(m.addedNodes[i]);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }
  LV.v3pie = { scan: scan };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* =====================================================================
   ValidLance v3 · Cuentas y perfil de emprendedor (LV.v3cuenta) · Fase 1
   - Opcional: la app sigue funcionando igual sin cuenta.
   - Habla con el servidor «validlance-api» (Cloudflare Worker + D1), cuya
     dirección está en <meta name="validlance-api">. Sin claves en la web.
   - La contraseña no sale del dispositivo: se deriva una clave con PBKDF2
     (600.000 vueltas, sal = email) y solo viaja esa clave.
   - La sesión se guarda en «vlc_cuenta_v1»: fuera de las copias del
     proyecto (que copian las claves «lv_»), para no compartirla sin querer.
   - RGPD: consentimiento sin marcar, política de privacidad, descargar mis
     datos y borrar la cuenta.
   ===================================================================== */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {}; if (LV.v3cuenta) return;
  var KEY = 'vlc_cuenta_v1', CONSENT_V = '2026-12', ITER = 600000;
  var STAGES = [['idea', 'Idea'], ['validando', 'Validando la demanda'], ['mvp', 'Prototipo o MVP'], ['clientes', 'Primeros clientes'], ['crecimiento', 'En crecimiento']];
  var AREAS = [['tecnologia', 'Tecnología'], ['producto', 'Producto y UX'], ['diseno', 'Diseño y marca'], ['marketing', 'Marketing y redes'], ['ventas', 'Ventas'], ['finanzas', 'Finanzas'], ['legal', 'Legal y trámites'], ['operaciones', 'Operaciones'], ['contenido', 'Contenido'], ['datos', 'Datos e IA']];
  var NEEDS = AREAS.concat([['financiacion', 'Financiación']]);
  var LOOKING = [['feedback', 'Feedback'], ['socio', 'Cofundador o socio'], ['mentor', 'Mentoría'], ['early', 'Primeros usuarios'], ['alianza', 'Alianzas']];
  var MODELS = ['saas', 'trade', 'serv', 'shop', 'info', 'otro'];
  var MODEL_FALLBACK = { saas: 'Software (SaaS)', trade: 'Comercio', serv: 'Servicios', shop: 'Tienda online', info: 'Infoproducto', otro: 'Otro' };
  var MAX = { skills: 6, needs: 6, looking: 5 };
  var COMMON = ['1234567890', '0123456789', '1111111111', 'contraseña', 'contrasena', 'contraseña1', 'password12', 'password123', 'qwertyuiop', 'abcdefghij', 'iloveyou12', 'validlance', 'validlance1'];

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(id) { return '<svg class="i sm" aria-hidden="true"><use href="#i-' + id + '"></use></svg>'; }
  function txt(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function normEmail(v) { return String(v || '').trim().toLowerCase(); }
  function validEmail(e) { return e.length >= 6 && e.length <= 254 && /^[^\s@<>()",;:]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/.test(e); }
  function cleanCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function b64u(b) { var s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function fecha(ms) { try { return new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function hoy() { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function toast(m, i) { try { LV.toast && LV.toast(m, i || 'check'); } catch (e) {} }
  function download(name, text, type) {
    var b = new Blob([text], { type: type || 'text/plain' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; a.hidden = true; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  }
  function closeMenu() { var m = document.getElementById('menu-user'); if (m && !m.hidden) { m.hidden = true; var b = document.getElementById('btn-user'); b && b.setAttribute('aria-expanded', 'false'); } }

  /* ---------- servidor ---------- */
  function apiBase() {
    try {
      if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
        var d = localStorage.getItem('vlc_api_dev');
        if (d && /^https?:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?$/.test(d)) return d;
      }
    } catch (e) {}
    var m = document.querySelector('meta[name="validlance-api"]'), u = (m && m.content) || '';
    return /^https:\/\/[a-z0-9.-]+$/i.test(u) ? u : '';
  }
  function mkErr(status, code, msg) { var e = new Error(msg); e.status = status; e.code = code; return e; }
  function api(method, path, body, opt) {
    opt = opt || {};
    var base = apiBase();
    if (!base) return Promise.reject(mkErr(0, 'no_api', 'Las cuentas aún no están activadas en esta versión de la app.'));
    if (navigator.onLine === false) return Promise.reject(mkErr(0, 'offline', 'Sin conexión: conéctate a internet para usar tu cuenta. Tu proyecto sigue funcionando sin ella.'));
    var ctrl = new AbortController(), t = setTimeout(function () { ctrl.abort(); }, opt.ms || 20000);
    var h = {}; if (body !== undefined) h['Content-Type'] = 'application/json';
    if (S && S.token && !opt.anon) h.Authorization = 'Bearer ' + S.token;
    return fetch(base + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctrl.signal })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (!r.ok) {
            if (r.status === 401 && j && j.error === 'no_session') { S = null; save(); }
            throw mkErr(r.status, (j && j.error) || 'http', (j && j.detail) || ('El servidor respondió con un error (' + r.status + ').'));
          }
          return j || {};
        });
      }, function (e) {
        throw mkErr(0, e && e.name === 'AbortError' ? 'timeout' : 'net', e && e.name === 'AbortError'
          ? 'El servidor de cuentas tardó demasiado. Prueba de nuevo en un momento.'
          : 'No se pudo conectar con el servidor de cuentas. Revisa tu conexión: tu proyecto sigue funcionando sin cuenta.');
      })
      .finally(function () { clearTimeout(t); });
  }
  // La contraseña se convierte en una clave en este dispositivo; solo viaja la clave.
  function derive(email, pw) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(mkErr(0, 'crypto', 'Tu navegador no permite cifrar la contraseña. Actualízalo para usar tu cuenta.'));
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(String(pw).normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('validlance/v1/' + normEmail(email)), iterations: ITER }, k, 256); })
      .then(function (bits) { return b64u(new Uint8Array(bits)); });
  }
  function pwProblem(pw, email) {
    if (pw.length < 10) return 'La contraseña necesita al menos 10 caracteres. Una frase corta que solo tú sepas es fácil de recordar y segura.';
    if (pw.length > 200) return 'La contraseña es demasiado larga (máximo 200 caracteres).';
    var low = pw.toLowerCase(), user = normEmail(email).split('@')[0];
    if (COMMON.indexOf(low) >= 0 || /^(.)\1+$/.test(pw)) return 'Esa contraseña es demasiado común. Prueba con una frase que solo tú sepas.';
    if (user.length >= 4 && low.indexOf(user) >= 0) return 'No uses tu email dentro de la contraseña.';
    return '';
  }

  /* ---------- sesión guardada ---------- */
  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o.token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(o.token)) return o; } catch (e) {}
    return null;
  }
  var S = load(), lastTok = S && S.token;
  function save() {
    try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); else localStorage.removeItem(KEY); } catch (e) {}
    paintMenu();
    var tok = (S && S.token) || null;    // la comunidad escucha este aviso para conectarse o desconectarse
    if (tok !== lastTok) { lastTok = tok; try { document.dispatchEvent(new CustomEvent('vlc:sesion', { detail: { signedIn: !!S } })); } catch (e) {} }
  }

  /* ---------- datos para el perfil ---------- */
  function sectors() {
    try { return ((typeof BasicAI !== 'undefined' && BasicAI.SECTORS) || []).map(function (s) { return [s.id, s.id === 'general' ? 'Otro sector' : s.label]; }); } catch (e) { return []; }
  }
  function modelName(k) { try { var m = LV.MP && LV.MP[k]; if (m && m.b) return m.b; } catch (e) {} return MODEL_FALLBACK[k] || k; }
  function emptyProfile(p) { return !p || (!p.alias && !p.project && !p.pitch && !p.sector && !p.stage && !p.model && !(p.skills || []).length && !(p.needs || []).length && !(p.looking || []).length && !p.bio); }
  function fromApp() {
    var G = LV.state || {}, o = { skills: [], needs: [], looking: [] };
    try { o.project = txt((G.idea && G.idea.name) || '', 80); } catch (e) {}
    try { if (!o.project && LV.landReady && LV.landReady() && LV.gen) o.project = txt((LV.gen() || {}).name, 80); } catch (e) {}
    try { o.pitch = txt(G.idea && G.idea.pitch, 240); } catch (e) {}
    try { if ((LV.hasIdea && LV.hasIdea()) || (LV.landReady && LV.landReady())) { var s = LV.sector && LV.sector(); if (s && s.id) o.sector = s.id; } } catch (e) {}
    try { o.stage = (LV.hasData && LV.hasData()) || (G.genera && G.genera.pub) ? 'validando' : ((o.project || o.pitch) ? 'idea' : ''); } catch (e) {}
    try { var k = LV.model && LV.model.key && LV.model.key(); if (k === 'crea') k = 'info'; if (MODELS.indexOf(k) >= 0) o.model = k; } catch (e) {}
    try {
      var cp = G.com && G.com.prof;
      if (cp) { o.alias = txt(cp.alias, 40); o.bio = txt(cp.bio, 200); o.looking = (cp.looking || []).filter(function (x) { return LOOKING.some(function (l) { return l[0] === x; }); }).slice(0, MAX.looking); }
    } catch (e) {}
    return o;
  }

  /* ---------- ventana ---------- */
  var M = null, view = 'entrar', busy = false, back = null, flash = '', pendingCode = '', dirty = false, prefilled = false;
  function modal() {
    if (M) return M;
    M = document.createElement('div');
    M.className = 'modal vlc'; M.id = 'm-cuenta'; M.hidden = true;
    M.setAttribute('role', 'dialog'); M.setAttribute('aria-modal', 'true'); M.setAttribute('aria-labelledby', 'vlc-t');
    M.innerHTML = '<div class="modal-c vlc-c" id="vlc-c"></div>';
    document.body.appendChild(M);
    M.addEventListener('click', onClick);
    M.addEventListener('submit', onSubmit);
    M.addEventListener('change', onChange);
    M.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('[data-f="perfil"]')) dirty = true; if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') e.target.removeAttribute('aria-invalid'); });
    document.addEventListener('keydown', function (e) { if (M && !M.hidden) onKey(e); }, true);
    return M;
  }
  function $(id) { return document.getElementById(id); }
  function val(id) { var el = $(id); return el ? el.value : ''; }
  function setErr(msg, fieldId) {
    var e = $('vlc-err'); if (e) e.textContent = msg || '';
    var s = $('vlc-st'); if (s && msg) s.textContent = '';
    if (fieldId) { var f = $(fieldId); if (f) { f.setAttribute('aria-invalid', 'true'); try { f.focus(); } catch (er) {} } }
    return false;
  }
  function setSt(msg) { var s = $('vlc-st'); if (s) s.textContent = msg || ''; if (msg) { var e = $('vlc-err'); if (e) e.textContent = ''; } }

  function head(title, sub) {
    return '<div class="vlc-h"><div><h3 id="vlc-t">' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' +
      '<button class="btn ico ghost vlc-x" type="button" data-vlc="close" aria-label="Cerrar">' + ico('x') + '</button></div>';
  }
  function msgs() {
    return '<p class="help err" id="vlc-err" role="alert">' + esc(flash) + '</p><p class="help vlc-st" id="vlc-st" role="status" aria-live="polite"></p>';
  }
  function pwField(id, label, auto, hint) {
    return '<div class="field"><label class="lbl" for="' + id + '">' + label + '</label><div class="vlc-pw">' +
      '<input class="in" id="' + id + '" type="password" autocomplete="' + auto + '" maxlength="200" spellcheck="false" autocapitalize="off"' + (hint ? ' aria-describedby="' + id + '-h"' : '') + '>' +
      '<button class="btn ghost vlc-eye" type="button" data-vlc="eye" data-for="' + id + '" aria-pressed="false">' + ico('eye') + '<span>Ver</span></button></div>' +
      (hint ? '<p class="help" id="' + id + '-h">' + hint + '</p>' : '') + '</div>';
  }
  function emailField(auto) {
    var em = (S && S.user && S.user.email) || '';
    return '<div class="field"><label class="lbl" for="vlc-em">Email</label><input class="in" id="vlc-em" type="email" inputmode="email" autocomplete="' + (auto || 'username') + '" autocapitalize="off" spellcheck="false" maxlength="254" value="' + esc(em) + '"></div>';
  }
  function tabs(cur) {
    return '<div class="tabs vlc-tabs" role="tablist" aria-label="Tu cuenta">' + [['perfil', 'Mi perfil', 'user'], ['cuenta', 'Cuenta y privacidad', 'shield']].map(function (t) {
      var on = t[0] === cur;
      return '<button type="button" role="tab" id="vlc-tab-' + t[0] + '" data-vlc="go" data-to="' + t[0] + '" aria-selected="' + on + '" aria-controls="vlc-panel" tabindex="' + (on ? 0 : -1) + '">' + ico(t[2]) + t[1] + '</button>';
    }).join('') + '</div>';
  }
  function chips(name, items, sel, legend, max) {
    return '<fieldset class="field vlc-fs"><legend class="lbl">' + legend + '</legend><div class="chips">' + items.map(function (it) {
      return '<label class="cm-ck"><input type="checkbox" name="' + name + '" value="' + it[0] + '"' + (sel.indexOf(it[0]) >= 0 ? ' checked' : '') + ' data-max="' + max + '"><span>' + esc(it[1]) + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  function select(id, label, items, cur, empty) {
    return '<div class="field"><label class="lbl" for="' + id + '">' + label + '</label><select class="in" id="' + id + '"><option value="">' + esc(empty) + '</option>' +
      items.map(function (it) { return '<option value="' + esc(it[0]) + '"' + (cur === it[0] ? ' selected' : '') + '>' + esc(it[1]) + '</option>'; }).join('') + '</select></div>';
  }

  var VIEWS = {
    entrar: function () {
      return head('Entra en tu cuenta', 'Tu cuenta te dará acceso a la comunidad de ValidLance. Es opcional: tu proyecto sigue guardado en este dispositivo.') +
        '<form class="vlc-f" data-f="entrar" novalidate>' + emailField('username') + pwField('vlc-pw', 'Contraseña', 'current-password') + msgs() +
        '<div class="row sp"><button type="button" class="link-cfg vlc-link" data-vlc="go" data-to="recuperar">¿Olvidaste tu contraseña?</button><button class="btn pri" type="submit">' + ico('key') + 'Entrar</button></div></form>' +
        '<div class="vlc-alt"><span>¿Aún no tienes cuenta?</span><button type="button" class="btn" data-vlc="go" data-to="crear">Crear cuenta gratis</button></div>';
    },
    crear: function () {
      return head('Crea tu cuenta', 'Gratis. Con ella entras en la Comunidad: publicas tu landing y tu encuesta y recibes opiniones de otros emprendedores.') +
        '<form class="vlc-f" data-f="crear" novalidate>' + emailField('email') +
        pwField('vlc-pw', 'Contraseña', 'new-password', 'Mínimo 10 caracteres. Mejor una frase que solo tú sepas. No sale de tu dispositivo: se envía cifrada.') +
        '<label class="rag-consent vlc-ck"><input type="checkbox" id="vlc-adult"><span>Tengo <b>18 años o más</b>.</span></label>' +
        '<label class="rag-consent vlc-ck"><input type="checkbox" id="vlc-ok"><span>He leído y acepto la <a href="privacidad.html" target="_blank" rel="noopener">política de privacidad</a>. Mi cuenta se guarda en servidores de Cloudflare en Europa y puedo descargar mis datos o borrar la cuenta cuando quiera.</span></label>' +
        msgs() + '<div class="row sp"><button type="button" class="btn ghost" data-vlc="go" data-to="entrar">Ya tengo cuenta</button><button class="btn pri" type="submit">' + ico('check') + 'Crear cuenta</button></div></form>';
    },
    codigo: function () {
      return head('Guarda tu código de recuperación', 'Si olvidas tu contraseña, este código es la única forma de recuperar tu cuenta. <b>Solo se muestra ahora.</b>') +
        '<div class="vlc-code" id="vlc-code" tabindex="0" aria-label="Código de recuperación: ' + esc(pendingCode.split('').join(' ')) + '">' + esc(pendingCode) + '</div>' +
        '<div class="row"><button type="button" class="btn" data-vlc="copy">' + ico('copy') + 'Copiar</button><button type="button" class="btn" data-vlc="dl">' + ico('down') + 'Descargar en un archivo</button></div>' +
        '<label class="rag-consent vlc-ck"><input type="checkbox" id="vlc-saved"><span>Lo he guardado en un lugar seguro (por ejemplo, en mi gestor de contraseñas o en el archivo descargado).</span></label>' +
        msgs() + '<div class="row sp"><span></span><button type="button" class="btn pri" data-vlc="codeok">Continuar' + ico('right') + '</button></div>';
    },
    recuperar: function () {
      return head('Recupera tu cuenta', 'Escribe el código de recuperación que guardaste al crear la cuenta y elige una contraseña nueva.') +
        '<form class="vlc-f" data-f="recuperar" novalidate>' + emailField('username') +
        '<div class="field"><label class="lbl" for="vlc-code-in">Código de recuperación</label><input class="in vlc-mono" id="vlc-code-in" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"></div>' +
        pwField('vlc-pw', 'Contraseña nueva', 'new-password', 'Mínimo 10 caracteres. Se cerrará la sesión en tus otros dispositivos y recibirás un código nuevo.') +
        msgs() + '<div class="row sp"><button type="button" class="btn ghost" data-vlc="go" data-to="entrar">Volver</button><button class="btn pri" type="submit">' + ico('key') + 'Cambiar contraseña</button></div></form>';
    },
    perfil: function () {
      var p = (S && S.profile) || null;
      prefilled = false;
      if (emptyProfile(p)) { var a = fromApp(); if (!emptyProfile(a)) { p = a; prefilled = true; } else p = a; }
      p = p || { skills: [], needs: [], looking: [] };
      return head('Tu perfil de emprendedor', 'Así la comunidad sabrá en qué punto estás, qué sabes hacer y qué le falta a tu proyecto.') + tabs('perfil') +
        '<div id="vlc-panel" role="tabpanel" aria-labelledby="vlc-tab-perfil" class="vlc-panel">' +
        (prefilled ? '<p class="vlc-note">' + ico('bulb') + '<span>Lo hemos rellenado con lo que ya tienes en ValidLance. Revísalo y pulsa «Guardar perfil».</span></p>' : '') +
        '<form class="vlc-f" data-f="perfil" novalidate><div class="vlc-grid two">' +
        '<div class="field"><label class="lbl" for="vlc-alias">Alias público</label><input class="in" id="vlc-alias" maxlength="40" autocomplete="nickname" placeholder="Cómo quieres que te vean (no uses tu email)" value="' + esc(p.alias) + '"></div>' +
        '<div class="field"><label class="lbl" for="vlc-proj">Nombre del proyecto</label><input class="in" id="vlc-proj" maxlength="80" autocomplete="off" value="' + esc(p.project) + '"></div></div>' +
        '<div class="field"><label class="lbl" for="vlc-pitch">Tu proyecto en una frase</label><textarea class="in" id="vlc-pitch" rows="2" maxlength="240" placeholder="Qué haces, para quién y por qué es mejor">' + esc(p.pitch) + '</textarea></div>' +
        '<div class="vlc-grid three">' + select('vlc-sector', 'Sector', sectors(), p.sector || '', 'Elige tu sector') +
        select('vlc-stage', 'Etapa', STAGES, p.stage || '', 'Elige tu etapa') +
        select('vlc-model', 'Modelo de negocio', MODELS.map(function (k) { return [k, modelName(k)]; }), p.model || '', 'Elige tu modelo') + '</div>' +
        chips('skills', AREAS, p.skills || [], 'Qué sabes hacer tú <small>(hasta ' + MAX.skills + ')</small>', MAX.skills) +
        chips('needs', NEEDS, p.needs || [], 'Qué le falta a tu proyecto <small>(hasta ' + MAX.needs + ')</small>', MAX.needs) +
        chips('looking', LOOKING, p.looking || [], 'Qué buscas en la comunidad', MAX.looking) +
        '<div class="field"><label class="lbl" for="vlc-bio">Presentación breve</label><textarea class="in" id="vlc-bio" rows="3" maxlength="200" placeholder="Qué construyes y qué experiencia aportas">' + esc(p.bio) + '</textarea></div>' +
        '<p class="fine vlc-fine">' + ico('lock') + 'En la Comunidad se ven tu alias y tu sector junto a tu proyecto publicado y a las opiniones que das. El resto del perfil solo lo ves tú por ahora.</p>' +
        msgs() + '<div class="row sp"><span class="vlc-saved" id="vlc-when">' + (S && S.profile && S.profile.updated_at && !prefilled ? 'Guardado el ' + esc(fecha(S.profile.updated_at)) : '') + '</span><button class="btn pri" type="submit">' + ico('check') + 'Guardar perfil</button></div></form></div>';
    },
    cuenta: function () {
      var u = (S && S.user) || {};
      return head('Cuenta y privacidad') + tabs('cuenta') +
        '<div id="vlc-panel" role="tabpanel" aria-labelledby="vlc-tab-cuenta" class="vlc-panel">' +
        '<dl class="vlc-dl"><div><dt>Email</dt><dd>' + esc(u.email || '') + '</dd></div>' +
        '<div><dt>Cuenta creada</dt><dd>' + esc(u.created_at ? fecha(u.created_at) : '—') + '</dd></div>' +
        '<div><dt>Privacidad aceptada</dt><dd>' + esc(u.consent_at ? 'Versión ' + (u.consent_v || CONSENT_V) + ' · ' + fecha(u.consent_at) : '—') + '</dd></div></dl>' +
        '<section class="vlc-sec" aria-labelledby="vlc-s0"><h4 id="vlc-s0">Tu plan</h4><p class="help"><b>' + esc((S && S.plan && S.plan.name) || 'Gratis') + '</b> · La Comunidad es gratis con cuenta. Los planes Pro y Ultra llegarán más adelante.</p>' +
        '<div class="row"><button type="button" class="btn" data-vlc="plans">' + ico('star') + 'Ver los planes</button></div></section>' +
        '<section class="vlc-sec" aria-labelledby="vlc-s1"><h4 id="vlc-s1">Tus datos</h4><p class="help">Descarga todo lo que el servidor guarda de ti, en un archivo que puedes abrir y conservar.</p>' +
        '<div class="row"><button type="button" class="btn" data-vlc="export">' + ico('down') + 'Descargar mis datos</button><a class="btn ghost" href="privacidad.html" target="_blank" rel="noopener">' + ico('shield') + 'Política de privacidad</a></div></section>' +
        '<section class="vlc-sec" aria-labelledby="vlc-s2"><h4 id="vlc-s2">Seguridad</h4><div class="row">' +
        '<button type="button" class="btn" data-vlc="go" data-to="clave">' + ico('key') + 'Cambiar contraseña</button>' +
        '<button type="button" class="btn" data-vlc="logout">' + ico('left') + 'Cerrar sesión</button>' +
        '<button type="button" class="btn ghost" data-vlc="logoutall">Cerrar sesión en todos mis dispositivos</button></div></section>' +
        '<section class="vlc-sec vlc-zone" aria-labelledby="vlc-s3"><h4 id="vlc-s3">Borrar la cuenta</h4><p class="help">Se borran para siempre del servidor tu cuenta, tu perfil, tus sesiones y todo lo de la Comunidad: tu publicación, tus opiniones y tus créditos. Tu proyecto guardado en este dispositivo no se toca.</p>' +
        '<div class="row"><button type="button" class="btn vlc-danger-g" data-vlc="go" data-to="borrar">' + ico('x') + 'Borrar mi cuenta</button></div></section>' +
        msgs() + '</div>';
    },
    clave: function () {
      return head('Cambiar contraseña', 'Se cerrará la sesión en tus otros dispositivos.') +
        '<form class="vlc-f" data-f="clave" novalidate><input type="text" class="vlc-hide" autocomplete="username" value="' + esc((S && S.user && S.user.email) || '') + '" tabindex="-1" aria-hidden="true">' +
        pwField('vlc-pw', 'Contraseña actual', 'current-password') + pwField('vlc-pw2', 'Contraseña nueva', 'new-password', 'Mínimo 10 caracteres.') +
        msgs() + '<div class="row sp"><button type="button" class="btn ghost" data-vlc="go" data-to="cuenta">Volver</button><button class="btn pri" type="submit">' + ico('key') + 'Cambiar contraseña</button></div></form>';
    },
    borrar: function () {
      return head('Borrar mi cuenta', 'Esta acción no se puede deshacer.') +
        '<form class="vlc-f" data-f="borrar" novalidate><ul class="vlc-list"><li>' + ico('x') + '<span>Se borran del servidor tu cuenta, tu email, tu perfil y todas tus sesiones.</span></li>' +
        '<li>' + ico('x') + '<span>También tu proyecto publicado en la Comunidad, las opiniones que diste y recibiste, y tus créditos.</span></li>' +
        '<li>' + ico('check') + '<span>Tu proyecto guardado en este dispositivo <b>no se toca</b>: puedes seguir usando ValidLance sin cuenta.</span></li>' +
        '<li>' + ico('down') + '<span>Si quieres conservar una copia, <button type="button" class="link-cfg vlc-inline" data-vlc="export">descarga antes tus datos</button>.</span></li></ul>' +
        '<input type="text" class="vlc-hide" autocomplete="username" value="' + esc((S && S.user && S.user.email) || '') + '" tabindex="-1" aria-hidden="true">' +
        pwField('vlc-pw', 'Escribe tu contraseña para confirmar', 'current-password') +
        '<label class="rag-consent vlc-ck"><input type="checkbox" id="vlc-sure"><span>Entiendo que mi cuenta se borrará para siempre.</span></label>' +
        msgs() + '<div class="row sp"><button type="button" class="btn ghost" data-vlc="go" data-to="cuenta">Cancelar</button><button class="btn vlc-danger" type="submit">' + ico('x') + 'Borrar mi cuenta para siempre</button></div></form>';
    }
  };

  function render() {
    modal();
    if (!S && /^(perfil|cuenta|clave|borrar)$/.test(view)) view = 'entrar';
    $('vlc-c').innerHTML = VIEWS[view]();
    $('vlc-c').setAttribute('data-view', view);
    flash = '';
    if (view === 'perfil') dirty = prefilled;
  }
  function focusFirst() {
    setTimeout(function () {
      if (!M || M.hidden) return;
      var el = null;
      if (view === 'codigo') el = $('vlc-code');
      else if (view === 'entrar' || view === 'crear' || view === 'recuperar') { var em = $('vlc-em'); el = em && em.value ? $(view === 'recuperar' ? 'vlc-code-in' : 'vlc-pw') : em; }
      else if (view === 'perfil' || view === 'cuenta') el = M.querySelector('.vlc-tabs [aria-selected="true"]');
      else el = $('vlc-pw');
      try { (el || $('vlc-c').querySelector('button')).focus({ preventScroll: true }); } catch (e) {}
    }, 30);
  }
  function go(v) { view = v; render(); focusFirst(); }
  function open(v) {
    modal();
    if (M.hidden) back = document.activeElement;
    view = v || (S ? 'perfil' : 'entrar');
    M.hidden = false; render(); focusFirst();
    if (S) refreshMe();
  }
  function close() {
    if (!M || M.hidden) return;
    M.hidden = true; busy = false; pendingCode = ''; dirty = false;
    var to = back && document.contains(back) && back.offsetParent !== null ? back : $('btn-user');
    try { to && to.focus({ preventScroll: true }); } catch (e) {}
    back = null;
  }
  function refreshMe() {
    return api('GET', '/v1/me').then(function (j) {
      if (!S) return;
      S.user = j.user; S.profile = j.profile; S.plan = j.plan || null; save();
      if (M && !M.hidden && !dirty && (view === 'perfil' || view === 'cuenta')) {
        var foc = document.activeElement && document.activeElement.id; render();
        if (foc && $(foc)) try { $(foc).focus({ preventScroll: true }); } catch (e) {}
      }
    }).catch(function (e) {
      if (e.status === 401) { if (M && !M.hidden) { flash = 'Tu sesión ha caducado. Vuelve a entrar.'; view = 'entrar'; render(); focusFirst(); } }
      else if (M && !M.hidden) setErr(e.message);
    });
  }

  /* ---------- acciones ---------- */
  function run(btn, status, p) {
    if (busy) return;
    busy = true; setErr(''); setSt(status);
    var had = document.activeElement;
    var bs = M.querySelectorAll('.vlc-c button, .vlc-c input, .vlc-c select, .vlc-c textarea');
    for (var i = 0; i < bs.length; i++) if (!bs[i].disabled) { bs[i].disabled = true; bs[i].setAttribute('data-vlc-off', '1'); }
    M.setAttribute('aria-busy', 'true');
    var done = function () {
      busy = false; M.removeAttribute('aria-busy');
      var off = M.querySelectorAll('[data-vlc-off]'); for (var j = 0; j < off.length; j++) { off[j].disabled = false; off[j].removeAttribute('data-vlc-off'); }
      // si el foco se perdió al desactivar los botones, vuelve a donde estaba
      if (!M.hidden && (!document.activeElement || document.activeElement === document.body)) {
        var to = had && M.contains(had) ? had : M.querySelector('.vlc-c button');
        try { to && to.focus({ preventScroll: true }); } catch (er) {}
      }
    };
    return Promise.resolve().then(p).then(function (r) { done(); return r; }, function (e) { done(); setSt(''); setErr((e && e.message) || 'No se pudo completar la acción.'); });
  }
  function startSession(j) { S = { token: j.token, user: j.user, profile: null, at: Date.now() }; save(); }

  function onSubmit(e) {
    var f = e.target; if (!f || !f.getAttribute || !f.getAttribute('data-f')) return;
    e.preventDefault(); if (busy) return;
    var kind = f.getAttribute('data-f');
    if (kind === 'entrar') {
      var em = normEmail(val('vlc-em')), pw = val('vlc-pw');
      if (!validEmail(em)) return setErr('Escribe un email válido.', 'vlc-em');
      if (!pw) return setErr('Escribe tu contraseña.', 'vlc-pw');
      run(f, 'Protegiendo tu contraseña…', function () {
        return derive(em, pw).then(function (k) { setSt('Comprobando…'); return api('POST', '/v1/auth/login', { email: em, key: k }, { anon: true }); })
          .then(function (j) { startSession(j); toast('Has entrado en tu cuenta'); go('perfil'); refreshMe(); });
      });
    } else if (kind === 'crear') {
      var em2 = normEmail(val('vlc-em')), pw2 = val('vlc-pw'), prob = pwProblem(pw2, em2);
      if (!validEmail(em2)) return setErr('Escribe un email válido.', 'vlc-em');
      if (prob) return setErr(prob, 'vlc-pw');
      if (!$('vlc-adult').checked) return setErr('Para crear una cuenta tienes que tener 18 años o más.', 'vlc-adult');
      if (!$('vlc-ok').checked) return setErr('Para crear la cuenta tienes que aceptar la política de privacidad.', 'vlc-ok');
      run(f, 'Protegiendo tu contraseña…', function () {
        return derive(em2, pw2).then(function (k) { setSt('Creando tu cuenta…'); return api('POST', '/v1/auth/register', { email: em2, key: k, adult: true, consent: true, consent_v: CONSENT_V }, { anon: true }); })
          .then(function (j) { startSession(j); pendingCode = j.recovery || ''; toast('Cuenta creada'); go('codigo'); });
      });
    } else if (kind === 'recuperar') {
      var em3 = normEmail(val('vlc-em')), code = cleanCode(val('vlc-code-in')), pw3 = val('vlc-pw'), prob3 = pwProblem(pw3, em3);
      if (!validEmail(em3)) return setErr('Escribe un email válido.', 'vlc-em');
      if (code.length !== 20) return setErr('El código tiene 20 letras y números (4 grupos de 5). Cópialo entero.', 'vlc-code-in');
      if (prob3) return setErr(prob3, 'vlc-pw');
      run(f, 'Protegiendo tu contraseña nueva…', function () {
        return derive(em3, pw3).then(function (k) { setSt('Comprobando el código…'); return api('POST', '/v1/auth/recover', { email: em3, code: code, key: k }, { anon: true }); })
          .then(function (j) { startSession(j); pendingCode = j.recovery || ''; toast('Contraseña cambiada'); go('codigo'); });
      });
    } else if (kind === 'perfil') {
      var pick = function (n) { return [].slice.call(f.querySelectorAll('input[name="' + n + '"]:checked')).map(function (x) { return x.value; }); };
      var body = { alias: txt(val('vlc-alias'), 40), project: txt(val('vlc-proj'), 80), pitch: txt(val('vlc-pitch'), 240), sector: val('vlc-sector'), stage: val('vlc-stage'), model: val('vlc-model'), skills: pick('skills'), needs: pick('needs'), looking: pick('looking'), bio: txt(val('vlc-bio'), 200) };
      if (/@/.test(body.alias)) return setErr('No uses tu email como alias: es público.', 'vlc-alias');
      run(f, 'Guardando…', function () {
        return api('PUT', '/v1/me/profile', body).then(function (j) {
          S.profile = j.profile; save(); dirty = false; prefilled = false;
          var n = M.querySelector('.vlc-note'); if (n) n.remove();
          var w = $('vlc-when'); if (w) w.textContent = 'Guardado el ' + fecha(j.profile.updated_at);
          setSt('Perfil guardado.'); toast('Perfil guardado');
        });
      });
    } else if (kind === 'clave') {
      var cur = val('vlc-pw'), nw = val('vlc-pw2'), email = (S && S.user && S.user.email) || '', prob4 = pwProblem(nw, email);
      if (!cur) return setErr('Escribe tu contraseña actual.', 'vlc-pw');
      if (prob4) return setErr(prob4, 'vlc-pw2');
      if (cur === nw) return setErr('La contraseña nueva tiene que ser distinta de la actual.', 'vlc-pw2');
      run(f, 'Protegiendo tus contraseñas…', function () {
        return Promise.all([derive(email, cur), derive(email, nw)]).then(function (ks) { setSt('Cambiando…'); return api('POST', '/v1/auth/password', { key: ks[0], new_key: ks[1] }); })
          .then(function () { toast('Contraseña cambiada'); flash = ''; go('cuenta'); setSt('Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos.'); });
      });
    } else if (kind === 'borrar') {
      var pw5 = val('vlc-pw'), email5 = (S && S.user && S.user.email) || '';
      if (!pw5) return setErr('Escribe tu contraseña para confirmar.', 'vlc-pw');
      if (!$('vlc-sure').checked) return setErr('Marca la casilla para confirmar que quieres borrar la cuenta.', 'vlc-sure');
      run(f, 'Comprobando tu contraseña…', function () {
        return derive(email5, pw5).then(function (k) { setSt('Borrando tu cuenta…'); return api('DELETE', '/v1/me', { key: k }); })
          .then(function () { S = null; save(); close(); toast('Tu cuenta se ha borrado. Tu proyecto sigue en este dispositivo.'); });
      });
    }
  }

  function onClick(e) {
    if (e.target === M) { if (!busy && view !== 'codigo') close(); return; }
    var b = e.target.closest && e.target.closest('[data-vlc]'); if (!b || !M.contains(b)) return;
    var a = b.getAttribute('data-vlc');
    if (a === 'close') { if (view === 'codigo' && !($('vlc-saved') || {}).checked) { setErr('Antes de cerrar, guarda el código y marca la casilla.', 'vlc-saved'); return; } if (!busy) close(); return; }
    if (busy) return;
    if (a === 'go') { var to = b.getAttribute('data-to'); if (to === 'perfil' || to === 'cuenta') { if (view === to) return; go(to); var tb = $('vlc-tab-' + to); if (tb) try { tb.focus({ preventScroll: true }); } catch (er) {} return; } go(to); return; }
    if (a === 'eye') {
      var inp = $(b.getAttribute('data-for')); if (!inp) return;
      var show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', String(show)); b.querySelector('span').textContent = show ? 'Ocultar' : 'Ver';
      return;
    }
    if (a === 'copy') {
      var c = pendingCode, okf = function () { setSt('Código copiado. Pégalo en un lugar seguro.'); };
      try { (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(c) : Promise.reject()).then(okf, function () { try { if (LV.copy) { LV.copy(c); okf(); } else setErr('No se pudo copiar: selecciona el código y cópialo a mano.'); } catch (er) { setErr('No se pudo copiar: selecciona el código y cópialo a mano.'); } }); } catch (er) {}
      return;
    }
    if (a === 'dl') {
      download('ValidLance_codigo_recuperacion.txt', 'ValidLance · código de recuperación\n\nCuenta: ' + ((S && S.user && S.user.email) || '') + '\nCódigo: ' + pendingCode + '\nCreado: ' + hoy() + '\n\nGuárdalo en un lugar seguro. Sirve para recuperar tu cuenta si olvidas la contraseña.\nCada vez que lo uses, recibirás uno nuevo y este dejará de valer.\n', 'text/plain');
      setSt('Archivo descargado. Guárdalo en un lugar seguro.');
      return;
    }
    if (a === 'plans') { close(); setTimeout(function () { try { LV.v3comunidad && LV.v3comunidad.plans(); } catch (er) {} }, 30); return; }
    if (a === 'codeok') {
      if (!($('vlc-saved') || {}).checked) { setErr('Marca la casilla cuando hayas guardado el código.', 'vlc-saved'); return; }
      pendingCode = ''; go('perfil'); refreshMe(); return;
    }
    if (a === 'export') {
      run(b, 'Preparando tus datos…', function () {
        return api('GET', '/v1/me/export').then(function (j) { download('ValidLance_mis_datos_' + hoy() + '.json', JSON.stringify(j, null, 2), 'application/json'); setSt('Datos descargados.'); });
      });
      return;
    }
    if (a === 'logout' || a === 'logoutall') {
      run(b, 'Cerrando sesión…', function () {
        return api('POST', a === 'logout' ? '/v1/auth/logout' : '/v1/auth/logout-all', {}).catch(function () {}).then(function () {
          S = null; save(); close(); toast(a === 'logout' ? 'Sesión cerrada' : 'Sesión cerrada en todos tus dispositivos');
        });
      });
    }
  }

  function onChange(e) {
    var t = e.target; if (!t || t.type !== 'checkbox' || !t.name) return;
    var max = Number(t.getAttribute('data-max') || 0);
    if (max && t.checked) {
      var n = M.querySelectorAll('input[name="' + t.name + '"]:checked').length;
      if (n > max) { t.checked = false; setErr('Puedes elegir hasta ' + max + '. Quita alguna para añadir otra.'); return; }
    }
    setErr('');
  }

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (busy) return;
      if (view === 'codigo' && !($('vlc-saved') || {}).checked) { setErr('Antes de cerrar, guarda el código y marca la casilla.', 'vlc-saved'); return; }
      close(); return;
    }
    var tab = e.target.closest && e.target.closest('.vlc-tabs [role="tab"]');
    if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault(); var to = tab.getAttribute('data-to') === 'perfil' ? 'cuenta' : 'perfil';
      if (!busy) { go(to); var tb = $('vlc-tab-' + to); if (tb) try { tb.focus({ preventScroll: true }); } catch (er) {} }
      return;
    }
    if (e.key === 'Tab') {
      var f = [].slice.call(M.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]):not(.vlc-hide),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  /* ---------- menú de usuario ---------- */
  function paintMenu() {
    var me = document.getElementById('menu-me'); if (!me) return;
    var b = document.getElementById('menu-vlc');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'menu-vlc';
      b.setAttribute('role', 'menuitem'); b.setAttribute('data-act', 'vlc-open');
      me.parentNode.insertBefore(b, me);
    }
    var sub = S ? txt((S.profile && S.profile.alias) || 'Sesión iniciada', 24) : '';
    b.innerHTML = ico('user') + '<span>' + (S ? 'Mi cuenta' : 'Entrar o crear cuenta') + '</span>' + (sub ? '<small class="menu-s">' + esc(sub) + '</small>' : '');
  }
  if (LV.ACT) LV.ACT['vlc-open'] = function () { closeMenu(); open(); };

  function boot() { paintMenu(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  LV.v3cuenta = {
    open: open, close: close, isOpen: function () { return !!(M && !M.hidden); },
    signedIn: function () { return !!S; },
    user: function () { return S && S.user ? JSON.parse(JSON.stringify(S.user)) : null; },
    plan: function () { return S && S.plan ? JSON.parse(JSON.stringify(S.plan)) : null; },
    profile: function () { return S && S.profile ? JSON.parse(JSON.stringify(S.profile)) : null; },
    api: api, base: apiBase, refresh: refreshMe,
    _defs: { STAGES: STAGES, AREAS: AREAS, NEEDS: NEEDS, LOOKING: LOOKING, MODELS: MODELS, CONSENT_V: CONSENT_V, ITER: ITER, KEY: KEY },
    _state: function () { return { view: view, busy: busy, dirty: dirty, prefilled: prefilled, signedIn: !!S }; }
  };
})();

/* =====================================================================
   ValidLance v3 · Comunidad con feedback por créditos (LV.v3comunidad) · Fase 2
   - La Comunidad es gratis con cuenta (ya no depende de Premium).
   - Reutiliza la pantalla de Comunidad de app.js (LV.community.setProvider)
     y le añade: la encuesta dentro de cada opinión, los créditos, el panel
     con los resultados, opiniones útiles, denuncias y aviso de opiniones
     nuevas. Las pestañas Emprendedores y Contactos llegan con el match.
   - Habla con «validlance-api» (/v1/community/*) con la sesión de LV.v3cuenta.
   - Planes preparados (Gratis, Pro, Ultra) sin pagos: el servidor manda.
   ===================================================================== */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {}; if (LV.v3comunidad) return;
  if (!LV.community || !LV.RENDER || !LV.RENDER.comunidad || !LV.v3cuenta || !LV.ACT) return;
  var A = LV.v3cuenta;
  var RULES = { welcome: 3, give: 1, helpful: 1, receive: 1, earn_day: 5, min_text: 40 };   // hasta que responda el servidor
  var PLANS = [
    { id: 'free', name: 'Gratis', price_eur_month: 0, available: true, limits: { projects: 1, fb_month: 10, metrics: 'basic', seal: false, chats: 3, matches_day: 3, agents: false, match_priority: false } },
    { id: 'pro', name: 'Pro', price_eur_month: 5, available: false, limits: { projects: 3, fb_month: 40, metrics: 'full', seal: true, chats: null, matches_day: 10, agents: false, match_priority: false } },
    { id: 'ultra', name: 'Ultra', price_eur_month: null, available: false, limits: { projects: 3, fb_month: 40, metrics: 'full', seal: true, chats: null, matches_day: 20, agents: true, match_priority: true } }
  ];
  var VERD = { yes: 'Sí, lo usaría', maybe: 'Quizás', no: 'No lo usaría' };
  var C = { me: null, at: 0, seq: 0, loading: null, posts: {}, detail: {}, fb: null, cur: null, answers: null, plans: null, newIds: {}, fbAuto: 0 };

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(id, cls) { return '<svg class="i ' + (cls || 'sm') + '" aria-hidden="true"><use href="#i-' + id + '"></use></svg>'; }
  function txt(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function toast(m, i) { try { LV.toast && LV.toast(m, i || 'check'); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function num(n) { return Number(n || 0).toLocaleString('es-ES'); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function rules() { return (C.me && C.me.rules) || RULES; }
  function plural(n, a, b) { return n === 1 ? a : b; }
  function inView() { return !!(LV.state && LV.state.view === 'comunidad'); }
  function rerender() { if (inView()) try { LV.RENDER.comunidad(); } catch (e) {} }
  function signed() { return !!(A.signedIn() && A.base()); }
  function enc(id) { return encodeURIComponent(String(id)); }

  /* ---------- datos del servidor ---------- */
  function refreshMe(force) {
    if (!signed()) { C.me = null; paintBadge(); return Promise.resolve(null); }
    if (!force && C.loading) return C.loading;
    if (!force && C.me && Date.now() - C.at < 20000) return Promise.resolve(C.me);
    var seq = ++C.seq;
    C.loading = A.api('GET', '/v1/community/me').then(function (j) {
      if (seq !== C.seq) return C.me;            // llegó tarde: ya hay una respuesta más nueva
      C.me = j; C.at = Date.now(); paintBadge(); syncPub(); syncFb(); decorate(); return j;
    }).catch(function () { return null; }).then(function (x) { if (seq === C.seq) C.loading = null; return x; });
    return C.loading;
  }
  // Lo que la app cree que está publicado debe coincidir con lo que dice el servidor (otra cuenta, otro dispositivo…).
  function syncPub() {
    var G = LV.state, me = C.me; if (!G || !G.com || !me) return;
    var srv = me.posts && me.posts[0], cur = G.com.pub;
    if (srv && (!cur || cur.id !== srv.id)) {
      A.api('GET', '/v1/community/posts/' + enc(srv.id)).then(function (d) {
        if (!LV.state.com) return;
        LV.state.com.pub = { id: d.id, at: d.at, name: d.name, pitch: d.pitch, sector: d.sector, stage: d.stage, model: d.model, ask: d.ask || [], metrics: d.metrics || null, landingUrl: d.landingUrl || '' };
        LV.save(); rerender();
      }).catch(function () {});
    } else if (!srv && cur) { G.com.pub = null; LV.save(); rerender(); }
  }
  // Si llegan opiniones con «Mi proyecto» abierto, la app no las vuelve a pedir: se recargan aquí (como mucho cada 5 s).
  function syncFb() {
    var me = C.me, srv = me && me.posts && me.posts[0], cur = LV.state && LV.state.com && LV.state.com.pub;
    if (!srv || !cur || cur.id !== srv.id || !inView() || LV.state.com.tab !== 'mio') return;
    if (!C.fb || C.fb.id !== srv.id || Math.min(srv.n, 200) === C.fb.items.length || Date.now() - C.fbAuto < 5000) return;
    C.fbAuto = Date.now();
    try { LV.ACT['com-retry']({ dataset: { k: 'fb' } }); } catch (e) {}
  }
  function detail(id) {
    if (C.detail[id] && Date.now() - C.detail[id].at < 60000) return Promise.resolve(C.detail[id].d);
    return A.api('GET', '/v1/community/posts/' + enc(id)).then(function (d) { C.detail[id] = { d: d, at: Date.now() }; return d; });
  }
  // La encuesta de tu landing, sin la pregunta de email (en la comunidad nunca se piden emails).
  function questions() {
    try {
      if (!(LV.landReady && LV.landReady())) return [];
      return (LV.gen().questions || []).filter(function (q) { return q && q.type !== 'email'; }).slice(0, 12).map(function (q) {
        var o = { id: q.id, type: q.type, text: q.text, required: !!q.required };
        if (q.m) o.m = q.m;
        if (q.options) o.options = q.options.slice(0, 8);
        if (q.type === 'scale') { o.min = q.min; o.max = q.max; o.lowLabel = q.lowLabel || ''; o.highLabel = q.highLabel || ''; }
        return o;
      });
    } catch (e) { return []; }
  }

  /* ---------- proveedor para la pantalla de Comunidad de app.js ---------- */
  var provider = {
    list: function () {
      return A.api('GET', '/v1/community/posts').then(function (j) {
        var items = (j && j.items) || []; C.posts = {};
        items.forEach(function (p) { C.posts[p.id] = p; });
        return items;
      });
    },
    publish: function (p) {
      var body = {}; for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) body[k] = p[k];
      body.questions = questions();
      return A.api('POST', '/v1/community/posts', body, { ms: 60000 }).then(function (j) { C.detail = {}; refreshMe(true); return j; });
    },
    unpublish: function (id) { return A.api('DELETE', '/v1/community/posts/' + enc(id)).then(function (j) { refreshMe(true); return j; }); },
    landing: function (id) { return A.api('GET', '/v1/community/posts/' + enc(id) + '/landing').then(function (j) { return (j && j.html) || ''; }); },
    feedback: {
      list: function (id) {
        return A.api('GET', '/v1/community/posts/' + enc(id) + '/feedback').then(function (j) {
          var items = (j && j.items) || [], now = Date.now();
          // El servidor marca «nueva» solo en la primera carga: se recuerda 30 min para que no se borre si la lista se recarga.
          items.forEach(function (f) { if (f.new && !C.newIds[f.id]) C.newIds[f.id] = now; if (C.newIds[f.id] && now - C.newIds[f.id] < 1800000) f.new = true; });
          C.fb = { id: id, items: items, survey: (j && j.survey) || [] };
          setTimeout(function () { refreshMe(true); }, 0);   // ya no son «nuevas»
          return C.fb.items;
        });
      },
      add: function (id, d) {
        var body = { verdict: d.verdict, ratings: d.ratings || {}, text: d.text, answers: C.answers || {} };
        return A.api('POST', '/v1/community/posts/' + enc(id) + '/feedback', body).then(function (j) {
          C.answers = null; C.cur = null;
          if (C.posts[id]) C.posts[id].done = true;
          setTimeout(function () {
            toast(j.earned ? '¡Gracias! Has ganado ' + j.earned + ' crédito: ahora tienes ' + j.credits + '.' : '¡Gracias! Hoy ya has ganado el máximo de créditos; tu opinión cuenta igual.', 'star');
          }, 80);
          refreshMe(true);
          return j;
        });
      }
    },
    report: function (kind, id, reason) {
      if (kind !== 'post' && kind !== 'feedback') return Promise.reject(new Error('Esto se podrá denunciar cuando llegue la sección de Emprendedores.'));
      return A.api('POST', '/v1/community/reports', { kind: kind, id: id, reason: reason }).then(function (j) {
        setTimeout(function () { try { LV.ACT['com-retry']({ dataset: { k: kind === 'feedback' ? 'fb' : 'posts' } }); } catch (e) {} }, 60);
        return j;
      });
    }
  };
  var active = false;
  function ensureProvider() {
    var want = signed();
    if (want && !active) { active = true; LV.community.setProvider(provider); }
    else if (!want && active) { active = false; C.posts = {}; C.fb = null; LV.community.setProvider(null); }
  }

  /* ---------- pantalla: sin cuenta ---------- */
  function lockHtml() {
    var f = [['board', 'Publica tu landing y tu encuesta', 'Otros emprendedores la prueban, responden tu encuesta y te dicen qué cambiarían.'],
      ['star', 'Opina y gana créditos', 'Cada opinión que das suma 1 crédito; cada una que recibes cuesta 1. Así todos reciben.'],
      ['msg', 'Tu panel de feedback', 'Resumen de opiniones, resultados de tu encuesta y aviso de las nuevas.'],
      ['clock', 'A tu ritmo', 'No hace falta coincidir en el tiempo: las opiniones te esperan.']];
    var st = srvState();
    if (st === 'checking') return '<section class="cm-lock vcm-lock" aria-busy="true" aria-labelledby="vcm-lt"><div class="cm-lock-h"><h2 id="vcm-lt">Comunidad de ValidLance</h2><p class="vcm-chk">Abriendo la comunidad…</p></div></section>';
    if (st !== 'ok') {
      return '<section class="cm-lock vcm-lock vcm-soon" aria-labelledby="vcm-lt"><div class="cm-lock-h"><span class="chip">' + ico('clock') + (st === 'offline' ? 'Sin conexión' : 'Muy pronto') + '</span>' +
        '<h2 id="vcm-lt">' + (st === 'offline' ? 'La Comunidad necesita internet' : 'La Comunidad abre muy pronto') + '</h2>' +
        '<p>' + (st === 'offline' ? 'Conéctate a internet para entrar. Tu proyecto sigue guardado en este dispositivo.' : 'Aquí enseñarás tu proyecto a otros emprendedores y recibirás sus opiniones. Estamos terminando de prepararla: mientras tanto, todo lo demás funciona igual.') + '</p>' +
        '<div class="row"><a class="btn pri" href="#valida">' + ico('valida') + 'Mientras tanto, valida tu idea</a>' + (st === 'offline' ? '' : '<button class="btn ghost" type="button" data-act="vcm-srv">Comprobar otra vez</button>') + '</div></div>' +
        '<ul class="cm-lock-f">' + f.slice(0, 2).map(function (x) { return '<li><span class="hub-pro-ic">' + ico(x[0], '') + '</span><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></li>'; }).join('') + '</ul></section>';
    }
    return '<section class="cm-lock vcm-lock" aria-labelledby="vcm-lt"><div class="cm-lock-h"><span class="chip ok">' + ico('check') + 'Gratis con cuenta</span>' +
      '<h2 id="vcm-lt">Comunidad de ValidLance</h2><p>Enseña tu proyecto, consigue opiniones reales de otros emprendedores y devuelve el favor. Solo necesitas una cuenta gratuita.</p>' +
      '<div class="row"><button class="btn pri" type="button" data-act="vcm-crear">' + ico('user') + 'Crear cuenta gratis</button><button class="btn ghost" type="button" data-act="vcm-entrar">Ya tengo cuenta</button></div></div>' +
      '<ul class="cm-lock-f">' + f.map(function (x) { return '<li><span class="hub-pro-ic">' + ico(x[0], '') + '</span><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></li>'; }).join('') + '</ul>' +
      '<p class="fine">Tu proyecto sigue guardado en este dispositivo. La cuenta sirve para la comunidad y puedes borrarla cuando quieras.</p></section>';
  }
  /* ---------- ¿responde el servidor de la comunidad? ----------
     Hasta que se active en Cloudflare, la web publicada no tiene servidor:
     en vez de pedir una cuenta que no se puede crear, decimos «abre muy pronto». */
  var SRV = { st: '', at: 0, p: null };
  function srvState() {
    if (!A.base()) return 'down';
    if (navigator.onLine === false) return 'offline';
    if (SRV.st === 'ok') return 'ok';
    if (!SRV.p && !(SRV.st === 'down' && Date.now() - SRV.at < 60000)) {
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
      SRV.p = fetch(A.base() + '/health', { mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return !!(j && j.status === 'ok' && j.db); }, function () { return false; })
        .then(function (ok) {
          clearTimeout(tm);
          var prev = SRV.st; SRV.st = ok ? 'ok' : 'down'; SRV.at = Date.now(); SRV.p = null;
          if (prev !== SRV.st) rerender();
        });
    }
    return SRV.st || 'checking';
  }
  LV.ACT['vcm-srv'] = function () {
    SRV.st = ''; SRV.at = 0; rerender();
    if (SRV.p) SRV.p.then(function () { if (SRV.st !== 'ok') toast('Todavía no está abierta. Vuelve a probar más tarde.', 'clock'); });
  };
  window.addEventListener('online', function () { if (SRV.st !== 'ok') { SRV.st = ''; SRV.at = 0; } rerender(); });
  window.addEventListener('offline', rerender);
  LV.ACT['vcm-crear'] = function () { A.open('crear'); };
  LV.ACT['vcm-entrar'] = function () { A.open('entrar'); };

  /* ---------- pantalla: con cuenta (se monta sobre la de app.js) ---------- */
  var origRender = LV.RENDER.comunidad;
  LV.RENDER.comunidad = function () {
    var root = $('v-comunidad'); if (!root) return;
    ensureProvider();
    var sub = $('hd-sub');                         // el subtítulo de app.js aún dice «Incluido en el plan Premium»
    if (sub && inView()) sub.textContent = signed() ? 'Muro, opiniones y créditos de emprendedores' : 'Gratis con tu cuenta de ValidLance';
    if (!signed()) { root.innerHTML = lockHtml(); return; }
    var P = LV.premium, had = P && P.has;
    if (P) P.has = function () { return true; };      // la comunidad ya no pide Premium
    try { origRender.apply(this, arguments); } finally { if (P) P.has = had; }
    decorate();
    refreshMe();
  };
  if (LV.premium && LV.premium.gate) {
    var og = LV.premium.gate;
    LV.premium.gate = function (k) { if (k === 'community') return true; return og.apply(this, arguments); };
  }
  LV.ACT['com-open'] = function () { closeMenu(); LV.go('comunidad'); };
  function closeMenu() { var m = $('menu-user'); if (m && !m.hidden) { m.hidden = true; var b = $('btn-user'); b && b.setAttribute('aria-expanded', 'false'); } }

  function planName() { return (C.me && C.me.plan && C.me.plan.name) || ((A.plan && A.plan()) || {}).name || 'Gratis'; }
  function headHtml() {
    var me = C.me;
    if (!me) return '<div class="vcm-hd"><span class="chip ok">' + ico('check') + 'Comunidad gratis</span><span class="help">Cargando tus créditos…</span></div>';
    var r = rules();
    return '<div class="vcm-hd"><button type="button" class="chip ok vcm-plan" data-act="vcm-plans" aria-label="Plan ' + esc(planName()) + '. Ver los planes">' + ico('check') + 'Plan ' + esc(planName()) + '</button>' +
      '<span class="chip gold" id="vcm-cr">' + ico('star') + num(me.credits) + ' ' + plural(me.credits, 'crédito', 'créditos') + '</span>' +
      (me.unread ? '<button type="button" class="chip acc" data-act="com-tab" data-t="mio">' + ico('msg') + me.unread + ' ' + plural(me.unread, 'opinión nueva', 'opiniones nuevas') + '</button>' : '') +
      '<details class="vcm-how"><summary>' + ico('info') + 'Cómo funcionan los créditos</summary><ul>' +
      '<li>Empiezas con <b>' + r.welcome + '</b> créditos.</li>' +
      '<li>Das una opinión completa (encuesta y comentario de ' + r.min_text + ' caracteres o más): <b>+' + r.give + '</b>. Cuentan hasta ' + r.earn_day + ' opiniones al día.</li>' +
      '<li>El autor marca tu opinión como útil: <b>+' + r.helpful + '</b> más.</li>' +
      '<li>Cada opinión que recibe tu proyecto: <b>−' + r.receive + '</b>. Con 0 créditos tu proyecto queda en pausa hasta que vuelvas a opinar.</li>' +
      '<li>Pagar nunca da opiniones sin darlas: los planes solo cambian los topes.</li></ul></details></div>';
  }
  function paintHead() {
    var hd = document.querySelector('#v-comunidad .cm-hd'); if (!hd) return;
    var key = C.me ? [planName(), C.me.credits, C.me.unread, rules().min_text].join('|') : 'cargando';
    if (hd.getAttribute('data-vcm') === key) return;
    var open = !!hd.querySelector('details[open]');
    hd.setAttribute('data-vcm', key); hd.innerHTML = headHtml();
    if (open) { var d = hd.querySelector('details'); if (d) d.open = true; }
  }

  function soonHtml(tab) {
    return '<div class="card vcm-soon" role="note"><div class="card-h"><h3>' + ico(tab === 'gente' ? 'people' : 'link') + (tab === 'gente' ? 'Emprendedores' : 'Contactos') + ': muy pronto</h3></div>' +
      '<p>Aquí te propondremos socios, mentores y primeros clientes según <b>lo que le falta a tu proyecto</b>, su etapa, su sector y sus datos de validación. Llegará en la próxima fase de la comunidad, con chat después de cada match.</p>' +
      '<p class="help">Mientras tanto, completa tu perfil (qué sabes hacer y qué te falta): lo usaremos para proponerte a las personas adecuadas.</p>' +
      '<div class="row"><button class="btn pri sm" type="button" data-act="vlc-open">' + ico('user') + 'Completar mi perfil</button><button class="btn sm" type="button" data-act="com-tab" data-t="muro">Ir al muro</button></div></div>';
  }

  var PAUSE = {
    credits: 'Tu proyecto está en pausa: te has quedado sin créditos. Opina sobre otro proyecto y volverá al muro.',
    month: 'Tu proyecto está en pausa: ya ha recibido las opiniones de este mes de tu plan. Vuelve a estar activo el día 1.',
    reported: 'Tu proyecto está oculto porque varias personas lo han denunciado. Lo revisará quien modera la comunidad.'
  };
  function myStatus() { var p = C.me && C.me.posts && C.me.posts[0]; return p ? p.status || '' : ''; }

  var deco = false;
  function decorate() {
    if (deco || !inView() || !signed()) return;
    var root = $('v-comunidad'), panel = $('cm-panel'); if (!root || !panel) return;
    deco = true;
    try {
      paintHead();
      var tab = (LV.state.com && LV.state.com.tab) || 'muro';
      if (tab === 'gente' || tab === 'contactos') { if (!panel.querySelector('.vcm-soon')) panel.innerHTML = soonHtml(tab); }
      else if (tab === 'muro') decorateWall(panel);
      else if (tab === 'mio') decorateMine(panel);
    } finally { deco = false; }
  }

  function decorateWall(panel) {
    var list = $('cm-list');
    if (list && !panel.querySelector('.vcm-tip')) {
      var tip = document.createElement('p'); tip.className = 'vcm-tip';
      tip.innerHTML = ico('star') + '<span>Prueba la landing, responde su encuesta y da tu opinión: <b>ganas 1 crédito</b>. Cada opinión que recibe tu proyecto cuesta 1.</span>';
      list.parentNode.insertBefore(tip, list);
    }
    var capped = C.me && C.me.usage && C.me.usage.earned_today >= rules().earn_day;
    [].forEach.call(panel.querySelectorAll('article.cm-p'), function (card) {
      if (card.getAttribute('data-vcm')) return;
      card.setAttribute('data-vcm', '1');
      var b = card.querySelector('[data-act="com-fb"]'), id = b ? b.getAttribute('data-id') : '', p = id ? C.posts[id] : null;
      if (b && p && p.done) {
        var s = document.createElement('span'); s.className = 'chip ok vcm-done'; s.innerHTML = ico('check') + 'Ya opinaste';
        b.parentNode.replaceChild(s, b);
      } else if (b) {
        b.innerHTML = ico('msg') + (capped ? 'Dar mi opinión' : 'Opinar <span class="vcm-plus">+1 crédito</span>');
      }
      if (p && p.questions) {
        var ch = card.querySelector('.chips');
        if (ch) ch.insertAdjacentHTML('beforeend', '<span class="chip">' + ico('form') + 'Encuesta de ' + p.questions + ' ' + plural(p.questions, 'pregunta', 'preguntas') + '</span>');
      }
      if (card.classList.contains('own')) {
        var st = myStatus();
        if (st && PAUSE[st]) card.insertAdjacentHTML('beforeend', '<p class="vcm-pause" role="note">' + ico('alert') + '<span>' + PAUSE[st] + '</span></p>');
      }
    });
  }

  function decorateMine(panel) {
    var sub = panel.querySelector('#cm-pu-t') && panel.querySelector('#cm-pu-t').parentNode.querySelector('.sub');
    if (sub && !sub.getAttribute('data-vcm')) {
      sub.setAttribute('data-vcm', '1');
      var n = questions().length;
      sub.textContent = 'Lo verán los miembros de la comunidad. Se publican tu landing y tu encuesta' + (n ? ' (' + n + ' ' + plural(n, 'pregunta', 'preguntas') + ', sin la de email)' : '') + '.';
    }
    var pub = LV.state.com && LV.state.com.pub;
    var fbSec = panel.querySelector('section[aria-labelledby="cm-fb-t"]');
    if (pub && fbSec && C.me) {
      var key = [C.me.credits, C.me.usage && C.me.usage.fb_month, C.me.usage && C.me.usage.earned_today, myStatus(), planName()].join('|'), old = panel.querySelector('.vcm-st');
      if (!old || old.getAttribute('data-key') !== key) {
        if (old) old.remove();
        fbSec.insertAdjacentHTML('beforebegin', statusHtml().replace('<section class="card vcm-st"', '<section class="card vcm-st" data-key="' + esc(key) + '"'));
      }
    }
    if (pub && fbSec && C.fb && C.fb.id === pub.id && !fbSec.getAttribute('data-vcm')) {
      fbSec.setAttribute('data-vcm', '1');
      decorateFeedback(fbSec);
    }
  }
  function statusHtml() {
    var me = C.me, r = rules(), L = me.limits || {}, u = me.usage || {}, st = myStatus();
    return '<section class="card vcm-st" aria-labelledby="vcm-st-t"><div class="card-h"><h3 id="vcm-st-t">' + ico('star') + 'Tus créditos</h3><span class="sub">Plan ' + esc(planName()) + '</span></div>' +
      '<dl class="cm-m"><div><dt>Créditos</dt><dd>' + num(me.credits) + '</dd></div>' +
      '<div><dt>Opiniones recibidas este mes</dt><dd>' + num(u.fb_month) + (L.fb_month != null ? ' de ' + L.fb_month : '') + '</dd></div>' +
      '<div><dt>Créditos ganados hoy</dt><dd>' + num(u.earned_today) + ' de ' + r.earn_day + '</dd></div></dl>' +
      (st && PAUSE[st] ? '<p class="vcm-pause" role="note">' + ico('alert') + '<span>' + PAUSE[st] + '</span></p>' : '') +
      '<p class="help">Opinar suma ' + r.give + ' crédito (hasta ' + r.earn_day + ' al día) y ' + r.helpful + ' más si el autor la marca como útil. Cada opinión que recibes cuesta ' + r.receive + '.</p>' +
      '<div class="row"><button class="btn sm pri" type="button" data-act="com-tab" data-t="muro">' + ico('msg') + 'Opinar sobre otros proyectos</button><button class="btn sm ghost" type="button" data-act="vcm-plans">Ver los planes</button></div></section>';
  }

  /* ---------- panel de opiniones recibidas ---------- */
  function decorateFeedback(sec) {
    var items = C.fb.items || [], survey = C.fb.survey || [];
    [].forEach.call(sec.querySelectorAll('ul.cm-fb > li'), function (li, i) {
      var f = items[i]; if (!f) return;
      var hd = li.querySelector('header');
      if (f.new && hd) hd.insertAdjacentHTML('afterbegin', '<span class="chip acc vcm-new">Nueva</span>');
      var ans = answersHtml(f, survey);
      li.insertAdjacentHTML('beforeend', (ans ? '<details class="vcm-ans"><summary>Ver sus respuestas a tu encuesta</summary>' + ans + '</details>' : '') +
        '<div class="row vcm-fa">' + (f.helpful ? '<span class="chip ok">' + ico('check') + 'Marcada como útil</span>'
          : '<button class="btn sm" type="button" data-act="vcm-util" data-id="' + esc(f.id) + '">' + ico('star') + 'Me ha sido útil</button>') +
        '<button class="btn sm ghost" type="button" data-act="com-rep" data-k="feedback" data-id="' + esc(f.id) + '" aria-label="Denunciar esta opinión">' + ico('alert') + '</button></div>');
    });
    var sum = sec.querySelector('.cm-sum');
    if (sum && items.length) sum.insertAdjacentHTML('afterend', surveyResultsHtml(items, survey) + extrasHtml(items));
  }
  function answersHtml(f, survey) {
    var a = f.answers || {}, rows = survey.filter(function (q) { return a[q.id] != null; }).map(function (q) {
      var v = a[q.id];
      v = Array.isArray(v) ? v.join(', ') : q.type === 'scale' ? v + ' de ' + q.max : v;
      return '<li><span>' + esc(q.text) + '</span><b>' + esc(v) + '</b></li>';
    });
    return rows.length ? '<ul class="vcm-al">' + rows.join('') + '</ul>' : '';
  }
  function surveyResultsHtml(items, survey) {
    if (!survey.length) return '';
    var blocks = survey.map(function (q, qi) {
      var vals = items.map(function (f) { return (f.answers || {})[q.id]; }).filter(function (v) { return v != null && v !== '' && !(Array.isArray(v) && !v.length); });
      var head = '<p class="vcm-q">' + (qi + 1) + '. ' + esc(q.text) + ' <small>' + vals.length + ' ' + plural(vals.length, 'respuesta', 'respuestas') + '</small></p>';
      if (!vals.length) return '<div class="vcm-r">' + head + '<p class="help">Sin respuestas todavía.</p></div>';
      if (q.type === 'choice' || q.type === 'multi') {
        var cnt = {}, other = 0;
        (q.options || []).forEach(function (o) { cnt[o] = 0; });
        vals.forEach(function (v) { (Array.isArray(v) ? v : [v]).forEach(function (x) { if (cnt[x] != null) cnt[x]++; else other++; }); });
        var rows = (q.options || []).map(function (o) { return [o, cnt[o]]; });
        if (other) rows.push(['Respuestas a una versión anterior', other]);
        return '<div class="vcm-r">' + head + '<ul class="vcm-bars">' + rows.map(function (r) {
          var p = pct(r[1], vals.length);
          return '<li><span class="vcm-bl">' + esc(r[0]) + '</span><span class="vcm-bt" aria-hidden="true"><i style="width:' + p + '%"></i></span><span class="vcm-bv">' + r[1] + ' · ' + p + ' %</span></li>';
        }).join('') + '</ul>' + (q.type === 'multi' ? '<p class="help">Se podían elegir varias.</p>' : '') + '</div>';
      }
      if (q.type === 'scale') {
        var ns = vals.map(Number).filter(function (n) { return isFinite(n); }), avg = ns.reduce(function (a, b) { return a + b; }, 0) / (ns.length || 1);
        var span = (q.max - q.min) || 1, third = span / 3, lo = 0, mid = 0, hi = 0;
        ns.forEach(function (n) { if (n < q.min + third) lo++; else if (n < q.min + 2 * third) mid++; else hi++; });
        var g = [['Bajo (' + q.min + ' a ' + Math.ceil(q.min + third - 1) + ')', lo], ['Medio', mid], ['Alto (' + Math.ceil(q.min + 2 * third) + ' a ' + q.max + ')', hi]];
        return '<div class="vcm-r">' + head + '<p class="vcm-avg"><b>' + avg.toFixed(1).replace('.', ',') + '</b> de media sobre ' + q.max + (q.lowLabel || q.highLabel ? ' <small>(' + esc(q.lowLabel || q.min) + ' → ' + esc(q.highLabel || q.max) + ')</small>' : '') + '</p>' +
          '<ul class="vcm-bars">' + g.map(function (r) { var p = pct(r[1], ns.length); return '<li><span class="vcm-bl">' + r[0] + '</span><span class="vcm-bt" aria-hidden="true"><i style="width:' + p + '%"></i></span><span class="vcm-bv">' + r[1] + ' · ' + p + ' %</span></li>'; }).join('') + '</ul></div>';
      }
      return '<div class="vcm-r">' + head + '<details><summary>Ver las ' + vals.length + ' ' + plural(vals.length, 'respuesta', 'respuestas') + '</summary><ul class="vcm-tx">' + vals.slice(0, 50).map(function (v) { return '<li>' + esc(v) + '</li>'; }).join('') + '</ul></details></div>';
    });
    return '<section class="vcm-sv" aria-labelledby="vcm-sv-t"><h4 id="vcm-sv-t">' + ico('form') + 'Resultados de tu encuesta</h4>' + blocks.join('') +
      '<p class="fine">Son respuestas de otros emprendedores que se ponen en la piel de tu cliente, no de clientes reales: úsalas para mejorar tu landing. La demanda real se mide en Valida.</p></section>';
  }
  function extrasHtml(items) {
    var full = C.me && C.me.limits && C.me.limits.metrics === 'full';
    if (!full) return '<p class="vcm-lockline">' + ico('lock') + '<span>Desglose por sector y descarga de las respuestas en CSV: plan Pro (próximamente).</span></p>';
    var same = items.filter(function (f) { return f.sameSector; }), other = items.filter(function (f) { return !f.sameSector; });
    var yes = function (a) { return pct(a.filter(function (f) { return f.verdict === 'yes'; }).length, a.length); };
    return '<section class="vcm-sv" aria-labelledby="vcm-pro-t"><h4 id="vcm-pro-t">' + ico('target') + 'Desglose por sector</h4><dl class="cm-m">' +
      '<div><dt>De tu sector</dt><dd>' + same.length + (same.length ? ' · ' + yes(same) + ' % lo usaría' : '') + '</dd></div>' +
      '<div><dt>De otros sectores</dt><dd>' + other.length + (other.length ? ' · ' + yes(other) + ' % lo usaría' : '') + '</dd></div></dl>' +
      '<div class="row"><button class="btn sm" type="button" data-act="vcm-csv">' + ico('down') + 'Descargar respuestas (CSV)</button></div></section>';
  }
  LV.ACT['vcm-util'] = function (el) {
    var id = el.getAttribute('data-id'); el.disabled = true;
    A.api('POST', '/v1/community/feedback/' + enc(id) + '/helpful', {}).then(function () {
      (C.fb && C.fb.items || []).forEach(function (f) { if (f.id === id) f.helpful = true; });
      var s = document.createElement('span'); s.className = 'chip ok'; s.innerHTML = ico('check') + 'Marcada como útil';
      if (el.parentNode) el.parentNode.replaceChild(s, el);
      toast('Marcada como útil: quien la escribió gana 1 crédito', 'star');
    }).catch(function (e) { el.disabled = false; toast('No se pudo marcar: ' + e.message, 'alert'); });
  };
  LV.ACT['vcm-csv'] = function () {
    if (!C.fb) return;
    var sv = C.fb.survey || [], q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
    var head = ['fecha', 'alias', 'mismo_sector', 'veredicto', 'claridad', 'interes', 'precio', 'comentario'].concat(sv.map(function (x) { return x.text; }));
    var rows = (C.fb.items || []).map(function (f) {
      var r = f.ratings || {}, a = f.answers || {};
      return [new Date(f.at).toISOString().slice(0, 10), (f.author && f.author.alias) || '', f.sameSector ? 'sí' : 'no', VERD[f.verdict] || f.verdict, r.clarity || '', r.interest || '', r.price || '', f.text]
        .concat(sv.map(function (x) { var v = a[x.id]; return Array.isArray(v) ? v.join(' | ') : (v == null ? '' : v); }));
    });
    var csv = '\ufeff' + [head].concat(rows).map(function (r) { return r.map(q).join(';'); }).join('\r\n');
    var b = new Blob([csv], { type: 'text/csv' }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = 'ValidLance_opiniones.csv'; a.hidden = true; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
  };

  /* ---------- la encuesta dentro de cada opinión ---------- */
  var origFb = LV.ACT['com-fb'];
  LV.ACT['com-fb'] = function (el) {
    var r = origFb.apply(this, arguments);
    if (active) injectSurvey(el.getAttribute('data-id'));
    return r;
  };
  function earnLine() {
    var r = rules(), u = C.me && C.me.usage;
    return u && u.earned_today >= r.earn_day ? 'Hoy ya has ganado ' + r.earn_day + ' créditos (el máximo del día): tu opinión se guarda igual, pero no suma crédito.' : 'Al enviarla ganas <b>' + r.give + ' crédito</b>, y ' + r.helpful + ' más si el autor la marca como útil.';
  }
  function injectSurvey(id) {
    var m = $('m-com'); if (!m || m.hidden) return;
    var ta = m.querySelector('#cmf-t'); if (!ta) return;
    var field = ta.closest('.field');
    ta.setAttribute('placeholder', 'Qué te convence, qué cambiarías y por qué (mínimo ' + rules().min_text + ' caracteres)');
    var wrap = document.createElement('div'); wrap.className = 'vcm-sf'; wrap.id = 'vcm-sf';
    wrap.innerHTML = '<p class="help" role="status">' + ico('clock') + 'Cargando su encuesta…</p>';
    field.parentNode.insertBefore(wrap, field);
    var note = document.createElement('p'); note.className = 'vcm-earn'; note.innerHTML = ico('star') + '<span>' + earnLine() + '</span>';
    field.parentNode.insertBefore(note, field.nextSibling);
    C.cur = { id: id, survey: undefined };
    detail(id).then(function (d) {
      if (!C.cur || C.cur.id !== id || !document.contains(wrap)) return;
      C.cur.survey = d.survey || [];
      wrap.innerHTML = surveyFormHtml(C.cur.survey);
    }).catch(function (e) {
      if (!C.cur || C.cur.id !== id || !document.contains(wrap)) return;
      C.cur.survey = null;
      wrap.innerHTML = '<p class="help err">' + esc('No se pudo cargar su encuesta: ' + e.message) + '</p><button class="btn sm" type="button" data-act="vcm-sv-retry" data-id="' + esc(id) + '">' + ico('refresh') + 'Reintentar</button>';
    });
  }
  LV.ACT['vcm-sv-retry'] = function (el) {
    var id = el.getAttribute('data-id'), w = $('vcm-sf');
    if (w) w.remove(); var n = document.querySelector('#m-com .vcm-earn'); if (n) n.remove();
    delete C.detail[id]; injectSurvey(id);
  };
  function surveyFormHtml(qs) {
    if (!qs.length) return '<p class="help vcm-nosv">' + ico('info') + 'Este proyecto no tiene encuesta: basta con tu opinión.</p>';
    return '<fieldset class="field cm-fs vcm-sv-fs"><legend class="lbl">Su encuesta <small>(respóndela como si fueras su cliente)</small></legend>' +
      '<p class="help">Las preguntas con * son obligatorias.</p>' + qs.map(function (q, i) {
        var sid = String(q.id).replace(/[^A-Za-z0-9_-]/g, ''), lid = 'vcm-q-' + sid, nm = 'vcm-' + sid, req = q.required ? ' <span class="vcm-req" aria-hidden="true">*</span><span class="sr">(obligatoria)</span>' : '';
        var h = '<div class="vcm-q" data-q="' + esc(q.id) + '" data-type="' + esc(q.type) + '"><p class="vcm-qt" id="' + lid + '">' + (i + 1) + '. ' + esc(q.text) + req + '</p>';
        if (q.type === 'choice' || q.type === 'multi') {
          var ty = q.type === 'choice' ? 'radio' : 'checkbox';
          h += '<div class="vcm-opts" role="' + (ty === 'radio' ? 'radiogroup' : 'group') + '" aria-labelledby="' + lid + '">' + (q.options || []).map(function (o) {
            return '<label class="vcm-o"><input type="' + ty + '" name="' + nm + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>';
          }).join('') + '</div>' + (ty === 'checkbox' ? '<p class="help">Puedes marcar varias.</p>' : '');
        } else if (q.type === 'scale') {
          var ns = []; for (var n = q.min; n <= q.max; n++) ns.push(n);
          h += '<div class="vcm-scale" role="radiogroup" aria-labelledby="' + lid + '">' + ns.map(function (n) {
            return '<label class="vcm-n"><input type="radio" name="' + nm + '" value="' + n + '"><span>' + n + '</span></label>';
          }).join('') + '</div>' + (q.lowLabel || q.highLabel ? '<div class="vcm-sl" aria-hidden="true"><span>' + esc(q.lowLabel) + '</span><span>' + esc(q.highLabel) + '</span></div>' : '');
        } else {
          h += '<input class="in" type="text" name="' + nm + '" maxlength="300" autocomplete="off" aria-labelledby="' + lid + '">';
        }
        return h + '</div>';
      }).join('') + '</fieldset>';
  }
  function collect(m) {
    var cur = C.cur; if (!cur) return { v: {} };
    if (cur.survey === undefined) return { err: 'Espera un momento: se está cargando su encuesta.' };
    if (cur.survey === null) return { err: 'No se pudo cargar su encuesta. Pulsa «Reintentar».' };
    var out = {};
    for (var i = 0; i < cur.survey.length; i++) {
      var q = cur.survey[i], box = [].filter.call(m.querySelectorAll('.vcm-q[data-q]'), function (b) { return b.getAttribute('data-q') === String(q.id); })[0]; if (!box) continue;
      var v = null, first = box.querySelector('input');
      if (q.type === 'choice' || q.type === 'scale') { var c = box.querySelector('input:checked'); if (c) v = q.type === 'scale' ? Number(c.value) : c.value; }
      else if (q.type === 'multi') { v = [].map.call(box.querySelectorAll('input:checked'), function (x) { return x.value; }); if (!v.length) v = null; }
      else { v = txt(first && first.value, 300) || null; }
      if (v == null && q.required) return { err: 'Responde la pregunta ' + (i + 1) + ' de su encuesta: es obligatoria.', el: first };
      if (v != null) out[q.id] = v;
    }
    return { v: out };
  }
  var origSend = LV.ACT['com-fbsend'];
  LV.ACT['com-fbsend'] = function (el) {
    var m = $('m-com');
    if (!active || !m) return origSend.apply(this, arguments);
    var err = m.querySelector('#cmm-err'), say = function (s, foc) { if (err) err.textContent = s; if (foc) try { foc.focus(); } catch (e) {} };
    var r = collect(m); if (r.err) return say(r.err, r.el);
    var ta = m.querySelector('#cmf-t'), min = rules().min_text;
    if (txt(ta && ta.value, 600).length < min) return say('Escribe al menos ' + min + ' caracteres: qué te convence, qué cambiarías y por qué.', ta);
    C.answers = r.v;
    return origSend.apply(this, arguments);
  };
  var origRep = LV.ACT['com-rep'];
  LV.ACT['com-rep'] = function (el) {
    var r = origRep.apply(this, arguments);
    if (el.getAttribute('data-k') === 'feedback') {
      var h = document.querySelector('#m-com #cmm-t');
      if (h) { h.textContent = 'Denunciar esta opinión'; var p = h.parentNode.querySelector('p'); if (p) p.textContent = 'Dinos qué incumple las normas. Desaparecerá de tu panel y lo revisará quien modera la comunidad.'; }
    }
    return r;
  };

  /* ---------- planes ---------- */
  var PM = null, pmBack = null;
  function loadPlans() {
    if (C.plans) return Promise.resolve(C.plans);
    return A.api('GET', '/v1/plans', undefined, { anon: true }).then(function (j) { C.plans = j; return j; }).catch(function () { return { plans: PLANS, credits: RULES }; });
  }
  function lim(v, one, many, none) { return v == null ? none : v + ' ' + (v === 1 ? one : many); }
  function plansHtml(j) {
    var cur = (C.me && C.me.plan && C.me.plan.id) || ((A.plan && A.plan()) || {}).id || 'free';
    var cards = (j.plans || PLANS).map(function (p) {
      var L = p.limits || {}, isCur = p.id === cur;
      var feats = [lim(L.projects, 'proyecto publicado a la vez', 'proyectos publicados a la vez', 'Proyectos sin límite'),
        lim(L.fb_month, 'opinión al mes', 'opiniones al mes', 'Opiniones al mes sin límite') + ' <small>(cada una cuesta 1 crédito)</small>',
        L.metrics === 'full' ? 'Métricas completas: desglose por sector y CSV' : 'Resumen de opiniones y resultados de la encuesta',
        L.seal ? 'Sello «Proyecto validado» (próximamente)' : '',
        L.chats == null ? 'Chats sin límite (con el match)' : lim(L.chats, 'chat abierto', 'chats abiertos', '') + ' (con el match)',
        L.agents ? 'Agentes de IA especializados' : '',
        L.match_priority ? 'Prioridad en el match' : ''].filter(Boolean);
      var price = p.price_eur_month === 0 ? '0 €' : p.price_eur_month ? 'Unos ' + p.price_eur_month + ' € al mes' : 'Precio por decidir';
      return '<li class="vcm-pc' + (isCur ? ' cur' : '') + '"><div class="vcm-pc-h"><b>' + esc(p.name) + '</b>' + (isCur ? '<span class="chip ok">' + ico('check') + 'Tu plan</span>' : (p.available ? '' : '<span class="chip">Próximamente</span>')) + '</div>' +
        '<p class="vcm-price">' + price + '</p><ul>' + feats.map(function (f) { return '<li>' + ico('check') + '<span>' + f + '</span></li>'; }).join('') + '</ul></li>';
    }).join('');
    return '<div class="vlc-h"><div><h3 id="vcm-pt">Planes de ValidLance</h3><p>La Comunidad es gratis con cuenta. Pro y Ultra llegarán más adelante; todavía no se puede pagar nada.</p></div>' +
      '<button class="btn ico ghost vlc-x" type="button" data-act="vcm-pclose" aria-label="Cerrar">' + ico('x', '') + '</button></div>' +
      '<ul class="vcm-plans">' + cards + '</ul>' +
      '<p class="vlc-note">' + ico('star') + '<span><b>Pagar nunca da opiniones sin darlas.</b> Los créditos funcionan igual en todos los planes: un plan solo cambia los topes.</span></p>';
  }
  function openPlans() {
    if (!PM) {
      PM = document.createElement('div'); PM.className = 'modal vlc vcm-pm'; PM.id = 'm-planes'; PM.hidden = true;
      PM.setAttribute('role', 'dialog'); PM.setAttribute('aria-modal', 'true'); PM.setAttribute('aria-labelledby', 'vcm-pt');
      PM.innerHTML = '<div class="modal-c vlc-c" id="vcm-pc"></div>';
      document.body.appendChild(PM);
      PM.addEventListener('click', function (e) { if (e.target === PM) closePlans(); });
      document.addEventListener('keydown', function (e) {
        if (!PM || PM.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePlans(); return; }
        if (e.key === 'Tab') {
          var f = [].slice.call(PM.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])')).filter(function (x) { return x.offsetParent !== null; });
          if (!f.length) return; var a = f[0], z = f[f.length - 1];
          if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
        }
      }, true);
    }
    closeMenu();
    if (PM.hidden) pmBack = document.activeElement;
    $('vcm-pc').innerHTML = plansHtml({ plans: (C.plans && C.plans.plans) || PLANS });
    PM.hidden = false;
    setTimeout(function () { var b = PM.querySelector('[data-act="vcm-pclose"]'); b && b.focus({ preventScroll: true }); }, 30);
    loadPlans().then(function (j) { if (!PM.hidden) { var foc = document.activeElement && document.activeElement.getAttribute('data-act'); $('vcm-pc').innerHTML = plansHtml(j); if (foc) { var b = PM.querySelector('[data-act="' + foc + '"]'); b && b.focus({ preventScroll: true }); } } });
  }
  function closePlans() {
    if (!PM || PM.hidden) return; PM.hidden = true;
    var to = pmBack && document.contains(pmBack) && pmBack.offsetParent !== null ? pmBack : $('btn-user');
    try { to && to.focus({ preventScroll: true }); } catch (e) {}
    pmBack = null;
  }
  LV.ACT['vcm-plans'] = function () { openPlans(); };
  LV.ACT['vcm-pclose'] = function () { closePlans(); };

  /* ---------- aviso de opiniones nuevas en el menú ---------- */
  function paintBadge() {
    var pc = $('pc-comunidad'); if (!pc) return;
    var n = C.me && signed() ? C.me.unread || 0 : 0;
    var html = n ? '<span class="vcm-badge">' + (n > 9 ? '9+' : n) + '</span>' : '';
    if (pc.innerHTML !== html) pc.innerHTML = html;
    var lab = n ? n + ' ' + plural(n, 'opinión nueva', 'opiniones nuevas') : '';
    if (lab) { pc.setAttribute('aria-label', lab); pc.title = lab; } else { pc.removeAttribute('aria-label'); pc.removeAttribute('title'); }
    // También en la barra de abajo (móvil): un punto en el botón de Comunidad.
    var bn = document.querySelector('.bn a[data-v="comunidad"]'); if (!bn) return;
    var dot = bn.querySelector('.vcm-dot');
    if (!n) { if (dot) dot.remove(); return; }
    if (!dot) { dot = document.createElement('span'); dot.className = 'vcm-dot'; (bn.querySelector('.bn-orb') || bn).appendChild(dot); }
    var dl = n > 9 ? '9+' : String(n);
    if (dot.getAttribute('data-n') !== dl) { dot.setAttribute('data-n', dl); dot.innerHTML = '<span aria-hidden="true">' + dl + '</span><span class="sr">, ' + lab + '</span>'; }
  }

  /* ---------- textos de Premium: la comunidad ya es gratis ---------- */
  function fixHub(h) {
    return String(h || '')
      .replace(/<span class="chip gold"><svg class="i sm" aria-hidden="true"><use href="#i-lock"><\/use><\/svg>Premium<\/span>(<h3 id="hp-t">)/, '<span class="chip ok">' + ico('check') + 'Gratis con cuenta</span>$1')
      .replace(/data-act="com-open"><svg class="i sm" aria-hidden="true"><use href="#i-lock"><\/use><\/svg>Desbloquear con Premium/, 'data-act="com-open">' + ico('right') + 'Abrir la comunidad');
  }
  if (LV.premium && LV.premium.hubHtml) { var oh = LV.premium.hubHtml; LV.premium.hubHtml = function () { return fixHub(oh.apply(this, arguments)); }; }
  var COMROWS = /^(Muro de proyectos|Feedback de emprendedores de tu sector|Buscador y filtros|Contactos y visibilidad)$/;
  function fixPremium() {
    var m = $('m-premium'); if (!m || m.hidden) return;
    [].forEach.call(m.querySelectorAll('li[data-k="community"]'), function (li) { li.remove(); });
    [].forEach.call(m.querySelectorAll('tr'), function (tr) {
      var th = tr.querySelector('th'), td = tr.querySelector('td');
      if (th && td && COMROWS.test(th.textContent.trim()) && !tr.getAttribute('data-vcm')) {
        tr.setAttribute('data-vcm', '1'); th.textContent = th.textContent.trim() + ' (gratis con cuenta)';
        td.innerHTML = ico('check') + '<span class="sr">Incluido</span>';
      }
    });
    [].forEach.call(m.querySelectorAll('p'), function (p) {
      if (p.children.length) return;
      var t = p.textContent;
      if (/ y una comunidad donde enseñar tu proyecto/.test(t)) p.textContent = t.replace(/ y una comunidad donde enseñar tu proyecto[^.]*\./, '.');
      else if (/más especialistas y comunidad\./.test(t)) p.textContent = t.replace('más especialistas y comunidad.', 'más especialistas.');
    });
  }

  /* ---------- Astro sabe explicar la comunidad ---------- */
  var QR = [{ l: '¿Cómo funcionan los créditos?', q: '¿Cómo funcionan los créditos de la comunidad?' }, { l: '¿Qué planes hay?', q: '¿Qué planes tiene ValidLance?' }, { l: 'Abrir la comunidad', q: 'Abre la comunidad' }];
  function ansCommunity() {
    return { t: '## Comunidad de ValidLance\n\nEs **gratis con cuenta**. Así funciona:\n\n- **Publicas** tu landing y tu encuesta en el muro (Comunidad → Mi proyecto).\n- **Otros emprendedores** prueban tu landing, responden tu encuesta como si fueran tus clientes y te dicen si lo usarían y qué cambiarían.\n- **Tú opinas** sobre sus proyectos y ganas créditos: así todo el mundo recibe opiniones.\n- **Tu panel** junta el resumen, los resultados de tu encuesta y avisa de las opiniones nuevas.\n\nNo hace falta coincidir en el tiempo: las opiniones te esperan.' + (signed() ? '' : '\n\nPara entrar, crea tu cuenta gratis desde el menú de tu cuenta (arriba a la derecha).'), qr: QR };
  }
  function ansCredits() {
    var r = rules();
    return { t: '## Créditos de la comunidad\n\n- Empiezas con **' + r.welcome + ' créditos**.\n- Cada opinión completa que das (encuesta y comentario de ' + r.min_text + ' caracteres o más) suma **+' + r.give + '**. Cuentan hasta ' + r.earn_day + ' al día.\n- Si el autor la marca como útil, **+' + r.helpful + '** más.\n- Cada opinión que recibe tu proyecto cuesta **' + r.receive + '**.\n- Con 0 créditos tu proyecto queda **en pausa** hasta que vuelvas a opinar.\n\n**Pagar nunca da opiniones sin darlas:** los planes solo cambian los topes.', qr: QR.slice(1) };
  }
  function ansPlans() {
    return { t: '## Planes\n\n- **Gratis** (el de ahora): Comunidad con cuenta, 1 proyecto publicado y hasta 10 opiniones al mes.\n- **Pro** (más adelante, unos 5 € al mes): más proyectos, más opiniones al mes, métricas completas, sello «Proyecto validado» y chats sin límite.\n- **Ultra** (más adelante): agentes de IA y prioridad en el match.\n\nTodavía no se puede pagar nada. Y en ningún plan se compran opiniones: los créditos se ganan opinando.', qr: [QR[0], QR[2]] };
  }
  LV.v3astroExtra = function (text) {
    var t = norm(text);
    if (/\b(abre|abrir|abreme|llevame|ir|vamos|entrar|entra|ensename|muestrame) (a |en )?(la )?comunidad\b/.test(t)) {
      setTimeout(function () { try { LV.go('comunidad'); } catch (e) {} }, 300);
      return { t: 'Te llevo a la **Comunidad**.' + (signed() ? ' En «Mi proyecto» publicas el tuyo y en el muro opinas sobre los de otros.' : ' Para entrar necesitas una cuenta gratuita: puedes crearla ahí mismo.'), qr: QR.slice(0, 2) };
    }
    if (/\bcreditos?\b/.test(t) && (/(comunidad|validlance|opinion|opinar|feedback|muro)/.test(t) || /\b(mis|los) creditos\b|\bcuantos creditos\b|\b(gano|ganar|consigo|conseguir|tengo) creditos\b/.test(t))) return ansCredits();
    if (/\bplan(es)? (pro|ultra)\b|\b(pro|ultra) (plan|cuesta|incluye)\b|\bque planes (hay|tiene|tienes|ofrece|ofreceis)\b|\bplanes (de|tiene) validlance\b|\bcuanto cuesta (validlance|la app)\b/.test(t)) return ansPlans();
    var com = /\b(la|esta|vuestra|tu|su) comunidad\b|\bcomunidad de (validlance|emprendedores)\b/.test(t) && !/\bcomunidad (de vecinos|de propietarios|autonoma|de madrid|valenciana|europea|foral|educativa|local)\b/.test(t);
    if (com && t.split(' ').length <= 14 && /(que es|como funciona|como entro|como uso|para que sirve|es gratis|gratis|cuesta|de pago|premium|precio|incluye|hay en|de validlance|de emprendedores)/.test(t)) return ansCommunity();
    if (/(feedback|opiniones?) de (otros )?emprendedores|publicar mi proyecto|muro de proyectos/.test(t) || /^(la )?comunidad$/.test(t.trim())) return ansCommunity();
    return null;
  };

  /* ---------- arranque ---------- */
  var obsT = 0;
  function watch() {
    var root = $('v-comunidad');
    if (root) try { new MutationObserver(function () { if (deco) return; cancelAnimationFrame(obsT); obsT = requestAnimationFrame(decorate); }).observe(root, { childList: true, subtree: true }); } catch (e) {}
    var pm = $('m-premium');
    if (pm) try { new MutationObserver(function () { requestAnimationFrame(fixPremium); }).observe(pm, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); } catch (e) {}
  }
  document.addEventListener('vlc:sesion', function () {
    C.me = null; C.at = 0; C.posts = {}; C.fb = null; C.detail = {}; C.newIds = {}; C.seq++;
    ensureProvider(); paintBadge(); rerender();
    if (signed()) refreshMe(true);
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && signed() && Date.now() - C.at > 60000) refreshMe(true); });
  // Aviso de opiniones nuevas en el menú: se consulta cada 3 min mientras la app está a la vista (una consulta pequeña).
  setInterval(function () { if (!document.hidden && signed() && Date.now() - C.at > 170000) refreshMe(true); }, 60000);
  LV.hooks = LV.hooks || {}; LV.hooks.plan = LV.hooks.plan || [];
  LV.hooks.plan.push(function () { paintBadge(); });
  function boot() {
    watch(); paintBadge(); ensureProvider();
    if (inView()) rerender();
    if (signed()) setTimeout(function () { refreshMe(); }, 1200);
    try { if (LV.state && LV.state.view === 'hub' && LV.RENDER.hub) LV.RENDER.hub(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  LV.v3comunidad = {
    plans: openPlans, refresh: refreshMe, provider: provider, questions: questions,
    _state: function () { return { me: C.me, posts: C.posts, fb: C.fb, cur: C.cur, active: active }; }
  };
})();

/* ValidLance v3 · Entrada en una sola pantalla (LV.v3entrada · simplificación)
   La primera vez, la bienvenida pide solo la idea: «¿Cuál es tu idea?» y «Empezar». Sin la conversación de
   8 preguntas ni la elección obligatoria del modelo: el modelo se deduce de la idea (o queda en «Otro») y se
   cambia después desde la cabecera. La conversación con Astro sigue en el menú de cuenta («Hablar con Astro»).
   Quien ya usó la app no ve nada distinto. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3entrada) return;
  var KI = 'lv_v3_perfil_inicial', KS = 'lv_splash_welcome_v1';
  var EX = [
    'Clases de cocina online para estudiantes que viven solos',
    'Una app para que los vecinos alquilen huertos urbanos por meses',
    'Tienda online de ropa de segunda mano para niños'
  ];
  var busy = false;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n || 600); }
  function firstTime() {
    try {
      if (document.querySelector('#app.solo')) return false;
      if (LV.v3classic && LV.v3classic()) return false;
      return !!(LV.me && LV.me.needsFirst && LV.me.needsFirst());
    } catch (e) { return false; }
  }
  function html() {
    return '<form class="v3e" id="v3e" novalidate>' +
      '<label class="v3e-l" for="v3e-idea">¿Cuál es tu idea?</label>' +
      '<textarea class="v3e-in" id="v3e-idea" rows="3" maxlength="600" autocomplete="off" placeholder="Qué ofreces y para quién, en una frase" aria-describedby="v3e-fine"></textarea>' +
      '<div class="v3e-ex" role="group" aria-label="Ideas de ejemplo"><span>¿Sin idea clara? Prueba con:</span>' +
      EX.map(function (t, i) { return '<button type="button" class="v3e-chip" data-ex="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<p class="v3e-err" id="v3e-err" role="alert"></p>' +
      '<button class="sp-go v3e-go" type="submit">Empezar<svg class="i" aria-hidden="true"><use href="#i-right"></use></svg></button>' +
      '<button class="v3e-sin" type="button" data-e="sin">Entrar sin idea</button>' +
      '<p class="v3e-fine" id="v3e-fine">Detecto el tipo de negocio por ti. Todo se guarda solo en este navegador y lo cambias cuando quieras.</p>' +
      '</form>';
  }
  function mount() {
    var sp = $('splash'), c = $('sp-c');
    if (!sp || !c || sp.hidden || $('v3e') || !firstTime()) return false;
    if (LV.splash && LV.splash.state && LV.splash.state !== 'idle') return false;
    sp.classList.add('v3e-on');
    var tag = $('sp-tag'); if (tag) tag.insertAdjacentHTML('afterend', html()); else c.insertAdjacentHTML('beforeend', html());
    var f = $('v3e');
    // Lo que se escribe o se pulsa en el formulario no debe arrancar la animación de la bienvenida.
    ['click', 'pointerdown', 'pointerup', 'mousedown', 'touchstart', 'keydown', 'keyup'].forEach(function (ev) { f.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    f.addEventListener('submit', function (e) { e.preventDefault(); go(); });
    f.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-ex')) { var t = $('v3e-idea'); t.value = EX[+b.getAttribute('data-ex')] || ''; t.focus(); err(''); }
      else if (b.getAttribute('data-e') === 'sin') start('');
    });
    $('v3e-idea').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
    // Un toque en el fondo, Escape o Enter fuera del formulario arrancarían la bienvenida antigua: aquí no.
    sp.addEventListener('click', blockOut, true); sp.addEventListener('pointerdown', blockOut, true);
    window.addEventListener('keydown', blockKey, true);
    return true;
  }
  function onScreen() { var sp = $('splash'); return !!(sp && !sp.hidden && sp.classList.contains('v3e-on')); }
  function inForm(e) { return !!(e.target && e.target.closest && e.target.closest('#v3e')); }
  function blockOut(e) { if (onScreen() && !inForm(e)) e.stopPropagation(); }
  function blockKey(e) { if (onScreen() && !inForm(e) && /^(Escape|Enter| |Spacebar)$/.test(e.key)) e.stopPropagation(); }
  function err(m) { var e = $('v3e-err'); if (e) e.textContent = m; }
  // Si el análisis de la app no está seguro, unas pocas palabras claras deciden el tipo de negocio.
  function kwModel(t) {
    t = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var R = [
      ['trade', /\b(trading|bolsa|criptomonedas?|cripto|senales de inversion|inversiones?|invertir|broker|forex)\b/],
      ['info', /\b(cursos?|clases|formacion|mentoria|academia|ebooks?|talleres?|ensenar|tutoriales?|bootcamp)\b/],
      ['shop', /\b(tienda|vender (ropa|productos?|joyas|velas|camisetas)|ecommerce|e-commerce|productos? (fisicos?|artesanales?|ecologicos?)|ropa|cosmetica|joyeria|marca de)\b/],
      ['saas', /\b(app|aplicacion|software|saas|plataforma|herramienta (web|digital|online)|extension|api|crm)\b/],
      ['serv', /\b(servicios?|consultoria|agencia|asesoria|freelance|reparaciones?|limpieza|disenos? para|gestion de redes|fotografia|reformas)\b/]
    ];
    for (var i = 0; i < R.length; i++) if (R[i][1].test(t)) return R[i][0];
    return '';
  }
  function go() {
    var idea = clean(($('v3e-idea') || {}).value, 600);
    if (idea.length < 10) { err('Escribe tu idea en una frase corta (10 letras o más), o pulsa «Entrar sin idea».'); var t = $('v3e-idea'); t && t.focus(); return; }
    start(idea);
  }
  function start(idea) {
    if (busy) return; busy = true;
    document.documentElement.classList.add('v3e-quiet');
    var S = LV.state || {}, d = (LV.v3hello && LV.v3hello.defs) || {}, mid = 'otro', ded = false;
    try {
      if (idea) {
        S.compite = S.compite || {}; S.compite.brief = S.compite.brief || {}; S.compite.brief.text = idea;
        S.idea = S.idea || {}; S.idea.pitch = (idea.split(/(?<=[.!?])\s+/)[0] || idea).slice(0, 200);
        var p = d.parse ? d.parse(idea) : null; if (p && p.name && p.name.v) S.idea.name = clean(p.name.v, 60);
        var gm = (d.guessModel ? d.guessModel(idea) : '') || kwModel(idea); if (gm) { mid = gm; ded = true; }
      }
      localStorage.setItem(KI, JSON.stringify({ v: 1, estado: 'rapido', modelo: ded ? 'deducido' : 'nose', fecha: new Date().toISOString() }));
      localStorage.setItem(KS, '1');
    } catch (e) {}
    try { LV.me && LV.me.set && LV.me.set({ skip: true }); } catch (e) {}
    try { if (LV.me && LV.me.active && LV.me.active()) LV.me.close(); } catch (e) {}
    try { LV.save && LV.save(); } catch (e) {}
    // El modelo se pone por la misma puerta que usa la app (así se aplican sus textos, métricas y colores).
    var gate = $('mdl'), done = false;
    try {
      if (gate && LV.model) {
        if (gate.hidden && LV.model.open) LV.model.open();
        gate.removeAttribute('inert');
        var card = gate.querySelector('.mc[data-m="' + mid + '"]');
        if (card && LV.ACT && LV.ACT['model-go']) { card.click(); LV.ACT['model-go'](); done = true; }
      }
    } catch (e) {}
    if (!done) { try { S.mdl = { id: mid, sub: '', custom: '', base: 'auto', at: Date.now() }; LV.model.apply(); LV.model.paint(); LV.save(); } catch (e) {} }
    setTimeout(function () {
      try { LV.splash && LV.splash.skip && LV.splash.skip(); } catch (e) {}
      setTimeout(finish, 80);
    }, 60);
  }
  function finish() {
    var app = $('app'); if (app) { app.classList.remove('pre'); app.removeAttribute('inert'); }
    var bn = document.querySelector('.bn'); if (bn) bn.removeAttribute('inert');
    var sp = $('splash'); if (sp) sp.classList.remove('v3e-on');
    var f = $('v3e'); if (f) f.remove();
    try { if (LV.state && LV.state.view !== 'hub') LV.go('hub'); } catch (e) {}
    try { LV.refresh && LV.refresh(); } catch (e) {}
    try { LV.renderChrome && LV.renderChrome(); } catch (e) {}
    try { LV.agent && LV.agent.refreshCtx && LV.agent.refreshCtx(); } catch (e) {}
    busy = false;
    try { var t = $('hd-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } } catch (e) {}
    // Al elegir el modelo por ti, Astro prepara una burbuja sobre ese modelo: al entrar no hace falta.
    [0, 400, 1200, 2200].forEach(function (ms) { setTimeout(hideTease, ms); });
    setTimeout(function () { document.documentElement.classList.remove('v3e-quiet'); }, 2600);
  }
  function hideTease() {
    var tz = $('cp-tease'); if (!tz || tz.hidden) return;
    tz.classList.remove('on'); tz.hidden = true;
  }
  function boot() { mount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  LV.v3entrada = { mount: mount, start: start, firstTime: firstTime };
})();

/* ValidLance v3 · Sin ventanas de Astro encima de cada apartado (simplificación)
   Astro ya no abre su tarjeta de presentación al cambiar de apartado: queda como botón para preguntarle.
   Se hace una sola vez con el interruptor que ya tenía la app («No presentar más apartados»); si alguien
   le dice a Astro «presenta los apartados», vuelve a hacerlo y se respeta. */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {};
  if (LV.v3calma) return;
  var K = 'lv_v3_sinpres';
  function mute() {
    try {
      if (localStorage.getItem(K) === '1') return;
      var a = null; try { a = JSON.parse(localStorage.getItem('lv_agent_v1') || 'null'); } catch (e) {}
      if (!(a && a.nopres) && LV.ACT && LV.ACT['pres-mute']) {
        var t = LV.toast; LV.toast = function () {};       // sin el aviso «Listo: no te presentaré…»
        try { LV.ACT['pres-mute'](); } finally { LV.toast = t; }
      }
      localStorage.setItem(K, '1');
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mute); else mute();
  LV.v3calma = { mute: mute };
})();

/* =====================================================================
   Barra de 5 botones (Inicio · Valida · Comunidad · Lanza · Orión)
   - El título de arriba dice «Inicio», igual que la barra.
   - Si entras en Orión desde la barra, su flecha te devuelve a donde
     estabas (antes siempre llevaba a «Agentes», que ya no está en la barra).
   ===================================================================== */
(function () {
  'use strict';
  var LV = window.LV = window.LV || {}; if (LV.v3barra) return;
  if (typeof LV.go !== 'function') return;
  var from = '', leaving = 0;
  // Solo la salida de Orión (su flecha o Escape) vuelve a donde estabas; otros saltos a Agentes no se tocan.
  function markLeave() { leaving = Date.now(); }
  function hookLeave() {
    if (LV.ACT && LV.ACT['og-leave'] && !LV.ACT['og-leave'].__v3b) { var a = LV.ACT['og-leave']; LV.ACT['og-leave'] = function () { markLeave(); return a.apply(this, arguments); }; LV.ACT['og-leave'].__v3b = 1; }
    var G = LV.orionGalaxy;
    if (G && G.leave && !G.leave.__v3b) { var l = G.leave; G.leave = function () { markLeave(); return l.apply(this, arguments); }; G.leave.__v3b = 1; }
  }
  hookLeave(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookLeave);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && LV.state && LV.state.view === 'orion') markLeave(); }, true);
  function title(v) {
    if (v !== 'hub') return;
    var h = document.getElementById('hd-title');
    if (h && h.textContent !== 'Inicio') h.innerHTML = 'Inicio<span class="hd-xl"> · centro de control</span>';
  }
  var go = LV.go;
  LV.go = function (v) {
    var cur = LV.state && LV.state.view, args = [].slice.call(arguments);
    if (v === 'orion' && cur && cur !== 'orion') from = cur;
    if (v === 'agentes' && cur === 'orion' && Date.now() - leaving < 5000 && from && from !== 'agentes' && from !== 'orion') { args[0] = from; from = ''; leaving = 0; }
    var r = go.apply(this, args);
    try { title(args[0]); } catch (e) {}
    return r;
  };
  // Algunas respuestas de Astro decían que Agentes es «el botón central de la barra de abajo»; ahora ese botón es la Comunidad.
  var OLD = '(el botón central de la barra de abajo)', NEW = '(en Inicio o en el menú lateral; Orión tiene también su botón en la barra de abajo)';
  function fixText(root) {
    if (!root || (root.textContent || '').indexOf(OLD) < 0) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (n.nodeValue.indexOf(OLD) >= 0) n.nodeValue = n.nodeValue.split(OLD).join(NEW);
  }
  function watchLog() {
    var log = document.getElementById('cp-log'); if (!log) return setTimeout(watchLog, 800);
    try { new MutationObserver(function () { fixText(log); }).observe(log, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    fixText(log);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchLog); else watchLog();
  LV.v3barra = { from: function () { return from; }, fixText: fixText };
  try { if (LV.state) title(LV.state.view); } catch (e) {}
})();
