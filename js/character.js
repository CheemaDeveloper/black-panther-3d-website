import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export const energy={uTime:{value:0},uBoost:{value:0}};

// Adds moving purple circuit lines on top of the model's own PBR textures
function suit(mesh){
  mesh.geometry.computeBoundingBox();
  const b=mesh.geometry.boundingBox,uMin={value:b.min.clone()},uSize={value:b.getSize(new THREE.Vector3())};
  const mat=mesh.material=mesh.material.clone();
  if(/eye/i.test(mat.name+mesh.name)){mat.emissive.set(0xc9a2ff);mat.emissiveIntensity=6;return;}
  mat.metalness=.85;mat.roughness=.35;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,energy,{uMin,uSize});
    s.vertexShader='uniform vec3 uMin,uSize;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(position-uMin)/max(uSize,vec3(1e-4));');
    s.fragmentShader='uniform float uTime,uBoost;varying vec3 vP;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 q=vP*14.;
      float d=abs(fract(q.y+abs(fract(q.x)-.5)+abs(fract(q.z)-.5))-.5);
      float line=1.-smoothstep(.015,.04,d);
      float flow=.25+pow(.5+.5*sin(vP.y*18.-uTime*2.5),6.);
      totalEmissiveRadiance+=vec3(.45,.08,1.)*line*flow*(1.+uBoost*5.);`);
  };
}

export function createCharacter(scene){
  const root=new THREE.Group();scene.add(root);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/'));
  let mixer,current,actions={};
  function play(name){
    const next=actions[name];if(!next||next===current)return;
    next.reset().fadeIn(.4).play();current?.fadeOut(.4);current=next;
  }
  async function load(url){
    const gltf=await loader.loadAsync(url),model=gltf.scene;
    model.updateMatrixWorld(true);
    let box=new THREE.Box3().setFromObject(model,true);
    model.scale.multiplyScalar(2.2/box.getSize(new THREE.Vector3()).y);
    model.updateMatrixWorld(true);box.setFromObject(model,true);
    const c=box.getCenter(new THREE.Vector3());model.position.set(-c.x,-box.min.y,-c.z);
    model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;if(!Array.isArray(o.material)&&o.material.isMeshStandardMaterial)suit(o);}});
    root.clear();root.add(model);current=null;actions={};
    mixer=new THREE.AnimationMixer(model);
    for(const [name,re] of [['Idle',/idle/i],['Walk',/walk/i],['Run',/run/i],['Pose',/pose|action/i]]){
      const clip=gltf.animations.find(a=>re.test(a.name));if(clip)actions[name]=mixer.clipAction(clip);
    }
    play('Idle');
    return Object.keys(actions);
  }
  return {root,load,play,update:dt=>mixer?.update(dt)};
}
