import * as THREE from 'three';
import {overlap,clearSight,route} from './arena.js';
import {Projectile} from './projectile.js';

const bodyGeo=new THREE.BoxGeometry(.9,1.25,.65),headGeo=new THREE.BoxGeometry(.7,.48,.6),eyeGeo=new THREE.BoxGeometry(.42,.12,.06),legGeo=new THREE.BoxGeometry(.19,.65,.22);
const armGeo=new THREE.BoxGeometry(.2,.45,.23),robotGunGeo=new THREE.BoxGeometry(.29,.21,.48),robotBarrelGeo=new THREE.CylinderGeometry(.05,.06,.44,10),gunStripeGeo=new THREE.BoxGeometry(.03,.07,.25),chargeGeo=new THREE.CylinderGeometry(.07,.07,.2,10),muzzleGeo=new THREE.SphereGeometry(.14,8,6);
const chestGeo=new THREE.BoxGeometry(.49,.2,.035),ventGeo=new THREE.BoxGeometry(.3,.42,.04),antennaGeo=new THREE.CylinderGeometry(.025,.035,.35,6);
const eyeMat=new THREE.MeshBasicMaterial({color:0x55e9fa});
const gunMat=new THREE.MeshStandardMaterial({color:0x526c79,emissive:0x182e39,metalness:.55,roughness:.38});
const gunStripeMat=new THREE.MeshBasicMaterial({color:0xffad4e});
const muzzleMat=new THREE.MeshBasicMaterial({color:0xffae43});
const ventMat=new THREE.MeshStandardMaterial({color:0x243844,metalness:.6,roughness:.4});
function makeArmorTexture(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');
  c.fillStyle='#b76f48';c.fillRect(0,0,128,128);
  c.fillStyle='#cc8351';c.fillRect(8,8,112,42);c.fillRect(8,76,112,43);
  c.strokeStyle='#573b35';c.lineWidth=5;c.strokeRect(5,5,118,118);
  c.strokeStyle='#5c463c';c.lineWidth=3;c.beginPath();c.moveTo(0,63);c.lineTo(128,63);c.moveTo(64,0);c.lineTo(64,128);c.stroke();
  c.fillStyle='#e0a05b';for(const [x,y] of [[15,15],[107,15],[15,107],[107,107]]){c.fillRect(x,y,6,6)}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
const armorTexture=makeArmorTexture();
export class Robot{
  constructor(scene,x,z){
    this.scene=scene;this.group=new THREE.Group();this.group.position.set(x,0,z);scene.add(this.group);
    this.torso=new THREE.Group();this.group.add(this.torso);
    this.material=new THREE.MeshStandardMaterial({map:armorTexture,color:0xffffff,metalness:.38,roughness:.57,emissive:0x000000});
    this.parts=[];this.health=3;this.alive=true;this.fireCooldown=1.1+Math.random();this.telegraph=0;this.hitFlash=0;this.shotFlash=0;this.routeTimer=0;this.waypoint=null;this.walkPhase=Math.random()*6;
    this.part(bodyGeo,0,1.15,0,this.material);this.head=this.part(headGeo,0,1.98,0,this.material);
    this.part(eyeGeo,0,.04,-.34,eyeMat,this.head);this.part(chestGeo,0,1.35,-.345,eyeMat);this.part(ventGeo,0,1.25,.35,ventMat);
    this.part(antennaGeo,-.2,.42,0,ventMat,this.head);
    this.legs=[this.part(legGeo,-.25,.38,0,this.material,this.group),this.part(legGeo,.25,.38,0,this.material,this.group)];
    for(const side of [-1,1])this.part(armGeo,side*.58,1.27,-.1,this.material);
    this.gun=this.part(robotGunGeo,.61,1.18,-.57,gunMat);
    this.part(gunStripeGeo,.765,1.22,-.57,gunStripeMat);
    for(const x of [.54,.69]){const barrel=this.part(robotBarrelGeo,x,1.18,-.98,gunMat);barrel.rotation.x=-Math.PI/2}
    this.part(chargeGeo,.61,1.33,-.48,gunStripeMat);
    this.muzzle=new THREE.Mesh(muzzleGeo,muzzleMat);
    this.muzzle.position.set(.61,1.18,-1.23);this.muzzle.visible=false;this.torso.add(this.muzzle);
  }
  part(geo,x,y,z,mat,parent=this.torso){const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.userData.robot=this;parent.add(mesh);this.parts.push(mesh);return mesh}
  hit(){if(!this.alive)return false;this.health--;this.hitFlash=.16;if(this.health<=0){this.alive=false;this.dispose();return true}return false}
  dispose(){this.scene.remove(this.group);this.material.dispose()}
  update(dt,player,onFire){
    if(!this.alive)return;
    this.hitFlash=Math.max(0,this.hitFlash-dt);this.shotFlash=Math.max(0,this.shotFlash-dt);this.material.emissive.setHex(this.hitFlash>0?0xffffff:this.telegraph>0?0xffa02a:0x000000);
    const from=new THREE.Vector3(this.group.position.x,1.7,this.group.position.z),to=player.camera.position;
    const distance=this.group.position.distanceTo(new THREE.Vector3(player.position.x,0,player.position.z));
    const sees=distance<24&&clearSight(from,to);
    const dxToPlayer=player.position.x-this.group.position.x,dzToPlayer=player.position.z-this.group.position.z;
    this.group.rotation.y=Math.atan2(-dxToPlayer,-dzToPlayer);
    if(this.telegraph>0){this.telegraph-=dt;if(this.telegraph<=0){this.telegraph=0;if(sees){this.shotFlash=.18;onFire(this)}this.fireCooldown=2.1+Math.random()*.9}}
    else{this.fireCooldown-=dt;if(sees&&distance<17&&this.fireCooldown<=0)this.telegraph=.5}
    this.muzzle.visible=this.telegraph>0||this.shotFlash>0;this.gun.position.z=-.57+(this.shotFlash>0?.07:0);
    this.routeTimer-=dt;
    if(this.routeTimer<=0){this.waypoint=sees?null:route(this.group.position,player.position);this.routeTimer=.7+Math.random()*.3}
    if(distance>4.4){
      const target=this.waypoint||player.position;const dx=target.x-this.group.position.x,dz=target.z-this.group.position.z,len=Math.hypot(dx,dz);
      if(len>.15){const step=Math.min(2.15*dt,len),nx=this.group.position.x+dx/len*step,nz=this.group.position.z+dz/len*step;
        if(!overlap(nx,this.group.position.z,.48,0))this.group.position.x=nx;
        if(!overlap(this.group.position.x,nz,.48,0))this.group.position.z=nz;
      }
    }
    this.walkPhase+=dt*(distance>4.4?8:2);const stride=distance>4.4?.28:0;
    this.legs[0].rotation.x=Math.sin(this.walkPhase)*stride;this.legs[1].rotation.x=-Math.sin(this.walkPhase)*stride;
    this.torso.position.y=Math.sin(this.walkPhase*2)*.035;this.torso.rotation.z=Math.sin(this.walkPhase)*.025;
    this.head.rotation.y=Math.sin(this.walkPhase*.45)*.09;
  }
}

export class Waves{
  constructor(scene,player,onShot,onWave){this.scene=scene;this.player=player;this.onShot=onShot;this.onWave=onWave;this.reset()}
  reset(){for(const r of this.robots||[])r.dispose();for(const p of this.projectiles||[])p.dispose();this.robots=[];this.projectiles=[];this.wave=0;this.pending=0;this.breakLeft=0;this.spawnTimer=0;this.startWave()}
  startWave(){this.wave++;this.pending=3+(this.wave-1)*2;this.spawnTimer=0;this.onWave(this.wave)}
  spawn(){
    for(let i=0;i<80;i++){
      const x=(Math.random()-.5)*37,z=(Math.random()-.5)*37;
      if(Math.hypot(x-this.player.position.x,z-this.player.position.z)<9||overlap(x,z,.9,0))continue;
      const r=new Robot(this.scene,x,z);this.robots.push(r);this.pending--;return true;
    }return false;
  }
  hit(robot){const killed=robot.hit();if(killed)this.robots.splice(this.robots.indexOf(robot),1);return killed}
  fire(robot){const origin=robot.muzzle.getWorldPosition(new THREE.Vector3());this.projectiles.push(new Projectile(this.scene,origin,this.player.camera.position))}
  updateProjectiles(dt){for(let i=this.projectiles.length-1;i>=0;i--){const result=this.projectiles[i].update(dt,this.player);if(result){this.projectiles.splice(i,1);if(result==='hit')this.onShot()}}}
  update(dt){
    if(this.breakLeft>0){this.breakLeft=Math.max(0,this.breakLeft-dt);if(this.breakLeft===0)this.startWave();return}
    if(this.pending>0&&this.robots.length<12){this.spawnTimer-=dt;if(this.spawnTimer<=0){this.spawn();this.spawnTimer=.45}}
    for(const r of this.robots)r.update(dt,this.player,robot=>this.fire(robot));
    this.updateProjectiles(dt);
    if(this.pending===0&&this.robots.length===0&&this.projectiles.length===0){this.breakLeft=5;this.onWave(this.wave+1,true)}
  }
}
