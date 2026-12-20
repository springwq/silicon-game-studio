import skyURL from './art/sky.png'
import * as T from 'three';

export function world(scene, rocks) {
  let seed = 731942;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const R = (a,b) => a + (b-a)*rand(), pick = a => a[Math.floor(rand()*a.length)];
  const V = (x,y,z) => new T.Vector3(x,y,z), C = (c,k=1) => new T.Color(c).multiplyScalar(k);
  const PI = Math.PI, TAU = PI*2, {sin,cos} = Math;
  const iron=0x15191f, steel=0x2b323b, gun=0x59636e, ivory=0xe6e1d4, ceramic=0xb9b5aa;
  const yellow=0xf2b21b, ember=0xff4a2b, lamps=[], shadows=[];
  scene.background = new T.Color(0x8ebbf9);
  scene.fog = new T.Fog(0xffcfc0, 20, 214);
  const hemi = new T.HemisphereLight(0xc0d7ff,0xa88ec9,1.62);
  const sun = new T.DirectionalLight(0xffdeb1,3.85);
  sun.position.set(-82,97,-62);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-84,right:84,top:84,bottom:-84,near:20,far:292});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-0.00016;
  sun.shadow.normalBias=0.035;
  sun.shadow.radius=2;
  const bounce = new T.DirectionalLight(0x9de2ff,0.52);
  bounce.position.set(40,30,65);
  scene.add(hemi,sun,sun.target,bounce);

  // Cylindrical sky panorama, two mirrored halves at the rear join.
  const skyMap=new T.TextureLoader().load(skyURL)
  skyMap.colorSpace=T.SRGBColorSpace
  skyMap.wrapS=T.MirroredRepeatWrapping
  const sky=new T.Mesh(new T.SphereGeometry(410,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{overhead:{value:0},panorama:{value:skyMap}},
    vertexShader:`varying vec3 eye;varying vec2 screen;void main(){eye=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);screen=p.xy/p.w;gl_Position=p.xyww;}`,
    fragmentShader:`uniform float overhead;uniform sampler2D panorama;varying vec3 eye;varying vec2 screen;
      void main(){
        vec3 ray=normalize(eye);
        float az=atan(ray.x,-ray.z)/3.14159265+.50;
        float elev=asin(ray.y);
        float v=clamp(.26+elev*.84,.003,.998);
        vec3 color=texture2D(panorama,vec2(az,v)).rgb;
        color=mix(color,vec3(.014,.042,.19),smoothstep(.78,1.55,elev));
        if(overhead>.5){
          vec2 st=screen*vec2(.29,.31)+vec2(.71,.325);
          color=texture2D(panorama,st).rgb*vec3(.43,.57,.88);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky)
  let positions=[],colors=[];
  function tri(a,b,c,x,y=x,z=x){
    positions.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for(const k of [x,y,z]){const q=k.isColor?k:C(k);colors.push(q.r,q.g,q.b);}
  }
  function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k);}
  function flush(material,cast=true,receive=true){
    if(!positions.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.castShadow=cast;m.receiveShadow=receive;scene.add(m);
    positions=[];colors=[];return m;
  }
  const lit=new T.MeshLambertMaterial({vertexColors:true});
  const unlit=new T.MeshBasicMaterial({vertexColors:true});
  function beam(a,b,w,d,k){
    const y=b.clone().sub(a).normalize();
    const x=y.clone().cross(Math.abs(y.z)<.95?V(0,0,1):V(1,0,0)).normalize();
    const z=x.clone().cross(y);
    const ends=[a,b].map(v=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>
      v.clone().addScaledVector(x,i*w*.5).addScaledVector(z,j*d*.5)));
    const [l,h]=ends;
    quad(h[0],h[1],h[2],h[3],k);quad(l[3],l[2],l[1],l[0],k);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(l[i],l[j],h[j],h[i],k);}
  }
  function box(x,y,z,w,h,d,k){beam(V(x,y-h/2,z),V(x,y+h/2,z),w,d,k);}
  function stripe(x,y,z,w,h){
    box(x,y,z,w,h,.12,0x14161a);
    for(let i=-w/2+.06;i<w/2-h*.65-.12;i+=h*.94){
      const a=x+i,b=a+h*.46,s=h*.54,q=z+.065;
      quad(V(a,y-h/2,q),V(b,y-h/2,q),V(b+s,y+h/2,q),V(a+s,y+h/2,q),yellow);
    }
  }
  function canvas(w,h){
    const e=document.createElement('canvas');e.width=w;e.height=h;return e.getContext('2d');
  }
  function texture(ctx,rx=1,rz=1){
    const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,rz);t.anisotropy=8;return t;
  }
  function floor(x,z,w,d,map,y=0){
    const m=new T.Mesh(new T.PlaneGeometry(w,d,46,68),new T.MeshLambertMaterial({
      map,polygonOffset:y>0,polygonOffsetFactor:-1,polygonOffsetUnits:-2
    }));
    m.rotation.x=-PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);
  }
  const porcelain=0xe6edf5, cobalt=0x2953ae, navy=0x20304b, glass=0x1b6387, peach=0xff7140
  const glow=0x76faff, warm=0xffb641
  const deck=canvas(2048,3072)
  // Painted landing deck: seams, expansion joints, airlocks, service tracks.
  function rect(x,z,w,h,color){
    deck.fillStyle=color;deck.fillRect(Math.round(x*23+1024),Math.round(z*23+1536),Math.ceil(w*23),Math.ceil(h*23))
  }
  function stroke(points,color,width){
    deck.lineWidth=width*23;deck.strokeStyle=color;deck.beginPath()
    for(const [x,z] of points)deck.lineTo(1024+x*23,1536+z*23)
    deck.stroke()
  }
  rect(-45,-67,90,134,'#394860')
  for(let i=-8;i<8;i++)for(let j=-11;j<11;j++){
    const x=i*6,z=j*6,dark=Math.abs(x+3)<6.1
    rect(x+.02,z+.02,5.955,5.955,dark?pick(['#505870','#48576a','#525e71']):pick(['#9eabc4','#97a6bc','#a2aec1','#a4b2c6']))
    rect(x+.04,z+.04,5.9,.045,'#ffffff55')
    rect(x+.04,z+.06,.035,5.87,'#ffffff4d')
    for(const b of [.25,5.25]){
      rect(x+b,z+.19,.45,.075,'#27385080')
      rect(x+b,z+5.78,.45,.075,'#27385080')
    }
  }
  for(const s of [-1,1]){
    const side=s>0?'#3889bd':'#c55047'
    rect(s*6-.24,-66,.48,132,'#ffd985')
    rect(s*6.48-.065,-66,.13,132,'#182c47')
    rect(s*5.49-.06,-66,.12,132,'#faf9e8')
    rect(s*40-1,-66,2,132,'#354c65')
    for(let z=-62;z<=62;z+=4){
      rect(s*4.6,z,.14,2.2,'#c4dae0')
      rect(s*39.8-.4,z,.85,2.9,'#184363')
      rect(s*39.8-.4,z,.85,.13,'#91f7ff')
      rect(s*6.33,z,.9,.17,'#273b4d')
    }
    for(const d of [-1,1]){
      const lane=[[39,55],[34,50],[34,41],[22,29],[22,8]]
      stroke(lane.map(([x,z])=>[s*x,d*z]),'#687b94',2.4)
      stroke(lane.map(([x,z])=>[s*x,d*z]),'#dbe3e9',.16)
      for(let j=0;j<7;j++)rect(s*8+j*.54*s,d*40,.28,1.85,'#f8edce')
      const z=d*49
      rect(s*19-11,z-8,22,16,'#495972')
      rect(s*19-10.83,z-7.85,21.7,15.7,'#8999ac')
      rect(s*19-10.75,z-d*7,21.5,.8,d>0?'#2c84b2':'#c4685c')
    }
    const y=1536+s*890
    deck.save();deck.translate(1024,y);deck.rotate(s>0?0:PI)
    deck.fillStyle='#f0f0dc';deck.font='italic 1000 104px Arial';deck.textAlign='center';deck.fillText(s>0?'01':'02',0,36)
    deck.fillStyle=side;deck.fillRect(-96,48,192,12)
    deck.restore()
    for(let j=0;j<3;j++)stroke([[-2.2,s*(12+j*1.4)],[0,s*(10.5+j*1.4)],[2.2,s*(12+j*1.4)]],'#eaece5',.32)
    for(let j=0;j<50;j++)rect(s*4.3+R(-.5,.5),R(-55,55),.05,R(.45,4),'#16213033')
    for(let j=0;j<18000;j++)rect(R(-43,43),R(-62,62),R(.015,.07),R(.03,.095),pick(['#ffffff14','#18273518']))
    deck.beginPath();deck.arc(1024+22*23*s,1536,6.7*23,0,TAU);deck.fillStyle='#43506a';deck.fill();deck.strokeStyle='#f3eee1';deck.lineWidth=5;deck.stroke()
  }
  // Colour-coded cargo lanes and stencilled approach markings flank the runway.
  const zones=['#1f96ba','#eb6833']
  for(const s of [-1,1]){
    const zone=zones[+(s>0)]
    for(const end of [-1,1]){
      deck.save()
      deck.translate(1024+s*22*23,1536+end*11*23)
      deck.rotate(end>0?0:PI)
      deck.fillStyle=zone
      deck.fillRect(-95,-63,190,126)
      deck.strokeStyle='#fffae7';deck.lineWidth=3;deck.strokeRect(-89,-57,178,114)
      deck.font='italic 900 106px Arial';deck.textAlign='center';deck.fillStyle='#fffbea'
      deck.fillText(s>0?'B':'A',0,37)
      deck.restore()
      for(let j=0;j<6;j++){
        rect(s*9-.4,end*(4+j*1.5),.8,.64,zone)
        rect(s*9-.4,end*(4+j*1.5),.8,.13,'#fffbea')
      }
      for(let i=0;i<16;i++){
        const z=end*(10+i*1.95)
        rect(s*6.63-.09,z,.18,1.75,'#182034')
        rect(s*6.63-.05,z,.1,.6,'#fffdc8')
      }
    }
  }
  for(const {x,z,r} of rocks){
    const shade=deck.createRadialGradient(1024+23*x,1536+23*z,18*r,1024+23*x,1536+23*z,32*r)
    shade.addColorStop(0,'#0a1938cb');shade.addColorStop(1,'#06193300')
    deck.fillStyle=shade;deck.fillRect(1024+23*x-r*33,1536+23*z-r*33,66*r,66*r)
  }
  floor(0,0,2048/23,3072/23,texture(deck))
  box(0,-2.1,0,89,4.15,133,navy)
  box(0,-4.5,0,86,1,129,cobalt)
  function cylinder(x,z,y,h,r,bottom,k,n=20,offset=0){
    const section=(i,y,d)=>V(x+cos(i*TAU/n+offset)*d,y,z+sin(i*TAU/n+offset)*d)
    for(let i=0;i<n;i++){
      const a=section(i,y,bottom),b=section(i+1,y,bottom),c=section(i+1,y+h,r),d=section(i,y+h,r)
      quad(a,d,c,b,k);tri(V(x,y+h,z),c,d,k);tri(V(x,y,z),a,b,k)
    }
  }
  // Split turbine housings and blast shields use the collision cylinder footprint.
  for(const [i,{x,z,r,h}] of rocks.entries()){
    const west=x<0,accent=west?0x159db8:0xec6024
    const placard=canvas(512,256)
    placard.fillStyle=west?'#076578':'#c04216'
    placard.fillRect(0,0,512,256)
    placard.fillStyle='#fff8de';placard.font='italic 900 178px Arial'
    placard.fillText((west?'A':'B')+String(1+rocks.filter(b=>b.x*x>0&&(b.z>z||b.z===z&&Math.abs(b.x)<Math.abs(x))).length),46,193)
    for(let j=0;j<4;j++)placard.fillRect(331+j*31,63,14,124)
    const plate=new T.MeshBasicMaterial({map:texture(placard)})
    function label(angle,d,y,w){
      const sign=new T.Mesh(new T.PlaneGeometry(w,w*.5),plate)
      sign.position.set(x+sin(angle)*d,y,z+cos(angle)*d)
      sign.rotation.y=angle
      scene.add(sign)
    }
    // High blue hangars on the diagonals, low orange jet intakes at midfield.
    if(i===1||i===2||i===5||i===6){
      const w=r*1.49,d=r*1.34
      box(x,h*.11,z,w*1.07,h*.22,d*1.07,navy)
      box(x,h*.53,z,w,h*.7,d,porcelain)
      box(x,h*.63,z,w*1.02,h*.28,d*1.02,accent)
      box(x,h*.9,z,w*1.035,h*.18,d*1.035,navy)
      for(const f of [-1,1]){
        const front=z+f*d*.52
        box(x,h*.505,front,w*.55,h*.54,.16,navy)
        box(x,h*.68,front+f*.09,w*.43,.15,.08,glow)
        label(f===1?0:PI,d*.52+.095,h*.465,w*.41)
        for(const side of [-1,1]){
          const a=x+side*w*.31
          box(a,h*.48,front,.19,h*.45,.19,steel)
          box(a,h*.59,front+f*.105,.095,h*.19,.045,warm)
        }
        for(const j of [-1,1]){
          const a=x+j*w*.433
          beam(V(a,h*.14,front+f*.52),V(a,h*.96,front),.39,.57,peach)
          box(a,h*.95,front,.7,.56,.4,porcelain)
        }
        box(x+f*w*.514,h*.47,z,.32,h*.55,d*.33,gun)
        for(let m=0;m<6;m++)box(x+f*(w*.514+.18),h*(.26+.082*m),z,.16,.16,d*.28,iron)
      }
      for(let j=-2;j<=2;j++){
        box(x+j*w*.179,h,z,w*.166,.23,d*.87,glass)
        box(x+j*w*.179,h+.12,z,w*.021,.055,d*.87,glow)
      }
      continue
    }
    const deckPart=(y,ht,a,b,k)=>cylinder(x,z,y*h,ht*h,a*r,b*r,k,8,PI/8)
    deckPart(0,.07,1.05,1.09,navy)
    deckPart(.07,.1,.97,1.05,gun)
    deckPart(.17,.6,.95,.99,i%3===1?cobalt:navy)
    deckPart(.77,.08,1,.95,accent)
    deckPart(.85,.12,.95,1.015,porcelain)
    deckPart(.97,.03,.84,.94,i>8?peach:steel)
    deckPart(1,.01,.63,.63,glass)
    deckPart(1.01,.01,.56,.56,navy)
    if(r>3){
      for(let l=0;l<6;l++)box(x,1.023*h,z+(.85-l*.34),r*.72,.08,.13,gun)
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4,X=cos(a),Z=sin(a)
      const arc=(y,d,w,th,k)=>{
        const pt=s=>V(x+r*(X*d+Z*s),y*h,z+r*(Z*d-X*s))
        beam(pt(-w),pt(w),th,.13,k)
      }
      for(const side of [-1,1]){
        const pt=(f,y)=>V(x+r*(X*f+Z*.335*side),y*h,z+r*(Z*f-X*.335*side))
        beam(pt(.94,.04),pt(.89,.9),r*.10,r*.11,porcelain)
      }
      const panel=(a,b,depth,w,k)=>{
        const p=(u,v)=>V(x+r*(X*depth+Z*u),v*h,z+r*(Z*depth-X*u))
        quad(p(-w,a),p(w,a),p(w,b),p(-w,b),k)
      }
      panel(.245,.715,.935,.283,i%3===2?cobalt:porcelain)
      if(j===0||j===4||j===2||j===6)label(PI/2-a,.956*r,h*.411,r*.32)
      panel(.26,.32,.94,.28,accent)
      for(const side of [-1,1]){
        const pt=(d,y)=>V(x+r*(X*d+Z*.257*side),y*h,z+r*(Z*d-X*.257*side))
        beam(pt(.95,.36),pt(.95,.51),.055,.061,steel)
        beam(pt(.95,.59),pt(.95,.67),.055,.061,accent)
      }
      panel(.54,.66,.94,.24,navy)
      panel(.585,.615,.945,.14,glow)
      arc(.78,.96,.3,.075,iron)
    }
  }
  for(const s of [-1,1]){
    box(43.95*s,.32,0,.6,.64,132,steel)
    box(43.96*s,.68,0,.62,.12,132,porcelain)
    box(0,.4,s*64,88,.8,1,navy)
    for(let i=-8;i<=8;i++){
      const z=i*8
      box(44*s,.6,z,.9,1.2,.88,porcelain)
      box(44*s,1.25,z,.77,.15,.6,warm)
      if(i%4)continue
      const x=45*s
      beam(V(x,.15,z),V(x+1.55*s,8.5,z),.58,.68,navy)
      beam(V(x+.1,.16,z),V(x-1*s,3.7,z),.68,.56,porcelain)
      box(x+1.5*s,8.8,z,1,.66,1.4,peach)
      for(let j=0;j<2;j++)beam(V(x+1*s,7+j*.4,z),V(x-2*s,7+j*.4,z),.2,.4,porcelain)
    }
  }
  // Portal cranes mark the two cargo lanes. Their feet sit outside the playable deck.
  for(const s of [-1,1]){
    const paint=s>0?0xff772b:0x1188b2
    for(const end of [-1,1]){
      const foot=V(s*45,0,end*12),shoulder=V(s*49,10,end*9),tip=V(s*47,16,end*6)
      beam(foot,shoulder,1.6,2,navy)
      beam(shoulder,tip,1.4,1.8,paint)
      beam(V(s*45,1,end*9),V(s*48,10,end*9),.59,.92,porcelain)
      beam(V(s*45,1,end*9),V(s*46,15,end*6),.09,.09,gun)
    }
    beam(V(s*47,16,-8),V(s*47,16,8),1.5,1.65,paint)
    beam(V(s*47,17,-8),V(s*47,17,8),.4,1.8,porcelain)
    for(const end of [-1,1]){
      beam(V(s*47,16,end*1.4),V(s*31,13,end*1.4),.64,.65,navy)
      beam(V(s*47,16.3,end*1.4),V(s*31,13.3,end*1.4),.3,.72,paint)
      beam(V(s*47,20,0),V(s*31,13.3,end*1.4),.094,.094,steel)
      beam(V(s*47,20,0),V(s*47,17,end*6),.3,.35,porcelain)
      beam(V(s*33,13.3,end*1.4),V(s*33,10.5,end*1.4),.09,.09,iron)
    }
    box(s*33,10.55,0,.7,.45,3.7,warm)
    for(let j=0;j<6;j++)box(s*(31.6+j*2.5),12.86+.47*j,0,.25,.24,3.3,glow)
  }
  flush(lit)
  // Large tiled solar halo with independent energy rails and variable-depth petals.
  const halo=new T.Group();halo.position.set(4,27,-108);scene.add(halo)
  function torus(parent,r,tint,tube,z=0){
    const m=new T.Mesh(new T.TorusGeometry(r,tube,8,112),new T.MeshBasicMaterial({color:tint}))
    m.position.z=z;parent.add(m)
  }
  torus(halo,28,0xffd892,.48)
  torus(halo,27,0xfffcf2,.1);torus(halo,33,0xffae4f,.18)
  for(let i=0;i<56;i++){
    const a=i*TAU/56
    const pt=(d,r,z)=>V(4+r*cos(a+d),27+r*sin(a+d),-108+z)
    for(const [r,z,width,k] of [[30,0,4,navy],[30.7,2,2.8,porcelain],[29.25,2.6,.46,warm],[32,1,.72,gun]]){
      beam(pt(-.053,r,z),pt(.053,r,z),width,1.8,k)
    }
    if(i%7===0){
      beam(pt(0,28.4,1.6),pt(0,35.7,1.6),2.7,4,porcelain)
      beam(pt(0,30,3.7),pt(0,34,3.7),.65,.28,peach)
    }
  }
  // Cities float beyond the combat deck. Offset heights give parallax on a dive.
  function island(x,y,z,r){
    const tier=(dy,h,top,bottom,k)=>cylinder(x,z,y+r*dy,r*h,top*r,bottom*r,k,32)
    tier(-.54,.38,.86,.23,navy);tier(-.17,.13,1,.85,porcelain)
    tier(-.08,.05,1.015,1,gun);tier(-.03,.03,.99,1,porcelain)
    tier(-.67,.25,.39,.18,cobalt)
    tier(-.73,.065,.19,.17,warm)
    tier(.001,.026,.91,.94,gun)
    tier(.027,.025,.85,.85,glass)
    tier(.052,.015,.77,.77,porcelain)
    for(let i=0;i<24;i++){
      const a=i*TAU/24,pt=(d,h)=>V(x+r*cos(a)*d,y+r*h,z+r*sin(a)*d)
      beam(pt(.83,.051),pt(.98,.025),.34,.36,i%3===0?warm:porcelain)
      beam(pt(.79,-.12),pt(.29,-.6),r*.036,r*.04,cobalt)
    }
    for(let j=0;j<11;j++){
      const a=j*TAU/11,k=j%3===1?glass:porcelain,rad=R(.21,.78)*r
      const X=x+cos(a)*rad,Z=z+sin(a)*rad
      const height=r*(1.15-rad/r)*R(.35,1.75)
      const w=r*R(.048,.15)
      cylinder(X,Z,y,height,w*.72,w,k,8)
      cylinder(X,Z,y+height*.48,height*.13,w*.911,w*.96,glass,8)
      cylinder(X,Z,y+height,.042*r,w*.65,w*.77,j%4===0?peach:navy,8)
      cylinder(X,Z,y+height+.042*r,.018*r,w*.48,w*.49,glow,8)
      for(let i=0;i<5;i++)cylinder(X,Z,y+height*(.1+i*.17),height*.045,w*(1-i*.044),w*(1-i*.044),j%2?glass:navy,8)
      if(j%3===0)beam(V(X,y+height,Z),V(X,y+height*1.65,Z),w*.2,w*.23,porcelain)
      if(j%2===0)beam(V(X,y-.02*r,Z),V(X,y-.82*r,Z),w*.42,w*.5,peach)
    }
    const beacon=new T.Group();beacon.position.set(x,y-.24*r,z);beacon.rotation.x=PI/2;scene.add(beacon)
    torus(beacon,.75*r,warm,r*.013)
  }
  for(const args of [[-44,9,-81,10],[57,15,-95,17],[-85,24,-83,15],[-56,-12,-62,9],[87,3,-25,18],[-91,7,9,23],[70,-20,39,11],[2,3,116,24],[-72,14,85,12],[57,23,93,9],[-19,18,-156,11]])island(...args)
  flush(lit,false,false)
  const ships=[]
  for(let j=0;j<5;j++){
    const ship=new T.Group();scene.add(ship)
    const fin=(d,w,x,y,z,tint)=>{
      const obj=new T.Mesh(new T.ConeGeometry(w,d,5),new T.MeshLambertMaterial({color:tint}))
      obj.rotation.z=-PI/2;obj.position.set(x,y,z);ship.add(obj)
    }
    fin(5,.46,0,0,0,porcelain)
    for(const sign of [-1,1])fin(2.1,.23,-1,.1,sign*.94,cobalt)
    const wing=new T.Mesh(new T.BoxGeometry(1.1,.14,4.15),lit.clone())
    wing.material.vertexColors=false;wing.material.color.set(0xff7321);wing.position.x=-1.1;ship.add(wing)
    const trail=new T.Mesh(new T.CylinderGeometry(.02,.16,14,5),new T.MeshBasicMaterial({color:0xffe2a8,transparent:true,opacity:.55}))
    trail.rotation.z=PI/2;trail.position.x=-9.5;ship.add(trail)
    ships.push(ship)
  }
  return (time,camera)=>{
    camera.getWorldPosition(sky.position);sky.material.uniforms.overhead.value=+!!camera.isOrthographicCamera
    scene.fog.near=camera.isOrthographicCamera?144:17
    scene.fog.far=camera.isOrthographicCamera?308:212
    for(const [j,ship] of ships.entries()){
      ship.position.set((time*11+j*48+12)%254-127,14+j*3+sin(time*.4+j)*2,-63-j*9)
      ship.rotation.x=.25*sin(time*.42+j)
    }
  }
}
