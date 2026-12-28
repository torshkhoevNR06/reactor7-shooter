import * as THREE from 'three';
import {createArena} from './arena.js';
import {Player} from './player.js';
import {Weapon} from './weapon.js';
import {Waves} from './robots.js';
import {UI} from './ui.js';

const ui=new UI();
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(75,1,.06,90);
scene.add(camera);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;document.querySelector('#game').append(renderer.domElement)}
catch(error){ui.message.textContent='Не удалось запустить 3D. Включи аппаратное ускорение браузера и обнови страницу.';ui.action.hidden=true;throw error}
createArena(scene);
const player=new Player(camera);
let score=0,state='start',best=0,last=performance.now(),fps=0,frames=0,fpsElapsed=0;
try{best=Number(localStorage.getItem('reactor7-best'))||0}catch{}
let waves;
const weapon=new Weapon(scene,camera,robot=>{if(waves.hit(robot)){score+=100;ui.score(score);ui.toast('+100 · РОБОТ ОТКЛЮЧЕН',.7)}});
waves=new Waves(scene,player,()=>{
  if(player.hurt(10)){ui.damage();if(player.health<=0)endGame()}
},(number,breather)=>ui.toast(breather?`ВОЛНА ${number} ЧЕРЕЗ 5 СЕКУНД`:`ВОЛНА ${number}`,2));

function reset(){player.reset();weapon.reset();score=0;ui.score(0);waves.reset();fps=0;frames=0;fpsElapsed=0}
function endGame(){state='end';player.keys.clear();if(score>best){best=score;try{localStorage.setItem('reactor7-best',String(best))}catch{}}if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();ui.show('end',score,best)}
function pause(){if(state!=='playing')return;state='pause';player.keys.clear();ui.show('pause');if(document.pointerLockElement===renderer.domElement)document.exitPointerLock()}
function lock(){if(ui.mobile)return;const result=renderer.domElement.requestPointerLock();if(result?.catch)result.catch(()=>ui.toast('РАЗРЕШИ ЗАХВАТ МЫШИ'))}
ui.action.addEventListener('click',()=>{if(state==='start'||state==='end')reset();lock()});
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===renderer.domElement){state='playing';ui.play();last=performance.now()}
  else if(state==='playing')pause();
});
document.addEventListener('mousemove',event=>{if(state==='playing')player.look(event.movementX,event.movementY)});
document.addEventListener('mousedown',event=>{if(event.button===0&&state==='playing'&&document.pointerLockElement===renderer.domElement){if(weapon.fire(waves.robots))ui.update(player,weapon,waves,fps)}});
document.addEventListener('keydown',event=>{if(['Space','ArrowUp','ArrowDown'].includes(event.code))event.preventDefault();if(state!=='playing')return;player.keys.add(event.code);if(event.repeat)return;if(event.code==='KeyR')weapon.reload();if(event.code==='KeyE'&&player.shield())ui.toast('ЩИТ АКТИВИРОВАН',.8);if(event.code==='Escape')pause()});
document.addEventListener('keyup',event=>player.keys.delete(event.code));
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
window.addEventListener('resize',resize);resize();
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.1);last=now;
  if(state==='playing'){
    player.update(dt);weapon.update(dt);waves.update(dt);
    frames++;fpsElapsed+=dt;if(fpsElapsed>=1){fps=Math.round(frames/fpsElapsed);frames=0;fpsElapsed=0}
    ui.update(player,weapon,waves,fps);
  }
  renderer.render(scene,camera);
}
requestAnimationFrame(loop);
export {scene,renderer,player,weapon,waves,reset,endGame};
