"""Rekaman gerak manusia (CMU Motion Capture Database, bebas dipakai) -> gerak.json untuk 18 tulang karakter.
Pakai: python3 gerak.py FOLDER_BVH orang.json gerak.json"""
import sys,json,base64,numpy as np
U=.05644 # satuan BVH ke meter
def baca(f):
    L=open(f).read().split('\n');J=[];st=[];i=0
    while L[i].strip()!='MOTION':
        w=L[i].split()
        if w and w[0] in('ROOT','JOINT'):J.append({'n':w[1],'p':st[-1] if st else -1,'c':[]});st.append(len(J)-1)
        elif w and w[0]=='End':st.append(st[-1])
        elif w and w[0]=='}':st.pop()
        elif w and w[0]=='OFFSET' and 'o' not in J[st[-1]]:J[st[-1]]['o']=np.array([float(x) for x in w[1:]])
        elif w and w[0]=='CHANNELS':J[st[-1]]['c']=w[2:]
        i+=1
    n=int(L[i+1].split()[1]);dt=float(L[i+2].split()[2]);D=np.array([[float(x) for x in l.split()] for l in L[i+3:i+3+n]]);D=D[1:] # bingkai pertama pose T
    k=0;G={};P={}
    for j in J:
        m=np.tile(np.eye(3),(len(D),1,1));t=np.tile(j['o'],(len(D),1))
        for c in j['c']:
            v=D[:,k];k+=1
            if c.endswith('position'):t=t.copy();t[:,'XYZ'.index(c[0])]=v
            else:m=m@rot('XYZ'.index(c[0]),np.radians(v))
        if j['p']<0:g=m;p=t
        else:a=J[j['p']]['n'];g=G[a]@m;p=P[a]+np.einsum('nij,nj->ni',G[a],t)
        G[j['n']]=g;P[j['n']]=p
    s=max(1,round(1/60/dt));O={j['n']:j['o'] for j in J}
    return {k:v[::s] for k,v in G.items()},{k:v[::s]*U for k,v in P.items()},O
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);m=np.zeros(a.shape+(3,3));i,j=[(1,2),(2,0),(0,1)][ax];m[...,ax,ax]=1;m[...,i,i]=c;m[...,j,j]=c;m[...,i,j]=-s;m[...,j,i]=s;return m
def antara(a,b): # rotasi terpendek a -> b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def ke_q(m):
    q=np.zeros(m.shape[:-2]+(4,));t=np.stack([1+m[...,0,0]-m[...,1,1]-m[...,2,2],1-m[...,0,0]+m[...,1,1]-m[...,2,2],1-m[...,0,0]-m[...,1,1]+m[...,2,2],1+m[...,0,0]+m[...,1,1]+m[...,2,2]],-1);k=t.argmax(-1)
    a=np.stack([np.stack([t[...,0],m[...,1,0]+m[...,0,1],m[...,0,2]+m[...,2,0],m[...,2,1]-m[...,1,2]],-1),np.stack([m[...,1,0]+m[...,0,1],t[...,1],m[...,2,1]+m[...,1,2],m[...,0,2]-m[...,2,0]],-1),np.stack([m[...,0,2]+m[...,2,0],m[...,2,1]+m[...,1,2],t[...,2],m[...,1,0]-m[...,0,1]],-1),np.stack([m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1],t[...,3]],-1)],-2)
    q=np.take_along_axis(a,k[...,None,None],-2)[...,0,:];return q/np.linalg.norm(q,axis=-1,keepdims=True)
def ke_m(q):
    x,y,z,w=np.moveaxis(q/np.linalg.norm(q,axis=-1,keepdims=True),-1,0);return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
def urut(q): # tanda kuaternion menyambung di sepanjang waktu
    q=q.copy()
    for i in range(1,len(q)):s=np.sign((q[i]*q[i-1]).sum(-1,keepdims=True));s[s==0]=1;q[i]*=s
    return q
JR=None;PAR=[-1,0,13,13,3,13,5,0,7,0,9,8,10,1,11,12,4,6]
def pindah(G,P,O):
    """rotasi dunia tiap tulang permainan"""
    n=len(G['Hips']);W=np.zeros((n,18,3,3));R=JR
    W[:,0]=G['Hips'];W[:,1]=ke_m(ke_q(G['LowerBack'])+ke_q(G['Spine'])*np.sign((ke_q(G['LowerBack'])*ke_q(G['Spine'])).sum(-1,keepdims=True)));W[:,13]=G['Spine1'];W[:,2]=G['Head']
    for s,S in enumerate(('Left','Right')):
        T='LR'[s]
        for b,j,rd,od in((3+2*s,S+'Arm',R[4+2*s]-R[3+2*s],O[S+'ForeArm']),(4+2*s,S+'ForeArm',R[16+s]-R[4+2*s],O[S+'Hand']),(7+2*s,S+'UpLeg',R[8+2*s]-R[7+2*s],O[S+'Leg']),(8+2*s,S+'Leg',R[11+s]-R[8+2*s],O[S+'Foot'])):W[:,b]=G[j]@antara(rd,od)
        a=JR[16+s]-JR[4+2*s];d=np.einsum('nji,nj->ni',W[:,3+2*s],np.einsum('nij,j->ni',W[:,4+2*s],a));W[:,4+2*s]=W[:,3+2*s]@np.stack([antara(a,x) for x in d]) # lengan bawah tanpa puntiran, telapak tangan menghadap badan
        W[:,16+s]=W[:,4+2*s];W[:,11+s]=G[S+'Foot'];W[:,14+s]=G[S+'ToeBase']
    return W
def fk(L,hip=None):
    n=len(L);W=np.zeros_like(L);P=np.zeros((n,18,3));ord_=[0,1,13,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17]
    for b in ord_:
        a=PAR[b]
        if a<0:W[:,b]=L[:,b];P[:,b]=0 if hip is None else hip
        else:W[:,b]=W[:,a]@L[:,b];P[:,b]=P[:,a]+np.einsum('nij,j->ni',W[:,a],JR[b]-JR[a])
    return W,P
def lokal(W):
    L=W.copy()
    for b in range(1,18):L[:,b]=np.swapaxes(W[:,PAR[b]],-1,-2)@W[:,b]
    return L
def sol(W,P): # titik telapak: tumit, bola kaki, ujung
    o=[]
    for s in(0,1):
        a=JR[11+s];t=JR[14+s];q=lambda b,p:P[:,b]+np.einsum('nij,j->ni',W[:,b],np.array(p)-JR[b])
        o+=[q(11+s,[a[0],0,a[2]-.055]),q(11+s,[t[0],0,t[2]]),q(14+s,[t[0],0,t[2]+.075])]
    return np.stack(o,1)
def halus(x,k):
    if k<1:return x
    w=np.hanning(2*k+3)[1:-1];w/=w.sum();return np.stack([np.convolve(np.pad(x[:,i],k,mode='wrap'),w,'valid') for i in range(x.shape[1])],1)
def luruskan(W,P,arah):
    m=rot(1,np.array(-arah));return m@W,P@m.T
def datar(W,P,G,PP):
    """telapak dibuat rata saat kaki menapak"""
    for s,S in enumerate(('Left','Right')):
        t=PP[S+'ToeBase'];v=np.linalg.norm(np.gradient(t,axis=0),axis=1);k=(v<np.percentile(v,22))
        f=W[k,11+s];fd=np.einsum('nij,j->ni',f,[0,0,1.]);u=np.einsum('nij,j->ni',f,[0,1.,0]).mean(0);A=antara(f.mean(0).T@np.array([0,1.,0]) ,np.array([0,1.,0]));C=A.T
        W[:,11+s]=W[:,11+s]@C;W[:,14+s]=W[:,14+s]@C;tt=(np.swapaxes(W[k,11+s],-1,-2)@W[k,14+s]);q=urut(ke_q(tt)).mean(0);W[:,14+s]=W[:,14+s]@ke_m(q).T
    return W
def ambil(f,a=None,b=None):
    G,P,O=baca(f)
    if a is not None:G={k:v[a:b] for k,v in G.items()};P={k:v[a:b] for k,v in P.items()}
    return G,P,O
def siklus(f):
    G,P,O=ambil(f);h=P['Hips'];d=h[-1]-h[0];ar=np.arctan2(d[0],d[2]);W=pindah(G,P,O);W=datar(W,None,G,P)
    m=rot(1,np.array(-ar));W=m@W;P={k:v@m.T for k,v in P.items()};z=P['LeftFoot'][:,2]-P['Hips'][:,2];zr=P['RightFoot'][:,2]-P['Hips'][:,2]
    zz=np.convolve(z-zr,np.ones(5)/5,'same');pk=[i for i in range(4,len(z)-4) if zz[i]==zz[max(0,i-14):i+15].max() and zz[i]>.2]
    return W,P,pk,G,O
def puncak(z):
    zz=np.convolve(z,np.ones(5)/5,'same');return [i for i in range(4,len(z)-4) if zz[i]==zz[max(0,i-14):i+15].max() and zz[i]>.2]
CERMIN=[0,1,2,5,6,3,4,9,10,7,8,12,11,13,15,14,17,16]
def gait(f,N=32,cermin=0):
    """rata-rata semua siklus kaki kiri dan kanan; fase 0 = kaki kiri paling depan. cermin: seberapa simetris (0..1)"""
    W,P,_,G,O=siklus(f);qs=ke_q(lokal(W));h=P['Hips'];z=P['LeftFoot'][:,2]-P['RightFoot'][:,2];Q=[];H=[];V=[];D=[]
    for sisi in(0,1):
        pk=puncak(-z if sisi else z)
        for a,b in zip(pk[:-1],pk[1:]):
            if b-a>100:continue
            t=a+(b-a)*np.arange(N+1)/N;i=t.astype(int);k=(t-i)[:,None];j=np.minimum(i+1,len(qs)-1);A,B_=qs[i],qs[j];B_=B_*np.where((A*B_).sum(-1,keepdims=True)<0,-1,1);q=A*(1-k[...,None])+B_*k[...,None];hh=h[i]*(1-k)+h[j]*k
            e=q[N]*np.where((q[N]*q[0]).sum(-1,keepdims=True)<0,-1,1)-q[0];u=(np.arange(N+1)/N-.5)[:,None,None];q=(q-e*u)[:N] # selisih awal-akhir disebar supaya menutup
            lin=hh[0]+(hh[N]-hh[0])*(np.arange(N+1)/N)[:,None];r=(hh-lin)[:N];r[:,1]+=hh[:,1].mean()-r[:,1].mean()
            if sisi:q=np.roll(q,N//2,0);r=np.roll(r,N//2,0)
            Q.append(q);H.append(r);V.append(np.hypot(*(hh[N]-hh[0])[[0,2]])/((b-a)/60));D.append((b-a)/60)
    if cermin:
        for q,r in list(zip(Q,H)):m=q[:,CERMIN]*np.array([1,-1,-1,1]);Q.append(np.roll(m,N//2,0));H.append(np.roll(r*np.array([-1,1,1]),N//2,0))
    for q in Q:q*=np.where((q*Q[0]).sum(-1,keepdims=True)<0,-1,1)
    q=sum(Q);q/=np.linalg.norm(q,axis=-1,keepdims=True);h=sum(H)/len(H);h[:,[0,2]]-=h[:,[0,2]].mean(0)
    return q,h,np.mean(V),np.mean(D),len(Q),O
def putaran(f,a,b,fps=20,cari=1.3,cf=.45):
    """potongan gerak di tempat yang menyambung sendiri"""
    G,P,O=baca(f);W=pindah(G,P,O);W=datar(W,None,G,P);F=lambda t:int(t*60);qs=urut(ke_q(lokal(W)));ps=np.stack([P[n]-P['Hips']*[1,0,1] for n in('LeftHand','RightHand','LeftFoot','RightFoot','Head','Hips','LeftLeg','RightLeg')],1)
    v=np.gradient(ps,axis=0)*10;n=len(ps);A=range(max(F(a),F(cf)+1),min(F(a+cari),n));B_=range(max(F(b-cari),0),min(F(b),n-1));d,i,j=min((np.abs(ps[x]-ps[y]).sum()+np.abs(v[x]-v[y]).sum(),x,y) for x in A for y in B_ if y-x>60)
    c=F(cf);q=qs[i:j].copy();h=P['Hips'][i:j].copy();w=(np.arange(c)+1)/(c+1);w=w*w*(3-2*w);p=qs[i-c:i];p=p*np.where((p*q[-c:]).sum(-1,keepdims=True)<0,-1,1);q[-c:]=q[-c:]*(1-w[:,None,None])+p*w[:,None,None];hp=P['Hips'][i-c:i];h[-c:]=h[-c:]*(1-w[:,None])+hp*w[:,None]
    q/=np.linalg.norm(q,axis=-1,keepdims=True);N=round((j-i)/60*fps);t=np.arange(N)*(j-i)/N;k=t.astype(int);e=(t-k)[:,None,None];j2=(k+1)%len(q);A2,B2=q[k],q[j2];B2=B2*np.where((A2*B2).sum(-1,keepdims=True)<0,-1,1);q=A2*(1-e)+B2*e;h=h[k]*(1-e[:,0])+h[j2]*e[:,0]
    R=ke_m(q[:,0]);y=np.arctan2(R[:,0,2].sum(),R[:,2,2].sum());m=rot(1,np.array(-y));q[:,0]=ke_q(m@R);h=h@m.T;h[:,[0,2]]-=h[:,[0,2]].mean(0);return urut(q/np.linalg.norm(q,axis=-1,keepdims=True)),h,N/fps,O,round(d,2)
def panjang_kaki(P=None,O=None):
    if O is not None:return (np.linalg.norm(O['LeftLeg'])+np.linalg.norm(O['LeftFoot']))*U
    return np.linalg.norm(JR[8]-JR[7])+np.linalg.norm(JR[11]-JR[8])
def tutup(q,h): # perbedaan awal-akhir disebar rata
    return q,h
def tinggi(q,h,jenis,sk):
    """tinggi panggul supaya telapak pas di tanah; hasil relatif terhadap panggul saat berdiri"""
    W,P=fk(ke_m(q));low=sol(W,P)[:,:,1].min(1);y=-low
    if jenis=='lari':
        m=h[:,1]*sk;c=np.percentile(y-m,97);y=np.maximum(m+c,y)
    y=halus(y[:,None],2 if jenis!='lari' else 1)[:,0];return np.stack([h[:,0]*sk,y-JR[0][1],h[:,2]*sk],1)
def tegak(q,w=1.):
    """arah pandang rata-rata dibuat lurus ke depan"""
    W,_=fk(ke_m(q));f=W[:,2]@np.array([0,0,1.]);p=np.arcsin(f[:,1].mean());a=(p+.04)*w;W[:,2]=np.einsum('nij,jk->nik',W[:,2],rot(0,np.array(a)));q=q.copy();q[:,2]=ke_q(np.swapaxes(W[:,13],-1,-2)@W[:,2]);return q
def simpan(o,q,h,**k):
    a=np.concatenate([q.reshape(len(q),-1)*32767,h*8000],1).round().clip(-32767,32767).astype('<i2');o.append({'n':len(q),**k});return a
if __name__=='__main__':
    B,jo,out=sys.argv[1:4];JR=np.array(json.load(open(jo))['joint']['m']);o=[];A=[]
    for n,f,c in(('jalan1','82_11',.5),('jalan2','35_01',.5),('jalan3','07_12',.5),('joging','16_35',1),('lari','09_01',1),('santai1','07_04',.5),('santai2','08_01',.5),('santai3','82_12',.5),('tegap2','05_01',.5)):
        q,h,v,d,k,O=gait(f'{B}/{f}.bvh',cermin=c);q=tegak(q);sk=panjang_kaki()/panjang_kaki(O=O);y=tinggi(q,h,'lari' if n in('joging','lari') else 'jalan',sk);A.append(simpan(o,q,y,id=n,v=round(v*sk,3),l=round(v*d*sk,3)));print(n,k,'kec %.2f langkah %.2f'%(v*sk,v*d*sk),'panggul',y[:,1].round(3)[::4])
    for n,f,a,b in(('diam1','15_04',92.4,98.4),('diam3','77_02',2.,8.),('diam2','40_10',38.6,43.6),('bicara','80_48',1.0,8.8),('joget2','15_04',109.0,114.6),('joget3','15_04',117.0,123.),('joget4','15_04',132.6,139.2)):
        q,h,d,O,e=putaran(f'{B}/{f}.bvh',a,b);q=tegak(q,.6 if 'joget' in n else 1.);sk=panjang_kaki()/panjang_kaki(O=O);y=tinggi(q,h,'lari' if 'joget' in n else 'jalan',sk);A.append(simpan(o,q,y,id=n,d=round(d,2)));print(n,'%.2f dtk'%d,'beda',e,'panggul',y[:,1].min().round(3),y[:,1].max().round(3))
    D=np.concatenate(A);json.dump({'klip':o,'b':base64.b64encode(D.tobytes()).decode()},open(out,'w'),separators=(',',':'));print(D.shape,len(open(out).read()))
