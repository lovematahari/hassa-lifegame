from mhlib import *
from PIL import Image,ImageFilter
from concurrent.futures import ThreadPoolExecutor
import os
NB=13380;OUT=os.environ.get('OUT','../')
mac='macrodetails/'
def body(g,race,extra={}):
    d={mac+f'universal-{g}-young-averagemuscle-minweight':.32 if g=='female' else .12,'breast/breast-point-decr':.8 if g=='female' else 0,mac+f'proportions/{g}-young-averagemuscle-averageweight-idealproportions':.7 if g=='female' else .45}
    if g=='male': d[mac+'universal-male-young-maxmuscle-averageweight']=.12
    for r,w in race.items(): d[mac+r.replace('*',g)]=w
    d.update(extra);return morph(d)
both=lambda k,w:{k.replace('@','l'):w,k.replace('@','r'):w}
SM={'mouth/mouth-angles-up':.45}
def var(g):
    F=g=='female';L=[]
    L.append(({'asian-*-young':.72,'caucasian-*-young':.28},{**SM}))
    L.append(({'asian-*-young':1.},{**SM,'head/head-round':.35,'nose/nose-width1-incr':.2,'mouth/mouth-lowerlip-volume-incr':.3}))
    L.append(({'asian-*-young':.42,'caucasian-*-young':.58},{**SM,'head/head-oval':.6,'nose/nose-scale-horiz-decr':.3,**both('eyes/@-eye-scale-incr',.25)}))
    L.append(({'asian-*-young':.6,'caucasian-*-young':.25,'african-*-young':.15},{**SM,'head/head-square':.5 if not F else .15,'nose/nose-volume-incr':.25,'chin/chin-width-incr':.3 if not F else 0}))
    L.append(({'asian-*-young':.35,'asian-*-old':.5,'caucasian-*-young':.15},{**SM,'head/head-fat-incr':.3}))
    return L
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
MAP={}
for n in BN:
    b=n.split('.')[0];s=0 if n.endswith('.L') else 1
    if b in('root','spine05','spine04') or b.startswith('pelvis'):k=0
    elif b=='spine03':k=1
    elif b in('spine02','spine01','neck01','clavicle','shoulder01','breast'):k=13
    elif b.startswith('upperarm'):k=3+2*s
    elif b.startswith('lowerarm'):k=4+2*s
    elif b.startswith(('wrist','finger','metacarpal')):k=16+s
    elif b.startswith('upperleg'):k=7+2*s
    elif b.startswith('lowerleg'):k=8+2*s
    elif b.startswith('foot'):k=11+s
    elif b.startswith('toe'):k=14+s
    else:k=2
    MAP[n]=k
W11=np.zeros((len(BN),18));
for i,n in enumerate(BN):W11[i,MAP[n]]=1
blob=bytearray();H={'mesh':{},'joint':{}}
def add(a):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return [o,int(a.size)]
G={}
for g,S in(('male',1.71),('female',1.60)):
    P=[body(g,r,e) for r,e in var(g)];p0=P[0];Mx,GM=bonemats(p0);hw=WM@W11[:,2]
    hd=joint(p0,'head____head');e=joint(p0,'eye.L____head');mask=hw*ss(-.1,.75,p0[:,2]-hd[2]+0)*ss(e[1]+1.05,e[1]+.35,p0[:,1])*ss(1.02,.78,abs(p0[:,0]))
    V=[]
    for p in P:
        en=(joint(p,'eye.L____head')+joint(p,'eye.R____head'))/2;e0=(joint(p0,'eye.L____head')+joint(p0,'eye.R____head'))/2
        V.append(p0+mask[:,None]*(p-en+e0-p0))
    q=skin(p0,WM,Mx)[:NB];y0,y1=q[:,1].min(),q[:,1].max();sc=S/(y1-y0);cz=joint(p0,'spine05____head')[2];
    tf=lambda v,y0=y0,sc=sc,cz=cz:(v-np.array([0,y0,cz]))*sc
    def J(n,t='head'):
        m=GM[n];j=joint(p0,n+'____'+t);return tf((m@np.append(j,1))[:3]).round(4).tolist()
    H['joint'][g[0]]=[J('spine05'),J('spine03'),J('neck02'),J('upperarm01.L'),J('lowerarm01.L'),J('upperarm01.R'),J('lowerarm01.R'),J('upperleg01.L'),J('lowerleg01.L'),J('upperleg01.R'),J('lowerleg01.R'),J('foot.L'),J('foot.R'),J('spine02'),J('toe2-1.L'),J('toe2-1.R'),J('wrist.L'),J('wrist.R')]
    H['joint'][g[0]+'e']=J('eye.L');H['joint'][g[0]+'t']=J('head','tail');H['joint'][g[0]+'a']=J('foot.L');G[g[0]]=dict(P=V,Mx=Mx,tf=tf,p0=p0)
    print(g,H['joint'][g[0]],H['joint'][g[0]+'e'])
def emit(name,T,U,uvs,wm,posf,lay,gs,uvx=(1,1,0,0),reg=None,nv=1,mask=None):
    key=T.reshape(-1).astype(np.int64)*100000+U.reshape(-1);u,inv=np.unique(key,return_inverse=True);vi=(u//100000).astype(int);ti=(u%100000).astype(int)
    _,weld=np.unique(vi,return_inverse=True);assert len(u)<65536
    w=wm[vi]@W11 if wm.shape[1]!=18 else wm[vi];ix=np.argsort(-w,1)[:,:4];wv=np.take_along_axis(w,ix,1);wv/=np.maximum(wv.sum(1,keepdims=True),1e-9);wq=np.round(wv*255).astype(int);wq[:,0]+=255-wq.sum(1)
    uv=uvs[ti]*np.array(uvx[:2])+np.array(uvx[2:]);uv=np.stack([uv[:,0]%1.0001,uv[:,1]%1.0001],1)
    m={'n':len(u),'lay':lay,'uv':add(np.round(uv*65535).clip(0,65535).astype(np.uint16)),'idx':add(inv.astype(np.uint16)),'weld':add(weld.astype(np.uint16)),'bi':add(ix.astype(np.uint8)),'bw':add(wq.astype(np.uint8)),'pos':{}}
    if reg is not None:m['reg']=add(reg[vi].astype(np.uint8))
    for g in gs:m['pos'][g]=[add(np.round(posf(g,k)[vi]*8000).astype(np.int16)) for k in range(nv)]
    H['mesh'][name]=m;return vi,ti
def prox(name,file,lay,gs,nv=1,uvx=(1,1,0,0),reg=False,cut=None):
    m,a=pack('proxies/'+file+'.pack');T,U=tris(a);r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3).astype(float);wm=pw(r,w)
    pos={g:[G[g]['tf'](skin(fit(G[g]['P'][k],m,a)[0],wm,G[g]['Mx'])) for k in range(nv)] for g in gs};RG=None
    if 'f' in gs and lay<10 and file.startswith('outfit'):
        bw=wm[:,[i for i,n in enumerate(BN) if n.startswith('breast')]].sum(1);k=np.clip(bw*2.5,0,1)[:,None];nb=[set() for _ in range(len(r))]
        for t in T:
            for z in range(3):nb[t[z]].update((t[(z+1)%3],t[(z+2)%3]))
        ii=np.repeat(np.arange(len(r)),[len(q) for q in nb]);jj=np.array([j for q in nb for j in q]);dg=np.maximum(np.bincount(ii,minlength=len(r)),1)[:,None]
        for q in range(nv):
            v=pos['f'][q]
            for it in range(14):
                av=np.zeros_like(v);np.add.at(av,ii,v[jj]);v=v*(1-k*.6)+av/dg*k*.6
            pos['f'][q]=v+np.array([0,0,.007])*k
    if name=='panjang':global PJ;PJ=(pos['f'][0],wm@W11)
    if reg:
        n=len(r);par=np.arange(n)
        def f(x):
            while par[x]!=x:par[x]=par[par[x]];x=par[x]
            return x
        for t in T:
            a0=f(t[0]);
            for z in t[1:]:par[f(z)]=a0
        c=np.array([f(i) for i in range(n)]);RG=np.zeros(n);y=pos[gs[0]][0][:,1];hip=H['joint'][gs[0]][0][1]
        for k in np.unique(c):
            q=c==k;RG[q]=1 if np.median(y[q])<hip+.03 else 0
        print(name,'bagian',len(np.unique(c)),'bawah',int(RG.sum()),'/',n)
    if cut:
        y=pos[gs[0]][0][:,1];lim=H['joint'][gs[0]+'a'][1]+cut;hi=(y[T].min(1)>lim);o=np.argsort(hi,kind='stable');T=T[o];U=U[o];H.setdefault('cut',{})[name]=int((~hi).sum()*3)
    emit(name,T,U,a['uvs'].reshape(-1,2),wm,lambda g,k:pos[g][k],lay,gs,uvx,RG,nv);d=a.get('deleteVerts')
    if d is not None and len(d):H.setdefault('del',{})[name]=d.astype(int)
    print(name,len(T),'tris',H['mesh'][name]['n'],'v');return r
# badan
keep=np.zeros(len(P0),bool);keep[:NB]=True;T,U=tris(B,keep);buv=B['uvs'].reshape(-1,2)
bpos={g:[G[g]['tf'](skin(v,WM,G[g]['Mx'])) for v in G[g]['P']] for g in 'mf'}
inner=np.isin(B['regions'],[]) 
vi,_=emit('badan',T,U,buv,WM,lambda g,k:bpos[g][k],0,'mf',nv=5);lo={}
OF=[('kaos_m','outfit_male_casualsuit06',0,'m'),('kaos_f','outfit_female_casualsuit01',1,'f'),('panjang','outfit_male_casualsuit02',2,'mf'),('kemeja','outfit_male_casualsuit03',3,'mf'),('jaket','outfit_male_casualsuit05',4,'mf'),('santai','outfit_female_casualsuit02',5,'f'),('jas','outfit_male_elegantsuit01',6,'m'),('kerja','outfit_male_worksuit01',7,'mf'),('rok','outfit_female_elegantsuit01',8,'f'),('gaun','outfit_toigo_halter_dress_midi',9,'f'),('dress','outfit_toigo_dress_with_tiered_skirt',22,'f')]
for n,f,l,gs in OF:prox(n,f,l,gs,reg=n not in('jas','kerja','gaun','dress'))
prox('sneaker','shoes_shoes05',10,'mf',cut=.05);prox('pantofel','shoes_shoes01',11,'mf',cut=.05)
for n,f,l in(('pendek','hair_short02',12),('rapi','hair_short04',13),('klimis','hair_culturalibre_hair_02',14),('keriting','hair_afro01',15),('panjang2','hair_long01',16),('kuncir','hair_ponytail01',17),('lurus','hair_culturalibre_hair_01',18),('poni','hair_toigo_blunt_bob_with_bangs',19)):prox('r_'+n,f,l,'mf')
Q=.5
prox('mata','eyes_low-poly',20,'mf',5,(Q,Q,0,.5));prox('alis_m','eyebrows_eyebrow009',20,'m',5,(Q,Q,.5,.5));prox('alis_f','eyebrows_eyebrow001',20,'f',5,(Q,Q,0,0));prox('bulu','eyelashes_eyelashes01',20,'mf',5,(Q,Q,.5,0))
rm=prox('lo_m','body_male1591',0,'m',5);rf=prox('lo_f','body_female1605',0,'f',5)
# topeng bagian badan yang tertutup baju
D=H.pop('del');H['tutup']={}
for n,_,_,_ in OF:
    d=np.zeros(len(P0),bool);d[D[n]]=True;H['tutup'][n]={'badan':add(np.packbits(d[vi],bitorder='little'))}
    for nm,r in(('lo_m',rm),('lo_f',rf)):
        q=d[r].mean(1)>.6
        # urutan titik terpecah
        a=pack('proxies/'+('body_male1591' if nm=='lo_m' else 'body_female1605')+'.pack')[1];t2,u2=tris(a);k=np.unique(t2.reshape(-1).astype(np.int64)*100000+u2.reshape(-1));H['tutup'][n][nm]=add(np.packbits(q[(k//100000).astype(int)],bitorder='little'))
# hijab dari permukaan kepala, leher, dan pundak
g='f';p=bpos['f'][0];jn=H['joint']['f'][2];ey=H['joint']['fe'];Tn=T
fn=np.cross(p[Tn[:,1]]-p[Tn[:,0]],p[Tn[:,2]]-p[Tn[:,0]]);N=np.zeros_like(p)
for k in range(3):np.add.at(N,Tn[:,k],fn)
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
hw=WM@W11;arm=hw[:,3:7].sum(1)+hw[:,16:].sum(1);NT=96;th=np.linspace(0,2*np.pi,NT,endpoint=False);dr=np.stack([np.sin(th),np.cos(th)],1)
ok=np.zeros(len(p),bool);ok[:NB]=True;ok&=(arm<.5)&(hw[:,7:13].sum(1)<.1);head=ok&(p[:,1]>jn[1]-.02);top=p[head,1].max()
zc=lambda y:np.interp(y,[1.15,jn[1],ey[1],top],[jn[2]-.0,jn[2]+.005,(p[head,2].min()+p[head,2].max())/2+.0,(p[head,2].min()+p[head,2].max())/2-.01])
cl=PJ[0][(PJ[1][:,3:7].sum(1)<.75)&(PJ[0][:,1]>1.1)]
def rad(y,hb=.02):
    m=ok&(abs(p[:,1]-y)<hb)&(abs(p[:,0])<.15);m2=(abs(cl[:,1]-y)<hb+.006)&(abs(cl[:,0])<.155);pp=np.concatenate([p[m],cl[m2]]);q=np.stack([pp[:,0],pp[:,2]-zc(y)],1);h=(q@dr.T).max(0);c=np.cos(th[:,None]-th[None]);return np.where(c>.2,h[None]/np.maximum(c,.2),9).min(1)
ys=np.concatenate([top-.001-np.linspace(0,1,14)**2*.09,np.linspace(top-.1,jn[1]-.03,22),np.linspace(jn[1]-.045,1.17,16)]);Rr=np.array([rad(y,.012 if y>top-.03 else .022) for y in ys])
# dagu ke dada: kain jatuh, tidak masuk ke leher
ic=np.argmin(abs(ys-(jn[1]+.0)));
for k in range(ic,len(ys)):Rr[k]=np.maximum(Rr[k],Rr[k-1]*(.985 if k<ic+6 else 1.0)+.0005)
from numpy import roll
for it in range(5):Rr=(roll(Rr,1,1)+2*Rr+roll(Rr,-1,1))/4
R2=Rr.copy()
for it in range(3):R2[1:-1]=(R2[:-2]+2*R2[1:-1]+R2[2:])/4
Rr=np.maximum(R2,Rr-.004);nk=ss(jn[1]+.02,1.25,ys)[:,None];Rr=Rr+.006+.014*nk+nk*.006*np.sin(th*7+ys[:,None]*22)
side=abs(dr[:,0])**2;Y=np.repeat(ys[:,None],NT,1);low=ys<jn[1]-.03;bot=1.165+.125*side**1.5;Y[low]=jn[1]-.03-(jn[1]-.03-ys[low])[:,None]*((jn[1]-.03-bot)/(jn[1]-.03-ys[-1]))[None]
for k in np.where(low)[0]:
    for t in np.where(side>.02)[0]:Rr[k,t]=max(np.interp(Y[k,t],ys[::-1],Rr[::-1,t]),Rr[k-1,t])
lk=np.where(low)[0];mn=Rr.copy()
for it in range(14):
    q=Rr.copy();q[lk]=(Rr[lk]*2+Rr[lk-1]+Rr[np.minimum(lk+1,len(ys)-1)]+roll(Rr,1,1)[lk]+roll(Rr,-1,1)[lk])/6;Rr=np.maximum(q,mn-.001)
X=np.stack([dr[:,0]*Rr,Y,dr[:,1]*Rr+zc(Y)],-1);X[0,:]=X[0].mean(0);X[0,:,1]=top+.012;cy=ey[1]-.024;rx_,ry_=.0635,.078
v=X.reshape(-1,3);el=np.sqrt((v[:,0]/rx_)**2+((v[:,1]-cy)/ry_)**2);fr=v[:,2]>ey[2]-.075
HT=[]
for k in range(len(ys)-1):
    for t in range(NT):
        a,b_,c_,d_=k*NT+t,k*NT+(t+1)%NT,(k+1)*NT+(t+1)%NT,(k+1)*NT+t
        for q in ((a,d_,b_),(b_,d_,c_)):
            if not all(fr[z] and el[z]<1 for z in q):HT.append(q)
HT=np.array(HT);us=np.unique(HT);b=us[fr[us]&(el[us]<1)];o=v.copy();f_=1/np.maximum(el[b],.01);v[b,0]*=f_;v[b,1]=cy+(v[b,1]-cy)*f_
# tepi menempel ke wajah
fc=np.where(ok&(p[:,2]>ey[2]-.09)&(p[:,1]>jn[1]+.0))[0]
for i in b:
    e2=((p[fc,:2]-v[i,:2])**2).sum(1);n_=fc[np.argsort(e2)[:4]];v[i,2]=p[n_,2].max()+.004
o_=b[np.argsort(np.arctan2(v[b,1]-cy,v[b,0]))];z=v[o_,2].copy()
for it in range(12):z=(roll(z,1)+2*z+roll(z,-1))/4
v[o_,2]=z+.002;an=np.arctan2(v[o_,1]-cy,v[o_,0])
for i in us:
    e_=np.sqrt((v[i,0]/rx_)**2+((v[i,1]-cy)/ry_)**2)
    if fr[i] and i not in set(b) and e_<1.42:
        zb=np.interp(np.arctan2(v[i,1]-cy,v[i,0]),an,z,period=2*np.pi);u_=ss(1.42,1.,np.array(e_));v[i,2]=min(v[i,2],zb+.012+ (v[i,2]-zb-.012)*(1-u_)) if v[i,1]>jn[1]+.02 else v[i,2]
wh_=ss(jn[1]-.06,jn[1]+.03,v[:,1])[:,None];hwm=np.zeros((len(v),18));hwm[:,2]=wh_[:,0];hwm[:,13]=1-wh_[:,0]
emit('hijab',HT,np.zeros_like(HT),np.array([[.25,.75]]),hwm,lambda g,k:v,21,'f');print('hijab',len(HT))
js=json.dumps(H,separators=(',',':')).encode();open(OUT+'orang.json','wb').write(js);open(OUT+'orang-tubuh.json','w').write(json.dumps({'b':__import__('base64').b64encode(bytes(blob)).decode()}));print(len(js),len(blob))
# tekstur
TX=A+'textures/'
def op(n,s=512,m='RGB'):return Image.open(TX+n).convert(m).resize((s,s),Image.LANCZOS)
sk=Image.new('RGB',(1024,4096))
for i,n in enumerate(('young_asian_male','young_asian_female','middleage_asian_male','middleage_asian_female')):sk.paste(op('skin_'+n+'.jpg',1024),(0,i*1024))
sk.save(OUT+'orang-kulit.jpg',quality=84)
def logo(im,cx,cy,r):
    a=np.asarray(im).astype(float);y,x=np.mgrid[0:512,0:512]/512;m=np.hypot(x-cx,y-cy);ring=(m>r*1.05)&(m<r*1.2);t=ss(r*1.08,r*.98,m)[...,None];rs=np.random.RandomState(1);n=rs.normal(0,3,(512,512))[...,None];return Image.fromarray((a*(1-t)+(a[ring].mean(0)+n)*t).clip(0,255).astype(np.uint8))
L=['male_casualsuit06_dye','female_casualsuit01_dye','male_casualsuit02_dye','male_casualsuit03_dye','male_casualsuit05_dye','female_casualsuit02_dye','male_elegantsuit01','male_worksuit01','female_elegantsuit01_dye','toigo_halter_dress_midi_dye','shoes05','shoes01']
HR=['short02_dye','short04_dye','culturalibre_hair_02_dye','afro01_dye','long01_dye','ponytail01_dye','culturalibre_hair_01_dye','toigo_blunt_bob_with_bangs_dye']
rgb=Image.new('RGB',(512,512*24),(255,255,255));al=Image.new('L',(512,512*10),255)
for i,n in enumerate(L):
    im=op('outfit_'+n+'.jpg')
    if n=='female_casualsuit01_dye':im=logo(im,.69,.232,.1)
    if n=='female_casualsuit02_dye':im=logo(im,.795,.232,.1)
    if n=='male_casualsuit02_dye':im=logo(im,.557,.165,.085)
    rgb.paste(im,(0,i*512))
def rgba(n,s):
    im=Image.open(TX+n).convert('RGBA');a=np.asarray(im).astype(float);k=a[...,3:]/255;c=a[...,:3]
    num=c*k;den=k.copy();
    f=lambda z:np.stack([np.asarray(Image.fromarray(z[...,i].astype(np.float32)).resize((64,64),Image.BOX).resize(im.size,Image.BILINEAR)) for i in range(z.shape[2])],-1)
    bg=f(num)/np.maximum(f(den),1e-3);mean=(num.sum((0,1))/max(den.sum(),1));bg=np.where(f(den)>.02,bg,mean);c=c*k+bg*(1-k)
    return Image.fromarray(c.clip(0,255).astype(np.uint8)).resize((s,s),Image.LANCZOS),im.getchannel('A').resize((s,s),Image.LANCZOS)
for i,n in enumerate(HR):
    c,a=rgba('hair_'+n+'.png',512);rgb.paste(c,(0,(12+i)*512));al.paste(a,(0,i*512))
al.paste(255,(0,8*512,512,9*512))
for n,x,y in(('eyes_brown.png',0,0),('eyebrows_eyebrow009.png',256,0),('eyebrows_eyebrow001.png',0,256),('eyelashes_eyelashes01.png',256,256)):
    c,a=rgba(n,256);rgb.paste(c,(x,20*512+y))
    if 'eyes_' not in n:al.paste(a,(x,8*512+y))
# dress bunga dan kemeja batik kawung
import glob
f=[x for x in sorted(glob.glob(TX+'outfit_toigo_dress_with_tiered_skirt*')) if 'dye' not in x and 'normal' not in x];print(f);rgb.paste(Image.open(f[0]).convert('RGB').resize((512,512),Image.LANCZOS),(0,22*512))
g=np.asarray(op('outfit_male_casualsuit03_dye.jpg')).astype(float).mean(2)/255;y,x=np.mgrid[0:512,0:512]/512*15;u,v2=(x+y)/1.4142,(x-y)/1.4142;a,b=u%1-.5,v2%1-.5
petal=np.minimum(((abs(a)-.25)/.2)**2+(b/.13)**2,((abs(b)-.25)/.2)**2+(a/.13)**2);bt=np.zeros((512,512,3))+[.27,.12,.06];bt[petal<1]=[.95,.83,.6];bt[petal<.35]=[.62,.3,.12];bt[(abs(a)<.045)&(abs(b)<.045)]=[.95,.83,.6]
rgb.paste(Image.fromarray((bt*(g/g.max())[...,None]**.8*255).clip(0,255).astype(np.uint8)),(0,23*512))
rgb.save(OUT+'orang-baju.jpg',quality=84);al.save(OUT+'orang-alfa.png',optimize=True)
os.system('ls -la '+OUT)
