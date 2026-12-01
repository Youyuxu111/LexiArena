/* 立体 3D 陪伴角色 — 基于 three.js，程序化建模，无需外部模型文件 */
(function(global){
  'use strict';
  let renderer, scene, camera, root, raf, resizeObs, host=null;
  let eyeL, eyeR, glow, head, body, armL, armR, antenna;
  let blinkTimer=0, blinkUntil=0, mouse={x:0,y:0}, t0=Date.now();
  const C = {main:0xff4655, light:0xff8a95};

  function hexOf(color){
    if(typeof color==='number') return color;
    if(!color) return 0xff4655;
    const s=String(color).replace('#','');
    if(s.length===3) return parseInt(s.split('').map(c=>c+c).join(''),16);
    return parseInt(s.slice(0,6),16)||0xff4655;
  }

  function mat(color, opts){
    return new THREE.MeshStandardMaterial(Object.assign({
      color:color, roughness:.35, metalness:.25
    },opts||{}));
  }

  function build(color){
    const main=hexOf(color);
    C.main=main;
    const light=new THREE.Color(main).lerp(new THREE.Color(0xffffff),.45).getHex();
    C.light=light;
    root=new THREE.Group();

    // 主体材质
    const shell=mat(main,{roughness:.28,metalness:.42});
    const shellLight=mat(light,{roughness:.3,metalness:.3});
    const dark=mat(0x111b26,{roughness:.5,metalness:.1});
    const visor=mat(0x0a1622,{roughness:.12,metalness:.75,transparent:true,opacity:.92});
    const eyeMat=mat(0xffffff,{emissive:main,emissiveIntensity:2.2,roughness:.2,metalness:0});

    // 身体（圆润胶囊：圆柱 + 上下半球）
    body=new THREE.Group();
    const belly=new THREE.Mesh(new THREE.CylinderGeometry(.52,.58,1.05,32),shell);
    body.add(belly);
    const bellyTop=new THREE.Mesh(new THREE.SphereGeometry(.52,32,16),shell);
    bellyTop.position.y=.52; bellyTop.scale.y=.55; body.add(bellyTop);
    const bellyBot=new THREE.Mesh(new THREE.SphereGeometry(.58,32,16),shell);
    bellyBot.position.y=-.52; bellyBot.scale.y=.5; body.add(bellyBot);
    // 胸口发光核心
    const core=new THREE.Mesh(new THREE.TorusGeometry(.24,.075,16,40),mat(light,{emissive:light,emissiveIntensity:1.4}));
    core.position.set(0,.12,.55); body.add(core);
    const coreDot=new THREE.Mesh(new THREE.SphereGeometry(.1,24,16),eyeMat);
    coreDot.position.set(0,.12,.56); body.add(coreDot);
    body.position.y=-.25;
    root.add(body);

    // 头
    head=new THREE.Group();
    const skull=new THREE.Mesh(new THREE.SphereGeometry(.62,40,28),shellLight);
    skull.scale.set(1,.92,.95); head.add(skull);
    // 面罩
    const face=new THREE.Mesh(new THREE.SphereGeometry(.52,40,28),visor);
    face.scale.set(1,.82,.55); face.position.set(0,-.02,.34); head.add(face);
    // 眼睛
    eyeL=new THREE.Mesh(new THREE.SphereGeometry(.11,24,16),eyeMat);
    eyeL.position.set(-.2,.03,.72); head.add(eyeL);
    eyeR=new THREE.Mesh(new THREE.SphereGeometry(.11,24,16),eyeMat);
    eyeR.position.set(.2,.03,.72); head.add(eyeR);
    // 天线
    antenna=new THREE.Group();
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.34,12),dark);
    stem.position.y=.17; antenna.add(stem);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.09,20,14),eyeMat);
    tip.position.y=.36; antenna.add(tip);
    antenna.position.y=.6; head.add(antenna);
    // 耳机侧片
    [-1,1].forEach(s=>{
      const ear=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.1,24),shell);
      ear.rotation.z=Math.PI/2; ear.position.set(s*.62,0,0); head.add(ear);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.1,.03,12,24),mat(light,{emissive:light,emissiveIntensity:.9}));
      ring.rotation.y=Math.PI/2; ring.position.set(s*.68,0,0); head.add(ring);
    });
    head.position.y=.95;
    root.add(head);

    // 手臂
    const armGeo = (typeof THREE.CapsuleGeometry==='function')
      ? new THREE.CapsuleGeometry(.14,.42,8,16)
      : new THREE.CylinderGeometry(.14,.14,.55,20);
    armL=new THREE.Group();
    const al=new THREE.Mesh(armGeo,shell);
    al.position.y=-.2; armL.add(al);
    const handL=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),shellLight);
    handL.position.y=-.5; armL.add(handL);
    armL.position.set(-.66,-.15,0); armL.rotation.z=.35; root.add(armL);

    armR=new THREE.Group();
    const ar=new THREE.Mesh(armGeo,shell);
    ar.position.y=-.2; armR.add(ar);
    const handR=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),shellLight);
    handR.position.y=-.5; armR.add(handR);
    armR.position.set(.66,-.15,0); armR.rotation.z=-.35; root.add(armR);

    // 悬浮光圈
    glow=new THREE.Mesh(new THREE.TorusGeometry(.95,.02,8,64),mat(light,{emissive:light,emissiveIntensity:1.6,transparent:true,opacity:.6}));
    glow.rotation.x=Math.PI/2; glow.position.y=-1.05; root.add(glow);
  }

  function onResize(){
    if(!renderer||!host) return;
    const w=host.clientWidth||300, h=host.clientHeight||340;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  function onMove(e){
    mouse.x=(e.clientX/innerWidth-.5)*2;
    mouse.y=(e.clientY/innerHeight-.5)*2;
  }
  function animate(){
    raf=requestAnimationFrame(animate);
    if(!renderer||!root) return;
    const t=(Date.now()-t0)/1000;
    root.position.y=Math.sin(t*1.6)*.07;
    root.rotation.y=Math.sin(t*.7)*.14 + mouse.x*.22;
    root.rotation.x=-mouse.y*.08;
    head.rotation.y=Math.sin(t*.9)*.1 + mouse.x*.12;
    head.rotation.z=Math.sin(t*1.3)*.04;
    armL.rotation.z=.35+Math.sin(t*1.8)*.12;
    armR.rotation.z=-.35-Math.sin(t*1.8+.6)*.12;
    antenna.rotation.z=Math.sin(t*2.2)*.14;
    glow.rotation.z=t*.5;
    glow.scale.setScalar(1+Math.sin(t*1.6)*.06);
    // 眨眼
    if(t>blinkTimer){ blinkTimer=t+2.4+Math.random()*3; blinkUntil=t+.14; }
    const blink=Date.now()<blinkUntil?.12:1;
    if(eyeL) eyeL.scale.y=blink;
    if(eyeR) eyeR.scale.y=blink;
    renderer.render(scene,camera);
  }

  function mount(container,color){
    if(!container) return;
    dispose();
    host=container;
    const w=host.clientWidth||300, h=host.clientHeight||340;
    scene=new THREE.Scene();
    camera=new THREE.PerspectiveCamera(38,w/h,.1,100);
    camera.position.set(0,.15,5.4);
    camera.lookAt(0,.05,0);
    try{
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
    }catch(e){ return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    renderer.setSize(w,h,false);
    renderer.setClearColor(0x000000,0);
    host.innerHTML='';
    host.appendChild(renderer.domElement);
    renderer.domElement.style.cssText='width:100%;height:100%;display:block';

    scene.add(new THREE.AmbientLight(0xffffff,.75));
    const key=new THREE.DirectionalLight(0xffffff,.95); key.position.set(3,4,5); scene.add(key);
    const rim=new THREE.PointLight(hexOf(color),1.6,20); rim.position.set(-3,1,3); scene.add(rim);

    build(color);
    scene.add(root);
    window.addEventListener('resize',onResize);
    window.addEventListener('mousemove',onMove);
    if(window.ResizeObserver){ resizeObs=new ResizeObserver(onResize); resizeObs.observe(host); }
    t0=Date.now(); blinkTimer=1.5;
    animate();
  }
  function dispose(){
    if(raf){ cancelAnimationFrame(raf); raf=null; }
    window.removeEventListener('resize',onResize);
    window.removeEventListener('mousemove',onMove);
    if(resizeObs){ resizeObs.disconnect(); resizeObs=null; }
    if(renderer){
      try{ renderer.dispose(); }catch(e){}
      if(renderer.domElement&&renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      renderer=null;
    }
    scene=null; root=null; host=null;
  }
  global.Companion3D={mount,dispose};
})(window);
