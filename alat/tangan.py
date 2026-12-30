"""Jari dan pergelangan yang luwes. Pakai: python3 tangan.py FOLDER_HASIL_BAKE FOLDER_KELUAR"""
import json,base64,sys,numpy as np,heapq
MS,KL=sys.argv[1:3]
J=json.load(open(MS+'/orang.json'));B=bytearray(base64.b64decode(json.load(open(MS+'/orang-tubuh.json'))['b']))
def A(t,a):return np.frombuffer(B,t,a[1],a[0])
nz=lambda v:v/np.linalg.norm(v)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rot(ax,th): # th array -> matrices
    x,y,z=ax;K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);th=np.asarray(th)[...,None,None];return np.eye(3)+np.sin(th)*K+(1-np.cos(th))*(K@K)
LEN=dict(middle=.083,index=.075,ring=.077,pinky=.06,thumb=.06)
SPR=dict(middle=.0,index=.35,ring=.3,pinky=.35,thumb=.62) # sisa sudut mekar
CUR=dict(index=(.16,.36,.2),middle=(.22,.44,.26),ring=(.28,.5,.3),pinky=(.32,.52,.32),thumb=(.05,.2,.25))
KN={};TC={}
for n in ['badan','lo_m','lo_f']:
    m=J['mesh'][n];bi=A('u1',m['bi']).reshape(-1,4);bw=A('u1',m['bw']).reshape(-1,4);ix=A('<u2',m['idx']).reshape(-1,3).astype(int)
    for side,hb in((1,16),(-1,17)):
        fw=None
        for g in m['pos']:
            for a in m['pos'][g]:
                raw=A('<i2',a).reshape(-1,3);P=raw/8000.*[side,1,1];jt=np.array(J['joint'][g][16]);el=np.array(J['joint'][g][4])
                u,inv=np.unique((P*4000).round(),axis=0,return_inverse=True);inv=inv.reshape(-1);fst=np.zeros(len(u),int);fst[inv[::-1]]=np.arange(len(P))[::-1];w=fst[inv]
                h=np.where(bi==hb,bw,0).sum(1);hv=np.where(h>60)[0];S=set(w[hv].tolist());ad={i:set() for i in S}
                for t in w[ix[np.isin(w[ix],list(S)).any(1)]].tolist():
                    for x,y in((0,1),(1,2),(2,0)):
                        if t[x] in S and t[y] in S:ad[t[x]].add(t[y]);ad[t[y]].add(t[x])
                def dij(src):
                    d={};lab={};Q=[(r,i,l) for r,i,l in src]
                    heapq.heapify(Q)
                    while Q:
                        q,i,l=heapq.heappop(Q)
                        if i in d:continue
                        d[i]=q;lab[i]=l
                        for j in ad[i]:
                            if j not in d:heapq.heappush(Q,(q+np.linalg.norm(P[i]-P[j]),j,l))
                    return d,lab
                d,_=dij([(np.linalg.norm(P[i]-jt),i,0) for i in sorted(S,key=lambda i:np.linalg.norm(P[i]-jt))[:12]])
                tips=[int(w[t]) for t in TC.get((n,side),[])];baru=not tips
                for i in sorted(d,key=lambda i:-d[i]):
                    if baru and d[i]>.09 and (P[i]-jt)@nz(jt-el)>.05 and all(np.linalg.norm(P[i]-P[t])>.02 for t in tips) and all(d.get(j,0)<=d[i] for j in ad[i]):tips.append(i)
                TC[(n,side)]=list(tips)
                assert len(tips)==5,(n,side,g,len(tips))
                ax=nz(jt-el);tips.sort(key=lambda i:-(P[i]@nz(np.array([0,.7,.7]))));
                # ibu jari paling atas (y), sisanya urut y turun: telunjuk, tengah, manis, kelingking
                tips.sort(key=lambda i:-P[i][1]);_r=nz(np.cross(ax,[-1.,0,0]));_r=_r*np.sign(_r[1]);tips=tips[:1]+sorted(tips[1:],key=lambda i:-((P[i]-jt)@_r)/((P[i]-jt)@ax));nm=dict(zip(['thumb','index','middle','ring','pinky'],tips))
                dt,lab=dij([(0,i,k) for k,i in nm.items()])
                N0=np.array([-1.,0,0]);N0=nz(N0-ax*(N0@ax));sp=np.cross(ax,N0)
                V=P.copy();F=np.zeros(len(P));kn=[]
                for k,ti in nm.items():
                    L=LEN[k]*max(d[t] for t in tips)/.216;me=np.array([lab.get(int(q))==k for q in w]);dd=np.array([dt.get(int(q),9) for q in w]);band=me&(dd>L)&(dd<L+.016);mi=np.where(me)[0]
                    if band.sum()<6:
                        o=mi[np.argsort(np.abs(dd[mi]-L-.008))[:8]];band=np.zeros(len(P),bool);band[o]=1
                    assert len(mi)>8,(n,side,g,k,len(mi));K=P[band].mean(0)
                    if k!='thumb':kn.append(K)
                    dr=nz(P[ti]-K);len_=np.linalg.norm(P[ti]-K);q=P[me]-K;U=q@dr
                    # dalam bidang tangan: sudut mekar terhadap poros
                    s=dr@sp;c=dr@ax;ang=np.arctan2(s,c);dl=-ang*(1-SPR[k]);rp=ss(-.016,.014,U)
                    nr=N0 if k!='thumb' else nz(N0*.75-sp*np.sign(s)*.65)
                    cx=nz(np.cross(dr,nr-dr*(nr@dr)));t=np.linspace(-.3,len_+.05,700)
                    th=lambda u:CUR[k][0]*ss(-.012,.012,u)+CUR[k][1]*ss(len_*.4-.01,len_*.4+.01,u)+CUR[k][2]*ss(len_*.72-.008,len_*.72+.008,u)
                    # poros tengah hasil lengkungan
                    dirs=np.einsum('nij,j->ni',rot(cx,th(t)),dr);h0=t[1]-t[0];cen=np.cumsum(dirs,0)*h0;cen-=np.array([np.interp(0,t,cen[:,z]) for z in range(3)])
                    C=np.stack([np.interp(U,t,cen[:,z]) for z in range(3)],1);off=q-U[:,None]*dr;new=C+np.einsum('nij,nj->ni',rot(cx,th(U)),off)
                    axn=np.cross(ax,sp);new=np.einsum('nij,nj->ni',rot(nz(axn),dl*rp),new)
                    V[me]=K+new
                    if k!='thumb':F[me]=ss(-.014,.012,U)
                raw=np.round(V*[side,1,1]*8000).astype('<i2');B[a[0]:a[0]+raw.nbytes]=raw.tobytes()
                if fw is None:fw=F
                KN.setdefault(g,[]).append(np.mean(kn,0))
        bi2=bi.copy();bw2=bw.copy()
        for i in np.where(fw>0)[0]:
            s=[j for j in range(4) if bi[i][j]==hb and bw[i][j]>0]
            if not s:continue
            s=s[0];tot=int(bw[i][s]);f=int(round(tot*fw[i]));fr=[j for j in range(4) if bw[i][j]==0]
            if f>=tot-2 or not fr:bi2[i][s]=hb+2
            else:bi2[i][fr[0]]=hb+2;bw2[i][fr[0]]=f;bw2[i][s]=tot-f
        B[m['bi'][0]:m['bi'][0]+bi2.size]=bi2.astype('u1').tobytes();B[m['bw'][0]:m['bw'][0]+bw2.size]=bw2.astype('u1').tobytes()
for n,m in J['mesh'].items(): # pergelangan: peralihan halus dari lengan bawah ke tangan
    if 'bi' not in m:continue
    g=list(m['pos'])[0];P=A('<i2',m['pos'][g][0]).reshape(-1,3)/8000.;bi=A('u1',m['bi']).reshape(-1,4).copy();bw=A('u1',m['bw']).reshape(-1,4).astype(int)
    for sd,lb,hb in((1,4,16),(-1,6,17)):
        jt=np.array(J['joint'][g][16]);ax=nz(jt-np.array(J['joint'][g][4]));u=(P*[sd,1,1]-jt)@ax;t=ss(-.05,.02,u)
        for i in np.where(((bi==lb)|(bi==hb))&(bw>0))[0]:
            tot=sum(bw[i][j] for j in range(4) if bi[i][j] in(lb,hb));
            if u[i]<-.06 or u[i]>.03 or not tot:continue
            sl=[j for j in range(4) if bi[i][j] in(lb,hb) and bw[i][j]>0];fr=[j for j in range(4) if bw[i][j]==0]
            for j in sl:bw[i][j]=0
            q=sl+[j for j in fr if j not in sl]
            f=int(round(tot*t[i]))
            if len(q)<2:bi[i][q[0]]=hb if t[i]>.5 else lb;bw[i][q[0]]=tot;continue
            bi[i][q[0]]=hb;bw[i][q[0]]=f;bi[i][q[1]]=lb;bw[i][q[1]]=tot-f
    B[m['bi'][0]:m['bi'][0]+bi.size]=bi.tobytes();B[m['bw'][0]:m['bw'][0]+bw.size]=bw.astype('u1').tobytes()
for g in('m','f'):
    k=np.mean(KN[g],0).round(4).tolist();print(g,k,len(J['joint'][g]));J['joint'][g]=J['joint'][g][:18]+[k,[-k[0],k[1],k[2]]]
json.dump(J,open(KL+'/orang.json','w'),separators=(',',':'));json.dump({'b':base64.b64encode(bytes(B)).decode()},open(KL+'/orang-tubuh.json','w'),separators=(',',':'))
