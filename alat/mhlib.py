import json,gzip,struct,numpy as np
A='ara3d-data/package/assets/'
def pack(f):
    b=gzip.open(A+f).read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    D={'Uint8Array':np.uint8,'Uint16Array':np.uint16,'Uint32Array':np.uint32,'Float32Array':np.float32}
    return h['meta'],{a['name']:np.frombuffer(b,D[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
M,B=pack('base.pack');TM,TA=pack('targets.pack')
P0=B['positions'].reshape(-1,3).astype(float)
val=lambda a:((TA[a+'lo'].astype(np.int32)|(TA[a+'hi'].astype(np.int32)<<8)).astype(np.int16) if 0 else (TA[a+'lo'].astype(np.uint16)|(TA[a+'hi'].astype(np.uint16)<<8)).astype(np.int16))
V=np.stack([val(a) for a in 'xyz'],1);IDX=TA['idx']
def target(k):
    s,n,sc=TM['targets'][k];return np.cumsum(IDX[s:s+n].astype(int)),((np.cumsum(V[s:s+n].astype(np.int64),0)&65535).astype(np.uint16).astype(np.int16))*sc
def morph(d):
    p=P0.copy()
    for k,w in d.items():
        i,v=target(k); np.add.at(p,i,v*w)
    return p
def fit(p,m,a):
    r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3).astype(float);o=a['offsets'].reshape(-1,3).astype(float)
    s=np.array([abs(p[x[0],i]-p[x[1],i])/x[2] if x else 1. for i,x in zip([0,1,2],m['scale'])]) if m.get('scale') else 1
    return (p[r]*w[...,None]).sum(1)+o*s, r, w
BN=[b['name'] for b in M['bones']];BP={b['name']:b.get('parent') for b in M['bones']}
WM=np.zeros((len(P0),len(BN)));off=B['wOff']
for i in range(len(P0)): 
    for k in range(off[i],off[i+1]): WM[i,B['wBone'][k]]+=B['wVal'][k]
WM/=np.maximum(WM.sum(1,keepdims=True),1e-9)
def joint(p,n): return p[M['joints'][n]].mean(0)
def rz(t): c,s=np.cos(t),np.sin(t);return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def rx(t): c,s=np.cos(t),np.sin(t);return np.array([[1.,0,0],[0,c,-s],[0,s,c]])
def bonemats(p):
    R={}
    for S,s in(('L',1),('R',-1)):
        a=joint(p,f'upperarm01.{S}____head');b=joint(p,f'lowerarm01.{S}____head');d=b-a;t=np.arctan2(d[0]*s,-d[1]);dn=t-np.radians(7)
        R[f'clavicle.{S}']=rz(-s*dn*.12);R[f'shoulder01.{S}']=rz(-s*dn*.2);R[f'upperarm01.{S}']=rz(-s*dn*.68)
        w=joint(p,f'wrist.{S}____head');d2=w-b;t2=np.arctan2(d2[0]*s,-d2[1])-dn;R[f'lowerarm01.{S}']=rz(-s*(t2-np.radians(3)))
        for f in range(2,6):
            for k in(1,2,3):R[f'finger{f}-{k}.{S}']=rz(-s*np.radians([6,14,10][k-1]+f*1.5))
        a=joint(p,f'upperleg01.{S}____head');b=joint(p,f'foot.{S}____head');d=b-a;t=np.arctan2(d[0]*s,-d[1])-np.radians(1.2)
        R[f'upperleg01.{S}']=rz(-s*t);R[f'foot.{S}']=rz(s*t)
    G={}
    def g(n):
        if n in G:return G[n]
        h=joint(p,n+'____head');r=R.get(n,np.eye(3));m=np.eye(4);m[:3,:3]=r;m[:3,3]=h-r@h
        G[n]=(g(BP[n]) if BP[n] else np.eye(4))@m;return G[n]
    return np.stack([g(n) for n in BN]),G
def skin(p,w,Mx): 
    q=np.concatenate([p,np.ones((len(p),1))],1);return np.einsum('ij,jkl,il->ik',w,Mx[:,:3,:],q)
def pw(r,w,WM=WM):
    x=(WM[r]*w[...,None]).sum(1);x=np.maximum(x,0);return x/np.maximum(x.sum(1,keepdims=True),1e-9)
def tris(a,keep=None):
    fs=a['faceSizes'] if 'faceSizes' in a else np.full(len(a['faceVerts'])//4,4);fv=a['faceVerts'].astype(int);fu=a['faceUVs'].astype(int);T=[];U=[];o=0
    for n in fs:
        n=int(n);q=fv[o:o+n];u=fu[o:o+n];o+=n
        if keep is not None and not all(keep[q]):continue
        for k in range(1,n-1):
            if q[k+1]!=q[0] and q[k]!=q[k+1]:T.append([q[0],q[k],q[k+1]]);U.append([u[0],u[k],u[k+1]])
    return np.array(T),np.array(U)
MALE={'macrodetails/universal-male-young-averagemuscle-averageweight':1,'macrodetails/asian-male-young':1}
FEM={'macrodetails/universal-female-young-averagemuscle-averageweight':1,'macrodetails/asian-female-young':1}
