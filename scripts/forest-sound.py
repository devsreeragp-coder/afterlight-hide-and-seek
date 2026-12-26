"""Original, deterministic Foley synthesis for Afterlight. No sampled recordings.
Rebuild with Python, NumPy, SciPy, and ffmpeg with libvorbis.
"""
from pathlib import Path
import subprocess as sp, numpy as np
from scipy.signal import butter,sosfilt,lfilter
from scipy.io import wavfile
import tempfile
SR=44100
OUT=Path(__file__).resolve().parents[1]/'public/audio'
OUT.mkdir(exist_ok=True,parents=True)
def t(d): return np.arange(round(d*SR))/SR
def filt(x,lo=None,hi=None):
    if lo and hi: b=butter(2,(lo,hi),'bandpass',fs=SR,output='sos')
    else: b=butter(2,lo or hi,'highpass' if lo else 'lowpass',fs=SR,output='sos')
    return sosfilt(b,x)
def dn(r,n,lo,hi):
    a=filt(r.normal(0,1,n),lo,hi); return a/(np.sqrt(np.mean(a*a))+1e-9)
def env(u,d,a=.003): return (1-np.exp(-u/a))*np.exp(-u/d)
def place(x,b,time):
    i=round(time*SR)
    if i<0: b=b[-i:];i=0
    n=min(x.shape[0]-i,b.shape[0])
    if n>0: x[i:i+n]+=b[:n]
def impulse(r,d=.19,kind='soil',strength=1,pitch=1):
    u=t(d)
    if kind=='soil':
        body=dn(r,len(u),40,620)*env(u,.024,.0025)*.34
        freq=93*pitch + 55*pitch*np.exp(-u/.018)
        body+=np.sin(2*np.pi*np.cumsum(freq)/SR)*env(u,.032,.002)*.44
        body+=dn(r,len(u),650,3300)*env(u,.019,.002)*.25
        return body*strength
    sig=np.zeros_like(u)
    frequencies=[84,158,267,433,686,975]
    for hz,v,tau in zip(frequencies,[.36,.40,.24,.34,.15,.08],[.056,.056,.067,.042,.034,.049]):
        sig+=np.sin(2*np.pi*hz*r.uniform(.967,1.035)*pitch*u+r.uniform(-.35,.35))*v*env(u,tau,.00085)
    sig+=dn(r,len(u),100,2600)*env(u,.007,.0006)*.43
    sig+=dn(r,len(u),460,4500)*env(u,.003,.00045)*.17
    return sig*strength
def crunch(r,d=.15,tau=.04,amount=.28,roll=0):
    u=t(d);q=.57*dn(r,len(u),950,4800)+.28*dn(r,len(u),2300,10200)+.15*dn(r,len(u),260,1450)
    mod=filt(r.normal(size=len(u)),hi=79);mod/=np.max(np.abs(mod))+1e-9
    sig=q*env(u,tau,.008 if not roll else .014)*(.52+np.maximum(.0,.36+mod))*.44
    for _ in range(15 if roll else 10):
        s=r.exponential(tau*.75);u2=t(.009+r.uniform(0,.011));tone=r.uniform(1900,6400)
        burst=dn(r,len(u2),tone*.45,min(tone*1.65,14500))*env(u2,r.uniform(.0007,.0032),.0003)
        place(sig,burst*r.uniform(.14,.55)*np.exp(-s/tau),s)
    return amount*sig
def foot(seed,wood=False,variant=0):
    r=np.random.default_rng(seed);x=np.zeros(round(SR*(.55 if wood else .53)))
    heel=.029+.008*variant
    if wood:
        place(x,impulse(r,.26,'wood',.92,1.05-.12*variant),heel)
        place(x,impulse(r,.22,'wood',.41+.07*variant,1.19-.16*variant),heel+.073+.016*variant)
        u=t(.21);rub=dn(r,len(u),380,2450)*np.sin(np.pi*np.arange(len(u))/len(u))**1.7
        place(x,rub*.02,heel+.068)
        # A leather sole settles against the timber under the second contact.
        u=t(.11);freq=240+38*np.sin(u*18+.6)+r.uniform(-9,9)
        sq=(np.sin(2*np.pi*np.cumsum(freq)/SR)+.16*np.sin(4*np.pi*np.cumsum(freq)/SR))*np.sin(np.pi*np.arange(len(u))/len(u))**3
        place(x,sq*(.039 if variant else .025),heel+.094)
    else:
        place(x,impulse(r,.18,'soil',1,.99-.09*variant),heel)
        place(x,crunch(r,.18,.031,.61),heel-.005)
        place(x,impulse(r,.18,'soil',.44+.06*variant,1.24),heel+.056+.019*variant)
        place(x,crunch(r,.21,.05,.68,1),heel+.055+.012*variant)
        place(x,crunch(r,.12,.022,.20),heel+.139+.015*variant)
    return x
def landing():
    r=np.random.default_rng(1728);x=np.zeros(round(SR*.70))
    for when,amp,n in [(.025,1,1.05),(.076,.76,.89),(.135,.23,1.15)]:
        place(x,impulse(r,.22,'soil',amp,n),when)
        place(x,crunch(r,.22,.039,.53*amp,1),when+.004)
    u=t(.22);cloth=dn(r,len(u),350,2800)*env(u,.055,.021)
    place(x,cloth*.065,.117);return x
def latch(r,material=1):
    u=t(.09);sig=dn(r,len(u),95,3200)*env(u,.004,.0005)*.56
    for hz,a,dec in [(315,.22,.024),(720,.25,.011),(1470,.22,.009),(2450,.16,.006),(4350,.09,.003)]:
        sig+=a*np.sin(2*np.pi*hz*material*u)*env(u,dec,.0004)
    return sig
def hinge(r,d,closing=False):
    u=t(d);z=u/d
    slow=filt(r.normal(0,1,len(u)),hi=24);slow/=np.std(slow)+1e-9
    freq=(165+48*np.sin(np.pi*z)+90*z+14*np.sin(2*np.pi*(1.28*z+.09))) if not closing else (279-116*z+37*np.sin(np.pi*z)+12*np.sin(2*np.pi*z))
    freq+=3.0*slow+3.4*np.sin(2*np.pi*(7*u+3*u*u));phase=2*np.pi*np.cumsum(freq)/SR
    # A train of nonuniform stick/slip cycles drives two hinge resonances.
    harmonic=.55*np.sin(phase)+.36*np.sin(2*phase+.27)+.23*np.sin(3*phase+.16)+.13*np.sin(5*phase+.44)+.08*np.sin(7*phase-.15)
    dips=np.clip(.58+.40*np.sin(2*np.pi*(1.15+z*1.2)*z+.48)+.13*slow,0,1)
    envg=np.sin(np.pi*z)**1.5*dips
    rasp=dn(r,len(u),450,3050)*.16*(.6+.4*np.sin(phase*.5))
    grain=dn(r,len(u),100,660)*.11
    return (harmonic*.64+rasp+grain)*envg
def door(closing=False):
    r=np.random.default_rng(412 if closing else 310);x=np.zeros(round(SR*(1.20 if closing else 1.42)))
    if closing:
        place(x,hinge(r,.68,True)*.26,.036)
        place(x,impulse(r,.31,'wood',1, .86),.72)
        place(x,latch(r,1.04)*.68,.741)
        place(x,impulse(r,.20,'wood',.24,1.06),.768)
        place(x,latch(r,.80)*.22,.811)
    else:
        place(x,latch(r,.87)*.64,.028);place(x,latch(r,1.13)*.49,.081)
        place(x,impulse(r,.22,'wood',.36,1.11),.111)
        place(x,hinge(r,.84,False)*.35,.19)
        place(x,impulse(r,.24,'wood',.32,.94),1.03)
    return x
def cyclic_field(r,n,knots):
    points=r.normal(size=knots);z=np.arange(n)*knots/n;i=z.astype(np.int32);f=z-i;w=f*f*(3-2*f)
    return points[i]*(1-w)+points[(i+1)%knots]*w
def bandloop(r,n,lo,hi):
    # Filtering a repeated tail primes the filter so both end points lie on the same cycle.
    u=r.normal(0,1,n);pre=min(n,SR);a=filt(np.concatenate((u[-pre:],u)),lo,hi)[pre:]
    return a/(np.std(a)+1e-9)
def at_wrap(x,sig,at,pan):
    i=round(at*SR)%len(x);n=len(sig);w=np.array([np.sqrt((1-pan)*.5),np.sqrt((1+pan)*.5)]);b=sig[:,None]*w
    keep=min(n,len(x)-i);x[i:i+keep]+=b[:keep]
    if keep<n:x[:n-keep]+=b[keep:]
def birdsong(r,pitch,shape,d):
    u=t(d);z=u/d;f=pitch*(1+shape*(.5-np.cos(np.pi*z)*.5)+.078*np.sin(2*np.pi*z+.34)+.012*np.sin(2*np.pi*u*25+1.2*z))
    phase=2*np.pi*np.cumsum(f)/SR
    # Soft onset and tail, a little breath, and a shorter overtone.
    a=(np.sin(np.pi*np.clip(z,0,1))**1.6)*(1-.23*z)
    sig=np.sin(phase)+.20*np.sin(2*phase+.16)*np.exp(-z*1.8)+.040*dn(r,len(u),1800,6300)
    return sig*a
def ambience(night=False):
    seconds=30 if night else 28;n=SR*seconds;r=np.random.default_rng(8033 if night else 137);x=np.zeros((n,2));u=np.arange(n)/SR
    common=bandloop(r,n,42 if night else 55,440 if night else 630);common2=bandloop(r,n,140,1560)
    for ch in (0,1):
        gust=np.clip(.69+cyclic_field(r,n,7)*.12+cyclic_field(r,n,16)*.053,.29,1.2)
        rust=np.clip(.53+cyclic_field(r,n,12)*.13+cyclic_field(r,n,34)*.057,.2,1.16)**1.8
        x[:,ch]=(.071*common+.035*bandloop(r,n,48,520)+.024*common2)*gust
        x[:,ch]+=(.074*bandloop(r,n,470 if night else 600,3600 if night else 5200)+.014*bandloop(r,n,1650,7600))*rust
    if not night:
        for j in range(5):
            base=[1710,2400,3040,1980,2630][j];pan=[-.64,.45,-.26,.7,-.49][j]
            start=[1.8,7.4,13.1,18.8,24.6][j];dist=[.55,.32,.19,.45,.28][j]
            for k in range([4,3,5,3,3][j]):
                d=r.uniform(.07,.21);b=birdsong(r,base*(1+.08*np.sin(k*1.71)),r.choice([-.28,.20,.38]),d)*dist
                at_wrap(x,b,start,pan);at_wrap(x,b*.075,start+.063,-pan*.5);start+=d+r.uniform(.07,.32)
        # Brief soft leaf flurries swell independently, never a hard cut.
        for start,pan in [(3.6,-.6),(11.4,.48),(20.9,-.22)]:
            d=r.uniform(.77,1.57);tt=t(d);sig=dn(r,len(tt),520,4100)*np.sin(np.pi*tt/d)**2*.049;at_wrap(x,sig,start,pan)
    else:
        for j,(freq,period,pan,level) in enumerate([(3430,.86,-.6,.125),(3790,.74,.48,.086),(3030,1.18,.07,.070)]):
            cur=[.16,.53,.8][j]
            while cur<seconds:
                amp=level*(.63+.37*np.sin(cur*.85+j)**2)*r.uniform(.52,1.05)
                for k in range(r.integers(3,6)):
                    d=r.uniform(.018,.029);v=t(d);a=np.sin(np.pi*v/d)**1.6;phase=2*np.pi*(freq*r.uniform(.989,1.009)*v+16*(v*v)/d);sig=np.sin(phase)*a
                    at_wrap(x,sig*amp,cur+k*.039,pan)
                cur+=period*r.uniform(.86,1.16)
        for at,p,level in [(6.9,-.36,.27),(22.1,.33,.19)]:
            for off,f0,d in [(0,449,.31),(.54,370,.52)]:
                v=t(d);z=v/d;phase=2*np.pi*np.cumsum(f0*(1-.096*z+.036*np.sin(z*3.14)))/SR
                a=np.sin(np.pi*z)**2;sig=(np.sin(phase)+.16*np.sin(2*phase)+.037*dn(r,len(v),230,980))*a*level;at_wrap(x,sig,at+off,p)
    # Preserve width without a hard-panned nearfield sound.
    M=x.mean(axis=1);x=.8*x+.2*M[:,None]
    return x
def write(name,x,target,loop=False):
    x=np.asarray(x,float);x-=x.mean(axis=0)
    if not loop:
        m=min(280,len(x)//12);x[:m]*=np.linspace(0,1,m);x[-m:]*=np.linspace(1,0,m);x[-1]=0
    x*=10**(target/20)/(np.max(np.abs(x))+1e-12)
    with tempfile.TemporaryDirectory() as tmp:
        f=Path(tmp)/'src.wav';wavfile.write(f,SR,np.array(np.clip(x,-1,1)*32767,dtype='<i2'))
        sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(f),'-c:a','libvorbis','-q:a','4.3' if loop else '4','-map_metadata','-1','-metadata','title='+name,str(OUT/(name+'.ogg'))],check=True)
if __name__=='__main__':
 for name,x,peak,loop in [('soil1',foot(627),-9,0),('soil2',foot(328,variant=1),-9.3,0),('wood1',foot(90,True),-8.9,0),('wood2',foot(971,True,1),-9.2,0),('land',landing(),-7.9,0),('door-open',door(),-10,0),('door-close',door(True),-8.8,0),('day',ambience(),-12.4,1),('night',ambience(True),-14.1,1)]:
    write(name,x,peak,loop);print(name, flush=True)
