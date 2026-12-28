import * as THREE from 'three';
import {overlap,clearSight,route} from './arena.js';

const bodyGeo=new THREE.BoxGeometry(.9,1.25,.65),headGeo=new THREE.BoxGeometry(.7,.48,.6),eyeGeo=new THREE.BoxGeometry(.42,.12,.06),legGeo=new THREE.BoxGeometry(.19,.65,.22);
const armGeo=new THREE.BoxGeometry(.2,.45,.23),robotGunGeo=new THREE.BoxGeometry(.26,.19,.55),robotBarrelGeo=new THREE.CylinderGeometry(.055,.065,.46,8),gunStripeGeo=new THREE.BoxGeometry(.025,.05,.25),muzzleGeo=new THREE.SphereGeometry(.12,8,6);
const eyeMat=new THREE.MeshBasicMaterial({color:0x55e9fa});
const gunMat=new THREE.MeshStandardMaterial({color:0x526c79,emissive:0x182e39,metalness:.55,roughness:.38});
const gunStripeMat=new THREE.MeshBasicMaterial({color:0xffad4e});
const beamMat=new THREE.LineBasicMaterial({color:0xffb454,transparent:true,opacity:.9});
const muzzleMat=new THREE.MeshBasicMaterial({color:0xffae43});
export class Robot{
  constructor(scene,x,z){
    this.scene=scene;this.group=new THREE.Group();this.group.position.set(x,0,z);scene.add(this.group);
    this.material=new THREE.MeshStandardMaterial({color:0xd5794c,metalness:.55,roughness:.42,emissive:0x000000});
    this.parts=[];this.health=3;this.alive=true;this.fireCooldown=1.1+Math.random();this.telegraph=0;this.hitFlash=0;this.shotFlash=0;this.beam=null;this.routeTimer=0;this.waypoint=null;
    this.part(bodyGeo,0,1.15,0,this.material);this.part(headGeo,0,1.98,0,this.material);
    this.part(eyeGeo,0,2.02,-.34,eyeMat);
    for(const xLeg of [-.25,.25])this.part(legGeo,xLeg,.38,0,this.material);
    for(const side of [-1,1])this.part(armGeo,side*.58,1.27,-.1,this.material);
    this.gun=this.part(robotGunGeo,.61,1.18,-.54,gunMat);
    this.part(gunStripeGeo,.755,1.21,-.53,gunStripeMat);
    const barrel=this.part(robotBarrelGeo,.61,1.18,-.98,gunMat);barrel.rotation.x=-Math.PI/2;
    this.muzzle=new THREE.Mesh(muzzleGeo,muzzleMat);
    this.muzzle.position.set(.61,1.18,-1.22);this.muzzle.visible=false;this.group.add(this.muzzle);
  }
  part(geo,x,y,z,mat){const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.userData.robot=this;this.group.add(mesh);this.parts.push(mesh);return mesh}
  hit(){if(!this.alive)return false;this.health--;this.hitFlash=.16;if(this.health<=0){this.alive=false;this.dispose();return true}return false}
  dispose(){this.scene.remove(this.group);this.material.dispose();this.clearBeam()}
  clearBeam(){if(this.beam){this.scene.remove(this.beam);this.beam.geometry.dispose();this.beam=null}}
  fireBeam(player){this.clearBeam();const start=this.muzzle.getWorldPosition(new THREE.Vector3()),end=player.camera.position.clone();this.beam=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,end]),beamMat);this.scene.add(this.beam);this.shotFlash=.14}
  update(dt,player,onFire){
    if(!this.alive)return;
    this.hitFlash=Math.max(0,this.hitFlash-dt);this.shotFlash=Math.max(0,this.shotFlash-dt);if(this.shotFlash===0)this.clearBeam();this.muzzle.visible=this.telegraph>0||this.shotFlash>0;this.gun.position.z=-.54+(this.shotFlash>0?.08:0);this.material.emissive.setHex(this.hitFlash>0?0xffffff:this.telegraph>0?0xffa02a:0x000000);
    const from=new THREE.Vector3(this.group.position.x,1.7,this.group.position.z),to=player.camera.position;
    const distance=this.group.position.distanceTo(new THREE.Vector3(player.position.x,0,player.position.z));
    const sees=distance<24&&clearSight(from,to);
    if(this.telegraph>0){this.telegraph-=dt;if(this.telegraph<=0){this.telegraph=0;if(sees){this.fireBeam(player);onFire(this)}this.fireCooldown=2.1+Math.random()*.9}}
    else{this.fireCooldown-=dt;if(sees&&distance<17&&this.fireCooldown<=0)this.telegraph=.5}
    this.routeTimer-=dt;
    if(this.routeTimer<=0){this.waypoint=sees?null:route(this.group.position,player.position);this.routeTimer=.7+Math.random()*.3}
    if(distance>4.4){
      const target=this.waypoint||player.position;const dx=target.x-this.group.position.x,dz=target.z-this.group.position.z,len=Math.hypot(dx,dz);
      if(len>.15){const step=Math.min(2.15*dt,len),nx=this.group.position.x+dx/len*step,nz=this.group.position.z+dz/len*step;
        if(!overlap(nx,this.group.position.z,.48,0))this.group.position.x=nx;
        if(!overlap(this.group.position.x,nz,.48,0))this.group.position.z=nz;
      }
    }
    this.group.rotation.y=Math.atan2(player.position.x-this.group.position.x,-(player.position.z-this.group.position.z));
  }
}

export class Waves{
  constructor(scene,player,onShot,onWave){this.scene=scene;this.player=player;this.onShot=onShot;this.onWave=onWave;this.reset()}
  reset(){for(const r of this.robots||[])r.dispose();this.robots=[];this.wave=0;this.pending=0;this.breakLeft=0;this.spawnTimer=0;this.startWave()}
  startWave(){this.wave++;this.pending=3+(this.wave-1)*2;this.spawnTimer=0;this.onWave(this.wave)}
  spawn(){
    for(let i=0;i<80;i++){
      const x=(Math.random()-.5)*37,z=(Math.random()-.5)*37;
      if(Math.hypot(x-this.player.position.x,z-this.player.position.z)<9||overlap(x,z,.9,0))continue;
      const r=new Robot(this.scene,x,z);this.robots.push(r);this.pending--;return true;
    }return false;
  }
  hit(robot){const killed=robot.hit();if(killed)this.robots.splice(this.robots.indexOf(robot),1);return killed}
  update(dt){
    if(this.breakLeft>0){this.breakLeft=Math.max(0,this.breakLeft-dt);if(this.breakLeft===0)this.startWave();return}
    if(this.pending>0&&this.robots.length<12){this.spawnTimer-=dt;if(this.spawnTimer<=0){this.spawn();this.spawnTimer=.45}}
    for(const r of this.robots)r.update(dt,this.player,this.onShot);
    if(this.pending===0&&this.robots.length===0){this.breakLeft=5;this.onWave(this.wave+1,true)}
  }
}
