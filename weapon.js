import * as THREE from 'three';
import {shotSurfaces} from './arena.js';

const markMaterial=new THREE.MeshBasicMaterial({color:0xffad52,depthWrite:false});
export class Weapon{
  constructor(scene,camera,onHit){this.scene=scene;this.camera=camera;this.onHit=onHit;this.ray=new THREE.Raycaster();this.marks=[];this.model=this.createModel();this.reset()}
  createModel(){
    const dark=new THREE.MeshBasicMaterial({color:0x233b51});
    const steel=new THREE.MeshBasicMaterial({color:0x7b9dab});
    const edge=new THREE.MeshBasicMaterial({color:0x415f71});
    const glow=new THREE.MeshBasicMaterial({color:0x3be9f6});
    const group=new THREE.Group();group.position.set(.4,-.39,-.72);group.scale.setScalar(.86);this.camera.add(group);
    const box=(x,y,z,w,h,d,material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);group.add(mesh);return mesh};
    box(0,0,-.12,.29,.24,.46,dark);box(0,-.03,-.42,.34,.18,.35,steel);
    box(.02,-.2,.05,.15,.3,.14,dark);const stock=box(0,-.05,.28,.25,.15,.34,edge);stock.rotation.x=.15;
    box(.16,.075,-.18,.026,.055,.33,glow);box(-.16,.075,-.18,.026,.055,.33,glow);
    box(0,.16,-.17,.1,.06,.38,edge);box(0,.24,-.28,.12,.1,.04,dark);box(0,.24,-.33,.055,.06,.025,glow);
    for(const z of [-.33,-.42,-.51]){box(.176,.01,z,.025,.09,.035,dark);box(-.176,.01,z,.025,.09,.035,dark)}
    const cell=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.22,12),glow);cell.rotation.z=Math.PI/2;cell.position.set(.02,-.12,-.12);group.add(cell);
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.055,.07,.58,12),dark);barrel.rotation.x=-Math.PI/2;barrel.position.set(0,.01,-.76);group.add(barrel);
    box(0,.01,-1.03,.16,.13,.11,edge);
    this.muzzle=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({color:0xffb34c,transparent:true,opacity:.9,depthWrite:false}));
    this.muzzle.position.set(0,.01,-1.13);this.muzzle.visible=false;group.add(this.muzzle);
    return group;
  }
  reset(){this.ammo=30;this.reloadLeft=0;this.cooldown=0;this.flashLeft=0;this.recoil=0;this.muzzle.visible=false;for(const m of this.marks||[]){this.scene.remove(m);m.geometry.dispose()}this.marks=[]}
  reload(){if(this.ammo===30||this.reloadLeft>0)return false;this.reloadLeft=1.5;return true}
  update(dt){this.cooldown=Math.max(0,this.cooldown-dt);this.flashLeft=Math.max(0,this.flashLeft-dt);this.muzzle.visible=this.flashLeft>0;this.recoil=Math.max(0,this.recoil-dt*7);if(this.reloadLeft>0){this.reloadLeft=Math.max(0,this.reloadLeft-dt);if(this.reloadLeft===0)this.ammo=30}this.model.position.set(.4,-.39-(this.reloadLeft>0?.13:0),-.72+this.recoil*.12);this.model.rotation.x=-this.recoil*.12}
  fire(robots){
    if(this.cooldown>0||this.reloadLeft>0||this.ammo<=0)return false;
    this.ammo--;this.cooldown=.125;this.flashLeft=.07;this.recoil=1;this.muzzle.visible=true;
    this.ray.setFromCamera(new THREE.Vector2(0,0),this.camera);this.ray.far=70;
    const candidates=[...shotSurfaces,...robots.flatMap(r=>r.parts)];
    const hit=this.ray.intersectObjects(candidates,false)[0];
    if(hit){const robot=hit.object.userData.robot;if(robot){this.onHit(robot)}else{
      const mark=new THREE.Mesh(new THREE.SphereGeometry(.065,6,6),markMaterial);mark.position.copy(hit.point).addScaledVector(hit.face.normal,.022);this.scene.add(mark);this.marks.push(mark);
      if(this.marks.length>50){const old=this.marks.shift();this.scene.remove(old);old.geometry.dispose()}
    }}
    return true;
  }
}
