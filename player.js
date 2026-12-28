import * as THREE from 'three';
import {overlap,groundHeight} from './arena.js';

export class Player{
  constructor(camera){this.camera=camera;this.keys=new Set();this.reset()}
  reset(){this.position=new THREE.Vector3(0,0,17);this.velocityY=0;this.yaw=0;this.pitch=0;this.health=100;this.shieldTime=0;this.shieldCooldown=0;this.keys.clear();this.syncCamera()}
  syncCamera(){this.camera.position.set(this.position.x,this.position.y+1.65,this.position.z);this.camera.rotation.order='YXZ';this.camera.rotation.set(this.pitch,this.yaw,0)}
  look(dx,dy){this.yaw-=dx*.0022;this.pitch=Math.max(-1.48,Math.min(1.48,this.pitch-dy*.0022));this.syncCamera()}
  shield(){if(this.shieldCooldown>0)return false;this.shieldTime=3;this.shieldCooldown=15;return true}
  hurt(amount){if(this.shieldTime>0)return false;this.health=Math.max(0,this.health-amount);return true}
  update(dt){
    this.shieldTime=Math.max(0,this.shieldTime-dt);this.shieldCooldown=Math.max(0,this.shieldCooldown-dt);
    const forward=Number(this.keys.has('KeyW'))-Number(this.keys.has('KeyS'));
    const strafe=Number(this.keys.has('KeyD'))-Number(this.keys.has('KeyA'));
    const length=Math.hypot(forward,strafe)||1,speed=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')?8:5;
    const dx=(Math.sin(this.yaw)*-forward+Math.cos(this.yaw)*strafe)/length*speed*dt;
    const dz=(Math.cos(this.yaw)*-forward-Math.sin(this.yaw)*strafe)/length*speed*dt;
    const ground=groundHeight(this.position.x,this.position.z,.32);
    if(this.position.y<=ground+.02){this.position.y=ground;this.velocityY=0;if(this.keys.has('Space'))this.velocityY=8.7}
    this.velocityY-=23*dt;const nextY=this.position.y+this.velocityY*dt;
    // Small substeps prevent tunnelling at sprint speed and let each axis slide independently.
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
    for(let i=0;i<steps;i++){
      const nx=this.position.x+dx/steps;if(!overlap(nx,this.position.z,.32,this.position.y+.04))this.position.x=nx;
      const nz=this.position.z+dz/steps;if(!overlap(this.position.x,nz,.32,this.position.y+.04))this.position.z=nz;
    }
    const landing=groundHeight(this.position.x,this.position.z,.32);
    if(this.velocityY<=0 && nextY<=landing && this.position.y>=landing-.1){this.position.y=landing;this.velocityY=0}
    else this.position.y=Math.max(0,nextY);
    this.syncCamera();
  }
}
