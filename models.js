// Character rigs shared by Mi Tower and Ślubna przymiarka.
function createCharacters(THREE, canvasTex, std, trimMat) {
const TAU = Math.PI * 2, V2 = THREE.Vector2;
const rand = (a, b) => a + Math.random() * (b - a);
const UMB_TEX = canvasTex(256, 16, (g, w) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff4f9a'; g.fillRect(i * w / 8, 0, w / 8, 16); } });
const cHole = std(0x0b0d1c, 1);
const cSilver = std(0xd0d6e0, 0.25, { metalness: 0.8 });
const cSkin = std(0xf3dcc0, 0.7), cWhite = std(0xfbfaf6, 0.6), cBlack = std(0x111111, 0.3);
const cGreen = std(0x3f7d4a, 0.8), cHat = std(0x5d7a3e, 0.85), cBoot = std(0x5a3a22, 0.7), cFeather = std(0xd9483a, 0.6);
const cap = (r, l, mat, x1, y1, z1, x2, y2, z2) => {
  const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), d = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 8), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
};
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
const eyes = (g, y, z, dx, r = 0.035) => { for (const s of [-1, 1]) g.add(ball(r, cBlack, s * dx, y, z)); };

function buildSnufkin() { // sits against the wall, legs dangling forward, playing the harmonica
  const g = new THREE.Group(), up = new THREE.Group(); g.add(up);
  for (const s of [-1, 1]) { g.add(cap(0.07, 0, cGreen, s * 0.1, 0.12, 0.05, s * 0.12, 0.12, 0.45)); g.add(ball(0.1, cBoot, s * 0.12, 0.1, 0.55, 1, 0.9, 1.4)); }
  const coat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.75, 14), cGreen); coat.position.y = 0.42; up.add(coat);
  const head = new THREE.Group(); head.position.y = 0.92; up.add(head);
  head.add(ball(0.2, cSkin, 0, 0, 0), ball(0.05, cSkin, 0, -0.02, 0.19)); eyes(head, 0.03, 0.17, 0.07, 0.025);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 20), cHat); brim.position.y = 0.12; brim.rotation.x = 0.12; head.add(brim);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.6, 16), cHat); cone.position.set(0, 0.42, -0.04); cone.rotation.x = -0.18; head.add(cone);
  head.add(cap(0.02, 0, cFeather, 0.17, 0.2, -0.02, 0.24, 0.42, -0.1));
  const harm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), cSilver); harm.position.set(0, -0.1, 0.22); head.add(harm);
  for (const s of [-1, 1]) up.add(cap(0.055, 0, cGreen, s * 0.2, 0.68, 0.02, s * 0.09, 0.82, 0.24));
  return { g, head, up };
}
function buildMi() {
  const M = {};
  const root = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group();
  spin.position.y = 0.8; body.position.y = -0.8; root.add(spin); spin.add(body);
  const skin = std(0xffce98, 0.65);
  const dressMat = std(0xf52218, 0.65), dark = std(0x1c1a22, 0.35);
  const cast = o => { o.traverse(c => { if (c.isMesh) c.castShadow = true; }); return o; };

  const legGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.3, 8); legGeo.translate(0, -0.15, 0);
  const shoeGeo = new THREE.SphereGeometry(0.104, 12, 8);
  const mkLeg = x => { const g = new THREE.Group(); g.position.set(x, 0.33, 0); const s = new THREE.Mesh(shoeGeo, dark); s.scale.set(1, 0.7, 1.45); s.position.set(0, -0.29, 0.015); g.add(new THREE.Mesh(legGeo, dark), s); body.add(g); return g; };
  M.legL = mkLeg(-0.1); M.legR = mkLeg(0.1);

  const prof = [new V2(0, 0.34), new V2(0.43, 0.34), new V2(0.445, 0.37), new V2(0.37, 0.5), new V2(0.26, 0.74), new V2(0.17, 0.91), new V2(0.12, 0.97), new V2(0, 0.985)];
  M.dress = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), dressMat); body.add(M.dress);
  // round full tummy, only shown after Mama Muminka has fed her
  M.belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 16), dressMat); M.belly.position.set(0, 0.56, 0.05); M.belly.visible = false; body.add(M.belly);

  const armGeo = new THREE.CylinderGeometry(0.059, 0.068, 0.32, 8); armGeo.translate(0, -0.16, 0);
  const handGeo = new THREE.SphereGeometry(0.073, 10, 8);
  const mkArm = (x, side) => { const g = new THREE.Group(); g.position.set(x, 0.86, 0); const h = new THREE.Mesh(handGeo, skin); h.position.y = -0.33; g.sleeve=new THREE.Mesh(armGeo,dressMat); g.add(g.sleeve,h); g.rotation.z = side * 0.5; g.userData.side = side; body.add(g); return g; };
  M.armL = mkArm(-0.15, -1); M.armR = mkArm(0.15, 1);

  // Paint expressions once, then swap maps. The UV seam runs down the back of the head.
  const ink = '#361923';
  const edgeMat = new THREE.MeshBasicMaterial({ color:0x50202a, side:THREE.BackSide });
  function outline(obj, scale=1.026) {
    const edge = new THREE.Mesh(obj.geometry,edgeMat);
    edge.scale.setScalar(scale);obj.add(edge);
  }
  outline(M.dress,1.04);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(.426,.018,6,36),dark);
  hem.rotation.x=Math.PI/2;hem.position.y=.35;M.dress.add(hem);
  for(const side of [-1,1]){
    const collar=ball(.096,dark,.082*side,.855,0,1.25,.84,2.1);
    collar.rotation.z=side*.28;M.dress.add(collar);
  }
  function face(grin,blink) {
    return canvasTex(1024,512,(g,w,h)=>{
      const base=g.createLinearGradient(0,0,0,h);
      for(const [t,c] of [[0,'#db6d46'],[.32,'#ffb573'],[.405,'#ffdda0'],[.54,'#ffdaa7'],[.68,'#ffbf90'],[1,'#da714e']])base.addColorStop(t,c);
      g.fillStyle=base;g.fillRect(0,0,w,h);
      g.translate(w/2,h/2);g.scale(.94,1);
      g.lineJoin='round';g.lineCap='round';
      function paint(d,fill,weight=0,color=ink){
        const path=new Path2D(d);
        if(fill){g.fillStyle=fill;g.fill(path);}
        if(weight){g.lineWidth=weight;g.strokeStyle=color;g.stroke(path);}
      }
      function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}
      for(const side of [-1,1]){
        g.save();g.scale(side,1);
        const blush=g.createRadialGradient(113,44,4,113,44,62);
        blush.addColorStop(0,'#fb7256e8');blush.addColorStop(1,'#ff734400');
        dot(113,44,63,blush);
        for(let i=0;i<3;i++)paint('M'+(91+11*i)+' 51l6 -11',null,2.4,'#d96047');
        g.translate(0,side===1?-6:1);
        if(!blink){
          const eye='M18 7 Q51 -4 95 -23 C105 31 52 45 18 7Z';
          paint(eye,'#fffbdd',3.3);
          g.save();g.clip(new Path2D(eye));
          const x=side===1?75:38;
          dot(x,4,12,ink);dot(x-4,-1,3.8,'#fffdfa');
          g.restore();
        }
        paint('M17 7 Q59 -6 104 -30',null,5.6);
        paint('M9 -14 Q62 -30 105 -60 Q73 -32 14 -7Z',ink,2.5);
        g.restore();
      }
      if(grin) {
        const smile='M-72 49 Q-9 80 67 34 Q45 105 -5 102 Q-52 98 -72 49Z';
        paint(smile,'#541427',4);
        g.save();g.clip(new Path2D(smile));
        paint('M-60 48 L53 38 L35 51 Q-15 72 -53 58Z','#fffbea');
        paint('M-55 102 Q-38 62 8 81 Q28 79 44 91 L25 115Z','#ff7762');
        g.restore();
      } else paint('M-59 58 Q-8 83 67 38',null,5);
      paint('M59 33 Q69 31 76 41',null,3.7);
      paint('M-80 54 Q-77 46 -67 44',null,3.2);
      paint('M-16 29 Q-2 42 17 26',null,3,'#a24a38');
    });
  }
  const faces=[face(false,false),face(true,false),face(false,true),face(true,true)];
  const head=M.head=new THREE.Group();head.position.y=1.223;body.add(head);
  const portrait=M.skinMat=new THREE.MeshBasicMaterial({map:faces[0]});
  M.expression=(smile,blink=false)=>{portrait.map=faces[Number(smile)+2*Number(blink)];};
  const skullGeo=new THREE.SphereGeometry(1,32,22,-Math.PI/2);
  const vertex=skullGeo.attributes.position;
  for(let i=0;i<vertex.count;i++){
    const x=vertex.getX(i), y=vertex.getY(i), z=vertex.getZ(i);
    const cheek=1+.13*Math.exp(-((y+.24)**2)/.085);
    vertex.setXYZ(i,x*.376*cheek,y*.337,z*.363);
  }
  const skull=M.skull=new THREE.Mesh(skullGeo,portrait);
  head.add(skull);outline(skull,1.022);
  for(const s of [-1,1]){
    const ear=ball(.061,skin,s*.403,-.031,0,.8,1,.62);
    head.add(ear);outline(ear,1.1);
  }
  const noseGeo=new THREE.LatheGeometry([[.001,0],[.049,.016],[.053,.044],[.033,.091],[.009,.143],[.001,.145]].map(a=>new V2(...a)),14);
  const nose=new THREE.Mesh(noseGeo,new THREE.MeshBasicMaterial({color:0xffcf96}));
  nose.position.set(0,-.052,.32);nose.scale.set(.74,.97,.76);nose.rotation.x=1.16;head.add(nose);outline(nose,1.09);

  // Swept copper strands with inked roots and hand-drawn highlights.
  function hairTexture(bun) {
    return canvasTex(512,256,(g,w,h)=>{
      g.scale(.5,.5);w*=2;h*=2;
      const wash=g.createLinearGradient(0,0,0,h);
      const palette=bun?['#a82c16','#ff9b23','#f86310','#9e1d0c']:['#b8300b','#ff9220','#f86810','#c63109'];
      palette.forEach((c,i)=>wash.addColorStop([0,.31,.62,1][i],c));
      g.fillStyle=wash;g.fillRect(0,0,w,h);
      for(let j=-2;j<25;j++){
        const x=j*46.55+12*Math.sin(4*j), sweep=(bun?59:31)+18*Math.cos(2*j);
        for(const [width,color,offset] of [[j%4?4:10,'#791f12ba',0],[j%3?6:15,'#ffcf5180',14]]){
          g.strokeStyle=color;g.lineWidth=width;g.beginPath();
          g.moveTo(x+offset,-2);
          g.bezierCurveTo(x+sweep+offset,164,x+sweep+offset,399,x+offset,h+2);g.stroke();
        }
        g.fillStyle='#ffdc7499';g.beginPath();
        g.ellipse(x+sweep*.7,155+Math.sin(j*.5)*35,6,14+10*Math.sin(j*3),-.1,0,TAU);g.fill();
      }
      g.fillStyle='#6b1f13';g.fillRect(0,h-6,w,6);
    });
  }
  const capGeo=new THREE.PlaneGeometry(1,1,44,14);
  const coords=capGeo.attributes.position,uv=capGeo.attributes.uv;
  for(let i=0;i<coords.count;i++){
    const a=(uv.getX(i)-.5)*TAU, t=1-uv.getY(i);
    const arc=1.51-.53*Math.cos(a)+.065*Math.cos(2*a)+.013*Math.cos(11*a);
    const v=t*arc;
    const r=Math.sin(v)*(1+.008*Math.cos(9*a));
    coords.setXYZ(i,.42*r*Math.sin(a),.365*Math.cos(v),.405*r*Math.cos(a)-.024);
  }
  capGeo.computeVertexNormals();
  const capHair=new THREE.Mesh(capGeo,std(0xffffff,.82,{map:hairTexture(false),emissive:0x410a00}));head.add(capHair);outline(capHair,1.021);
  const bunG=M.bun=new THREE.Group();bunG.position.set(0,.321,-.048);head.add(bunG);
  const bunGeo=new THREE.LatheGeometry([[.04,0],[.077,.052],[.163,.095],[.209,.162],[.21,.231],[.185,.31],[.141,.379],[.09,.434],[.05,.462],[.016,.47],[0,.47]].map(v=>new V2(...v)),32);
  const locks=bunGeo.attributes.position;
  for(let i=0;i<locks.count;i++){
    const y=locks.getY(i);
    locks.setXYZ(i,locks.getX(i)-.48*y*y,y,locks.getZ(i)-.17*y);
  }
  bunGeo.computeVertexNormals();
  const bun=new THREE.Mesh(bunGeo,std(0xffffff,.8,{map:hairTexture(true)}));
  bunG.add(bun);outline(bun,1.03);
  const band=new THREE.Mesh(new THREE.TorusGeometry(.09,.029,6,20),dressMat);
  band.rotation.x=Math.PI/2;band.position.y=.056;bunG.add(band);

  // umbrella (power-up)
  const umb = M.umb = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 6, 0, TAU, 0, 1.05), std(0xffffff, 0.6, { map: UMB_TEX, side: THREE.DoubleSide }));
  canopy.position.y = 0.55;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), dark); handle.position.y = 0;
  umb.add(canopy, handle); umb.position.set(0.22, 1.5, 0); umb.visible = false; body.add(umb);

  // fire light
  M.light = new THREE.PointLight(0xff7a2a, 0, 9, 2); M.light.position.y = 1; root.add(M.light);

  // ice cube (game over)
  M.ice = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.4), std(0xbfeaff, 0.05, { transparent: true, opacity: 0.5, emissive: 0x3a8ac0, emissiveIntensity: 0.4 }));
  M.ice.position.y = 1.05; M.ice.visible = false; root.add(M.ice);

  M.root = root; M.spin = spin; M.body = body;
  M.phase = 0; M.fat = 0; M.blink = 2; M.bunA = 0; M.bunV = 0; M.squash = 0; M.squashV = 0;
  cast(body);
  return M;
}
function buildMoomin() { // leans out of a round window in the tower wall and waves
  const g = new THREE.Group(), up = new THREE.Group(); g.add(up);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), cHole); hole.position.z = 0.02; g.add(hole);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 8, 28), trimMat); frame.position.z = 0.04; g.add(frame);
  const head = new THREE.Group(); head.position.set(0, 0.05, 0.2); up.add(head);
  head.add(ball(0.33, cWhite, 0, 0, 0), ball(0.22, cWhite, 0, -0.08, 0.27, 1, 0.85, 1.25));
  eyes(head, 0.1, 0.27, 0.1, 0.045);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 10), cWhite); e.position.set(s * 0.16, 0.33, -0.02); e.rotation.z = -s * 0.25; head.add(e); }
  up.add(ball(0.3, cWhite, 0, -0.42, 0.05, 1, 0.8, 0.8));
  const arm = new THREE.Group(); arm.position.set(0.28, -0.35, 0.18); up.add(arm);
  arm.add(cap(0.07, 0, cWhite, 0, 0, 0, 0.12, 0.42, 0.05));
  return { g, head, up, arm };
}
const STRIPE_TEX = canvasTex(256, 16, (g, w) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#fbfaf6' : '#d8323c'; g.fillRect(i * w / 14, 0, w / 14 + 1, 16); } });
const cApron = std(0xffffff, 0.75, { map: STRIPE_TEX, side: THREE.DoubleSide }), cBag = std(0x1b1b22, 0.35), cClasp = std(0xe8c050, 0.3, { metalness: 0.8 });
const cPlate = std(0xf4f0e6, 0.3), cPancake = std(0xd9973e, 0.7), cJam = std(0xc0182a, 0.25, { emissive: 0x400008, emissiveIntensity: 0.4 });
function buildMamma() { // Mama Muminka: pear-shaped white Moomin, red-striped apron, black handbag, plate of pancakes held out for Mi
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const prof = [[0.001, 0.2], [0.32, 0.22], [0.47, 0.36], [0.55, 0.62], [0.53, 0.9], [0.45, 1.15], [0.36, 1.36], [0.24, 1.52], [0.001, 1.58]].map(([r, y]) => new V2(r, y));
  body.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 28), cWhite));
  // apron: front slice of the same lathe, a hair larger, from the hem up to the chest
  body.add(new THREE.Mesh(new THREE.LatheGeometry(prof.slice(1, 6).map(v => new V2(v.x * 1.03 + 0.012, v.y)), 18, -1.05, 2.1), cApron));
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.548, 0.022, 6, 32), std(0xd8323c, 0.6)); tie.rotation.x = Math.PI / 2; tie.position.y = 0.98; body.add(tie);
  for (const s of [-1, 1]) body.add(ball(0.07, cApron, s * 0.08, 0.98, -0.53, 1.2, 0.8, 0.6));
  const head = new THREE.Group(); head.position.set(0, 1.62, 0.02); body.add(head);
  head.add(ball(0.4, cWhite, 0, 0.12, 0, 1, 0.95, 0.95), ball(0.3, cWhite, 0, -0.07, 0.36, 0.95, 0.8, 1.15)); // cranium + big round snout
  for (const s of [-1, 1]) {
    head.add(ball(0.042, cBlack, s * 0.13, 0.26, 0.33, 0.8, 1.3, 0.5));
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 10), cWhite); ear.position.set(s * 0.17, 0.5, -0.06); ear.rotation.z = -s * 0.3; head.add(ear);
  }
  const mkLeg = s => { const l = new THREE.Group(); l.position.set(s * 0.21, 0.32, 0); l.add(cap(0.1, 0, cWhite, 0, 0, 0, 0, -0.18, 0), ball(0.12, cWhite, 0, -0.26, 0.06, 1, 0.55, 1.4)); g.add(l); return l; };
  const mkArm = s => { const a = new THREE.Group(); a.position.set(s * 0.44, 1.2, 0.04); a.add(cap(0.075, 0, cWhite, 0, 0, 0, s * 0.06, -0.38, 0)); body.add(a); return a; };
  const legL = mkLeg(-1), legR = mkLeg(1), armL = mkArm(-1), armR = mkArm(1);
  // the handbag never leaves her arm
  const bag = new THREE.Group(); bag.position.set(-0.07, -0.5, 0.02); armL.add(bag);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.11), cBag); box.position.y = -0.1; bag.add(box);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 16, Math.PI), cBag); handle.position.y = 0.01; bag.add(handle);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.02), cClasp); clasp.position.set(0, -0.02, 0.06); bag.add(clasp);
  // plate held out level in the other hand (counter-rotated every frame)
  const plate = new THREE.Group(); plate.position.set(0.06, -0.46, 0); plate.rotation.order = 'ZYX'; armR.add(plate);
  plate.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.03, 22), cPlate));
  const food = new THREE.Group(); plate.add(food);
  for (let i = 0; i < 3; i++) { const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 18), cPancake); pc.position.set(rand(-0.015, 0.015), 0.04 + i * 0.042, rand(-0.015, 0.015)); food.add(pc); }
  food.add(ball(0.08, cJam, 0, 0.16, 0, 1, 0.4, 1));
  g.add(cap(0.04, 0, cWhite, 0, 0.42, -0.5, 0, 0.3, -0.76), ball(0.07, cWhite, 0, 0.28, -0.8));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, body, head, legL, legR, armL, armR, plate, food };
}

return { buildMi, buildMamma, buildSnufkin, buildMoomin, cBlack, ball, cap };
}
