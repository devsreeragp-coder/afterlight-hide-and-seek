from PIL import Image,ImageDraw
import numpy as np,random,math
from pathlib import Path
out=Path('public/surfaces'); out.mkdir(exist_ok=True);n=384;g=np.random.default_rng(410);r=random.Random(414)
def noise(w,h):
 return np.asarray(Image.fromarray((g.random((h,w))*255).astype('uint8')).resize((n,n),Image.Resampling.BICUBIC)).astype('float32')/255-.5
def surface(name,base,scale,values):
 im=Image.fromarray(np.clip(np.array(base)[None,None,:]+values[:,:,None]*np.array(scale)[None,None,:],0,255).astype('uint8'));d=ImageDraw.Draw(im,'RGBA')
 for i in range(1900):
  x,y=r.randrange(n),r.randrange(n);l=r.randrange(2,29);v=r.randrange(35,135);a=r.random()*6.28 if name=='soil' else 0 if name=='wood' else math.pi/2
  if name!='stone':d.line((x,y,x+l*math.cos(a)+r.random()*2,y+l*math.sin(a)+r.random()*2),(v,int(v*.9),int(v*.74),r.randrange(20,75)))
 im.save(out/(name+'.webp'),quality=85)
Y,X=np.mgrid[0:n,0:n]
surface('wood',(127,107,82),(96,86,68),noise(5,150)*.8+noise(16,120)*.4+noise(n,n)*.35+np.sin(Y*.5+noise(3,7)*8)*.18)
surface('bark',(103,95,76),(83,79,63),noise(40,4)*.85+noise(120,11)*.7+noise(120,41)*.45+noise(n,n)*.45)
surface('soil',(119,113,90),(75,75,59),noise(4,4)*.48+noise(16,16)*.65+noise(54,54)*.5+noise(220,220)*.7+noise(n,n)*.72)
surface('stone',(120,130,124),(96,96,86),noise(7,7)*.5+noise(22,22)*.6+noise(69,69)*.55+noise(n,n)*.85)
def branch():
 im=Image.new('RGBA',(196,256));d=ImageDraw.Draw(im)
 def tw(x,y,X,Y,dep,br):
  c=(int(br*.78),int(br*1.26),int(br*.97),255);d.line((x,y,X,Y),fill=c,width=[1,2,3][dep])
  if dep==0:return
  steps=29 if dep==2 else 12
  for j in range(1,steps+1):
   t=j/(steps+1);xx=x+(X-x)*t;yy=y+(Y-y)*t
   for s in (-1,1):
    L=((75*(1-t)**.68+4) if dep==2 else (11*(1-t)+3))*(.76+r.random()*.40)
    u=s*L if dep==2 else .1*(X-x)+s*L*.76
    v=(16+L*.29) if dep==2 else 4+L*.58
    tw(xx,yy,xx+u,yy+v,dep-1,br+r.random()*14-4)
 tw(98,3,98,230,2,61);im.save(out/'bough.webp',lossless=True)
branch()
for seed in range(3):
 r.seed(seed+324);im=Image.new('RGBA',(300,600));d=ImageDraw.Draw(im);d.polygon([(144,599),(151,20),(155,599)],fill=(74,69,55,255))
 for j in range(58):
  f=j/58;y=20+f*494;radius=(7+f*124)*(1-max(0,(f-.8)*.8))
  for side in (-1,1):
   L=radius*(.68+r.random()*.38);ey=y+9+L*.22;d.line((150,y,150+side*L,ey),fill=(61,66,48,255),width=3)
   for k in range(58):
    t=k/59;xx=150+side*L*t;yy=y+(ey-y)*t+math.sin(t*math.pi)*8;l=(6+r.random()*19)*(1-t*.57);br=38+r.random()*32;d.line((xx,yy,xx+side*l*.79,yy+l*.90),fill=(int(br*.85),int(br*1.27),int(br*1.04),255),width=r.randrange(1,4))
 im.save(out/f'fir{seed}.webp',lossless=True)
