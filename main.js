import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildCity} from './city.js';
import {createCharacter,energy} from './character.js';

const $=s=>document.querySelector(s),canvas=$('#scene');
const mobile=matchMedia('(max-width:700px),(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05030d);scene.fog=new THREE.FogExp2(0x0d0624,.022);
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
scene.environmentIntensity=.35;
const camera=new THREE.PerspectiveCamera(40,1,.1,200);

const key=new THREE.DirectionalLight(0xcfd4ff,2.2);key.position.set(3,6,4);key.castShadow=true;
key.shadow.mapSize.setScalar(mobile?1024:2048);key.shadow.bias=-.0005;
Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3});
const rimA=new THREE.PointLight(0x8b2cff,40),rimB=new THREE.PointLight(0x2b7bff,30);
rimA.position.set(-2.5,2.5,-2);rimB.position.set(2.5,1.5,-2);
scene.add(key,rimA,rimB,new THREE.HemisphereLight(0x4b3a8f,0x05030d,.6));

const updateCity=buildCity(scene,mobile),hero=createCharacter(scene);
const wave=new THREE.Mesh(new THREE.TorusGeometry(1,.02,8,96),new THREE.MeshBasicMaterial({color:0xb070ff,transparent:true,opacity:0}));
wave.rotation.x=Math.PI/2;wave.position.y=.05;scene.add(wave);

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),mobile?.6:.85,.5,.75));
composer.addPass(new OutputPass());
function resize(){
  renderer.setSize(innerWidth,innerHeight,false);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();

const orbit=new OrbitControls(camera,canvas);
Object.assign(orbit,{enabled:false,enableDamping:true,enablePan:false,minDistance:2,maxDistance:12,maxPolarAngle:1.55});
canvas.style.touchAction='';

// one shot per section: [camera position, look-at target]
const shots=[[[0,1.5,5.6],[0,1.15,0]],[[2.6,1,4.4],[-.9,1.2,0]],[[-.4,1.6,3.8],[-.8,1.2,0]],[[-2.8,2.6,4.6],[.9,1,0]],[[6,5,13],[-2,2.5,0]]]
  .map(s=>s.map(v=>new THREE.Vector3(...v)));
let zoom=1,spin=0,drag=null,close=false,mx=0,my=0;
const pos=shots[0][0].clone(),look=shots[0][1].clone(),a=new THREE.Vector3(),b=new THREE.Vector3();
canvas.addEventListener('pointerdown',e=>drag=e.clientX);
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
addEventListener('pointermove',e=>{
  mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;
  if(drag!==null&&!orbit.enabled){spin+=(e.clientX-drag)*.01;drag=e.clientX;}
});
const zoomBy=f=>{
  if(orbit.enabled)camera.position.sub(orbit.target).multiplyScalar(f).clampLength(2,12).add(orbit.target);
  else zoom=THREE.MathUtils.clamp(zoom*f,.6,1.6);
};
$('#zin').onclick=()=>zoomBy(.85);$('#zout').onclick=()=>zoomBy(1.18);
$('#explore').onclick=e=>{
  orbit.enabled=document.body.classList.toggle('exploring');orbit.target.copy(look);
  canvas.style.touchAction='';e.target.textContent=orbit.enabled?'Back to story':'Explore freely';
};
document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>{spin=+el.dataset.view;close=!!el.dataset.close;});
$('#pulse').onclick=()=>energy.uBoost.value=1;

function shot(dt){
  const s=THREE.MathUtils.clamp(scrollY/innerHeight,0,shots.length-1),i=Math.min(Math.floor(s),shots.length-2),t=THREE.MathUtils.smoothstep(s-i,0,1);
  a.lerpVectors(shots[i][0],shots[i+1][0],t);b.lerpVectors(shots[i][1],shots[i+1][1],t);
  if(mobile){b.x=0;b.y-=.45;a.multiplyScalar(1.25);}
  if(close&&Math.round(s)===2){a.set(mobile?0:-.3,2,1.8);b.set(mobile?0:-.35,1.9,0);}
  a.sub(b).multiplyScalar(zoom).add(b);a.x+=mx*.5;a.y-=my*.3;
  const k=1-Math.exp(-4*dt);pos.lerp(a,k);look.lerp(b,k);camera.position.copy(pos);camera.lookAt(look);
}
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime,u=energy.uBoost;
  energy.uTime.value=t;u.value=Math.max(0,u.value-dt*.6);
  wave.scale.setScalar(1+(1-u.value)*5);wave.material.opacity=u.value;
  updateCity(t);hero.update(dt);
  hero.root.rotation.y+=(spin-hero.root.rotation.y)*(1-Math.exp(-6*dt));
  orbit.enabled?orbit.update():shot(dt);
  composer.render();
});

async function loadHero(url){
  try{
    const names=await hero.load(url);
    $('#missing').hidden=true;
    $('#anims').replaceChildren(...names.map(n=>Object.assign(document.createElement('button'),{textContent:n,onclick:()=>hero.play(n)})));
  }catch(err){
    console.warn(err);$('#why').textContent='No character loaded. Add models/panther.glb, or pick a rigged model here.';$('#missing').hidden=false;
  }
  $('#loader').classList.add('done');
}
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);await loadHero(u);URL.revokeObjectURL(u);};
loadHero('models/panther.glb');
