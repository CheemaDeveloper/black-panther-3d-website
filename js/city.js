import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

const glow=(c,i=2)=>new THREE.MeshStandardMaterial({color:0x000000,emissive:c,emissiveIntensity:i});

function windowsTexture(){
  const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,64,256);
  for(let y=4;y<256;y+=8)for(let x=4;x<64;x+=8)if(Math.random()<.3){g.fillStyle=Math.random()<.6?'#9d4dff':'#3da9ff';g.fillRect(x,y,3,4);}
  for(let y=30;y<256;y+=64){g.strokeStyle='#b47cff';g.beginPath();for(let x=0;x<=64;x+=8)g.lineTo(x,y+(x/8%2)*7);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function buildCity(scene,mobile){
  const tower=new THREE.MeshStandardMaterial({color:0x0b0820,metalness:.7,roughness:.35,emissive:0xffffff,emissiveMap:windowsTexture(),emissiveIntensity:1.3});
  const geo=new THREE.CylinderGeometry(.7,1,1,8);
  const count=mobile?45:100,tiers=3,mesh=new THREE.InstancedMesh(geo,tower,count*tiers),m=new THREE.Object3D();
  let n=0;
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2*7.13,r=22+Math.random()*40;let y=-.2,w=1+Math.random()*2,h=3+Math.random()*9;
    for(let k=0;k<tiers;k++){m.position.set(Math.cos(a)*r,y+h/2,Math.sin(a)*r);m.scale.set(w,h,w);m.updateMatrix();mesh.setMatrixAt(n++,m.matrix);y+=h;w*=.68;h*=.6;}
  }
  scene.add(mesh);

  const platform=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.6,.3,64),new THREE.MeshStandardMaterial({color:0x100b22,metalness:.9,roughness:.25}));
  platform.position.y=-.15;platform.receiveShadow=true;scene.add(platform);
  for(const [r,y,c] of [[1.25,.008,0x8b2cff],[1.95,.008,0x2b7bff],[2.45,-.12,0x8b2cff]]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.014,8,128),glow(c,3));ring.rotation.x=Math.PI/2;ring.position.y=y;scene.add(ring);
  }
  const floorGeo=new THREE.CircleGeometry(70,64);
  const floor=mobile?new THREE.Mesh(floorGeo,new THREE.MeshStandardMaterial({color:0x07051a,metalness:.9,roughness:.3}))
    :new Reflector(floorGeo,{color:0x333355,textureWidth:1024,textureHeight:1024});
  floor.rotation.x=-Math.PI/2;floor.position.y=-.31;scene.add(floor);

  const crystals=[];
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2+.39,c=new THREE.Mesh(new THREE.OctahedronGeometry(.3),glow(0x8b5cff));
    c.position.set(Math.cos(a)*6,1.6,Math.sin(a)*6);c.scale.y=2.4;scene.add(c);crystals.push(c);
  }
  const num=mobile?600:2000,p=new Float32Array(num*3);
  for(let i=0;i<p.length;i+=3){p[i]=(Math.random()-.5)*50;p[i+1]=Math.random()*18;p[i+2]=(Math.random()-.5)*50;}
  const dust=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(p,3)),
    new THREE.PointsMaterial({color:0xa978ff,size:.05,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));
  scene.add(dust);
  return t=>{crystals.forEach((c,i)=>{c.rotation.y=t+i;c.position.y=1.6+Math.sin(t*1.3+i)*.2;});dust.rotation.y=t*.015;dust.position.y=Math.sin(t*.2)*.4;};
}
