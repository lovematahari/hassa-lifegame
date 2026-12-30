/* Selancar Nusantara: gambar, fisika, pembuat lintasan, suara, dan layar. */
{
const $ = i => document.getElementById(i), T = window.THREE;
const fail = m => { $('play').textContent = 'Tidak bisa dimuat'; $('info').innerHTML = '<h2>Maaf</h2><p></p>'; $('info').lastChild.textContent = m; };
let ren; try { if (!T) throw 0; ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail(T ? 'Perangkat ini tidak mendukung WebGL 2, padahal game 3D ini memerlukannya.' : 'Pustaka 3D gagal diunduh. Periksa koneksi, lalu muat ulang halaman.'); }
if (ren) start();
function start() {
const { list: R, prep, rng, clamp, lerp, ss, CH, Geo, C } = World, W = World;
const store = (() => { const d = { best: 0, coins: 0, seen: {}, own: { 0: 1 }, board: 0, reg: 8, mute: false, told: 0 }; try { Object.assign(d, JSON.parse(localStorage.getItem('selancar1') || '{}')); } catch (e) {} return d; })();
const save = () => { try { localStorage.setItem('selancar1', JSON.stringify(store)); } catch (e) {} };
store.reg = clamp(store.reg | 0, 0, R.length - 1);

/* ---------- adegan ---------- */
T.ShaderChunk.tonemapping_fragment = `#if defined(TONE_MAPPING)
{vec3 g=toneMapping(gl_FragColor.rgb);g=pow(max(g,0.),vec3(1.3))*1.16;float l=dot(g,vec3(.25,.65,.1));gl_FragColor.rgb=max(mix(vec3(l),g,1.1),0.);}
#endif`; // kontras sinematik
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .3, 1600); scene.fog = new T.Fog(0xffffff, 60, 400);
const hemi = new T.HemisphereLight(0xffffff, 0x445533, 2), sun = new T.DirectionalLight(0xffffff, 3); scene.add(hemi, sun, sun.target);
const tN = W.noiseTex(), time = { value: 0 };
const env = { tN: { value: tN }, tA: { value: null }, sd: { value: new T.Vector3(0, 1, 0) }, sc: { value: new T.Color }, gl: { value: new T.Vector2(2, 3) }, wet: { value: 1 }, basah: { value: 0 }, hujanT: { value: 0 }, langit: { value: new T.Color('#9aa5ad') }, uT: time };
const HAZE = 'vec3 haze(vec3 c,vec3 f,vec3 w,float a,float b){vec3 r=w-cameraPosition;float d=length(r),k=smoothstep(a,b,d);k*=k*.5+.5;k=1.-(1.-k)*exp(-d*.0004*(1.+1.6*exp(-max(w.y,0.)*.12)));float s=max(dot(r/d,sd),0.);return mix(c,f+sc*(pow(s,10.)*.16+pow(s,50.)*.2)*(1.-exp(-d*.006)),clamp(k,0.,1.));}';
const LEAF = 'if(vL>8.5&&vL<19.){vec4 lf=texture(tA,vec3(vU,vL));if(lf.a*(1.+min(length(vWP-cameraPosition)*.012,1.3))<.42)discard;';
/* bahan: foto dari tiga arah (triplanar) x warna titik, relief dari terang-gelap foto, daun tembus cahaya */
const vary = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lay;varying vec3 vWP;varying vec3 vWN;varying vec2 vU;flat varying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=mat3(modelMatrix)*normal;vU=uv;vL=lay;'); };
const paint = (o = {}) => { const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...o }); m.onBeforeCompile = s => { Object.assign(s.uniforms, env); vary(s);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP;varying vec3 vWN;varying vec2 vU;flat varying float vL;uniform sampler2D tN;uniform mediump sampler2DArray tA;uniform vec3 sd,sc;uniform vec2 gl;uniform float wet,basah,hujanT,uT;uniform vec3 langit;
const float SZ[9]=float[9](.1,.17,.12,.07,.3,.42,.36,.2,.11),SK[5]=float[5](.35,.3,.16,.3,.45);${HAZE}
vec3 pho(float l,float z,vec3 q){float k=(l>12.5?SK[int(l)-13]:SZ[int(l)])*z;vec3 a=texture(tA,vec3(vWP.zy*k,l)).rgb,b=texture(tA,vec3(vWP.xz*k,l)).rgb,c=texture(tA,vec3(vWP.xy*k,l)).rgb;a=a*q.x+b*q.y+c*q.z;return a*a*4.;}`)
   .replace('#include <color_fragment>', `#include <color_fragment>
float dn=texture2D(tN,vWP.xz*.045+vWP.y*.031).r*.5+texture2D(tN,vWP.zy*vec2(.13,.17)+vWP.x*.11).a*.5,bh=0.,leafy=0.;
vec3 dq=pow(abs(normalize(vWN)),vec3(5.));dq/=dq.x+dq.y+dq.z;vec3 dt=vec3(mix(.68,1.26,dn));
${LEAF}dt=lf.rgb*lf.rgb*4.2;leafy=1.;}
else if(vL>20.5){float l=floor(vL-7.5);dt=pho(l,1.,dq);if(l>14.5&&l<15.5)dt*=mix(vec3(1.),pho(l,.29,dq),.5);if(l<13.5)dt=mix(vec3(1.),dt,.42);dt*=mix(.82,1.14,dn);bh=dt.g*(l<13.5?.012:l<14.5?.05:l<15.5?.02:l<16.5?.1:.008)/(1.+45.*max(length(dFdx(vWP)),length(dFdy(vWP))));}
else if(vL>19.){float sl=smoothstep(.86,.6,normalize(vWN).y+(dn-.5)*.3);dt=mix(pho(gl.x,1.,dq)*mix(vec3(1.),pho(gl.x,.21,dq),.6),pho(gl.y,1.,dq)*mix(vec3(1.),pho(gl.y,.27,dq),.5),sl)*mix(.7,1.25,dn);bh=dt.g*.3;}
else if(vL>-.5){dt=pho(vL,1.,dq);dt=mix(dt,dt*pho(vL,.31,dq),.4)*mix(.75,1.2,dn);if(vL>5.5&&vL<6.5)dt=mix(vec3(1.),dt,.6);bh=dt.g*(vL>5.5&&vL<6.5?.06:.2)/(1.+30.*max(length(dFdx(vWP)),length(dFdy(vWP))));}
diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.84)*dt;
diffuseColor.rgb*=mix(1.,mix(.38,1.,smoothstep(.05,.95,vWP.y+dn*.5-.25)),wet);
float up=smoothstep(.55,.95,normalize(vWN).y)*basah;diffuseColor.rgb*=1.-basah*(up>.01?.36*up:.1);`)
   .replace('#include <normal_fragment_begin>', `float faceDirection=1.;vec3 normal=normalize(vNormal);
if(bh>0.){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dd=dot(px,r1);vec3 gg=sign(dd)*(dFdx(bh)*r1+dFdy(bh)*r2);gg/=max(abs(dd),1e-9);normal=normalize(normal-gg*exp(-length(vViewPosition)*.012)/(1.+3.2*length(gg)));}vec3 nonPerturbedNormal=normal;`)
   .replace('#include <opaque_fragment>', `if(leafy>.5){float bk=max(dot(normalize(vWP-cameraPosition),sd),0.);outgoingLight+=diffuseColor.rgb*sc*(.12+pow(bk,3.)*.75)*vec3(1.1,1.15,.5);}
if(up>.01&&leafy<.5){vec3 rv=vWP-cameraPosition;float rd=length(rv),fr=pow(1.-clamp(-rv.y/rd,0.,1.),3.);float gn=smoothstep(.42,.6,texture2D(tN,vWP.xz*.021).r+.12*basah);float rp=0.;if(hujanT>.05&&rd<16.){vec2 c=floor(vWP.xz*2.2),q=fract(vWP.xz*2.2)-.5;float h=fract(sin(dot(c,vec2(12.98,78.2)))*43758.5),tt=fract(uT*1.4+h);rp=smoothstep(.035,.0,abs(length(q-(h-.5)*.4)-tt*.3))*(1.-tt)*gn*step(.45,h)*(1.-smoothstep(7.,16.,rd));}outgoingLight=mix(outgoingLight,langit*(1.+rp*.4),up*(fr*(.35+.5*gn)+rp*.14));}
#include <opaque_fragment>`)
   .replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,fogColor,vWP,fogNear,fogFar);\n#include <tonemapping_fragment>'); }; return m; };
const depthM = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); depthM.onBeforeCompile = s => { Object.assign(s.uniforms, env); vary(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec2 vU;flat varying float vL;uniform mediump sampler2DArray tA;').replace('#include <map_fragment>', LEAF + '}'); };
const mat = paint(), matBack = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }); matBack.onBeforeCompile = s => { Object.assign(s.uniforms, env); vary(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform mediump sampler2DArray tA;uniform float wet;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 bt=texture(tA,vec3(vWP.xy*vec2(.0052,.0036),1.)).rgb,bu=texture(tA,vec3(vWP.xy*.013,3.)).rgb;diffuseColor.rgb*=mix(1.,dot(bt*bt+bu*bu,vec3(.66)),.34*wet*smoothstep(0.,60.,vWP.y));'); };
ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; { const c = sun.shadow.camera; c.left = -75; c.right = 75; c.top = 85; c.bottom = -70; c.near = 5; c.far = 330; c.updateProjectionMatrix(); }
const toy = new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: T.DoubleSide }), oneN = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.34;\n#include <opaque_fragment>'); }; return m; }; oneN(toy);

const sky = new T.Mesh(new T.SphereGeometry(1200, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color }, b: { value: new T.Color }, h: { value: new T.Color }, sc: { value: new T.Color }, cc: { value: new T.Color }, ca: { value: 1 }, sd: { value: new T.Vector3 }, night: { value: 0 }, tN: { value: tN }, t: time },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 a,b,h,sc,cc,sd;uniform float ca,night,t;uniform sampler2D tN;float cl(vec2 u){return texture2D(tN,u*.09).r*.52+texture2D(tN,u*.23+.3).a*.27+texture2D(tN,u*.61+.1).r*.14+texture2D(tN,u*1.7).a*.07;}void main(){vec3 n=normalize(d);float y=n.y;
  vec3 c=mix(h,b,smoothstep(.0,.24,y));c=mix(c,a,smoothstep(.16,.75,y));float s=max(dot(n,sd),0.);c+=sc*(pow(s,6.)*.16+pow(s,40.)*.3)*(1.-night*.7);
  if(y>.0){vec2 u=n.xz/(y+.16);vec2 o=vec2(t*.0016,0.);float k=cl(u+o),k2=cl(u+o+normalize(sd.xz+.001)*.22);float m=smoothstep(.46,.72,k)*ca*smoothstep(.02,.22,y);vec3 q=mix(cc*1.12,cc*.5+a*.2,clamp((k2-.42)*2.1,0.,1.));c=mix(c,q+sc*pow(s,6.)*.5*(1.-m*.6),m*.94);
  if(night>.5){float r=texture2D(tN,n.xz*9.3).r*texture2D(tN,n.zx*7.1+.4).a;c+=smoothstep(.74,.86,r)*(1.-m)*smoothstep(.1,.4,y)*1.4;}}
  c+=sc*smoothstep(.9993,.9997,s)*(night>.5?1.6:3.);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

const NT = 48, trail = Array.from({ length: NT }, () => new T.Vector2(0, 0));
const rt = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType }), vcam = new T.PerspectiveCamera(), texM = new T.Matrix4();
const wu = { tR: { value: rt.texture }, tN: { value: tN }, texM: { value: texM }, t: time, deep: { value: new T.Color }, shal: { value: new T.Color }, fogC: { value: new T.Color }, sc: { value: new T.Color }, foam: { value: new T.Color }, sd: { value: new T.Vector3 }, fr: { value: new T.Vector2 }, refl: { value: 1 }, useR: { value: 1 }, sand: { value: 0 }, reef: { value: 0 }, bank: { value: 12 }, trail: { value: trail }, tf: { value: 0 }, pz: { value: 0 } };
const water = new T.Mesh(new T.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: wu, vertexShader: 'uniform mat4 texM;varying vec3 w;varying vec4 r;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;r=texM*p;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;varying vec4 r;uniform sampler2D tR,tN;uniform vec3 deep,shal,fogC,sc,foam,sd;uniform vec2 fr;uniform float t,refl,useR,sand,reef,bank,tf,pz;uniform vec2 trail[${NT}];${HAZE}
  void main(){vec2 p=w.xz;vec3 V=cameraPosition-w;float D=length(V);V/=D;float q=t*(1.-sand);
  vec4 n1=texture2D(tN,p*vec2(.021,.013)+q*vec2(.006,.016)),n2=texture2D(tN,p*vec2(.071,.05)+q*vec2(-.012,.03)),n3=texture2D(tN,p*.19+q*vec2(.02,.05));
  vec2 g=(n1.gb-.5)*1.1+(n2.gb-.5)*.8+(n3.gb-.5)*.45*clamp(1.-D/90.,0.,1.);
  float ax=abs(w.x),dz=w.z-pz,wk=0.,ed=0.;
  if(dz>-.6&&dz<66.){float i=dz<tf?dz/max(tf,.01):1.+(dz-tf)/1.4;i=clamp(i,0.,${NT - 2}.);int k=int(i);vec2 a=mix(trail[k],trail[k+1],fract(i));float wd=.42+max(dz,0.)*.07*(.8+n1.r*.5),x=abs(w.x-a.x)+(n2.r-.5)*wd*.7,f=a.y*exp(-dz*.045);wk=smoothstep(wd,wd*.25,x)*f;ed=smoothstep(wd*.35,0.,abs(x-wd*1.25))*f;}
  g+=(wk+ed)*(n3.gb-.5)*1.6;vec3 N=normalize(vec3(g.x*.55,1.,g.y*.55));
  float sh=smoothstep(bank-10.,bank+.5,ax+(n1.r-.5)*7.);if(reef>.5)sh=smoothstep(.38,.72,texture2D(tN,p*.0065).r*.7+n1.a*.3+smoothstep(8.,30.,ax)*.22);
  vec3 c=mix(deep,shal,sh);
  if(sand>.5){float rp=sin(w.z*1.7+n1.r*22.+w.x*.35)*.5+.5;c=mix(deep,shal,n1.a*.75+rp*.25*clamp(1.-D/110.,0.,1.));c*=.72+.55*clamp(dot(normalize(vec3(g.x*1.5,1.,g.y*1.5+(rp-.5)*.5)),sd)*1.6,0.,1.);c+=sc*.05;}
  else{c*=.82+n2.r*.36;if(reef>.5)c+=shal*pow(1.-abs(n2.r-n3.a),9.)*.4*sh;
   float F=clamp((.035+.965*pow(1.-max(dot(N,V),0.),4.2))*refl+.06*refl,0.,.94);vec2 u=r.xy/r.w+g*vec2(.075,.11);vec3 R=mix(fogC,texture2D(tR,clamp(u,.002,.998)).rgb,useR);c=mix(c,R,F);
   float s=max(dot(reflect(-V,N),sd),0.);c+=sc*(pow(s,260.)*2.2+pow(s,36.)*.16);
   float b=smoothstep(bank-1.5,bank+.3,ax+(n2.r-.5)*2.2+sin(t*1.1+w.z*.3)*.25);c=mix(c,foam,b*smoothstep(.42,.62,n3.r)*.55);}
  float n4=texture2D(tN,p*vec2(.9,.42)+vec2(t*.02,-t*.12)*(1.-sand)).r,n5=texture2D(tN,p*vec2(2.3,1.3)-q*vec2(.05,.1)).a,near=exp(-max(dz,0.)*.075),
   ff=abs(n4-.5)*2.,br=smoothstep(.62-.42*near,.98-.3*near,(1.-ff)*.62+n5*.3+n3.r*.22);c=mix(c,mix(foam*.6,foam,n5),clamp(wk*(.1*near+br*.95)+ed*br*.85,0.,.9)*mix(1.,.5,sand));
  c=haze(c,fogC,w,fr.x,fr.y);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); water.frustumCulled = false; scene.add(water);

function mirror() { // pantulan air: kamera dicerminkan pada y = 0
  const P = cam.position, d = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  vcam.position.set(P.x, -P.y, P.z); vcam.up.set(-up.x, up.y, -up.z).multiplyScalar(1); vcam.up.set(up.x, -up.y, up.z).negate(); vcam.up.set(0, 1, 0);
  vcam.lookAt(P.x + d.x, -P.y - d.y, P.z + d.z); vcam.near = cam.near; vcam.far = cam.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(cam.projectionMatrix);
  texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  const pl = new T.Plane(new T.Vector3(0, 1, 0), .05).applyMatrix4(vcam.matrixWorldInverse), c = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = vcam.projectionMatrix.elements;
  const q = new T.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
  water.visible = false; fx.visible = false; ren.setRenderTarget(rt); ren.render(scene, vcam); ren.setRenderTarget(null); water.visible = true; fx.visible = true;
}

/* ---------- pemain ---------- */
const hero = new T.Group(), rig = new T.Group(), body = new T.Group(), glider = new T.Group(); scene.add(hero); hero.add(rig);
const part = (f, p, x = 0, y = 0, z = 0, m = toy) => { const g = new Geo(); f(g); const o = new T.Mesh(g.done(), m); o.position.set(x, y, z); p.add(o); return o; };
const BOARDS = [['Merah Putih', 0], ['Mega Mendung', 150], ['Parang', 400], ['Kawung', 800]];
function boardArt(i) { const c = document.createElement('canvas'); c.width = 128; c.height = 384; const x = c.getContext('2d'), F = (k, ...a) => { x.fillStyle = k; x.fillRect(...a); };
  if (i == 0) { F('#e8352b', 0, 0, 128, 384); F('#fff', 0, 210, 128, 174); F('#ffd23f', 0, 198, 128, 14); }
  if (i == 1) { F('#143f8c', 0, 0, 128, 384); for (const [a, b, s] of [[34, 70, 1], [92, 160, 1.1], [30, 250, 1.2], [96, 330, 1]]) ['#e8352b', '#7fb4ea', '#bcd9f6', '#ffffff'].forEach((k, j) => { x.fillStyle = k; const r = (30 - j * 6) * s; x.beginPath(); for (const [u, v, w] of [[-1, .2, .8], [0, -.3, 1], [1, .2, .8], [0, .4, .8]]) { x.moveTo(a + u * r, b + v * r); x.arc(a + u * r, b + v * r, r * w * .8, 0, 7); } x.fill(); }); }
  if (i == 2) { F('#f2e3c2', 0, 0, 128, 384); for (let k = -4; k < 14; k++) { x.save(); x.translate(0, k * 44); x.rotate(-.7); F('#5b2f17', -60, 0, 300, 22); x.fillStyle = '#c98b3c'; for (let j = -2; j < 12; j++) { x.beginPath(); x.ellipse(j * 24, 11, 9, 6, .8, 0, 7); x.fill(); } x.restore(); } }
  if (i == 3) { F('#2a1a12', 0, 0, 128, 384); for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) { x.save(); x.translate(a * 64, b * 56); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.fillStyle = '#f0cf8a'; x.beginPath(); x.ellipse(18, 18, 19, 10, Math.PI / 4, 0, 7); x.fill(); x.fillStyle = '#8a4b22'; x.beginPath(); x.ellipse(18, 18, 11, 4, Math.PI / 4, 0, 7); x.fill(); } x.restore(); } }
  return c; }
const arts = BOARDS.map((_, i) => boardArt(i)), texs = arts.map(c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; });
const bshape = o => W.surf(12, 26, (a, b) => { const u = a * 2 - 1, k = b * 2 - 1, w = .56 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k * .98 + .06), 2.7)), .55); return [u * w, o + .42 * Math.pow(Math.max(0, -k), 3) + .08 * Math.pow(Math.max(0, k), 3) - .03 * u * u, k * 1.9]; });
const bmat = oneN(new T.MeshStandardMaterial({ roughness: .3, side: T.DoubleSide })), board = new T.Mesh(bshape(.1), bmat); { const u = board.geometry.attributes.uv; for (let j = 0, i = 0; j <= 26; j++) for (let k = 0; k <= 12; k++, i++) u.setXY(i, k / 12, 1 - j / 26); } rig.add(board); part(g => { g.add(bshape(-.03), '#fff3dc'); g.add(W.cyl(.02, .2, 5), '#10263a', 0, -.22, 1.4, .3, 0, 0, .3, .5, 1); }, rig);
rig.add(body); body.position.y = .12; body.rotation.y = .75;
const SK = '#c98556', SH = '#ffd23f', torso = new T.Group(); body.add(torso); torso.position.y = .78;
const legs = [-1, 1].map(s => { const g = new T.Group(); g.position.set(0, .8, s * .15); body.add(g); part(q => { q.add(W.tube([[0, 0, 0], [.16, -.36, s * .16], [0, -.72, s * .3]], [.17, .13], 8, 9), (x, y) => C(y > -.42 ? '#1b5fa8' : SK)); q.add(W.sph(12), SK, .08, -.73, s * .3, 0, 0, 0, .23, .1, .14); }, g); return g; });
part(g => { g.add(W.lathe([[.01, -.12], [.24, -.08], [.27, .1], [.3, .4], [.26, .62], [.12, .74], [.01, .75]], 18), (x, y, z) => C(y < .02 ? '#1b5fa8' : Math.abs((y * 5.2) % 1) < .32 ? '#ffffff' : '#e8352b')); }, torso);
const arms = [-1, 1].map(s => { const g = new T.Group(); g.position.set(0, .58, s * .26); torso.add(g); part(q => { q.add(W.tube([[0, 0, 0], [0, -.03, s * .3], [0, 0, s * .62]], [.115, .09], 7, 9), (x, y, z) => C(Math.abs(z) < .2 ? '#e8352b' : SK)); q.add(W.sph(10), SK, 0, 0, s * .68, 0, 0, 0, .125); }, g); return g; });
const head = new T.Group(); head.position.y = 1.02; torso.add(head); head.rotation.y = -.75;
part(g => { g.add(W.sph(22), SK, 0, .1, 0, 0, 0, 0, .43, .41, .42); g.add(W.sph(20), (x, y, z) => W.mix('#2a1a12', '#5a3620', y + .2), 0, .17, .05, 0, 0, 0, .45, .42, .44); for (const s of [-1, 1]) { g.add(W.sph(8), SK, s * .43, .05, -.02, 0, 0, 0, .08, .11, .07); g.add(W.sph(8), '#17100c', s * .15, .1, -.4, 0, 0, 0, .05, .075, .04); }
  g.add(W.tube([[-.44, .2, -.12], [-.34, .27, -.34], [0, .33, -.45], [.34, .27, -.34], [.44, .2, -.12], [.42, .16, .2], [.2, .12, .44], [0, .1, .5], [-.2, .12, .44], [-.42, .16, .2], [-.44, .2, -.12]], .075, 40, 7), (x, y, z) => C(Math.sin(x * 22) * Math.sin(z * 22) > .1 ? '#fff3dc' : '#c2261d')); // ikat kepala
  g.add(W.sph(8), '#c2261d', 0, .12, .54, 0, 0, 0, .1); for (const s of [-1, 1]) { g.tri([0, .12, .54], [s * .34, -.12, .8], [s * .12, -.2, .84], '#e8352b', [0, .6, .7]); g.tri([0, .12, .54], [s * .2, .36, .74], [s * .36, .22, .7], '#c2261d', [0, .6, .7]); } }, head);
{ // sayap layang-layang
  const g = new Geo(), n = 12; const f = (u, v) => { const s = 3.1 * u, a = Math.abs(u); return [s, .34 * (1 - a * a) - .18 * a + .16 * Math.sin(v * Math.PI) * (1 - a), -1 + a * 1.05 + v * (1.75 - a * 1.35) - .24 * Math.abs(Math.sin(a * Math.PI * 2.5)) * v]; };
  for (let i = -n; i < n; i++) for (let j = 0; j < 5; j++) { const a = f(i / n, j / 5), b = f((i + 1) / n, j / 5), c = f((i + 1) / n, (j + 1) / 5), d = f(i / n, (j + 1) / 5), m = Math.abs(i + .5) / n, k = j == 4 ? '#ffd23f' : j < 2 ? '#e8352b' : m > .3 && m < .42 ? '#ffd23f' : '#ffffff'; g.tri(a, b, c, k); g.tri(a, c, d, k); }
  g.add(W.tube([[-3.1, -.18, .06], [-1.5, .16, -.55], [0, .36, -1.02], [1.5, .16, -.55], [3.1, -.18, .06]], .05, 24, 6), '#7a4a24'); g.add(W.tube([[0, .36, -1], [0, .4, 0], [0, .3, .8]], .045, 8, 6), '#7a4a24'); g.add(W.tube([[-.62, -.72, -.2], [.62, -.72, -.2]], .05, 2, 6), '#7a4a24'); for (const s of [-1, 1]) g.add(W.tube([[s * .5, -.72, -.2], [s * .75, .2, -.4]], .03, 2, 5), '#7a4a24');
  glider.add(new T.Mesh(g.done(), toy)); } glider.position.set(0, 2.55, -.1); rig.add(glider);
const tails = [-1, 1].map(s => part(g => { for (let i = 0; i < 7; i++) { const w = .09 - i * .007, a = [s * .5 - w, 0, i * .3], b = [s * .5 + w, 0, i * .3], c = [s * .5, 0, i * .3 + .34]; g.tri(a, b, c, i % 2 ? '#ffffff' : '#e8352b', [0, 1, 0]); } }, glider, 0, .1, .7));
const shadow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new T.Mesh(new T.PlaneGeometry(3, 4.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.renderOrder = 2; scene.add(m); return m; })();
// peselancar: tokoh buatan pemain sendiri
let surfer = null, kulitS = ''; const lama = [torso, ...legs]; lama.forEach(o => o.visible = false); async function peselancar() { let r = null; try { r = JSON.parse(localStorage.getItem('kota1') || '{}').rupa; } catch (e) {} r = { f: false, wajah: 0, skin: '#c48c62', style: 'pendek', hair: '#17110e', ...(r || {}), baju: r && r.f && r.style != 'hijab' ? 'santai' : r && r.f ? 'panjang' : 'kaos', top: '#cf3a30', bot: '#2b5f95', sepatu: 'tanpa', pendek: !(r && r.style == 'hijab'), hi: true }; if (r.style == 'topi' || !r.f && r.style == 'hijab') r.style = 'pendek'; const k = JSON.stringify(r); if (k == kulitS) return; try { await Promise.all([KotaOrang.load(), KotaGerak.load()]); } catch (e) { lama.forEach(o => o.visible = true); return; } kulitS = k; if (surfer) { body.remove(surfer.grp); surfer.buang(); } surfer = KotaOrang.person(r, surfer ? surfer.m.material : KotaOrang.material(null)); surfer.grp.scale.setScalar(1.36); surfer.m.castShadow = false; body.add(surfer.grp); lama.forEach(o => o.visible = false); }
function gayaSurf(t, cr, k) { const b = surfer.b, g = S.glide, R = (i, x, y = 0, z = 0) => { const r = b[i].rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k; }, c = lerp(.42 + cr * 1.6, .12, g), w = lerp(.4, .1, g), u = Math.sin(t * 4) * .07, py = surfer.py; surfer.grp.rotation.y = lerp(Math.PI / 2 + .3, Math.PI, g) - .75; b[0].position.y += (py - (py - .07) * (1 - (Math.cos(c) + Math.cos(c * .7)) / 2 * Math.cos(w)) - b[0].position.y) * k; R(0, 0); R(1, lerp(.18, .02, g), lerp(.25, 0, g), 0); R(2, 0, lerp(.95, 0, g), 0); R(7, -c, 0, w); R(9, -c, 0, -w); R(8, c * 1.7); R(10, c * 1.7); R(11, -c * .7); R(12, -c * .7); R(3, lerp(-.25, -1.25, g), 0, lerp(1.15 + u - S.lean * .5, .2, g)); R(5, lerp(-.2, -1.25, g), 0, lerp(-1.05 + u - S.lean * .5, -.2, g)); R(4, lerp(-.35, -.55, g)); R(6, lerp(-.5, -.55, g)); }
const setBoard = i => { bmat.map = texs[i]; bmat.needsUpdate = true; };

/* ---------- partikel ---------- */
const NP = 420, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 4), ps = new Float32Array(NP), pv = Array.from({ length: NP }, () => ({ x: 0, y: 0, z: 0, l: 0, m: 1, g: 0 })), pg = new T.BufferGeometry(); let pi = 0;
pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('c', new T.BufferAttribute(pc, 4)); pg.setAttribute('s', new T.BufferAttribute(ps, 1));
const fxU = { k: { value: 500 } }, fx = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: fxU, vertexShader: 'attribute vec4 c;attribute float s;varying vec4 v;uniform float k;void main(){v=c;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(s*k/-p.z,90.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(v.rgb,v.a*smoothstep(.5,.18,d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); fx.frustumCulled = false; fx.renderOrder = 5; scene.add(fx);
function puff(x, y, z, vx, vy, vz, size, life, col, g = 12) { const i = pi = (pi + 1) % NP; pp.set([x, y, z], i * 3); pc.set([col.r, col.g, col.b, 1], i * 4); ps[i] = size; Object.assign(pv[i], { x: vx, y: vy, z: vz, l: life, m: life, g }); }
function fxTick(dt) {
  for (let i = 0; i < NP; i++) { const p = pv[i]; if (p.l <= 0) { pc[i * 4 + 3] = 0; continue; } p.l -= dt; p.y -= p.g * dt; pp[i * 3] += p.x * dt; pp[i * 3 + 1] += p.y * dt; pp[i * 3 + 2] += p.z * dt; pc[i * 4 + 3] = clamp(p.l / p.m, 0, 1) * .85; } pg.attributes.position.needsUpdate = pg.attributes.c.needsUpdate = pg.attributes.s.needsUpdate = true;
}
const rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const mists = (() => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tN: { value: tN }, t: time, c: { value: new T.Color }, a: { value: 0 } }, vertexShader: 'varying vec2 u;varying float z;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying float z;uniform sampler2D tN;uniform vec3 c;uniform float t,a;void main(){float n=texture2D(tN,u*vec2(1.1,.35)+vec2(t*.008,0.)).r;float k=smoothstep(.3,.8,n)*smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x)*smoothstep(0.,.2,u.y)*smoothstep(1.,.25,u.y);gl_FragColor=vec4(c,k*a*smoothstep(14.,60.,z));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); return Array.from({ length: 5 }, (_, i) => { const o = new T.Mesh(new T.PlaneGeometry(150, 20), m); o.renderOrder = 3; o.userData.k = i; scene.add(o); return o; }); })();
const plume = new T.Mesh(new T.PlaneGeometry(230, 270), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tN: { value: tN }, t: time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tN;uniform float t;void main(){float c=.24+u.y*u.y*.42,w=.05+u.y*.24;vec2 q=u*vec2(.55,.5)-vec2(u.y*.12,t*.012);float n=texture2D(tN,q).r*.55+texture2D(tN,q*2.6+.3).a*.3+texture2D(tN,q*6.).r*.15,n2=texture2D(tN,q+vec2(.03,.05)).r;
  float d=abs(u.x-c+(n-.5)*.2)/w,a=smoothstep(1.1,.15,d+(.5-n)*1.1)*smoothstep(0.,.05,u.y)*smoothstep(1.,.45,u.y);vec3 k=mix(vec3(.5,.31,.3),vec3(1.,.8,.66),clamp(.5+(n-n2)*3.+(u.x-c)*2.2,0.,1.));gl_FragColor=vec4(k,a*.95);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); plume.renderOrder = 1; scene.add(plume);
const birds = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.4, 0, 0, .5, 1.8, .5, .3, 0, 0, -.4, 0, 0, .5, -1.8, .5, .3], 3)); const m = new T.MeshBasicMaterial({ color: 0x22303a, side: T.DoubleSide }); return Array.from({ length: 7 }, (_, i) => { const b = new T.Mesh(g, m); b.userData = { x: (i - 3) * 4, z: Math.abs(i - 3) * 4, p: i }; scene.add(b); return b; }); })();

/* ---------- benda permainan ---------- */
const coinN = 260, coinG = (() => { const g = new Geo(); g.add(W.cyl(1, 1, 18), (x, y, z) => C(Math.hypot(x, y) > .5 ? '#f29b11' : '#ffd23f'), 0, 0, 0, Math.PI / 2, 0, 0, .62, .16, .62); g.add(W.cyl(1, 1, 18), '#ffe27a', 0, 0, 0, Math.PI / 2, 0, 0, .44, .2, .44); g.add(W.box(), '#f29b11', 0, 0, 0, 0, 0, Math.PI / 4, .26, .26, .24); return g.done(); })();
const coinM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: 0xc07a08, emissiveIntensity: .55 }), coinI = new T.InstancedMesh(coinG, coinM, coinN); coinI.frustumCulled = false; scene.add(coinI);
const RL = 10, RH = 3.3, RW = 2.9;
const rampG = (() => { const g = new Geo(), t = u => [RH * Math.pow(u, 1.25), -u * RL], c1 = '#ff3d63', n = 8; for (let i = 0; i < n; i++) { const [y0, z0] = t(i / n), [y1, z1] = t((i + 1) / n); g.tri([-RW, y0, z0], [RW, y0, z0], [RW, y1, z1], c1, [0, .95, .3]); g.tri([-RW, y0, z0], [RW, y1, z1], [-RW, y1, z1], c1, [0, .95, .3]); for (const s of [-1, 1]) { g.tri([s * RW, -1, z0], [s * RW, y0, z0], [s * RW, y1, z1], '#c81e45', [s, .2, 0]); g.tri([s * RW, -1, z0], [s * RW, y1, z1], [s * RW, -1, z1], '#c81e45', [s, .2, 0]); } }
  for (const s of [-1, 1]) g.add(W.tube([0, .25, .5, .75, 1].map(u => [s * RW, t(u)[0] + .06, t(u)[1]]), .2, 12, 7), '#ffe3ea'); for (const u of [.3, .56, .82]) for (const s of [-1, 1]) { const q = (x, k) => { const [y, z] = t(k); return [x, y + .06, z]; }; g.tri(q(0, u + .12), q(s * 1.7, u), q(s * 1.7, u - .1), '#ffffff', [0, 1, .2]); g.tri(q(0, u + .12), q(s * 1.7, u - .1), q(0, u + .02), '#ffffff', [0, 1, .2]); } return g.done(); })();
const flat = oneN(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x330a14 }));
const ringG = new T.TorusGeometry(2.7, .27, 10, 36), ringM = new T.MeshStandardMaterial({ color: 0xffc928, emissive: 0xe08a00, emissiveIntensity: .75, roughness: .3 }), ring2 = new T.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }), discG = new T.CircleGeometry(2.5, 28);
const magG = (() => { const g = new Geo(); g.add(W.tube([[-.6, .8, 0], [-.62, 0, 0], [-.35, -.55, 0], [0, -.7, 0], [.35, -.55, 0], [.62, 0, 0], [.6, .8, 0]], .25, 20, 9), (x, y) => C(y > .5 ? '#ffffff' : '#e8352b')); return g.done(); })();
const hrtG = (() => { const s = new T.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-1.6, .2, -.9, 1.2, 0, .5); s.bezierCurveTo(.9, 1.2, 1.6, .2, 0, -.9); const g = new Geo(); g.add(new T.ExtrudeGeometry(s, { depth: .3, bevelSize: .1, bevelThickness: .1, curveSegments: 10 }), '#ff2f4b', 0, 0, -.15); return g.done(); })();
const itemM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: 0x661018 });
const portal = new T.Group(); { const g = new Geo(); g.add(new T.TorusGeometry(11, 1.1, 12, 60), (x, y) => W.mix('#8a5a1c', '#f0c04b', Math.sin(Math.atan2(y, x) * 24) * .5 + .5)); g.add(new T.TorusGeometry(9.9, .3, 8, 60), '#ffe9a8', 0, 0, .5); for (let i = 0; i < 12; i++) g.add(W.sph(10), '#ffdf7e', Math.cos(i / 12 * 6.283) * 11, Math.sin(i / 12 * 6.283) * 11, .8, 0, 0, 0, .8); portal.add(new T.Mesh(g.done(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .2, emissive: 0x5a3500 })));
  const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { t: time, a: { value: new T.Color }, b: { value: new T.Color }, tN: { value: tN } }, vertexShader: 'varying vec2 p;void main(){p=position.xy/10.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t;uniform vec3 a,b;uniform sampler2D tN;void main(){float r=length(p),g=atan(p.y,p.x)+r*3.-t*.8;float n=texture2D(tN,vec2(cos(g),sin(g))*r*.35+t*.02).r;vec3 c=mix(a,b,smoothstep(.3,.75,n));c+=pow(1.-r,3.)*1.2+smoothstep(.8,1.,r)*.5;gl_FragColor=vec4(c,.82);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); portal.userData.m = m; portal.add(new T.Mesh(new T.CircleGeometry(10, 48), m)); portal.visible = false; scene.add(portal); }

/* ---------- wilayah & potongan jalan ---------- */
let cur = null, ci = -1, chunks = [], backM = null; const LEN = 1350;
function loadRegion(i) {
  chunks.forEach(c => scene.remove(c.g)); chunks = []; if (backM) scene.remove(backM); clearEnts();
  const old = ci; ci = i; cur = prep(i).finish(); if (old >= 0 && old != i) prep(old).free(); const r = cur.r;
  const s = sky.material.uniforms, [a, b, h] = r.sky; s.a.value.copy(C(a)); s.b.value.copy(C(b)); s.h.value.copy(C(h)); s.sc.value.copy(C(r.sunC)); s.cc.value.copy(C(r.cloud[0])); s.ca.value = r.cloud[1]; s.sd.value.set(...r.sun).normalize(); s.night.value = r.night ? 1 : 0;
  scene.fog.color.copy(C(h)); scene.fog.near = r.fog[0] * 1.2; scene.fog.far = r.fog[1] * 1.18; hemi.color.copy(C(r.hemi[0])); hemi.groundColor.copy(C(r.hemi[1])); hemi.intensity = r.hemi[2] * (r.night ? 1.1 : .82); sun.color.copy(C(r.sunC)); sun.intensity = r.sunI * 1.55;
  const w = r.water; wu.deep.value.copy(C(w.deep)); wu.shal.value.copy(C(w.shallow)); wu.fogC.value.copy(C(h)); wu.sc.value.copy(C(r.sunC)).multiplyScalar(r.night ? .22 : 1); wu.sd.value.copy(s.sd.value); env.sd.value.copy(s.sd.value); env.sc.value.copy(C(r.sunC)).multiplyScalar(r.night ? .25 : 1); env.gl.value.set(...r.tanah); env.wet.value = w.sand || r.night ? 0 : 1; wu.fr.value.set(r.fog[0] * 1.2, r.fog[1] * 1.18); wu.refl.value = w.refl; wu.sand.value = w.sand || 0; wu.reef.value = w.reef || 0; wu.bank.value = w.bank; wu.foam.value.copy(w.sand ? C('#dfb596') : C('#ffffff')).multiplyScalar(r.night ? .55 : w.sand ? 1 : .92);
  const m = mists[0].material.uniforms; m.a.value = r.mist ? r.mist[1] : 0; if (r.mist) m.c.value.copy(C(r.mist[0])); mists.forEach(o => o.visible = !!r.mist); birds.forEach(b => b.visible = !r.night); plume.visible = r.id == 'bromo';
  backM = new T.Mesh(cur.back, matBack); backM.frustumCulled = false; scene.add(backM);
  const nx = R[(i + 1) % R.length]; portal.userData.m.uniforms.a.value.copy(C(nx.chip[0])); portal.userData.m.uniforms.b.value.copy(C(nx.sky[1]));
}
function chunk(k) {
  const g = new T.Group(), r = cur.r, rr = rng(k * 131 + ci * 977 + 5), z0 = -k * CH; g.position.z = z0;
  const add = (geo, s, x, y, z, ry, sc) => { const m = new T.Mesh(geo, mat); m.position.set(s * x, y, -z); m.rotation.y = ry; m.scale.set(s * sc, sc, sc); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = geo != cur.ter; m.receiveShadow = true; m.customDepthMaterial = depthM; g.add(m); };
  for (const s of [-1, 1]) { if (cur.ter) add(cur.ter, s, 0, 0, 0, 0, 1); if (cur.strip) add(cur.strip, s, 0, 0, 0, 0, 1); }
  r.place(rr, (n, s, x, z, ry, sc, y) => { z = (z % CH + CH) % CH; add(cur.geo[n], s, x, y != null ? y : (r.h ? r.h(x, -z) - .3 : 0), z, ry, sc); }, k); scene.add(g); return { k, g };
}
function roads(d) { const a = Math.floor(d / CH); for (let i = chunks.length - 1; i >= 0; i--) if (chunks[i].k < a - (d % CH < 40 ? 1 : 0)) { scene.remove(chunks[i].g); chunks.splice(i, 1); } for (let k = Math.max(-1, a - 1); k <= a + 3; k++) if (!chunks.some(c => c.k == k) && (k >= a || d % CH < 40)) chunks.push(chunk(k)); }

/* ---------- lintasan ---------- */
let ents = [], coins = [], nextD = 90, rampIn = 1, airEnd = 0, rowN = 0, gr = Math.random;
const G1 = 20, JV = 17, RB = 10.5, CAP = 16.5;
function clearEnts() { ents.forEach(e => e.o && scene.remove(e.o)); ents = []; coins = []; nextD = 70; rampIn = 1; airEnd = 0; portal.visible = false; }
const speedAt = t => 33 + 27 * (1 - Math.exp(-t / 5200));
const air = (p, hold, dt) => { p.vy -= (p.vy > 0 ? G1 : hold ? 5 : 36) * dt; if (hold && p.vy < -2.7) p.vy += (-2.7 - p.vy) * Math.min(1, 6 * dt); if (p.vy < -32) p.vy = -32; if (p.y > CAP && p.vy > 0) p.vy *= 1 - Math.min(1, 7 * dt); };
function ent(type, x, y, d, geo, m, extra) { const o = new T.Mesh(geo, m); o.position.set(x, y, -d); scene.add(o); if (m == mat) { o.castShadow = o.receiveShadow = true; o.customDepthMaterial = depthM; } const e = { type, x, y, d, o, ...extra }; ents.push(e); return e; }
const coin = (x, y, d) => coins.length < coinN && coins.push({ x, y, d, a: 0 });
function addRamp(d) {
  const x = rnd(5.5); ent('ramp', x, 0, d, rampG, flat); for (let i = 1; i < 4; i++) coin(x, 1.2, d - i * 5);
  const p = { y: RH, vy: JV }, v = speedAt(S.total + d - S.d) * 1.04; let t = 0, D = d + RL, cx = x, tx = rnd(7), n = 2 + (gr() * 3 | 0), nr = 1.05, tc = .3, end = 99;
  while (p.y > 1.2 && t < 12) { t += .04; air(p, true, .04); p.y += p.vy * .04; D += v * .04; cx += clamp(tx - cx, -.17, .17);
    if (n && t > nr) { const e = ent('ring', cx, p.y, D, ringG, ringM); e.o.add(new T.Mesh(discG, ring2)); p.vy = RB; n--; nr = t + 1.35; tx = clamp(cx + (gr() < .5 ? -1 : 1) * (3 + gr() * 4), -8, 8); tc = t + .3; if (!n) end = t + 1.1; }
    else if (t > tc && t < end) { coin(cx, p.y + .5, D); tc = t + .15; } }
  airEnd = D; if (gr() < .3) { const h = gr() < .5 && S.lives < 3; ent(h ? 'heart' : 'magnet', cx, 1.7, D + 12, h ? hrtG : magG, itemM); }
}
function row(d) {
  rowN++; const ks = Object.keys(cur.obs), hard = clamp(S.total / 5000, 0, 1), pick = () => cur.obs[ks[gr() * ks.length | 0]];
  if (--rampIn <= 0 && d > airEnd - 30) { addRamp(d); rampIn = 4 + (gr() * 2 | 0); const s = ents.filter(e => e.type == 'ramp').pop().x; const x = s > 0 ? s - 8 : s + 8; const o = pick(); if (Math.abs(x) + o.w < 11) obst(o, x, d + 4); return 46; }
  const free = rnd(7), n = 1 + (gr() < .35 + hard * .5 ? 1 : 0); let used = []; for (let i = 0; i < n * 5 && used.length < n; i++) { const o = pick(), x = rnd(10 - o.w); if (Math.abs(x - free) < o.w + 2.6 || used.some(u => Math.abs(u[0] - x) < u[1] + o.w + 1)) continue; used.push([x, o.w]); obst(o, x, d + rnd(4)); }
  if (gr() < .75) { const k = gr() * 6, a = gr() < .5 ? 0 : 1.6; for (let i = 0; i < 6; i++) coin(clamp(free + Math.sin(i * .6 + k) * a, -9, 9), 1.1, d - 8 + i * 3.6); }
  return lerp(40, 31, hard);
}
function obst(o, x, d) { const e = ent('obs', x, 0, d, o.g, mat, { w: o.w, h: o.h }); e.o.rotation.y = o.w < 2 ? rnd(.5) : 0; e.b = Math.random() * 6; }

/* ---------- keadaan ---------- */
const S = { mode: 'menu', d: 0, total: 0, run: 0, x: 0, vx: 0, tx: 0, y: 0, vy: 0, air: false, boost: 0, hold: false, flip: 0, fdir: 1, lives: 3, safe: 0, combo: 1, ct: 0, coins: 0, score: 0, mag: 0, regs: 0, ramp: null, lean: 0, glide: 0, air0: 0, shake: 0, gone: 0 };
window.selancar = { cam, q(v) { kunci = 1; qual = v; size(); }, get city() { return city; }, S, R, ren, scene, step, ents: () => ents, coins: () => coins, roads, go: i => { loadRegion(i); roads(S.d); } };
const heart = '<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1 9 4 5.500c2.500-2.600 6-1.700 8 1 2-2.700 5.500-3.600 8-1 3 3.500 1 8.500-8 15.500z"/></svg>';
const fmt = n => Math.floor(n).toLocaleString('id-ID');
const hud = () => { $('lives').innerHTML = [0, 1, 2].map(i => heart.replace('<svg', '<svg class="' + (i < S.lives ? '' : 'off') + '"')).join(''); $('coins').textContent = S.coins; $('mult').textContent = S.combo > 1 ? 'x' + S.combo : ''; $('next').textContent = 'Berikutnya: ' + R[(ci + 1) % R.length].name; };
let sayT; const say = (a, b = '', ms = 2200) => { $('say').children[0].textContent = a; $('say').children[1].textContent = b; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), ms); };
const pop = t => { const e = $('pop'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const flash = (a = 1) => { const f = $('flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .7s'; f.style.opacity = 0; })); };
const tell = (bit, a, b) => { if (!(store.told & bit)) { store.told |= bit; save(); say(a, b, 3000); return 1; } };
const add = (n, t) => { S.score += n * S.combo; S.ct = 4; if (t) pop(t + ' +' + fmt(n * S.combo)); }; const up = () => { S.combo = Math.min(9, S.combo + 1); S.ct = 5; hud(); };

function begin(o) { peselancar();
  Object.assign(S, { mode: 'play', d: 0, total: 0, x: 0, vx: 0, tx: 0, y: 0, vy: 0, air: false, boost: 0, hold: false, flip: 0, lives: 3, safe: 1.5, combo: 1, ct: 0, coins: 0, score: 0, mag: 0, regs: 1, ramp: null, gone: 0 }, o || {});
  if (o && o.reg != null && o.reg != ci) loadRegion(o.reg); else clearEnts(); chunks.forEach(c => scene.remove(c.g)); chunks = []; roads(0); trail.forEach(v => v.set(0, 0)); see(); show('hud'); hud(); flash(.6); sfx.on(); if (!tell(1, 'Geser untuk belok', 'Hindari rintangan dan kejar ramp merah')) say(cur.r.name, cur.r.prov); queue();
}
const see = () => { store.seen[cur.r.id] = 1; save(); }; let pq = null; const queue = () => { pq = prep((ci + 1) % R.length); };
function show(m) { for (const k of ['menu', 'paused', 'over']) $(k).hidden = k != m; $('hud').hidden = m == 'menu' || m == 'over'; }
function over() { S.mode = 'over'; const upah = S.kota ? city.paid(S.total, S.coins) : ''; $('home').textContent = S.kota ? 'Kembali ke kota' : 'Ganti wilayah'; const b = S.score > store.best; if (b) store.best = Math.floor(S.score); store.coins += S.coins; save(); sfx.gong(.7); $('os').textContent = fmt(S.score); $('ob').textContent = (b ? 'Rekor baru!' : 'Rekor terbaik ' + fmt(store.best)) + (upah ? '. Upah ' + upah : ''); $('od').textContent = fmt(S.total) + ' m'; $('oc').textContent = fmt(S.coins); $('or').textContent = S.regs; $('oh').textContent = cur.r.water.sand ? 'Terguling!' : 'Kecebur!'; setTimeout(() => { if (S.mode == 'over') { show('over'); $('again').focus({ preventScroll: true }); } }, 900); }
function menu() { S.kota = 0; scene.add(fx); S.mode = 'menu'; clearEnts(); Object.assign(S, { y: 0, vy: 0, air: false, flip: 0, x: 0, tx: 0, gone: 0, boost: 0, hold: false, combo: 1 }); if (ci != store.reg) pickReg(ci); show('menu'); cards(); sfx.off(); }
function pause() { if (S.mode == 'play') { S.mode = 'pause'; S.hold = false; show('paused'); sfx.off(); $('resume').focus({ preventScroll: true }); } }
function resume() { if (S.mode == 'pause') { S.mode = 'play'; show('hud'); sfx.on(); } }

/* ---------- masukan ---------- */
const keys = {}, ptr = { id: null, x: 0, y: 0, t: 0, y0: 0, x0: 0, done: 0 }, cv = $('c');
cv.addEventListener('pointerdown', e => { if (S.mode != 'play') return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} Object.assign(ptr, { id: e.pointerId, x: e.clientX, y0: e.clientY, x0: e.clientX, t: e.timeStamp, done: 0 }); S.tx = S.x; });
cv.addEventListener('pointermove', e => { if (e.pointerId != ptr.id) return; S.tx = clamp(S.tx + (e.clientX - ptr.x) / Math.min(innerWidth, 560) * 25, -9.4, 9.4); ptr.x = e.clientX; if (e.timeStamp - ptr.t > 160) { ptr.t = e.timeStamp; ptr.y0 = e.clientY; ptr.x0 = e.clientX; } const up = ptr.y0 - e.clientY; if (!ptr.done && up > 42 && up > Math.abs(e.clientX - ptr.x0) * 1.2) { ptr.done = 1; trick(); } });
const end = e => { if (e.pointerId == ptr.id) ptr.id = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
addEventListener('keydown', e => { if (e.code == 'Escape' || e.code == 'KeyP') return S.mode == 'play' ? pause() : resume(); if (S.mode != 'play') return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (!e.repeat && (e.code == 'ArrowUp' || e.code == 'KeyW')) trick(); keys[e.code] = 1; }); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; ptr.id = null; });
document.addEventListener('visibilitychange', () => document.hidden && pause());
function trick() { if (S.air) { if (S.flip <= 0) { S.flip = 1; S.fdir = Math.random() < .5 ? 1 : 2; S.vy = Math.max(S.vy, 2.5); sfx.whoosh(); } } else if (!S.ramp) { S.air = true; S.vy = 11.5; S.air0 = time.value; sfx.whoosh(); splash(8); } }

/* ---------- langkah permainan ---------- */
const white = new T.Color(1, 1, 1), gold = new T.Color(1, .65, .1), sprayC = new T.Color();
function splash(n) { n *= 2; sprayC.copy(wu.foam.value); for (let i = 0; i < n; i++) puff(S.x + rnd(.8), .2, -S.d + rnd(1), rnd(6), 3 + Math.random() * 7, -speed() * .6 + rnd(6), .1 + Math.random() * .32, .5 + Math.random() * .4, sprayC, 18); }
const speed = () => (S.mode == 'play' ? speedAt(S.total) : 15) + S.boost;
function hurt() { if (S.safe > 0) return; S.lives--; S.safe = 2.2; S.combo = 1; S.boost = -14; S.shake = .5; splash(26); sfx.hit(); hud(); flash(.35); if (S.lives <= 0) { S.gone = 1; over(); } }
function land() { const v = S.vy; S.y = 0; if (S.flip > .12) { S.flip = 0; S.combo = 1; S.boost = -9; S.shake = .35; pop('Oleng!'); hud(); } S.flip = 0; splash(clamp(-v * 1.5, 8, 34)); sfx.splash(clamp(-v / 25, .25, 1)); const a = time.value - S.air0; if (a > 2.5) add(Math.round(a * 40), 'Terbang ' + a.toFixed(1).replace('.', ',') + ' dtk'); if (v < -15) { S.vy = Math.min(9, -v * .32); S.boost = Math.min(16, S.boost + 4); S.air0 = time.value; } else { S.air = false; S.vy = 0; } S.safe = Math.max(S.safe, .35); }
function step(dt) {
  const v = speed(), pd = S.d; S.d += v * dt; S.boost *= Math.exp(-dt * .9); S.safe -= dt; S.mag -= dt; S.shake = Math.max(0, S.shake - dt);
  if (S.mode == 'play') { S.total += v * dt; S.score += v * dt * .5 * S.combo; if (S.combo > 1 && !S.air && (S.ct -= dt) < 0) { S.combo = 1; hud(); }
    const k = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); if (k) S.tx = clamp(S.x + k * 4.2, -9.4, 9.4); else if (ptr.id == null && Math.abs(S.vx) > 1 && (S.kk)) S.tx = S.x; S.kk = k; S.hold = ptr.id != null || !!keys.Space;
  } else { S.tx = Math.sin(time.value * .5) * 3.2; S.hold = false; }
  const px = S.x; S.x += (S.tx - S.x) * (1 - Math.exp(-dt * (S.air ? 6.5 : 9))); S.vx = (S.x - px) / dt;
  if (S.ramp) { const u = (S.d - S.ramp.d) / RL; if (u >= 1) { S.ramp = null; S.air = true; S.y = RH; S.vy = JV; S.boost = Math.min(16, S.boost + 5); S.air0 = time.value; up(); add(50); sfx.whoosh(); tell(2, 'Tahan = melayang', 'Lepas untuk menukik, usap ke atas untuk salto'); } else S.y = RH * Math.pow(Math.max(0, u), 1.25); }
  else if (S.air) { air(S, S.hold, dt); if (S.vy < -9 && !S.hold) S.boost = Math.min(16, S.boost + 12 * dt); S.y += S.vy * dt; if (S.y <= 0 && S.vy < 0) land(); }
  if (S.flip > 0) { S.flip -= dt / .72; if (S.flip <= 0) { S.flip = 0; up(); add(150, S.fdir == 1 ? 'Salto' : 'Putaran'); sfx.chime(6); } }
  if (S.mode != 'play') return;
  while (nextD < S.d + 430 && nextD < LEN - 70) nextD += row(nextD);
  if (S.d > LEN - 430 && !portal.visible) { portal.visible = true; portal.position.set(0, 7.5, -LEN); }
  if (pq && S.d > 250 && (frame % 9 == 0) && !pq.step()) pq = null;
  for (let i = ents.length - 1; i >= 0; i--) { const e = ents[i], hitZ = e.d > pd - 1.2 && e.d <= S.d + 1.2, dx = Math.abs(e.x - S.x);
    if (e.type == 'ramp' && !S.air && !S.ramp && dx < RW + .3 && S.d >= e.d && pd < e.d + 2) S.ramp = e;
    if (e.type == 'obs' && hitZ && dx < e.w + .3 && S.y < e.h - .35) hurt();
    if (e.type == 'ring' && !e.hit && S.d >= e.d && pd < e.d) { if (Math.hypot(dx, S.y + 1 - e.y) < 3.7) { e.hit = 1; S.vy = Math.max(S.vy, RB); S.air = true; S.boost = Math.min(16, S.boost + 4); up(); add(100, 'Cincin'); sfx.chime(S.combo); for (let j = 0; j < 22; j++) { const a = j / 22 * 6.28; puff(e.x + Math.cos(a) * 2.6, e.y + Math.sin(a) * 2.6, -e.d, Math.cos(a) * 6, Math.sin(a) * 6, -v * .8, .55, .6, gold, 0); } } }
    if ((e.type == 'magnet' || e.type == 'heart') && hitZ && dx < 2 && S.y < 3) { if (e.type == 'heart') { S.lives = Math.min(3, S.lives + 1); pop('Nyawa +1'); } else { S.mag = 9; pop('Magnet koin'); } sfx.chime(7); hud(); e.d = -999; }
    if (e.d < S.d - 24) { scene.remove(e.o); ents.splice(i, 1); } }
  for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; if (S.mag > 0 && c.d - S.d < 26 && c.d > S.d - 3) { const k = 1 - Math.exp(-dt * 9); c.x += (S.x - c.x) * k; c.y += (S.y + 1 - c.y) * k; c.d += (S.d + v * dt * 2 - c.d) * k * .7; }
    if (c.d > pd - 1.6 && c.d < S.d + 1.6 && Math.abs(c.x - S.x) < 1.6 && Math.abs(c.y - S.y - .9) < 2.1) { coins.splice(i, 1); S.coins++; S.score += 10 * S.combo; $('coins').textContent = S.coins; sfx.coin(); for (let j = 0; j < 4; j++) puff(c.x, c.y, -c.d, rnd(5), rnd(5), -v + rnd(4), .35, .4, gold, 4); } else if (c.d < S.d - 12) coins.splice(i, 1); }
  if (S.d >= LEN) { const n = (ci + 1) % R.length; flash(1); S.d = 0; S.ramp = null; loadRegion(n); roads(0); trail.forEach(v => v.y = 0); S.regs++; S.safe = 2; add(500); see(); say(cur.r.name, cur.r.prov); hud(); sfx.gong(1); queue(); if (S.y > 0) S.air = true; }
}

/* ---------- gambar tiap bingkai ---------- */
const cp = new T.Vector3(0, 5, 10), look = new T.Vector3(), O = new T.Object3D(); let frame = 0, lastTr = 0, fovK = 0, tr1 = 0;
const L = (o, k, t, r) => { o[k] += (t - o[k]) * r; };
function draw(dt) {
  const t = time.value, z = -S.d, pl = S.mode == 'play', wet = !S.air && !S.ramp && !S.gone, q = 1 - Math.exp(-dt * 10);
  hero.position.set(S.x, S.y + (wet ? Math.sin(t * 3.1) * .07 + .04 : 0) - S.gone * 0, z); hero.visible = !S.gone && !(pl && S.safe > .4 && S.lives < 3 && Math.sin(t * 34) > .35);
  const gl = S.air && S.hold && S.flip <= 0 ? 1 : 0; L(S, 'glide', gl, 1 - Math.exp(-dt * 9)); L(S, 'lean', clamp(S.vx * .045, -.62, .62), q);
  hero.rotation.set(S.ramp ? .38 : S.air ? clamp(S.vy * .022, -.5, .4) * (1 - S.glide * .5) : .05 + Math.sin(t * 2.3) * .02, -S.lean * .55, -S.lean * (S.air ? .8 : .55));
  const f = S.flip > 0 ? (1 - S.flip) * Math.PI * 2 : 0; rig.position.y = .9; rig.children.forEach(o => { if (!o.userData.b) { o.userData.b = 1; o.position.y -= .9; } }); rig.rotation.set(S.fdir == 1 ? f : 0, S.fdir == 2 ? f * 2 : 0, 0);
  const cr = S.air ? (S.flip > 0 ? .3 : .02) : .14 + Math.abs(S.lean) * .16; torso.position.y += (.78 - cr - torso.position.y) * q; torso.rotation.z = S.air ? 0 : -.16; legs.forEach((g, i) => { g.position.y = .8 - cr; g.scale.y = 1 - cr * 1.05; g.rotation.x += ((S.air && S.flip <= 0 ? (i ? -.12 : .12) : 0) - g.rotation.x) * q; });
  arms.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.x += ((S.glide > .3 ? -s * 1.15 : (S.air ? -s * .55 : s * .12) + Math.sin(t * 4 + i) * .08) - g.rotation.x) * q; g.rotation.y = S.glide > .3 ? 0 : s * .15; });
  if (surfer) gayaSurf(t, cr, q);
  const gs = Math.max(.001, S.glide); glider.visible = gs > .03; glider.scale.set(gs, gs, .4 + gs * .6); glider.rotation.x = .62 + Math.sin(t * 5) * .03; tails.forEach((o, i) => { o.rotation.x = -.15 + Math.sin(t * 7 + i) * .14; o.rotation.y = Math.sin(t * 5 + i * 2) * .1; });
  shadow.visible = hero.visible; shadow.position.set(S.x, .06, z + .2); shadow.material.opacity = S.ramp ? 0 : clamp(.8 - S.y * .035, .25, .8); shadow.scale.setScalar(1 + S.y * .05);
  // jejak ombak
  tr1 = S.d - lastTr; if (tr1 < 0 || tr1 > 30) { lastTr = S.d; tr1 = 0; } while (tr1 >= 1.4) { for (let i = NT - 1; i > 1; i--) trail[i].copy(trail[i - 1]); trail[1].set(S.x, wet ? 1 : 0); lastTr += 1.4; tr1 -= 1.4; } trail[0].set(S.x, wet ? 1 : 0); wu.tf.value = tr1; wu.pz.value = z + 1.4;
  if (wet) { sprayC.copy(wu.foam.value); const n = Math.min(5, Math.abs(S.vx) * .2 + 2.4); for (let i = 0; i < n; i++) if (Math.random() < .7) puff(S.x - Math.sign(S.vx) * .3 + rnd(.35), .12, z + 1.3, -S.vx * .25 + rnd(1.6), 1.6 + Math.random() * 2.6 + Math.abs(S.vx) * .12, -speed() * .35, .08 + Math.random() * .16, .5, sprayC, 11); }
  fxTick(dt);
  let n = 0; for (const c of coins) { if (c.d > S.d + 330) continue; O.position.set(c.x, c.y + Math.sin(t * 3 + c.d) * .12, -c.d); O.rotation.set(0, t * 3 + c.d * .12, 0); O.scale.setScalar(1.12); O.updateMatrix(); coinI.setMatrixAt(n++, O.matrix); } coinI.count = n; coinI.instanceMatrix.needsUpdate = true;
  for (const e of ents) { if (e.type == 'ring') { e.o.rotation.z = t * .8; const s = e.hit ? 1.5 : 1 + Math.sin(t * 4 + e.d) * .04; e.o.scale.setScalar(s); e.o.visible = !e.hit; } else if (e.type == 'magnet' || e.type == 'heart') { e.o.rotation.y = t * 2.2; e.o.position.y = 1.7 + Math.sin(t * 3) * .2; e.o.scale.setScalar(1.25); } else if (e.type == 'obs' && !cur.r.water.sand) e.o.position.y = Math.sin(t * 1.4 + e.b) * .09; }
  portal.rotation.z = t * .12;
  birds.forEach(b => { const u = b.userData; b.position.set(u.x + Math.sin(t * .11) * 60 - 20, 46 + Math.sin(t * .4 + u.p) * 2, z - 170 + u.z); b.scale.set(1, Math.sin(t * 7 + u.p) * 2.4, 1); b.rotation.y = -.5; });
  mists.forEach(o => { const s = 62; o.position.set(0, 7, -(Math.floor(S.d / s) + 1 + o.userData.k) * s); });
  sky.position.set(0, 0, z); water.position.set(0, 0, z); backM.position.set(-S.x * .3, -2, z); plume.position.set(-S.x * .3 + 20, 206, z - 596); { const v = env.sd.value, sz = Math.round((z - 48) / 4) * 4, y = Math.max(v.y, .34); sun.target.position.set(0, 0, sz); sun.position.set(v.x * 150, y * 150, sz + v.z * 150); }
  // kamera
  const port = cam.aspect < .8; 
  const kx = S.mode == 'menu' ? Math.sin(t * .16) * 3 : 0, h = S.mode == 'menu' ? 3.9 : (port ? 5.3 : 4.4) + S.y * .87 + S.glide * .5, back = S.mode == 'menu' ? (port ? 11 : 8.6) : (port ? 11.4 : 9.4) + Math.min(3.4, S.y * .28);
  const k = 1 - Math.exp(-dt * 7); cp.x += (S.x * .8 + kx - cp.x) * k; cp.y += (h - cp.y) * k; cp.z = back; cam.position.set(cp.x + rnd(S.shake * .5), Math.max(1.6, cp.y + rnd(S.shake * .5)), z + cp.z); if (S.kb == null) S.kb = back; S.kb += (back - S.kb) * k; cam.position.z = z + S.kb;
  look.set(S.x * .86 + cp.x * .06, S.mode == 'menu' ? (port ? -.3 : -2.2) : 1.7 + S.y * .74 - S.glide * .5, z - 9); cam.up.set(-S.lean * .09, 1, 0); cam.lookAt(look);
  fovK += (clamp(S.boost, -6, 16) - fovK) * k * .5; cam.view && cam.clearViewOffset(); cam.fov = (port ? 66 : 54) + fovK * .7; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  ren.shadowMap.needsUpdate = qual < 2 || frame % 2 == 0; if (useRefl && cur.r.water.refl && (qual < 2 || frame % 2 == 0)) mirror(); ren.render(scene, cam);
  if (pl) { $('score').textContent = fmt(S.score); $('way').firstChild.style.width = Math.min(100, S.d / LEN * 100) + '%'; }
}

/* ---------- kualitas menyesuaikan perangkat ---------- */
let qual = matchMedia('(pointer:coarse)').matches ? 1 : 0, useRefl = true, slow = 0, cnt = 0; const px = () => [2, 1.5, 1.2, 1, .8][qual];
function size() { const w = innerWidth, h = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, px())); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const s = [.6, .5, .4, .34, .3][qual]; rt.setSize(Math.max(128, w * s | 0), Math.max(128, h * s | 0)); fxU.k.value = ren.domElement.height * .9; wu.useR.value = useRefl ? 1 : 0; }
addEventListener('resize', size); let kunci = 0;
let last = 0; function loop(now) { requestAnimationFrame(loop); if (document.hidden) return; const raw = last ? (now - last) / 1000 : 1 / 60; last = now; const dt = Math.min(.05, Math.max(.001, raw)); frame++;
  if (S.mode == 'pause') return; if (raw < .3 && !kunci) { slow += raw; if (++cnt >= 50) { if (slow / cnt > 1 / 42 && qual < 4) { qual++; if (qual == 4) useRefl = false; if (qual == 3) { sun.castShadow = false; } else if (qual == 2) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } size(); } cnt = slow = 0; } }
  if (S.mode == 'city') { time.value += dt; return city.tick(dt); } time.value += dt; if (S.mode != 'over') { const n = Math.ceil(dt / .02); for (let i = 0; i < n; i++) step(dt / n); } roads(S.d); sfx.tick(); draw(dt); }

/* ---------- suara: gamelan buatan ---------- */
const sfx = (() => { let eng, eng2, eg, ef, ac, out, nb, wind, wg, wf, live = false, nt = 0, beat = 0, cs = 0, ct = 0; const A = [0, 2, 3, 2, 4, 2, 3, 1, 0, 2, 4, 5, 4, 2, 3, 1], B = [5, null, 7, 6, null, 7, 5, null, 8, 7, null, 6, 5, null, 6, 7];
  const init = () => { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } out = ac.createGain(); out.gain.value = store.mute ? 0 : .5; out.connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; wind = ac.createBufferSource(); wind.buffer = nb; wind.loop = true; wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.Q.value = .6; wg = ac.createGain(); wg.gain.value = 0; wind.connect(wf).connect(wg).connect(out); wind.start(); };
  const bell = (f, at, v, dec = 1.1) => { for (const [m, a, d] of [[1, 1, 1], [2.76, .32, .45], [5.4, .12, .2]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * a, at + .004); g.gain.exponentialRampToValueAtTime(.0001, at + dec * d); o.connect(g).connect(out); o.start(at); o.stop(at + dec * d + .02); } };
  const F = n => 196 * Math.pow(2, (n + (cur ? cur.r.tune[0] : 0)) / 5), ok = () => ac && !store.mute && ac.state == 'running'; const nz = (v, f, d, type = 'lowpass') => { if (!ok()) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime; s.buffer = nb; q.type = type; q.frequency.setValueAtTime(f, n); q.frequency.exponentialRampToValueAtTime(f * .3, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); s.connect(q).connect(g).connect(out); s.start(n, Math.random()); s.stop(n + d); };
  /* suasana kota: gemuruh jalan, obrolan orang, ombak, burung, jangkrik, mesin yang lewat */
  let amb = null; const siapA = () => { if (amb) return amb; const g = ac.createGain(); g.gain.value = 0; g.connect(out); const bis = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = 0; s.connect(b).connect(v).connect(g); s.start(0, Math.random()); return v; }; const kota = bis('lowpass', 210, .4), laut = bis('lowpass', 620, .3), hujan = bis('bandpass', 2300, .35), tetes = bis('highpass', 5200, .4), suara = [], geser = () => ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    /* keramaian: desir napas dan suku kata banyak orang, tanpa nada, jadi terdengar jauh dan lembut */
    for (let i = 0; i < 5; i++) { const s = ac.createBufferSource(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), v = ac.createGain(), m = ac.createGain(), l = ac.createBiquadFilter(), p = geser(); s.buffer = nb; s.loop = true; s.playbackRate.value = .55 + i * .09; a.type = b.type = 'bandpass'; a.frequency.value = 330 + i * 55; a.Q.value = 1.6; b.frequency.value = 950 + i * 130; b.Q.value = 1.8; v.gain.value = .3; l.type = 'lowpass'; l.frequency.value = 1500; m.gain.value = 0; if (p.pan) p.pan.value = i / 2 - 1; s.connect(a).connect(m); s.connect(b).connect(v).connect(m); m.connect(l).connect(p).connect(g); s.start(0, Math.random() * 1.5); suara.push({ a, b, m, f: 330 + i * 55, n: 0 }); }
    const mesinV = [0, 1, 2].map(() => { const o = ac.createOscillator(), f = ac.createBiquadFilter(), v = ac.createGain(), p = geser(); o.type = 'sawtooth'; f.frequency.value = 340; v.gain.value = 0; o.connect(f).connect(v).connect(p).connect(g); o.start(); return { o, f, v, p }; }); return amb = { g, kota, laut, hujan, tetes, suara, mesinV, burung: 0, klak: 0, lt: 0 }; };
  /* jangkrik dari desis berpita sempit, kicau yang meluncur, dan klakson jauh yang teredam */
  const derik = () => { const n = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = 4300 + Math.random() * 500; b.Q.value = 9; g.gain.setValueAtTime(0, n); for (let i = 0; i < 18; i++) { g.gain.linearRampToValueAtTime(.035 * Math.sin((i + 1) / 19 * Math.PI), n + i * .045 + .02); g.gain.linearRampToValueAtTime(.006, n + i * .045 + .045); } g.gain.linearRampToValueAtTime(0, n + .86); s.connect(b).connect(g).connect(amb.g); s.start(n, Math.random()); s.stop(n + .9); };
  const kicau = (f, at) => { const n = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * .86, n); o.frequency.exponentialRampToValueAtTime(f * 1.16, n + .05); o.frequency.exponentialRampToValueAtTime(f * .8, n + .19); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.009, n + .05); g.gain.exponentialRampToValueAtTime(.0002, n + .2); o.connect(g).connect(amb.g); o.start(n); o.stop(n + .22); };
  const jauhKlakson = () => { const n = ac.currentTime, l = ac.createBiquadFilter(), g = ac.createGain(), d = .22 + Math.random() * .25; l.type = 'lowpass'; l.frequency.value = 700; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.022, n + .05); g.gain.setValueAtTime(.022, n + d); g.gain.linearRampToValueAtTime(0, n + d + .22); l.connect(g).connect(amb.g); for (const f of [349, 440]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(l); o.start(n); o.stop(n + d + .25); } };
  return { suasana(q) { if (!live || !ok()) return; const a = siapA(), n = ac.currentTime, set = (p, v, k = .25) => p.setTargetAtTime(v, n, k); set(a.g.gain, q.klub ? .25 : 1); set(a.kota.gain, .16 * q.kota); set(a.hujan.gain, .2 * (q.hujan || 0) * (q.luar ? 1 : .3), .6); set(a.tetes.gain, .07 * (q.hujan || 0) * (q.luar ? 1 : .15), .6); a.lt += .12; set(a.laut.gain, q.laut * (.1 + .09 * Math.sin(a.lt * .7) ** 2), .5);
      for (const s of a.suara) { if ((s.n -= .12) > 0) continue; const diam = Math.random() < .22; s.n = diam ? .3 + Math.random() * .9 : .14 + Math.random() * .2; s.a.frequency.setTargetAtTime(s.f * (.85 + Math.random() * .4), n, .09); s.b.frequency.setTargetAtTime(s.f * (2.5 + Math.random() * .9), n, .09); s.m.gain.setTargetAtTime(q.orang * (diam ? .025 : .09 + Math.random() * .12), n, .07); }
      a.mesinV.forEach((m, i) => { const v = q.veh && q.veh[i]; if (!v) return set(m.v.gain, 0); set(m.v.gain, .16 / (1 + v.d * v.d * .03) * (.45 + Math.min(1, v.v / 12)), .12); m.o.frequency.setTargetAtTime((v.m ? 78 : 44) + v.v * (v.m ? 7 : 4), n, .1); m.f.frequency.setTargetAtTime(v.m ? 620 : 330, n, .1); if (m.p.pan) m.p.pan.setTargetAtTime(v.pan * .8, n, .1); });
      if (q.luar && (a.burung -= .12) < 0) { if (q.malam > .5) { a.burung = 1.6 + Math.random() * 2; derik(); } else { a.burung = 4 + Math.random() * 8; const f = 2500 + Math.random() * 900, k = 2 + (Math.random() * 2 | 0); for (let i = 0; i < k; i++) kicau(f * (1 - i * .06), i * .24); } }
      if (q.luar && q.kota > .5 && (a.klak -= .12) < 0) { a.klak = 18 + Math.random() * 30; jauhKlakson(); } },
    langkah(v, a) { nz(Math.min(.2, .05 + v * .025) * (a == 'pasir' ? 1.3 : 1), (a == 'pasir' ? 2600 : a == 'lantai' ? 900 : 620) * (.85 + Math.random() * .3), a == 'pasir' ? .15 : .075, a == 'pasir' ? 'bandpass' : 'lowpass'); }, gitar() { if (!ok()) return; const n = ac.currentTime; [[0, 4, 7, 12], [-3, 0, 4, 9], [5, 9, 12, 17], [7, 11, 14, 19]].forEach((c, i) => { for (let b = 0; b < 2; b++) c.forEach((k, j) => { const o = ac.createOscillator(), g = ac.createGain(), t = n + i * 1.1 + b * .55 + j * .022; o.type = 'triangle'; o.frequency.value = 196 * 2 ** (k / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + .006); g.gain.exponentialRampToValueAtTime(.0006, t + 1.1); o.connect(g).connect(out); o.start(t); o.stop(t + 1.15); }); }); }, goreng() { nz(.16, 7000, 2.7, 'highpass'); }, jet() { if (!ok()) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime; s.buffer = nb; s.loop = true; q.type = 'bandpass'; q.Q.value = .5; q.frequency.setValueAtTime(260, n); q.frequency.linearRampToValueAtTime(1300, n + 7); g.gain.setValueAtTime(.001, n); g.gain.linearRampToValueAtTime(.4, n + 6.5); g.gain.linearRampToValueAtTime(.001, n + 14); s.connect(q).connect(g).connect(out); s.start(n); s.stop(n + 14.1); },
    on() { init(); if (ac) { ac.resume && ac.resume(); live = true; nt = ac.currentTime + .15; } }, off() { live = false; Musik.diam(); if (amb) amb.g.gain.setTargetAtTime(0, ac.currentTime, .08); if (wg) wg.gain.setTargetAtTime(0, ac.currentTime, .1); }, mute() { store.mute = !store.mute; save(); if (out) out.gain.value = store.mute ? 0 : .5; if (store.mute) Musik.diam(); },
    tick(radio) { if (!live || !ok()) return; if (S.mode != 'play' && !radio) return this.off(); if (!radio && amb) amb.g.gain.setTargetAtTime(0, ac.currentTime, .1); if (radio) wg.gain.value = 0; else { wg.gain.setTargetAtTime(S.air ? .1 + Math.min(.12, speed() * .0015) : .07, ac.currentTime, .12); wf.frequency.setTargetAtTime(S.air ? 900 + Math.max(0, -S.vy) * 50 : 420, ac.currentTime, .12); } if (radio == 'diam') return Musik.diam(); if (radio == 'nikah') return Musik.jalan(ac, out, 3, .4); if (radio == 'klub') return Musik.jalan(ac, out, 1, .85); const lg = store.lagu == null ? -1 : store.lagu, v = radio ? .62 : .5; if (lg == -2) return Musik.diam(); if (lg != 9) return Musik.jalan(ac, out, lg, v); Musik.diam(); if (nt < ac.currentTime - .3) nt = ac.currentTime + .05; while (nt < ac.currentTime + .25) { const s = .19 / cur.r.tune[1], i = beat % 16, bar = beat >> 4; const a = A[(i + (bar % 4 == 3 ? 5 : 0)) % 16]; if (i % 2 == 0 || bar % 2) bell(F(a), nt, .075, .8); const b = B[i]; if (b != null && bar % 4 > 0) bell(F(b), nt, .032, .5); if (i == 0) bell(F(-5), nt, .16, 2.4); if (i == 8) bell(F(-3), nt, .08, 1.6); beat++; nt += s; } },
    coin() { if (!ok()) return; const n = ac.currentTime; cs = n - ct < .6 ? Math.min(9, cs + 1) : 0; ct = n; bell(F(5 + cs), n, .09, .4); }, chime(k) { if (ok()) [0, 2, 4].forEach((j, i) => bell(F(5 + j + Math.min(4, k)), ac.currentTime + i * .06, .11, .7)); }, gong(v) { if (ok()) { bell(65, ac.currentTime, .4 * v, 3.5); bell(98, ac.currentTime, .16 * v, 2.6); } }, splash: v => nz(.4 * v, 1800, .5), whoosh: () => nz(.22, 2400, .45, 'bandpass'), mesin(v) { if (!ac) return; if (!eng) { eng = ac.createOscillator(); eng2 = ac.createOscillator(); eg = ac.createGain(); ef = ac.createBiquadFilter(); eng.type = 'sawtooth'; eng2.type = 'square'; ef.frequency.value = 400; eg.gain.value = 0; eng.connect(ef); eng2.connect(ef); ef.connect(eg).connect(out); eng.start(); eng2.start(); } eg.gain.setTargetAtTime(v ? .06 : 0, ac.currentTime, .1); },
    rpm(k, m, g) { if (!eng) return; const q = Math.max(0, k * 4.6), f = (m ? 62 : 38) + (q % 1.15) * (m ? 75 : 46) + k * 30; eng.frequency.setTargetAtTime(f, ac.currentTime, .06); eng2.frequency.setTargetAtTime(f / 2, ac.currentTime, .06); ef.frequency.setTargetAtTime(g ? 720 : 330, ac.currentTime, .1); eg.gain.setTargetAtTime(g ? .085 : .045, ac.currentTime, .1); },
    klakson() { if (ok()) for (const f of [370, 466]) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.07, n); g.gain.setValueAtTime(.0001, n + .35); o.connect(g).connect(out); o.start(n); o.stop(n + .36); } },
    sirine() { if (ok()) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.frequency.setValueAtTime(620, n); o.frequency.linearRampToValueAtTime(980, n + .3); o.frequency.linearRampToValueAtTime(620, n + .62); g.gain.value = .035; o.connect(g).connect(out); o.start(n); o.stop(n + .64); } }, jatuh(v) { nz(.5 * v, 420, .3); if (ok() && v > .5) bell(64, ac.currentTime, .22 * v, .3); }, gesek(v) { nz(.09 * v, 1500, .2, 'bandpass'); }, pintu(k) { if (!ok()) return; if (k) { nz(.42, 380, .16); bell(92, ac.currentTime, .14, .12); } else { nz(.13, 3200, .05, 'bandpass'); setTimeout(() => nz(.16, 700, .12), 90); } },
    dor(k) { if (!ok()) return; if (k == 'ketapel') { nz(.2, 1900, .09, 'bandpass'); return; } const b = k == 'senapan'; nz(b ? 1.1 : .8, b ? 2600 : 4200, b ? .34 : .17); nz(b ? .5 : .32, 300, b ? .7 : .42); bell(b ? 58 : 84, ac.currentTime, b ? .4 : .22, .22); }, kosongP() { nz(.12, 3000, .03, 'bandpass'); }, tebas() { nz(.2, 3400, .2, 'bandpass'); }, guntur(d) { if (!ok()) return; const n = .55 - d * .3; nz(n, 260 - d * 90, 2.6); setTimeout(() => nz(n * .7, 150, 3.2), 350); },
    hit() { nz(.6, 700, .4); if (ok()) bell(82, ac.currentTime, .3, .5); } }; })();

/* ---------- menu ---------- */
const chk = '<svg viewBox="0 0 24 24" aria-label="Sudah dikunjungi"><path d="M9 19 3 13l2.500-2.500L9 14 18.500 4.500 21 7z"/></svg>';
function cards() { const r = R[store.reg]; $('info').children[0].textContent = r.name; $('info').children[1].textContent = r.prov + '. ' + r.fact;
  $('regs').innerHTML = R.map((r, i) => `<button data-i="${i}" id="reg-${r.id}" aria-pressed="${i == store.reg}" style="background:linear-gradient(${r.sky[1]},${r.chip[0]} 62%,${r.chip[1]})">${r.name}${store.seen[r.id] ? chk : ''}</button>`).join('');
  $('boards').innerHTML = BOARDS.map(([n, c], i) => `<button data-i="${i}" id="papan-${i}" aria-pressed="${i == store.board}" aria-label="Papan ${n}${store.own[i] ? '' : ', ' + c + ' koin'}" style="background-image:url(${arts[i].toDataURL('image/jpeg', .7)})">${store.own[i] ? '' : `<span>${c}</span>`}</button>`).join(''); }
function pickReg(i, sc) { store.reg = i; save(); const x = $('regs').scrollLeft; if (i != ci) { flash(.7); S.d = 0; loadRegion(i); roads(0); } cards(); $('regs').scrollLeft = x; if (sc) { const b = $('reg-' + R[i].id); $('regs').scrollTo({ left: b.offsetLeft - $('regs').offsetLeft - $('regs').clientWidth / 2 + 46, behavior: 'smooth' }); b.focus({ preventScroll: true }); } }
$('regs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickReg(+b.dataset.i, 1); });
$('boards').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, [n, c] = BOARDS[i]; if (!store.own[i]) { if (store.coins < c) return void ($('info').children[0].textContent = 'Papan ' + n, $('info').children[1].textContent = `Harganya ${c} koin. Koinmu sekarang ${store.coins}.`); store.coins -= c; store.own[i] = 1; } store.board = i; save(); setBoard(i); const x = $('regs').scrollLeft; cards(); $('regs').scrollLeft = x; $('info').children[0].textContent = 'Papan ' + n; $('info').children[1].textContent = 'Terpasang. Sisa koin ' + store.coins + '.'; });
const icon = () => { $('snd').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z"/>${store.mute ? '<path d="M16 9l6 6m0-6-6 6" stroke="currentColor" stroke-width="2.500"/>' : '<path d="M16 8q4 4 0 8M19 5q6 7 0 14" fill="none" stroke="currentColor" stroke-width="2.200"/>'}</svg>`; $('snd').setAttribute('aria-pressed', !store.mute); };
$('snd').onclick = () => { sfx.mute(); icon(); $('snd').blur(); }; $('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = () => { store.coins += S.coins; if (S.score > store.best) store.best = Math.floor(S.score); save(); if (S.kota) { city.paid(S.total, S.coins); return kembali(); } menu(); };
$('play').onclick = () => { $('play').blur(); begin(); }; $('again').onclick = () => { $('again').blur(); begin({ reg: store.reg }); }; $('home').onclick = () => S.kota ? kembali() : menu();
const kembali = () => { S.kota = 0; clearEnts(); for (const k of ['menu', 'paused', 'over']) $(k).hidden = true; $('hud').hidden = true; city.enter(); };
/* berkas lama yang tersimpan di browser bisa bercampur dengan versi baru: ambil ulang semuanya sekali */
const segar = async e => { const b = $('kotaGo'), u = new URL(location.href), k = u.searchParams.get('muat'); console.warn(e); if (!k || Date.now() - k > 6e4) { b.textContent = 'Memperbarui game…'; try { await Promise.all([...[...document.querySelectorAll('script[src]')].map(s => s.src).filter(s => s.startsWith(location.origin)), 'orang.json', 'orang-tubuh.json', 'gerak.json', 'orang-kulit.jpg', 'orang-baju.jpg', 'orang-alfa.png'].map(f => fetch(/\?/.test(f) ? f : f + '?v=' + VER, { cache: 'reload' }))); } catch (q) {} u.searchParams.set('muat', Date.now()); location.replace(u); return; } b.textContent = 'Gagal memuat, coba lagi'; b.disabled = false; };
let city = null; const keKota = () => { const b = $('kotaGo'); b.blur(); b.textContent = 'Menyiapkan kota…'; b.disabled = true; setTimeout(async () => { try { await Promise.all([KotaOrang.load(), KotaGerak.load()]); } catch (e) { segar(e); return; } city = city || Kota({ simpanSet: save, ren, cam, env, time, sfx, S, store, sky, water, wu, mat, depthM, paint, puff, fx, fxTick, qual: () => qual, menu, wilayah: R.map(r => r.name), surf: i => { if (i != null) store.reg = i; S.kota = 1; scene.add(fx); loadRegion(store.reg); begin({ reg: store.reg }); } }); for (const k of ['menu', 'paused', 'over']) $(k).hidden = true; $('hud').hidden = true; city.enter(); b.textContent = 'Jelajah kota'; b.disabled = false; }, 60); };
$('kotaGo').onclick = keKota;

/* ---------- mulai ---------- */
async function boot(d) { env.tA.value = await World.photos(); icon(); setBoard(store.board); size(); loadRegion(store.reg); roads(0); cards(); $('reg-' + cur.r.id).scrollIntoView({ inline: 'center', block: 'nearest' }); $('play').disabled = $('kotaGo').disabled = false; $('play').textContent = 'Selancar'; requestAnimationFrame(loop); peselancar();
  if (d && d.run) { begin({ reg: d.run.reg }); Object.assign(S, d.run.s); hud(); pause(); } }
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => S.mode == 'play' || S.mode == 'pause' ? { run: { reg: ci, s: { total: S.total, score: S.score, coins: S.coins, lives: S.lives, regs: S.regs } } } : {});
setTimeout(() => hot && hot.ready ? hot.ready(boot) : boot((hot && hot.data) || {}), 30);
}
}
