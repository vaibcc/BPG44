
/* BPG44 polo V1: original procedural approximation, no scanned geometry. */
const root=document.querySelector('#polo-view'), fallback=document.querySelector('#polo-fallback'), status=document.querySelector('#polo-status'), controls=document.querySelector('#polo-controls');
const range=document.querySelector('#polo-angle'), output=document.querySelector('#polo-angle-value'), nameInput=document.querySelector('#polo-name'), story=document.querySelector('#polo-experience');
const motion=matchMedia('(prefers-reduced-motion: reduce)'), buttons=[...document.querySelectorAll('[data-view]')];

/* Catalogue and controls remain functional even if WebGL fails. */
const catalog=[["polo","Polo du club","Noir · turquoise · blanc","Découvrez le polo porté par les joueurs du club. Col polo, manches courtes et motif asymétrique. Faites pivoter le mannequin pour découvrir les détails et simuler le marquage au dos.","Polo"],["gloves","Gants de billard","Accessoires de jeu","Un accessoire de jeu pour les entraînements et les compétitions. Les modèles et tailles seront précisés par le club.","Gants"],["keyring","Porte-clés","Esprit billard","Un petit objet inspiré de la bille de billard, à emporter partout.","Porte-clés"],["chalk","Porte-craie","Accessoires de jeu","Gardez votre craie à portée de main. Un accessoire pratique envisagé pour la future collection.","Porte-craie"],["personal","Accessoires personnalisés","À votre nom","Une sélection d'accessoires à personnaliser aux couleurs du club. Les options restent à confirmer.","Personnalisation"],["mug","Mug du club","Collection club","Une tasse pour prolonger l'esprit du club, au bureau ou à la maison.","Mug"]];
let activeIndex=0;
const byId=id=>document.getElementById(id);
function chooseProduct(index,direction=0){
  const next=(index+catalog.length)%catalog.length;
  if(next===activeIndex)return;
  const previous=activeIndex;activeIndex=next;const p=catalog[next],isPolo=next===0;
  byId('collection-count').textContent=String(next+1).padStart(2,'0')+' / '+String(catalog.length).padStart(2,'0');
  byId('collection-title').textContent=p[1]+'.';byId('collection-subtitle').textContent=p[2];byId('collection-description').textContent=p[3];
  byId('collection-backword').textContent=p[4].toLocaleUpperCase('fr-FR');
  byId('collection-badge').textContent=isPolo?'Collection club':'Bientôt disponible';
  byId('collection-polo-features').hidden=!isPolo;byId('collection-action').hidden=!isPolo;byId('collection-name').hidden=!isPolo;
  byId('collection-disclaimer').textContent=isPolo?'Reconstitution 3D illustrative. Détails et disponibilité à confirmer sur HelloAsso.':'Concept 3D illustratif. Article à venir, sans commande ni tarif confirmé.';
  byId('collection-live').textContent=p[1]+' — '+(isPolo?'Collection club':'Bientôt disponible');
  byId('polo-fallback').querySelector('p').textContent=p[1]+' : visualisation 3D indisponible sur cet appareil.';
  byId('polo-fallback').querySelector('a').hidden=!isPolo;
  document.querySelectorAll('[data-product]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.product)===next)));
  document.dispatchEvent(new CustomEvent('bpg-product',{detail:{next,previous,direction:direction||Math.sign(next-previous)}}));
}
byId('collection-prev').addEventListener('click',()=>chooseProduct(activeIndex-1,-1));
byId('collection-next').addEventListener('click',()=>chooseProduct(activeIndex+1,1));
document.querySelectorAll('[data-product]').forEach(b=>b.addEventListener('click',()=>chooseProduct(Number(b.dataset.product))));
document.querySelectorAll('[data-select-product]').forEach(b=>b.addEventListener('click',()=>{chooseProduct(Number(b.dataset.selectProduct));byId('polo-experience').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}));

async function start(){
  const T=await import('https://cdn.jsdelivr.net/npm/three@0.171.0/build/three.module.js');
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Mannequin 3D portant le polo BPG44. Utilisez les flèches gauche et droite pour le faire pivoter.');
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.1,30);
  const model=new T.Group();scene.add(model);
  scene.add(new T.HemisphereLight(0xe5faff,0x263441,2.1));
  function light(color,intensity,x,y,z){const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);}
  light(0xffffff,3.8,3,5,4);light(0x5cd8ff,2.2,-3,3,-2);light(0xf1f6ff,1.4,-3,2,4);light(0x89b0ca,1.2,2,4,-4);
  const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness,metalness:0});
  const black=mat(0x13181e),fabricBlack=mat(0x14171c),cyan=mat(0x21a9d8),skin=mat(0x8795a1,.68),white=mat(0xe4e9ec),shoe=mat(0x12161a,.65),buttonMat=mat(0x26333d,.45);
  function mesh(geo,material,parent=model){const m=new T.Mesh(geo,material);parent.add(m);return m;}
  function ellipsoid(x,y,z,rx,ry,rz,material,parent=model){const m=mesh(new T.SphereGeometry(1,40,28),material,parent);m.position.set(x,y,z);m.scale.set(rx,ry,rz);return m;}
  // Smooth closed elliptical ring surfaces. Front of mannequin is +Z.
  function rings(rows,material,parent=model,segments=72,wrinkle=0){
    const p=[],uv=[],indices=[];
    const low=rows[0][0],high=rows[rows.length-1][0];
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,cx=0,cz=0]=rows[i];
      for(let j=0;j<=segments;j++){const u=j/segments,a=(u-.25)*Math.PI*2;
        const w=1+wrinkle*(Math.sin(a*7+y*31)*.4+Math.sin(a*13-y*19)*.23)*Math.sin(Math.PI*(y-low)/(high-low));
        p.push(cx+Math.sin(a)*rx*w,y,cz+Math.cos(a)*rz*w);uv.push(u,(y-low)/(high-low));
      }
    }
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<segments;j++){const a=i*(segments+1)+j,b=a+segments+1;indices.push(a,a+1,b,b,a+1,b+1);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return mesh(geo,material,parent);
  }
  // Body-oriented tapered sections used for arms, sleeves and legs.
  function limb(points,radii,material,parent=model,segments=48){
    const v=[],uv=[],idx=[];
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n=36;
    for(let i=0;i<=n;i++){
      const t=i/n,c=path.getPoint(t),axis=path.getTangent(t).normalize(),side=new T.Vector3(0,0,1).cross(axis).normalize(),other=axis.clone().cross(side).normalize();
      const f=t*(radii.length-1),lo=Math.min(Math.floor(f),radii.length-2),a=f-lo;
      const r1=T.MathUtils.lerp(radii[lo][0],radii[lo+1][0],a),r2=T.MathUtils.lerp(radii[lo][1],radii[lo+1][1],a);
      for(let j=0;j<=segments;j++){const angle=j/segments*Math.PI*2;
        const pos=c.clone().addScaledVector(side,Math.cos(angle)*r1).addScaledVector(other,Math.sin(angle)*r2);
        v.push(pos.x,pos.y,pos.z);uv.push(j/segments,1-t);
      }
    }
    for(let i=0;i<n;i++)for(let j=0;j<segments;j++){const a=i*(segments+1)+j,b=a+segments+1;idx.push(a,a+1,b,b,a+1,b+1);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const m=mesh(geo,material,parent);return m;
  }
  const textureCanvas=document.createElement('canvas');textureCanvas.width=2048;textureCanvas.height=1024;
  const ctx=textureCanvas.getContext('2d');const texture=new T.CanvasTexture(textureCanvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const textile=new T.MeshStandardMaterial({map:texture,roughness:.86,metalness:0,side:T.DoubleSide});
  let crest=null,playerName='';
  function drawTexture(){
    const c=ctx;c.clearRect(0,0,2048,1024);c.fillStyle='#11151b';c.fillRect(0,0,2048,1024);
    // Fine, low-contrast weave and irregular textile shading.
    for(let x=0;x<2048;x+=4){c.fillStyle=x%8===0?'rgba(255,255,255,.022)':'rgba(0,0,0,.035)';c.fillRect(x,0,1,1024);}
    for(let y=0;y<1024;y+=4){c.fillStyle='rgba(255,255,255,.014)';c.fillRect(0,y,2048,1);}
    const stroke=(color,width,fn)=>{c.beginPath();fn(c);c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color;c.stroke()};
    c.save();c.beginPath();c.rect(0,0,1024,1024);c.clip();
    // Front: white left-chest panel, sweeping turquoise and white ribbon motifs.
    c.fillStyle='#eef1f3';c.beginPath();c.moveTo(612,0);c.bezierCurveTo(530,165,560,325,675,475);c.bezierCurveTo(764,584,884,655,956,728);c.lineTo(1024,142);c.lineTo(1024,0);c.closePath();c.fill();
    stroke('#0c1015',42,p=>{p.moveTo(635,-35);p.bezierCurveTo(534,150,540,313,661,483);p.bezierCurveTo(774,638,908,771,946,1090)});
    stroke('#24acd8',50,p=>{p.moveTo(584,-40);p.bezierCurveTo(472,190,505,342,631,512);p.bezierCurveTo(750,664,870,810,909,1100)});
    stroke('#f0f3f5',14,p=>{p.moveTo(660,-20);p.bezierCurveTo(550,154,562,310,689,474);p.bezierCurveTo(814,640,933,795,975,1100)});
    stroke('#2eb3df',38,p=>{p.moveTo(37,86);p.bezierCurveTo(175,160,287,282,385,432);p.bezierCurveTo(510,624,648,771,696,1080)});
    stroke('#f3f4f4',13,p=>{p.moveTo(24,128);p.bezierCurveTo(170,215,275,326,371,479);p.bezierCurveTo(472,640,590,804,632,1070)});
    stroke('#157fa9',11,p=>{p.moveTo(59,58);p.bezierCurveTo(200,143,330,303,420,454);p.bezierCurveTo(531,632,669,821,725,1080)});
    // Official crest if the source permits canvas use; otherwise temporary wordmark.
    if(crest){c.drawImage(crest,696,119,145,145);}
    else{c.fillStyle='#182a34';c.textAlign='center';c.font='bold 59px Arial,sans-serif';c.fillText('BPG',765,188);c.font='bold 15px Arial,sans-serif';c.fillText('GUÉRANDE',765,211);}
    c.restore();
    // Rear: dark base, crossing curved stripes and club lettering.
    c.save();c.beginPath();c.rect(1024,0,1024,1024);c.clip();
    stroke('#f0f3f5',22,p=>{p.moveTo(1110,-30);p.bezierCurveTo(1100,190,1180,389,1320,565);p.bezierCurveTo(1460,740,1568,870,1592,1060)});
    stroke('#218bb9',45,p=>{p.moveTo(1150,-35);p.bezierCurveTo(1136,194,1216,373,1355,552);p.bezierCurveTo(1490,726,1617,870,1640,1060)});
    stroke('#22a9d8',14,p=>{p.moveTo(1025,130);p.bezierCurveTo(1080,225,1123,285,1175,321)});
    c.textAlign='center';c.fillStyle='#eef3f6';c.font='500 40px Arial,sans-serif';
    if(playerName)c.fillText(playerName,1536,150,410);
    c.font='500 54px Arial,sans-serif';c.fillText('B I L L A R D',1536,248,435);
    c.fillStyle='#319dc1';c.font='500 34px Arial,sans-serif';c.fillText('P R E S Q U ’ Î L E',1536,298,440);
    c.fillStyle='#eef3f6';c.font='500 48px Arial,sans-serif';c.fillText('G U É R A N D E',1536,356,440);
    c.restore();texture.needsUpdate=true;
  }
  drawTexture();
  const logo=new Image();logo.crossOrigin='anonymous';logo.onload=()=>{crest=logo;drawTexture();invalidate();};logo.onerror=()=>{};
  // Request the same club logo already used in the header; no arbitrary external services.
  const source=document.querySelector('header .brand img');if(source)logo.src=source.src;
  // Torso, shaped shoulders, natural drape and slight folds.
  rings([[1.03,.236,.153,0,0],[1.045,.251,.159,0,0],[1.09,.255,.161,0,0],[1.16,.244,.157,0,0],[1.24,.236,.154,0,0],[1.35,.24,.159,0,0],[1.47,.262,.174,0,0],[1.58,.278,.183,0,.008],[1.69,.294,.172,0,.005],[1.77,.302,.154,0,0],[1.83,.285,.138,0,-.005],[1.865,.233,.123,0,-.005],[1.89,.155,.103,0,0],[1.925,.100,.086,0,0],[1.93,.085,.075,0,0]],textile,model,80,.035);
  // Trouser waist and legs; neutral mannequin display, no fictitious additional products.
  rings([[.9,.215,.133,0,0],[.96,.237,.15,0,0],[1.06,.231,.15,0,0]],black);
  for(const s of [-1,1]){
    limb([[s*.125,1.0,0],[s*.14,.78,.005],[s*.145,.57,.018],[s*.152,.32,.001],[s*.16,.11,0]],[[.133,.138],[.114,.119],[.089,.091],[.071,.074],[.067,.065]],black);
    ellipsoid(s*.16,.075,.075,.078,.062,.157,shoe);
    ellipsoid(s*.16,.027,.077,.081,.017,.155,shoe);
    // Mannequin arm with elbow and taper to wrist. Sleeve overlaps upper arm.
    limb([[s*.273,1.77,0],[s*.344,1.60,.002],[s*.398,1.34,.014],[s*.433,1.10,.038]],[[.088,.083],[.087,.078],[.066,.061],[.041,.039]],skin);
    ellipsoid(s*.437,1.035,.04,.05,.091,.045,skin);
    ellipsoid(s*.409,1.071,.072,.022,.045,.024,skin);
    limb([[s*.253,1.785,0],[s*.309,1.718,0],[s*.350,1.60,.002]],[[.122,.113],[.114,.101],[.100,.088]],fabricBlack);
    limb([[s*.345,1.621,.002],[s*.355,1.591,.002]],[[.104,.092],[.102,.091]],cyan);
  }
  // Neck and smooth faceless mannequin head (not a club member's likeness).
  rings([[1.87,.083,.073,0,0],[1.94,.087,.078,0,0],[2.02,.087,.078,0,0],[2.06,.073,.067,0,0]],skin);
  rings([[2.015,.043,.045,0,.022],[2.035,.067,.067,0,.019],[2.08,.087,.081,0,.006],[2.15,.103,.096,0,0],[2.24,.107,.099,0,-.003],[2.31,.092,.087,0,-.006],[2.36,.063,.065,0,-.006],[2.38,.001,.001,0,-.006]],skin,model,64);
  // Polo collar and V-opening using hand-shaped fabric geometry.
  const collarMat=mat(0x11151b);collarMat.side=T.DoubleSide;
  const edgeMat=mat(0x25a9d3);edgeMat.side=T.DoubleSide;
  rings([[1.898,.105,.093,0,0],[1.92,.109,.094,0,0],[1.956,.096,.088,0,-.005]],collarMat);
  rings([[1.93,.103,.093,0,0],[1.946,.099,.091,0,0]],edgeMat);
  function surface(points,indices,material){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(indices);g.computeVertexNormals();return mesh(g,material);}
  for(const s of [-1,1]){
    surface([[s*.018,1.914,.103],[s*.101,1.945,.065],[s*.154,1.875,.106],[s*.077,1.807,.152],[s*.035,1.865,.135]],[0,1,4,1,2,4,2,3,4],collarMat);
    surface([[s*.101,1.945,.066],[s*.154,1.875,.107],[s*.146,1.868,.113],[s*.093,1.935,.075]],[0,1,2,0,2,3],edgeMat);
  }
  surface([[-.028,1.912,.103],[.028,1.912,.103],[.024,1.757,.162],[-.024,1.757,.162]],[0,2,1,0,3,2],white);
  surface([[-.013,1.87,.126],[.013,1.87,.126],[.011,1.752,.168],[-.011,1.752,.168]],[0,2,1,0,3,2],fabricBlack);
  for(let i=0;i<3;i++){const y=1.845-i*.032,z=.143+i*.011;ellipsoid(0,y,z,.009,.009,.004,buttonMat);}
  // Soft studio pedestal and a radial contact shadow, no shadow-map overhead.
  const floor=new T.Mesh(new T.CylinderGeometry(.63,.67,.055,96),mat(0x172b36,.7));floor.position.y=-.018;scene.add(floor);
  const floorRing=new T.Mesh(new T.TorusGeometry(.637,.004,8,96),new T.MeshBasicMaterial({color:0x42c7e9}));floorRing.rotation.x=-Math.PI/2;floorRing.position.y=.008;scene.add(floorRing);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;
  const sh=shadowCanvas.getContext('2d'),grad=sh.createRadialGradient(64,64,5,64,64,64);grad.addColorStop(0,'rgba(0,0,0,.65)');grad.addColorStop(1,'rgba(0,0,0,0)');sh.fillStyle=grad;sh.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(1.24,.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;scene.add(shadow);

  // Five new, original procedural product concepts. Each has its own mesh group.
  const productGroups=[model];
  const mint=mat(0x72cdbf,.45),ivory=mat(0xe4f0e9,.33),metal=new T.MeshStandardMaterial({color:0xbacaca,roughness:.27,metalness:.8});
  const dark=mat(0x172b2e,.55),leather=mat(0x263e40,.88);
  function group(){const g=new T.Group();g.visible=false;scene.add(g);productGroups.push(g);return g;}
  function box(w,h,d,x,y,z,m,g){const v=mesh(new T.BoxGeometry(w,h,d),m,g);v.position.set(x,y,z);return v;}
  function tube(r1,r2,h,x,y,z,m,g){const v=mesh(new T.CylinderGeometry(r1,r2,h,64),m,g);v.position.set(x,y,z);return v;}
  function torus(r,t,x,y,z,m,g){const v=mesh(new T.TorusGeometry(r,t,20,64),m,g);v.position.set(x,y,z);return v;}
  function label(text,bg,fg,w,h,g,x,y,z){
    const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);ctx.fillStyle=fg;ctx.font='bold 80px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,128,460);
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const v=mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tx,roughness:.75}),g);v.position.set(x,y,z);return v;
  }
  // Three-finger billiard glove, with open lower fingers and adjustable wrist strap.
  {
    const g=group();const hand=new T.Group();g.add(hand);hand.position.y=1.14;hand.rotation.z=-.20;
    ellipsoid(0,0,0,.39,.45,.14,leather,hand);
    limb([[-.31,-.02,0],[-.50,.14,0],[-.60,.35,0]],[[.14,.11],[.11,.095],[.09,.075]],dark,hand);
    ellipsoid(-.60,.35,0,.09,.11,.08,dark,hand);
    for(const f of [[-.25,.35,.74,.13],[.01,.36,.95,.135],[.26,.33,.62,.12]]){
      const [x,y,top,r]=f;limb([[x,y,0],[x,top-.10,0],[x-.025,top,0]],[[r,.11],[r*.9,.09],[r*.75,.07]],leather,hand);
      ellipsoid(x-.025,top,0,r*.75,.095,.07,leather,hand);
    }
    const cuff=box(.69,.24,.31,0,-.44,0,dark,hand);cuff.rotation.z=.02;
    box(.68,.045,.325,0,-.33,0,mint,hand);box(.31,.14,.035,.16,-.44,.18,mint,hand);
    label('BPG','#172b2e','#d5f8ee',.29,.14,hand,.01,-.10,.145);
  }
  // Billiard eight-ball keyring.
  {
    const g=group();ellipsoid(0,1.03,0,.54,.54,.54,dark,g);const disk=tube(.235,.235,.035,0,1.08,.508,ivory,g);disk.rotation.x=Math.PI/2;
    label('8','#e4f0e9','#13272a',.26,.25,g,0,1.08,.531);
    torus(.073,.022,0,1.57,0,metal,g);torus(.27,.044,0,1.89,0,metal,g);
    torus(.105,.025,0,1.67,0,metal,g).rotation.y=Math.PI/2;
  }
  // Chalk cube in a holder, with clip and lanyard ring.
  {
    const g=group();box(.86,.64,.86,0,1.04,0,dark,g);
    box(.76,.38,.76,0,1.43,0,mint,g);
    box(.80,.035,.80,0,1.24,0,ivory,g);
    label('BPG','#172b2e','#c5f3e7',.47,.24,g,0,1.03,.435);
    const strap=box(.18,.83,.08,.54,1.16,0,metal,g);strap.rotation.z=-.25;
    torus(.17,.032,.62,1.73,0,metal,g).rotation.y=.3;
    const top=box(.28,.016,.28,0,1.628,0,mat(0x285e57),g);top.rotation.y=.18;
  }
  // Personalized bag tag with an illustrative name, not a customer's data.
  {
    const g=group();const tag=new T.Group();tag.position.y=1.15;tag.rotation.z=-.14;g.add(tag);
    const shape=new T.Shape();shape.moveTo(-.53,-.55);shape.lineTo(.53,-.55);shape.quadraticCurveTo(.65,-.55,.65,-.43);shape.lineTo(.65,.27);shape.lineTo(.32,.65);shape.lineTo(-.32,.65);shape.lineTo(-.65,.27);shape.lineTo(-.65,-.43);shape.quadraticCurveTo(-.65,-.55,-.53,-.55);
    const m=mesh(new T.ExtrudeGeometry(shape,{depth:.105,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045}),dark,tag);m.position.z=-.05;
    box(.97,.04,.012,0,-.38,.108,mint,tag);label('BPG44','#172b2e','#aee6dd',.82,.30,tag,0,.12,.115);label('VOTRE NOM','#172b2e','#e4f0e9',.85,.21,tag,0,-.14,.115);
    torus(.19,.035,0,.75,0,metal,tag);torus(.25,.035,0,1.04,0,metal,tag).rotation.y=Math.PI/3;
  }
  // Hollow ceramic mug, with rounded handle and a provisional BPG44 mark.
  {
    const g=group();const points=[[0,.04],[.36,.04],[.43,.08],[.46,.13],[.46,.85],[.44,.90],[.39,.90],[.39,.17],[.34,.12],[0,.12]].map(p=>new T.Vector2(...p));
    const mug=mesh(new T.LatheGeometry(points,80),ivory,g);mug.position.y=.69;
    const handle=torus(.31,.078,.54,1.16,0,ivory,g);handle.scale.set(.73,1,1);handle.rotation.y=Math.PI/2;handle.rotation.y=0;
    const mark=label('BPG44','#e4f0e9','#183b38',.53,.22,g,0,1.22,.462);mark.rotation.y=0;
    const stripe=torus(.462,.012,0,.91,0,mint,g);stripe.rotation.x=Math.PI/2;
  }

  let desired=0,actual=0,detail=false,zoom=0,mode='manual',raf=0,visible=true,contextLost=false;
  let current=0,outgoing=-1,transition=1,slideDirection=1;
  const tau=Math.PI*2;
  function normalize(a){return ((a%360)+360)%360;}
  function sync(deg){const n=normalize(deg);const a=Math.round(n===0&&deg>0?360:n);range.value=String(a);output.value=a+'°';output.textContent=a+'°';}
  function select(key){for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.view===key));}
  function setAngle(deg,key='',nearest=true){if(nearest){const a=deg*Math.PI/180;desired=a+Math.round((actual-a)/tau)*tau;}else desired=deg*Math.PI/180;sync(deg);select(key);invalidate();}
  function projection(){const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight),aspect=w/h;const half=current===0?T.MathUtils.lerp(1.33,.67,zoom):T.MathUtils.lerp(1.12,.76,zoom);const center=current===0?T.MathUtils.lerp(1.18,1.52,zoom):1.23;camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.position.set(0,center+.07,5);camera.lookAt(0,center,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  function invalidate(){if(!raf&&visible&&!document.hidden&&!contextLost)raf=requestAnimationFrame(frame);}
  function frame(){raf=0;if(!visible||document.hidden||contextLost)return;
    const k=motion.matches?1:.13;actual+=(desired-actual)*k;const next=zoom+((detail?1:0)-zoom)*k;
    if(Math.abs(next-zoom)>.0001){zoom=next;projection();}
    if(transition<1){transition=motion.matches?1:Math.min(1,transition+.075);const ease=1-Math.pow(1-transition,3);productGroups[current].position.x=(1-ease)*2.1*slideDirection;if(outgoing>=0){productGroups[outgoing].position.x=-ease*2.1*slideDirection;if(transition>=1){productGroups[outgoing].visible=false;outgoing=-1;}}}
    productGroups[current].rotation.y=actual;renderer.render(scene,camera);
    if(Math.abs(desired-actual)>.0008||Math.abs((detail?1:0)-zoom)>.001||transition<1)invalidate();
  }
  buttons.forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.view;detail=key==='detail';setAngle({front:0,side:90,back:180,detail:0}[key],key);}));
  range.addEventListener('input',()=>{mode='manual';setAngle(Number(range.value),'');});
  nameInput.addEventListener('input',()=>{playerName=nameInput.value.trim().slice(0,18).toLocaleUpperCase('fr-FR');drawTexture();mode='manual';detail=false;setAngle(180,'back');});
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:actual,active:false};});
  canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.active){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>9){drag=null;return;}if(Math.abs(dx)<5)return;drag.active=true;canvas.setPointerCapture(e.pointerId);}mode='manual';desired=drag.a+dx*.012;sync(desired*180/Math.PI);select('');invalidate();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();mode='manual';if(e.key==='Home')setAngle(0,'front');else if(e.key==='End')setAngle(180,'back');else setAngle(actual*180/Math.PI+(e.key==='ArrowRight'?15:-15));});
  window.addEventListener('resize',()=>{projection();invalidate();},{passive:true});
  if('ResizeObserver'in window)new ResizeObserver(()=>{projection();invalidate();}).observe(root);
  if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)invalidate();},{rootMargin:'100px'}).observe(root);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)invalidate();});
  motion.addEventListener('change',()=>invalidate());
  function switchProduct(next,direction){
    if(next===current){productGroups[current].visible=true;return;}
    productGroups.forEach((g,i)=>{g.visible=i===current||i===next;g.position.x=0;});
    outgoing=current;current=next;slideDirection=direction||1;transition=motion.matches?1:0;
    if(transition===1){productGroups[outgoing].visible=false;outgoing=-1;}else productGroups[current].position.x=2.1*slideDirection;
    desired=0;actual=0;detail=false;zoom=0;sync(0);select('front');floor.visible=current===0;floorRing.visible=current===0;shadow.visible=current===0;
    canvas.setAttribute('aria-label','Modèle 3D illustratif : '+catalog[current][1]+'. Utilisez les flèches gauche et droite pour le faire pivoter.');
    status.textContent=current===0?'Modèle 3D illustratif · glissez pour faire pivoter.':'Concept 3D illustratif · bientôt disponible.';
    projection();invalidate();
  }
  document.addEventListener('bpg-product',e=>switchProduct(e.detail.next,e.detail.direction));
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;fallback.hidden=false;canvas.hidden=true;controls.hidden=true;status.textContent='Visualisation 3D interrompue. Utilisez les informations du catalogue.';});
  canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;canvas.hidden=false;controls.hidden=false;fallback.hidden=true;status.textContent='Modèle 3D illustratif · glissez pour faire pivoter.';projection();invalidate();});
  root.appendChild(canvas);projection();renderer.render(scene,camera);fallback.hidden=true;controls.hidden=false;status.textContent='Modèle 3D illustratif · glissez pour faire pivoter ou utilisez les commandes.';switchProduct(activeIndex,1);invalidate();
}
start().catch(e=>{console.warn('BPG44 polo 3D:',e);root.querySelector('canvas')?.remove();fallback.hidden=false;controls.hidden=true;status.textContent='La visualisation 3D n’est pas disponible sur cet appareil.';});
