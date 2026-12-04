const $ = (s) => document.querySelector(s);
const all = (s) => Array.from(document.querySelectorAll(s));
const models = [
 {name:'Sela Rona',area:'1,150 kps',beds:'3 bilik',price:'RM 240k+', rooms:[[0,0,108,67,'Bilik 2'],[108,0,108,67,'Dapur'],[216,0,104,67,'Bilik 3'],[0,67,108,63,'Bilik utama'],[108,67,146,85,'Ruang tamu'],[254,67,66,63,'Bilik air'],[0,130,108,22,'Teres'],[254,130,66,22,'Anjung']]},
 {name:'Sela Rimbun',area:'1,480 kps',beds:'4 bilik',price:'RM 310k+', rooms:[[0,0,95,64,'Bilik 2'],[95,0,80,65,'Dapur'],[175,0,72,65,'Bilik 3'],[247,0,73,65,'Bilik 4'],[0,64,95,88,'Bilik utama'],[95,65,152,67,'Ruang keluarga'],[247,65,73,67,'Bilik air'],[95,132,225,20,'Teres']]},
 {name:'Sela Bayu',area:'1,820 kps',beds:'4 bilik',price:'RM 390k+', rooms:[[0,0,100,77,'Bilik tetamu'],[100,0,120,77,'Dapur'],[220,0,100,77,'Ruang makan'],[0,77,100,75,'Anjung'],[100,77,120,75,'Ruang tamu'],[220,77,54,75,'Tangga'],[274,77,46,75,'WC']]},
 {name:'LME-1',area:'—',beds:'—',price:'Tanya',rooms:null}
];
let active=0, mode='3d', dusk=false, visual=null;
const viewer=$('#viewer'), plan=$('#plan'), quote=$('#quoteForm'), result=$('#result'), output=$('#resultText');
function drawPlan(){
 const m=models[active];
 if(!m.rooms){plan.innerHTML='<svg viewBox="0 0 420 228" role="img" aria-label="Pelan '+m.name+' belum tersedia"><rect width="420" height="228" rx="8" fill="#eef1e7"/><text x="210" y="110" text-anchor="middle" fill="#24392d" font-family="system-ui,sans-serif" font-size="15" font-weight="600">Pelan '+m.name+' belum dimuat naik</text><text x="210" y="134" text-anchor="middle" fill="#43584a" font-family="system-ui,sans-serif" font-size="11">Model 3D dari fail SketchUp pelanggan</text></svg>';return}
 const rooms=m.rooms.map(([x,y,w,h,label],i)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(i%3===0?'#c9d7c4':i%3===1?'#e9e5d4':'#f3f0df')+'" stroke="#597461" stroke-width="1.5"/><text x="'+(x+w/2)+'" y="'+(y+h/2+4)+'" text-anchor="middle">'+label+'</text>').join('');
 plan.innerHTML='<svg viewBox="0 0 420 228" role="img" aria-label="Pelan konsep '+m.name+'"><defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#cad5c7" stroke-width="1"/></pattern></defs><rect width="420" height="228" rx="8" fill="url(#grid)"/><path d="M50 27h320m-320-5v10m320-10v10M33 42v152m-5-152h10m-10 152h10" fill="none" stroke="#809384"/><g transform="translate(50 42)" fill="#24392d" font-family="system-ui,sans-serif" font-size="12" font-weight="600">'+rooms+'</g><text x="210" y="217" text-anchor="middle" fill="#43584a" font-size="11" font-family="system-ui,sans-serif">'+(active===2?'ARAS BAWAH · ':'')+'PELAN KONSEP · TIDAK MENGIKUT SKALA</text></svg>';
}
function selectModel(index){
 active=index; const m=models[index];
 for(const [id,value] of Object.entries({area:m.area,beds:m.beds,price:m.price,modelName:m.name,formModel:m.name})) $('#'+id).textContent=value;
 all('[data-model]').forEach((b)=>b.setAttribute('aria-pressed',String(Number(b.dataset.model)===index)));
 drawPlan(); visual?.build(index); result.hidden=true;
}
function updateView(){
 const schematic=mode==='plan'; plan.hidden=!schematic;
 viewer.classList.toggle('plan-mode',schematic);
 $('#stageLabel').textContent=schematic?'PELAN KONSEP':(visual?'MODEL INTERAKTIF':'ILUSTRASI KONSEP');
 $('#stageHint').textContent=schematic?(active===2?'Aras bawah · bukan pelan binaan':'Bukan pelan binaan'):(visual?'Seret untuk putar':'Paparan 3D tidak tersedia');
 for(const id of ['turn','light']) $('#'+id).disabled=schematic||!visual;
 all('[data-mode]').forEach((b)=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 visual?.render();
}
all('[data-model]').forEach((b)=>b.addEventListener('click',()=>{selectModel(Number(b.dataset.model));updateView()}));
all('[data-mode]').forEach((b)=>b.addEventListener('click',()=>{mode=b.dataset.mode;updateView()}));
$('#turn').addEventListener('click',()=>visual?.turn());
$('#light').addEventListener('click',()=>{dusk=!dusk;viewer.classList.toggle('dusk',dusk);$('#light').setAttribute('aria-pressed',String(dusk));$('#light span').textContent=dusk?'☾':'☼';visual?.light(dusk)});
quote.addEventListener('input',()=>{result.hidden=true;$('#copyStatus').textContent=''});
quote.addEventListener('submit',(e)=>{e.preventDefault();const data=new FormData(quote), district=(data.get('district')??'').trim();if(!district){quote.elements.district.focus();return}
 output.value=['Salam, saya ingin semak anggaran bina rumah.','Model: '+models[active].name,'Daerah: '+district,'Status tanah: '+data.get('land'),'Bajet bina: '+data.get('budget'),'Jangka mula: '+data.get('timing')].join('\n');
 result.hidden=false;$('#copyStatus').textContent='';output.focus();});
$('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);$('#copyStatus').textContent='Ringkasan disalin.'}catch{output.focus();output.select();$('#copyStatus').textContent='Pilih dan salin ringkasan secara manual.'}});
selectModel(0);updateView();
import('three').then((T)=>{visual=createStudio(T);visual.build(active);viewer.classList.add('ready');updateView()}).catch((error)=>{console.warn('Paparan 3D tidak tersedia',error);updateView()});

function createStudio(T){
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-12,12,8,-8,.1,90);
 const gpuCanvas=document.createElement('canvas');
 const context=gpuCanvas.getContext('webgl2',{alpha:true,antialias:true});
 let renderer;
 if(context){
  renderer=new T.WebGLRenderer({canvas:gpuCanvas,context,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 }else renderer=softwareRenderer(T);
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Model rumah 3D. Guna kekunci kiri atau kanan untuk putar.');
 $('#canvasMount').append(canvas);
 const hemi=new T.HemisphereLight('#fff8de','#748a62',2.25);scene.add(hemi);
 const key=new T.DirectionalLight('#fff0d3',3.15);key.position.set(-9,16,11);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:50});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00025;key.shadow.normalBias=.052;scene.add(key);
 const fill=new T.DirectionalLight('#d0e9ff',.55);fill.position.set(10,7,-7);scene.add(fill);
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.84,...opts});
 const mats={wall:mat('#e9e0ca'),wall2:mat('#c0b9a6'),roof:mat('#353e3b',{side:T.DoubleSide}),trim:mat('#394039'),metal:mat('#252c28'),wood:mat('#996e49'),woodlight:mat('#b18a62'),stone:mat('#bfb9a1'),base:mat('#747e67'),grass:mat('#899d78'),stone2:mat('#a69a87'),trunk:mat('#655243'),leaf1:mat('#506a43'),leaf2:mat('#648653'),leaf3:mat('#7e9657'),bush:mat('#4e6b51'),glass:mat('#6c8884',{metalness:.23,roughness:.25,emissive:'#efad56',emissiveIntensity:0}),inside:mat('#de9e55',{emissive:'#f2ab52',emissiveIntensity:.08})};
 function mesh(g,m,p,x=0,y=0,z=0,shadow=true){const obj=new T.Mesh(g,m);obj.position.set(x,y,z);obj.castShadow=shadow;obj.receiveShadow=true;p.add(obj);return obj}
 const box=(p,w,h,d,x,y,z,m,shadow)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z,shadow);
 let root=null,angle=.65,elevation=.44, frameW=1, frameH=1, dragFrame=0;
 function render(){
  if(mode==='plan')return;
  camera.position.set(27*Math.sin(angle)*Math.cos(elevation),2+27*Math.sin(elevation),27*Math.cos(angle)*Math.cos(elevation));camera.lookAt(0,2,0);
  camera.updateMatrixWorld();renderer.render(scene,camera);
 }
 function size(){frameW=viewer.clientWidth;frameH=viewer.clientHeight;if(!frameW||!frameH)return;const aspect=frameW/frameH;const half=Math.max(8.2,10.55/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(frameW,frameH,false);render()}
 new ResizeObserver(size).observe(viewer);
 function endDrag(e){if(drag?.id===e.pointerId)drag=null}
 let drag=null;
 canvas.addEventListener('pointerdown',(e)=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY}});canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('pointerleave',endDrag);
 canvas.addEventListener('pointermove',(e)=>{if(e.pointerId!==drag?.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;angle-=dx*.008;if(e.pointerType!=='touch')elevation=Math.max(.20,Math.min(1.08,elevation+dy*.004));if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;render()})});
 canvas.addEventListener('keydown',(e)=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();angle+=e.key==='ArrowLeft'?-.22:.22;render()});
 canvas.addEventListener('webglcontextlost', (e)=>{e.preventDefault();visual=null;viewer.classList.remove('ready');updateView()});
 function windowPanel(p,x,y,z,w,h,rot=0){
  const f=new T.Group();p.add(f);f.position.set(x,y,z);f.rotation.y=rot;
  box(f,w+.14,h+.14,.13,0,0,0,mats.metal);
  box(f,w,h,.048,0,0,.078,mats.glass);
  for(let i=1;i<Math.max(2,Math.round(w/.87));i++){let q=Math.max(2,Math.round(w/.87));box(f,.047,h,.065,-w/2+i*w/q,0,.105,mats.metal)}
  box(f,w+.19,.075,.29,0,-h/2-.11,.04,mats.stone);
 }
 function roof(p,w,d,y,h,x,z){
  const geom=new T.BufferGeometry(), a=[-w/2,0,-d/2],b=[w/2,0,-d/2],c=[w/2,0,d/2],e=[-w/2,0,d/2],f=[0,h,-d/2],g=[0,h,d/2];
  geom.setAttribute('position',new T.Float32BufferAttribute([...e,...g,...f,...e,...f,...a,...g,...c,...b,...g,...b,...f],3));geom.computeVertexNormals();mesh(geom,mats.roof,p,x,y,z);
  const ends=new T.BufferGeometry();ends.setAttribute('position',new T.Float32BufferAttribute([...e,...c,...g,...a,...f,...b],3));ends.computeVertexNormals();const wallMat=mats.wall.clone();wallMat.side=T.DoubleSide;const end=mesh(ends,wallMat,p,x,y-.06,z);end.userData.temp=true;
  for(let i=0;i<21;i++){const off=-d/2+i*d/20;for(const sign of [-1,1]){const rib=box(p,Math.hypot(w/2,h),.023,.021,x+sign*w/4,y+h/2+.022,z+off,mats.trim,false);rib.rotation.z=-sign*Math.atan2(h,w/2)}}
  box(p,.09,.10,d+.12,x,y+h+.025,z,mats.trim);for(const s of [-1,1])box(p,.14,.12,d+.14,x+s*w/2,y-.035,z,mats.trim);
 }
 function tree(p,x,z,scale,variant){
  const q=new T.Group();p.add(q);q.position.set(x,.12,z);q.scale.setScalar(scale);
  mesh(new T.CylinderGeometry(.07,.15,1.95,6),mats.trunk,q,0,.97,0);
  const clusters=[[0,2.18,0,.94],[-.48,1.9,.25,.66],[.53,2.14,.39,.68],[-.1,2.7,-.25,.67],[.49,2.59,-.25,.55]];
  clusters.forEach(([dx,y,dz,s],i)=>{const o=mesh(new T.IcosahedronGeometry(s,1),[mats.leaf1,mats.leaf2,mats.leaf3][(variant+i)%3],q,dx,y,dz);o.scale.y=1.07;o.rotation.y=i*1.3})
 }
 function build(index){
  if(root){scene.remove(root);root.traverse((o)=>{if(o.isMesh){o.geometry.dispose();if(o.userData.temp)o.material.dispose()}})}
  root=new T.Group();scene.add(root);
  if(index===3){lme(root);return}
  const w=[8.6,10.4,9.4][index], d=[6.1,7.1,6.7][index], h=index===2?5.4:3.14;
  box(root,15.4,.37,12.7,0,-.26,0,mats.base).userData.terrain=true;
  box(root,15.32,.11,12.62,0,-.02,0,mats.grass).userData.terrain=true;
  box(root,w+.52,.35,d+.55,0,.21,-.30,mats.stone2);
  box(root,w,h,d,0,h/2+.39,-.30,mats.wall);
  const facade=d/2-.30, entry=-w*.25;
  box(root,w+1,.22,2.1,0,.20,facade+.77,mats.stone);
  for(let i=0;i<3;i++)box(root,2.04-i*.15,.086,1.25-i*.25,entry,.044+i*.073,facade+2.05-i*.085,mats.stone2);
  for(let i=0;i<8;i++)box(root,.93,.045,.31,entry,.055,facade+2.62+i*.22,mats.stone);
  windowPanel(root,-w*.385,1.89,facade+.032,1.24,1.58);windowPanel(root,w*.18,1.82,facade+.032,w*.4,1.71);windowPanel(root,w/2+.027,1.92,1.32,2.22,1.52,Math.PI/2);windowPanel(root,w/2+.027,1.9,-1.32,1.31,1.35,Math.PI/2);windowPanel(root,-w/2-.027,1.9,.2,2,1.45,-Math.PI/2);windowPanel(root,0,1.82,-d/2-.33,2.65,1.42,Math.PI);
  box(root,1.28,2.27,.15,entry,1.53,facade+.08,mats.metal);box(root,1.12,2.13,.08,entry,1.54,facade+.178,mats.wood);box(root,.049,.25,.06,entry+.37,1.43,facade+.227,mats.metal);
  for(let i=0;i<10;i++)box(root,.079,2.68,.11,-w*.056+i*.111,1.76,facade+.139,i%2?mats.woodlight:mats.wood);
  if(index===2){
   for(const x of [-w*.28,w*.22])windowPanel(root,x,4.64,facade+.033,2,1.23);
   windowPanel(root,w/2+.03,4.54,.35,2.8,1.28,Math.PI/2);
   box(root,4.7,.22,1.2,w*.16,3.74,facade+.53,mats.stone2);
   for(let i=0;i<22;i++)box(root,.039,.74,.039,w*.16-2.26+i*.21,4.21,facade+1.077,mats.metal);
   box(root,4.63,.065,.057,w*.16,4.60,facade+1.08,mats.metal);
  }
  const porchY=index===2?3.18:3.26;
  box(root,w*.90,.22,2.0,0,porchY,facade+.79,mats.trim);
  for(const x of [-w*.42,w*.42])box(root,.15,porchY-.27,.15,x,(porchY+.11)/2,facade+1.57,mats.wood);
  for(const x of [-w*.22,w*.23])box(root,.13,.035,.13,x,porchY-.122,facade+.84,mats.inside);
  roof(root,w+.8,d+.92,h+.42,index===1?1.53:1.86,0,-.30);
  tree(root,-6.36,-3.65,1.12,0);tree(root,6.00,-4.43,1.16,1);tree(root,6.17,2.08,.87,2);tree(root,-5.77,3.23,.81,1);
  for(let i=0;i<24;i++){let x=(i<12?-6.95:6.63)+Math.sin(i*2.6)*.27,z=-5.5+(i%12)*.86;let s=.19+.15*(.5+.5*Math.sin(i*29));let obj=mesh(new T.IcosahedronGeometry(s,1),i%3?mats.bush:mats.leaf2,root,x,s*.47,z);obj.scale.set(1.48,.72,1.1)}
  angle=.65;elevation=.44;size();
 }

 let lmeTpl=null;
 function lme(group){
  box(group,15.4,.37,12.7,0,-.26,0,mats.base).userData.terrain=true;
  box(group,15.32,.11,12.62,0,-.02,0,mats.grass).userData.terrain=true;
  tree(group,-6.36,-4.65,1.12,0);tree(group,6.2,-4.8,1.16,1);tree(group,6.5,3.6,.87,2);
  for(let i=0;i<14;i++){let x=-6.95+Math.sin(i*2.6)*.27,z=-5.5+i*.86;let s=.19+.15*(.5+.5*Math.sin(i*29));let o=mesh(new T.IcosahedronGeometry(s,1),i%3?mats.bush:mats.leaf2,group,x,s*.47,z);o.scale.set(1.48,.72,1.1)}
  angle=.65;elevation=.44;size();
  loadLME().then((tpl)=>{if(root!==group)return;group.add(tpl.clone());render()}).catch((e)=>console.warn('LME-1 tidak dapat dimuat',e));
 }
 async function loadLME(){
  if(lmeTpl)return lmeTpl;
  const {ColladaLoader}=await import('three/addons/loaders/ColladaLoader.js');
  const dae=await new ColladaLoader().loadAsync('./assets/models/lme1/LME-1_reduced.dae');
  const house=dae.scene, drop=[];
  house.updateMatrixWorld(true);
  house.traverse((o)=>{
   if(o.isLine||o.isLineSegments||o.isPoints){drop.push(o);return}
   if(!o.isMesh)return;
   o.castShadow=true;o.receiveShadow=true;
   const conv=(m)=>{if(m.opacity<1||m.transparent)return mats.glass;
    const s=new T.MeshStandardMaterial({color:m.color,map:m.map||null,roughness:.84,side:T.DoubleSide});
    if(s.map)s.map.colorSpace=T.SRGBColorSpace;s.userData.lme=true;return s};
   o.material=Array.isArray(o.material)?o.material.map(conv):conv(o.material);
  });
  drop.forEach((o)=>o.parent.remove(o));
  const lm=T.DefaultLoadingManager;
  await new Promise((r)=>{const t0=Date.now();const ck=()=>(lm.itemsLoaded>=lm.itemsTotal||Date.now()-t0>15000)?r():setTimeout(ck,80);ck()});
  const wrap=new T.Group();wrap.add(house);
  const bb=new T.Box3().setFromObject(house), sz=bb.getSize(new T.Vector3()), k=10.2/Math.max(sz.x,sz.z);
  house.scale.multiplyScalar(k);
  house.updateMatrixWorld(true);
  const b2=new T.Box3().setFromObject(house), c=b2.getCenter(new T.Vector3());
  house.position.x-=c.x;house.position.z-=c.z;house.position.y-=b2.min.y-.03;
  lmeTpl=wrap;return wrap;
 }
 function light(value){hemi.intensity=value?1.11:2.25;key.intensity=value?1.03:3.15;key.color.set(value?'#d2c5f5':'#fff0d3');fill.intensity=value?1.06:.55;mats.glass.emissiveIntensity=value?.68:0;mats.inside.emissiveIntensity=value?1.8:.08;render()}
 size();
 return {build,render,light,turn(){angle+=Math.PI/4;render()}};
}

// Canvas fallback renders the same Three.js meshes and camera without a GPU.
function softwareRenderer(T){
 const domElement=document.createElement('canvas'), ctx=domElement.getContext('2d',{alpha:true});
 if(!ctx)throw Error('Canvas 2D tidak tersedia');
 const sun=new T.Vector3(-.5,.8,.47).normalize(), a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3(), ab=new T.Vector3(), ac=new T.Vector3(), n=new T.Vector3(), sight=new T.Vector3(), matrix=new T.Matrix4();
 const color=new T.Color(), srgb={r:0,g:0,b:0};
 let width=1,height=1, frame, pixels, depths;
 function setSize(w,h){
  width=Math.max(1,Math.round(w*1.18));height=Math.max(1,Math.round(h*1.18));
  domElement.width=width;domElement.height=height;
  frame=ctx.createImageData(width,height);pixels=new Uint32Array(frame.data.buffer);depths=new Float32Array(width*height);
 }
 function raster(a,b,c,ink){
  const x0=(a.x+1)*width/2,y0=(1-a.y)*height/2,x1=(b.x+1)*width/2,y1=(1-b.y)*height/2,x2=(c.x+1)*width/2,y2=(1-c.y)*height/2;
  const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),maxX=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)-.5));
  const minY=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),maxY=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)-.5));
  const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(den)<.00001||minX>maxX||minY>maxY)return;
  const uX=(y1-y2)/den,vX=(y2-y0)/den,uY=(x2-x1)/den,vY=(x0-x2)/den;
  for(let y=minY;y<=maxY;y++){
   let u=uX*(minX+.5-x2)+uY*(y+.5-y2),v=vX*(minX+.5-x2)+vY*(y+.5-y2),idx=y*width+minX;
   for(let x=minX;x<=maxX;x++,idx++,u+=uX,v+=vX){
    const w=1-u-v;if(u<-.0001||v<-.0001||w<-.0001)continue;
    const z=u*a.z+v*b.z+w*c.z;if(z>=depths[idx])continue;
    depths[idx]=z;pixels[idx]=ink;
   }
  }
 }
 function render(scene,camera){
  scene.updateMatrixWorld(true);
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!frame)return;
  pixels.fill(0);depths.fill(Infinity);
  scene.traverse((o)=>{
   if(!o.isMesh||!o.visible)return;
   const geo=o.geometry,points=geo.getAttribute('position'),ids=geo.index,m=o.material;
   const length=ids?ids.count:points.count;
   for(let i=0;i<length;i+=3){
    a.fromBufferAttribute(points,ids?ids.getX(i):i).applyMatrix4(o.matrixWorld);
    b.fromBufferAttribute(points,ids?ids.getX(i+1):i+1).applyMatrix4(o.matrixWorld);
    c.fromBufferAttribute(points,ids?ids.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
    n.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();
    if(n.dot(sight.subVectors(camera.position,a))<0){if(m.side!==T.DoubleSide)continue;n.negate()}
    const amount=Math.max(0,n.dot(sun));
    const shade=dusk?.42+amount*.42:.72+amount*.46;
    color.copy(m.color).multiplyScalar(shade);
    if(m.emissiveIntensity>.15)color.add(m.emissive.clone().multiplyScalar(m.emissiveIntensity*.35));
    a.applyMatrix4(matrix);b.applyMatrix4(matrix);c.applyMatrix4(matrix);
    color.getRGB(srgb,T.SRGBColorSpace);const channel=(v)=>Math.round(Math.min(1,Math.max(0,v))*255);
    raster(a,b,c,0xff000000|channel(srgb.r)|(channel(srgb.g)<<8)|(channel(srgb.b)<<16));
   }
  });
  ctx.putImageData(frame,0,0);
 }
 return {domElement,setSize,render};
}
