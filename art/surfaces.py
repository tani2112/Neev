"""Original seamless oak and stone PBR materials for the Neev model."""
from PIL import Image
from scipy.ndimage import map_coordinates
import numpy as np
from pathlib import Path
out=Path('public/operations')
rng=np.random.default_rng(108)
n=1024
y,x=np.indices((n,n))/n
def noise(u,v,X=x,Y=y):
    return map_coordinates(rng.normal(size=(v,u)),[Y*v,X*u],mode='grid-wrap')
def pack(name,base,tones,height,rough):
    def save(key,data):
        Image.fromarray(np.clip(data,0,255).astype(np.uint8)).save(out/(name+'-'+key+'.jpg'),quality=91)
    save("color",np.array(base)+tones[:,:,None]*[1,.91,.77])
    v,u=np.gradient(height)
    norm=np.stack([-u,-v,np.ones_like(u)],axis=2)
    save("normal",(1+norm/np.linalg.norm(norm,axis=2,keepdims=True))*127.5)
    save("roughness",rough)
Y=y+noise(2,4)*.009+noise(7,13)*.0015
ring=np.sin(Y*155*2*np.pi+noise(3,19)*4)
grain=noise(10,535,x,Y)*5+noise(3,85,x,Y)*5+noise(60,480)*4-10*(ring*.5+.5)**7
pack('oak',[182,135,83],grain+noise(3,12,x,Y)*10+noise(7,34,x,Y)*5,grain*.018,149+grain*2)
grain=noise(520,520)*4+noise(210,210)*3+noise(830,830)*4
pack('limestone',[197,185,165],grain+noise(6,6)*6+noise(15,15)*4+noise(60,60)*2,grain*.025,191+grain*1.5)
