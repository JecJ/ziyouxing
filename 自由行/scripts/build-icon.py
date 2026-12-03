from PIL import Image, ImageDraw
import math
from pathlib import Path
root=Path(__file__).resolve().parent.parent/'assets'
scale=4
points=[]
for i in range(401):
    t=i/400*math.pi*2
    x=128+82*math.cos(t)/(1+math.sin(t)**2)
    y=158+64*math.sin(t)*math.cos(t)/(1+math.sin(t)**2)
    points.append((x*scale,y*scale))
for name,color in [('icon','#1261f5'),('tray-off','#1261f5'),('tray-connected','#16a66a'),('tray-tun','#9955e8')]:
    im=Image.new('RGBA',(256*scale,256*scale))
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,256*scale,256*scale),radius=68*scale,fill=color)
    d.line(points,fill='white',width=15*scale,joint='curve')
    d.polygon([(x*scale,y*scale) for x,y in [(60,55),(88,78),(115,92),(136,88),(149,76),(164,79),(183,75),(161,92),(150,110),(131,119),(108,114),(86,99),(72,78)]],fill='white')
    im=im.resize((256,256),Image.Resampling.LANCZOS)
    im.save(root/(name+'.png'))
    im.save(root/(name+'.ico'),sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
print(root/'icon.ico')
