import * as THREE from 'three';
import {shotSurfaces} from './arena.js';

const markMaterial=new THREE.MeshBasicMaterial({color:0xffad52,depthWrite:false});
export class Weapon{
  constructor(scene,camera,onHit){this.scene=scene;this.camera=camera;this.onHit=onHit;this.ray=new THREE.Raycaster();this.marks=[];this.model=this.createModel();this.reset()}
  createModel(){
    const dark=new THREE.MeshBasicMaterial({color:0x334e5e});
    const steel=new THREE.MeshBasicMaterial({color:0x7896a4});
    const glow=new THREE.MeshBasicMaterial({color:0x3be9f6});
    const group=new THREE.Group();group.position.set(.34,-.31,-.62);this.camera.add(group);
    const box=(x,y,z,w,h,d,material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);group.add(mesh);return mesh};
    box(0,0,-.1,.25,.22,.48,dark);box(0,-.04,-.39,.29,.17,.35,steel);
    box(.01,-.18,.04,.13,.28,.13,dark);box(0,-.04,.22,.24,.14,.28,steel);
    box(.145,.065,-.18,.025,.045,.36,glow);box(0,.16,-.26,.08,.08,.13,dark);
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.055,.07,.53,10),dark);barrel.rotation.x=-Math.PI/2;barrel.position.set(0,.01,-.62);group.add(barrel);
    this.muzzle=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({color:0xffb34c,transparent:true,opacity:.9,depthWrite:false}));
    this.muzzle.position.set(0,.01,-.9);this.muzzle.visible=false;group.add(this.muzzle);
    return group;
  }
  reset(){this.ammo=30;this.reloadLeft=0;this.cooldown=0;this.flashLeft=0;this.recoil=0;this.muzzle.visible=false;for(const m of this.marks||[]){this.scene.remove(m);m.geometry.dispose()}this.marks=[]}
  reload(){if(this.ammo===30||this.reloadLeft>0)return false;this.reloadLeft=1.5;return true}
  update(dt){this.cooldown=Math.max(0,this.cooldown-dt);this.flashLeft=Math.max(0,this.flashLeft-dt);this.muzzle.visible=this.flashLeft>0;this.recoil=Math.max(0,this.recoil-dt*7);if(this.reloadLeft>0){this.reloadLeft=Math.max(0,this.reloadLeft-dt);if(this.reloadLeft===0)this.ammo=30}this.model.position.set(.34,-.31-(this.reloadLeft>0?.13:0),-.62+this.recoil*.12);this.model.rotation.x=-this.recoil*.12}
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
