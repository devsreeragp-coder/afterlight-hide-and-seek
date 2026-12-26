"""Bake forest light, new sky panoramas and cutout plants from game coordinates.
Run from the repo root with Python, NumPy, Pillow and Node. No external artwork.
"""
from pathlib import Path
import subprocess, json, random, math
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
out=Path("public/surfaces")
def data():
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',
        'import {trees,cabins,rocks,shelters,crates,piles} from "./game/world.mjs";import {paths} from "./game/trails.mjs";console.log(JSON.stringify({trees,cabins,rocks,shelters,crates,piles,paths}))']))
world=data()
r=random.Random(721)
gen=np.random.default_rng(721)
def noise(w,h,W,H):
    n=gen.standard_normal((h,w)).astype('float32')
    pad=Image.fromarray(np.pad(n,((0,0),(2,2)),mode='wrap'))
    return np.asarray(pad.resize((W,H),Image.Resampling.BICUBIC,box=(2,0,w+2,h)))
def save(name,color,q=88):
    Image.fromarray(np.uint8(np.clip(color,0,255))).save(out/(name+'.webp'),quality=q)
def sky(day):
    w,h=2048,640
    a=np.linspace(-np.pi,np.pi,w,dtype='float32')[None,:]
    alt=np.linspace(np.pi/2,-.25,h,dtype='float32')[:,None]
    # Horizon and sky meet at the same azimuth on either side of the panorama.
    m=np.maximum(0,np.cos(a+.61)*np.cos(alt)*math.cos(.356)+np.sin(alt)*math.sin(.356))
    k=(1-np.exp(-np.maximum(0,alt)*3.4))[...,None]
    haze=np.array([255,226,184] if day else [94,126,146])
    zenith=np.array([44,113,162] if day else [7,15,38])
    c=(1-k)*haze+k*zenith+np.zeros((1,w,1))
    if not day:
        for j in range(2600):
            x,y=r.randrange(w),r.randrange(45,495)
            c[y,x]+=r.uniform(20,175)
    cloud=sum(noise(9*2**i,7*2**i,w,h)*.55**i for i in range(8))
    edge=np.clip((cloud+.20)*1.45,0,1)*np.clip(alt*9,0,1)*np.clip((1.48-alt)*4,0,1)
    white=np.array([255,249,233] if day else [67,91,116])
    c+=(white-c)*edge[...,None]*(.8 if day else .46)
    c+=np.array([101,79,46] if day else [44,65,81])*(m**16+.85*m**190)[...,None]
    c+=np.array([54,34,5] if day else [11,14,20])*(np.clip(m,.0,1)**3)[...,None]
    c[m>.99966]=[255,255,241] if day else [215,236,245]
    for j in range(4):
        ridge=(.192-j*.043 + .037*np.sin(4*a+j*2)+.019*np.sin(11*a+j)
            +sum(noise(25*2**i,1,w,1)*.019*.59**i for i in range(7)))
        grad=np.gradient(ridge,axis=1)*450
        rock=np.array(([147,162,166] if day else [55,81,105]))-j*(13 if day else 6)
        fall=np.maximum(0,ridge-alt)
        rim=np.clip(grad,-1,1)*np.exp(-19*fall)*11+fall*109
        col=rock+(rim+cloud*1.9)[...,None]
        if not j and day: col+=np.clip((ridge-.192-fall*1.3+cloud*.006)*19,0,1)[...,None]*68
        c=np.where((alt<ridge)[...,None],col,c)
    save('sky-day' if day else 'sky-night',c,91)
for day in (True,False): sky(day)
N=1536
scale=N/192
light=Image.new('L',(N,N),255)
soft=Image.new('L',(N,N),255)
shadow=ImageDraw.Draw(light)
ao=ImageDraw.Draw(soft)
def P(x,z):return ((x+96)*scale,(z+96)*scale)
for t in world['trees']:
    x,z,h=t['x'],t['z'],t['h']
    ao.ellipse([P(x-1.65,z-1.65),P(x+1.65,z+1.65)],112)
    shadow.line([P(x,z),P(x+h*1.16,z+h*1.64)],103,int(t['r']*13))
    for j in range(52):
        f=(j+1)/53
        a=j*2.399
        L=h*(.23*(1-f)+.018)*r.uniform(.68,1.18)
        X,Z=x+1.16*h*(.21+.79*f),z+1.64*h*(.21+.79*f)
        u,v=L*math.sin(a),L*math.cos(a)-.35*L
        shadow.line([P(X,Z),P(X+u,Z+v)],119,3)
        for k in range(8):
            s=k/8
            X1,Z1=X+u*s,Z+v*s
            b=.37*(1-s)*(-1 if k%2 else 1)
            shadow.line([P(X1,Z1),P(X1+u*.27+v*b,Z1+v*.27-u*b)],r.randrange(102,155),4)
for t in world['cabins']+world['shelters']+[dict(zip(('x','z','w','d','h'),b)) for b in world['crates']+world['piles']]:
    if t.get('kind')=='pine': continue
    x,z=t['x'],t['z']
    w,d,h=t['w']/2,t['d']/2,t['h']
    a,b=1.16*h,1.64*h
    shadow.polygon([P(x-w,z-d),P(x+w,z-d),P(x+w+a,z-d+b),P(x+w+a,z+d+b),P(x-w+a,z+d+b),P(x-w,z+d)],102)
    ao.rectangle([P(x-w-.23,z-d-.23),P(x+w+.23,z+d+.23)],70)
for x,z,s,h in world['rocks']:
    ao.ellipse([P(x-s,z-s),P(x+s,z+s)],58)
    shadow.ellipse([P(x-s,z-s),P(x+s+h,z+s+h*1.36)],108)
Y,X=np.mgrid[:N,:N].astype('float32')/scale-96
distance=np.full_like(X,1e3)
for (x,z),(u,v) in world['paths']:
    a,b=u-x,v-z
    t=np.clip(((X-x)*a+(Y-z)*b)/(a*a+b*b),0,1)
    distance=np.minimum(distance,np.sqrt((X-x-a*t)**2+(Y-z-b*t)**2))
grit=noise(240,240,N,N)*.34+noise(800,800,N,N)*.11
path=np.clip((2.2-distance+grit)*.96,0,1)
sun=np.asarray(light.filter(ImageFilter.GaussianBlur(1.55)))/255
contact=np.asarray(soft.filter(ImageFilter.GaussianBlur(4.5)))/255
shade=(.52+.48*sun)*(.26+.74*contact)
tone=noise(41,41,N,N)*.06+grit*.118
color=(np.array([139,169,116])+(path[...,None]*np.array([92,40,75])))*(shade+tone)[...,None]
color+=(1-sun)[...,None]*[0,7,21]
save('canopy',color,88)
# Face-camera botanical cards for the understorey. Each leaf has opposing
# leaflets, a bending stalk, and lighter new growth at the crown.
for j in range(2):
    im=Image.new("RGBA",(512,384))
    g=ImageDraw.Draw(im)
    for i in range(34):
        dx=r.uniform(-235,235)
        dy=r.uniform(170,370)
        x0=256+r.uniform(-33,33)
        green=r.randint(58,139)
        for n in range(1,44):
            t=n/44
            x,y=x0+dx*t,383-dy*t+abs(dx)*t*t*.86
            L=(1-t)**.66*(.3+min(1,t*4))*r.uniform(14,29)
            if n>5:
                for s in (-1,1):
                    b=green*(.54+.56*t)*r.uniform(.83,1.13)
                    col=(int(b*(.78 if j else .65)),int(b),int(b*.43),255)
                    g.polygon([(x,y),(x+s*L*.5,y-7),(x+s*L+dx*.02,y-L*.43+s*dx*.04),(x+s*L*.37,y-1)],col)
            if n>1: g.line([(xx,yy),(x,y)],(85,104,51),2)
            xx,yy=x,y
    im.resize((256,192),Image.Resampling.LANCZOS).save(out/('fern%d.webp'%j),quality=84)
