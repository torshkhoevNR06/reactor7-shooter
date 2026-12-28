import * as THREE from 'three';

export const SIZE = 44;
export const solids = [];
export const shotSurfaces = [];
const metal = new THREE.MeshStandardMaterial({color:0x263b48,roughness:.8,metalness:.45});
const trim = new THREE.MeshStandardMaterial({color:0x3a5866,roughness:.5,metalness:.6});
const cyan = new THREE.MeshStandardMaterial({color:0x2ddce8,emissive:0x087789,emissiveIntensity:1.3,roughness:.3});
const amber = new THREE.MeshStandardMaterial({color:0xfca456,emissive:0x7b3710,emissiveIntensity:.9});

function box(scene,x,y,z,w,h,d,material,solid=true){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; scene.add(mesh);
  if(solid){solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,height:y+h/2,mesh});shotSurfaces.push(mesh)}
  return mesh;
}
export function createArena(scene){
  scene.background=new THREE.Color(0x09141e);
  scene.fog=new THREE.Fog(0x09141e,30,70);
  const floor=box(scene,0,-.18,0,SIZE,.35,SIZE,metal,false);floor.receiveShadow=true;
  shotSurfaces.push(floor);
  for(let p=-20;p<=20;p+=4){box(scene,p,.03,0,.04,.06,42,trim,false);box(scene,0,.03,p,42,.06,.04,trim,false)}
  box(scene,0,2.5,-22,44,5,1,metal);box(scene,0,2.5,22,44,5,1,metal);
  box(scene,-22,2.5,0,1,5,44,metal);box(scene,22,2.5,0,1,5,44,metal);
  for(let p=-18;p<=18;p+=6){box(scene,p,2.4,-21.43,2,.12,.12,cyan,false);box(scene,p,2.4,21.43,2,.12,.12,cyan,false)}
  // Reactor hub and low cargo covers form a distinct, climbable arena.
  box(scene,0,.9,0,5.5,1.8,5.5,trim);
  box(scene,0,1.92,0,5.7,.16,5.7,cyan,false);
  const crates=[[-12,-11,3,2,3],[-7,-4,3,1.25,4],[-13,6,5,1.2,2],[-7,13,2.5,2,3],[11,-11,4,1.35,3],[8,-3,2.5,1.3,4],[13,8,4,1.4,2.5],[5,12,3,2,3],[-15,-2,2.5,1,2.5],[16,-1,2.5,1,2.5]];
  for(const [x,z,w,h,d] of crates){box(scene,x,h/2,z,w,h,d,metal);box(scene,x,h-.09,z,w+.04,.12,d+.04,amber,false)}
  for(const [x,z] of [[-18,-18],[18,-18],[-18,18],[18,18]]){
    box(scene,x,1.6,z,1.3,3.2,1.3,trim);box(scene,x,3.1,z,1.6,.15,1.6,cyan,false);
  }
  scene.add(new THREE.HemisphereLight(0x75bddb,0x17212b,1.4));
  const sun=new THREE.DirectionalLight(0xffd3a5,2.3);sun.position.set(-10,22,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-27;sun.shadow.camera.right=27;sun.shadow.camera.top=27;sun.shadow.camera.bottom=-27;sun.shadow.normalBias=.02;scene.add(sun);
  for(const [x,z] of [[-18,-18],[18,18]]){const light=new THREE.PointLight(0x16cbe3,35,11);light.position.set(x,3,z);scene.add(light)}
}
export function overlap(x,z,r,feet=0){return solids.find(s=>feet<s.height-.03 && x+r>s.minX && x-r<s.maxX && z+r>s.minZ && z-r<s.maxZ)}
export function groundHeight(x,z,r=.35){let h=0;for(const s of solids){if(s.height>h && x+r>s.minX && x-r<s.maxX && z+r>s.minZ && z-r<s.maxZ)h=s.height}return h}
export function clearSight(a,b){const dir=new THREE.Vector3().subVectors(b,a),length=dir.length();const ray=new THREE.Raycaster(a,dir.normalize(),0,length);return ray.intersectObjects(shotSurfaces,false).length===0}
export function route(from,to){
  const cell=2,side=21,toCell=p=>Math.max(0,Math.min(side-1,Math.floor((p+21)/cell)));
  const start=[toCell(from.x),toCell(from.z)],goal=[toCell(to.x),toCell(to.z)];
  const key=(x,z)=>x+z*side,queue=[start],seen=new Set([key(...start)]),prev=new Map();let end=null;
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i];if(x===goal[0]&&z===goal[1]){end=[x,z];break}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,k=key(nx,nz);if(nx<0||nz<0||nx>=side||nz>=side||seen.has(k)||overlap(nx*cell-20,nz*cell-20,.8,0))continue;seen.add(k);prev.set(k,[x,z]);queue.push([nx,nz])}
  }
  if(!end)return null;let cur=end,next=end;while(prev.has(key(...cur))){next=cur;cur=prev.get(key(...cur));if(cur[0]===start[0]&&cur[1]===start[1])break}
  return new THREE.Vector3(next[0]*cell-20,0,next[1]*cell-20);
}
