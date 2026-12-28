import * as THREE from 'three';
import {shotSurfaces} from './arena.js';

const coreGeometry=new THREE.SphereGeometry(.18,10,8);
const tailGeometry=new THREE.ConeGeometry(.13,.85,8);
const coreMaterial=new THREE.MeshBasicMaterial({color:0xffed9a});
function makeGlow(){const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const c=canvas.getContext('2d');const gradient=c.createRadialGradient(32,32,3,32,32,32);gradient.addColorStop(0,'rgba(255,237,160,1)');gradient.addColorStop(.38,'rgba(255,137,48,.65)');gradient.addColorStop(1,'rgba(255,88,20,0)');c.fillStyle=gradient;c.fillRect(0,0,64,64);return new THREE.CanvasTexture(canvas)}
const glowMaterial=new THREE.SpriteMaterial({map:makeGlow(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
const tailMaterial=new THREE.MeshBasicMaterial({color:0xff8d36,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false});
const ray=new THREE.Raycaster();
const nearest=new THREE.Vector3();

export class Projectile{
  constructor(scene,start,target){
    this.scene=scene;this.position=start.clone();this.direction=target.clone().sub(start).normalize();this.speed=17;this.life=2.4;
    this.group=new THREE.Group();this.group.position.copy(start);
    const core=new THREE.Mesh(coreGeometry,coreMaterial),glow=new THREE.Sprite(glowMaterial);glow.scale.set(.9,.9,1);
    this.group.add(glow,core);
    const tail=new THREE.Mesh(tailGeometry,tailMaterial);tail.position.y=-.55;this.group.add(tail);
    this.group.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),this.direction);
    scene.add(this.group);
  }
  dispose(){this.scene.remove(this.group)}
  update(dt,player){
    this.life-=dt;if(this.life<=0){this.dispose();return 'expired'}
    const distance=this.speed*dt,from=this.position.clone(),to=from.clone().addScaledVector(this.direction,distance);
    ray.set(from,this.direction);ray.far=distance;
    const wall=ray.intersectObjects(shotSurfaces,false)[0];
    const playerCenter=player.camera.position;
    const along=THREE.MathUtils.clamp(playerCenter.clone().sub(from).dot(this.direction),0,distance);
    nearest.copy(from).addScaledVector(this.direction,along);
    const hitsPlayer=nearest.distanceToSquared(playerCenter)<.52*.52;
    if(hitsPlayer&&(!wall||along<wall.distance)){this.dispose();return 'hit'}
    if(wall){this.dispose();return 'blocked'}
    this.position.copy(to);this.group.position.copy(to);return null;
  }
}
