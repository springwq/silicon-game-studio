import * as T from 'three';

export function world(scene, rocks) {
  let seed = 731942;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const R = (a,b) => a + (b-a)*rand(), pick = a => a[Math.floor(rand()*a.length)];
  const V = (x,y,z) => new T.Vector3(x,y,z), C = (c,k=1) => new T.Color(c).multiplyScalar(k);
  const PI = Math.PI, TAU = PI*2, {sin,cos} = Math;
  const iron=0x15191f, steel=0x2b323b, gun=0x59636e, ivory=0xe6e1d4, ceramic=0xb9b5aa;
  const yellow=0xf2b21b, ember=0xff4a2b, lamps=[], shadows=[];
  scene.background = new T.Color(0xf3b07a);
  scene.fog = new T.Fog(0xefad7d, 24, 253);
  const hemi = new T.HemisphereLight(0xbacdf7,0xe59b73,1.92);
  const sun = new T.DirectionalLight(0xffc27a,3.25);
  sun.position.set(-76,101,-108);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-84,right:84,top:84,bottom:-84,near:20,far:292});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-0.00016;
  sun.shadow.normalBias=0.035;
  sun.shadow.radius=2;
  const bounce = new T.DirectionalLight(0xffd3ae,0.48);
  bounce.position.set(40,30,65);
  scene.add(hemi,sun,sun.target,bounce);

  const clock={value:0};
  const noiseGLSL=`
    float hash(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float fbm(vec2 p){
      return .55*noise(p)+.27*noise(p*2.13+17.)+.13*noise(p*4.37-8.)+.05*noise(p*9.1);
    }`;
  const sky = new T.Mesh(new T.SphereGeometry(440,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{t:clock},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`uniform float t;varying vec3 ray;${noiseGLSL}
      void main(){
        vec3 d=normalize(ray),s=normalize(vec3(-.48,.405,-1.));
        float h=max(d.y,0.),a=length(d-s);
        vec3 horizon=vec3(.895,.435,.195),zenith=vec3(.105,.255,.395);
        vec3 col=mix(horizon,vec3(.47,.48,.47),smoothstep(.015,.43,h));
        col=mix(col,zenith,smoothstep(.23,.93,h));
        vec2 p=d.xz/(h+.087);
        p=mat2(.94,-.342,.342,.94)*p;
        p*=vec2(.75,3.8);p.x+=t*.009;
        float w=fbm(p*.64+vec2(4.,9.));
        float f=fbm(p+vec2(w*1.3,w*2.8));
        float cloud=smoothstep(.50,.73,f)*smoothstep(.045,.22,h)*(1.-smoothstep(.65,1.,h)*.7);
        vec3 vapor=mix(vec3(.69,.51,.40),vec3(1.,.82,.59),smoothstep(.50,.70,f));
        col=mix(col,vapor,cloud*.72);
        col+=vec3(.42,.18,.049)*exp(-a*3.8);
        col+=vec3(.65,.31,.085)*exp(-a*14.);
        col+=vec3(.78,.48,.19)*exp(-a*46.);
        col=mix(col,vec3(1.55,1.25,.87),1.-smoothstep(.033,.036,a));
        col=mix(horizon,col,smoothstep(-.08,.035,d.y));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=100;
  scene.add(sky);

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
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({
      map,polygonOffset:y>0,polygonOffsetFactor:-1,polygonOffsetUnits:-2
    }));
    m.rotation.x=-PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);
  }
  const table=Float32Array.from({length:65536},rand);
  function noise(x,y,n=256,m=n){
    const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const a=i&(n-1)&255,b=(i+1)&(n-1)&255,c=(j&(m-1)&255)*256,d=((j+1)&(m-1)&255)*256;
    return (table[c+a]*(1-u)+table[c+b]*u)*(1-v)+(table[d+a]*(1-u)+table[d+b]*u)*v;
  }
  const sand=canvas(1024,1024),sandData=sand.createImageData(1024,1024);
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    const a=noise(x/128,y/128,8),b=noise(x/32,y/64,32,16),c=noise(x/8,y/8,128);
    const f=(a-.5)*32+(b-.5)*17+(c-.5)*10+R(-6,6);
    const ripple=sin(TAU*(y/16+a*2.8+b*.8))*(1.4+3*a);
    const i=(y*1024+x)*4,p=sandData.data;
    p[i]=218+f+ripple;p[i+1]=157+f*.94+ripple;p[i+2]=99+f*.76+ripple;p[i+3]=255;
  }
  sand.putImageData(sandData,0,0);
  for(let i=0;i<4700;i++){
    const x=rand()*1024,y=rand()*1024,r=R(.3,1.9);
    sand.fillStyle=pick(['#703b2540','#ffe3a34a','#94604548','#6f382423']);
    sand.beginPath();sand.ellipse(x,y,r*1.5,r,R(-.5,.5),0,TAU);sand.fill();
  }
  floor(0,0,640,640,texture(sand,16,16));
  const road=canvas(512,4096);
  road.fillStyle='#484549';road.fillRect(0,0,512,4096);
  for(let i=0;i<110;i++){
    road.fillStyle=pick(['#25252b18','#b3997814','#171c2514']);
    road.fillRect(R(0,480),R(-100,4096),R(8,120),R(16,320));
  }
  for(const x of [78,174,338,434]){
    const g=road.createLinearGradient(x-31,0,x+31,0);
    g.addColorStop(0,'#17191e00');g.addColorStop(.5,'#17191e43');g.addColorStop(1,'#17191e00');
    road.fillStyle=g;road.fillRect(x-31,0,62,4096);
  }
  road.fillStyle='#d6c9ae';road.fillRect(19,0,5,4096);road.fillRect(488,0,5,4096);
  for(let y=0;y<4096;y+=136){
    road.fillStyle='#cec4af';road.fillRect(252,y,8,72);
    for(const x of [32,462])road.fillRect(x,y,18,4);
  }
  for(const s of [-1,1]){
    const y=2048+s*1040;
    road.fillStyle='#454348';road.fillRect(235,y-145,42,290);
    road.fillStyle='#e3d9c4';road.font='900 218px Arial, sans-serif';
    road.textAlign='center';road.textBaseline='middle';road.fillText(s>0?'01':'02',256,y,322);
    road.fillStyle='#49464a';road.fillRect(80,y-7,352,6);
    road.fillStyle='#d9ceb8';
    for(let j=0;j<8;j++)road.fillRect(52+j*53,2048+s*1710-58,35,116);
    for(const x of [50,376])road.fillRect(x,y+139,86,7);
  }
  for(let i=0;i<78;i++){
    let x=R(0,512),y=R(0,4096);road.beginPath();road.moveTo(x,y);
    const dx=R(-14,14);
    for(let j=0;j<12;j++){x+=dx+R(-10,10);y+=R(2,20);road.lineTo(x,y);}
    road.strokeStyle=pick(['#201f25a0','#27252c80','#191a1f58']);road.lineWidth=R(.7,3);road.stroke();
  }
  const asphalt=road.getImageData(0,0,512,4096);
  for(let y=0;y<4096;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4,p=asphalt.data,a=noise(x/58,y/107),b=noise(x/9,y/14);
    const f=R(-11,11)+(a-.5)*18+(b-.5)*12,edge=Math.min(x,511-x);
    const dust=T.MathUtils.clamp((18+39*(a-.5)+15*(b-.5)+R(-4,4)-edge)/13,0,1);
    const wear=p[i]>140?Math.max(0,.58-b)*1.35+rand()*.17:0;
    for(let j=0;j<3;j++)p[i+j]=(p[i+j]*(1-wear)+70*wear+f)*(1-dust)+(216-j*59+f)*dust;
  }
  road.putImageData(asphalt,0,0);
  floor(0,0,13,136,texture(road),.014);
  const pad=canvas(768,768);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=i*192,y=j*192;
    pad.fillStyle='#766356';pad.fillRect(x,y,192,192);
    pad.fillStyle=pick(['#ae9580','#b69d85','#ac9480','#b29b88']);pad.fillRect(x+1,y+1,189,189);
    pad.fillStyle='#e2c5a5';pad.fillRect(x+2,y+2,187,2);
    pad.fillStyle='#78695b';for(const k of [12,169])pad.fillRect(x+k,y+12,10,4);
  }
  for(let i=0;i<26000;i++){pad.fillStyle=rand()<.5?'#60412d19':'#ffe4ba25';pad.fillRect(rand()*768,rand()*768,R(1,5),1);}
  const paving=texture(pad);
  for(const s of [-1,1])for(const k of [-1,1])floor(k*16.5,s*52,20,20,paving,.009);

  for(let layer=0;layer<2;layer++){
    const ridge=[],n=176;
    for(let i=0;i<n;i++){
      const a=TAU*i/n,r=(layer?151:211)+R(-9,9);
      const h=(layer?17:28)+sin(a*7+layer)*7+sin(a*13)*4+R(0,13);
      ridge.push([V(cos(a)*r,-3,sin(a)*r),V(cos(a)*r*.98,h,sin(a)*r*.98)]);
    }
    for(let i=0;i<n;i++){
      const [a,b]=ridge[i],[c,d]=ridge[(i+1)%n];
      const k=C(layer?0x994d3f:0x925653,R(.79,1.12)),f=C(0xd78458);
      tri(a,c,d,f,f,k);tri(a,d,b,f,k,k);
    }
  }
  flush(unlit,false,false);

  function mesa(x,z,rx,rz,h,play=false,n=12){
    const ph=R(0,TAU),tilt=R(-.08,.08),sides=[],tone=R(.87,1.13);
    for(let i=0;i<n;i++){
      const a=ph+TAU*(i+R(-.145,.145))/n;
      sides.push([cos(a),sin(a),R(play?.93:.79,1),R(.84,1.12),R(-.035,.035)]);
    }
    const profile=play?[[0,1],[.14,.99],[.23,.91],[.55,.94],[.62,.87],[.88,.85],[.97,.73]]:
      [[0,1],[.12,.93],[.19,.81],[.36,.83],[.41,.75],[.68,.77],[.72,.69],[.89,.7],[.96,.61]];
    const strata=play?[0x71352a,0xbd603a,0x91402c,0xd67c48,0xa54c30,0xe28a50]:
      [0x70342b,0xb85a37,0x8e3f2a,0xd07645,0x9c452e,0xd77a43,0x95402b,0xc4643a];
    let prev;
    for(let j=0;j<profile.length;j++){
      const [f,r]=profile[j];
      const row=sides.map(([u,v,q,k,b])=>V(x+rx*u*q*r,j?h*Math.min(.999,f+(b+u*tilt)*f):-.13,z+rz*v*q*r));
      if(prev)for(let i=0;i<n;i++){
        const l=(i+1)%n,k=C(strata[j-1],tone*sides[i][3]*R(.94,1.055));
        tri(prev[i],row[i],row[l],k);tri(prev[i],row[l],prev[l],k.clone().multiplyScalar(R(.94,1.04)));
      }
      prev=row;
    }
    const top=V(x,h,z);
    for(let i=0;i<n;i++)tri(top,prev[(i+1)%n],prev[i],C(0xdf8952,tone*R(.94,1.04)));
    shadows.push([x,z,rx*1.47,rz*1.47]);
  }
  for(const r of rocks)mesa(r.x,r.z,r.r,r.r,r.h,true,11);
  flush(lit,true,true);
  const towers=[];
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const z=-78+i*22+R(-5,5),r=R(9,16),x=s*(45+r+R(0,5)),h=R(10,27);
    mesa(x,z,r,R(10,19),h,false,13);
    if(i%3===0)towers.push([x,h*.96,z]);
    mesa(x+s*R(9,18),z+R(-8,8),R(8,15),R(7,14),h*R(1.1,1.8),false,10);
  }
  for(const s of [-1,1])for(let i=-3;i<=3;i++){
    if(s<0&&Math.abs(i)<2)continue;
    const x=i*23+R(-5,5),z=s*R(86,105);
    mesa(x,z,R(13,22),R(11,19),R(12,34),false,13);
  }
  for(let i=0;i<22;i++){
    const a=TAU*i/22,r=R(112,133);
    mesa(cos(a)*r,sin(a)*r,R(9,21),R(9,18),R(17,42),false,9);
  }
  flush(lit,false,true);
  for(let i=0;i<290;i++){
    const s=rand()<.5?-1:1,x=s*R(44.3,54),z=R(-71,71),r=R(.16,1.18);
    const top=V(x+r*.15,r*R(.4,1.2),z),ring=[];
    for(let j=0;j<6;j++){const a=j*TAU/6;ring.push(V(x+cos(a)*r*R(.7,1),-.03,z+sin(a)*r*.8));}
    for(let j=0;j<6;j++)tri(top,ring[(j+1)%6],ring[j],C(pick([0x8e402a,0xb75c38,0xd28855]),R(.8,1.1)));
  }
  flush(lit,false,true);

  for(const s of [-1,1]){
    for(let z=-60;z<=60;z+=5)quad(V(s*42.58,.025,z-1.5),V(s*42.58,.025,z+1.5),V(s*42.77,.025,z+1.5),V(s*42.77,.025,z-1.5),0xe2bd88);
    for(let x=-40;x<=40;x+=5)quad(V(x-1.5,.027,s*61.7),V(x-1.5,.027,s*61.9),V(x+1.5,.027,s*61.9),V(x+1.5,.027,s*61.7),0xe2bd88);
    for(let z=-60;z<=60;z+=10){
      const x=s*44.1;box(x,.59,z,.48,1.18,.55,steel);box(x,1.12,z,.54,.24,.61,ivory);
      if(z<60)box(x,.55,z+5,.19,.22,9.7,gun);
    }
    for(let x=-40;x<=40;x+=8){
      box(x,.59,s*63.3,.55,1.18,.48,iron);box(x,1.11,s*63.3,.63,.24,.56,ceramic);
      if(x<40&&Math.abs(x+4)>6)box(x+4,.58,s*63.3,7.55,.25,.2,gun);
    }
  }
  flush(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),true,true);

  const vz=-116;
  box(0,13,vz,206,1.6,6,steel);box(0,14,vz,206,.55,6.5,ceramic);
  box(0,12.2,vz+2.85,206,.45,.5,iron);
  for(let x=-96;x<=96;x+=16){
    box(x,5.6,vz,2.35,11.2,3.8,gun);box(x,2,vz,3.2,4,4.6,steel);
    for(const s of [-1,1])beam(V(x,6,vz),V(x+s*5.8,12.5,vz),1.1,3.4,steel);
    box(x,11.8,vz,10,.64,4,iron);stripe(x,12.96,vz+3.05,4,.7);
    box(x,15,vz+2.7,.18,1.7,.18,iron);
  }
  box(0,15.65,vz+2.7,206,.14,.15,gun);
  function mast(x,y,z,h){
    box(x,y+.45,z,3.4,.9,3.4,iron);
    for(const s of [-1,1])beam(V(x+s*1.32,y,z),V(x+s*.25,y+h*.74,z),.27,.38,steel);
    for(let i=0;i<6;i++){
      const a=i/6,b=(i+1)/6,s=i%2?1:-1;
      beam(V(x+s*(1.3-a),y+a*h*.74,z),V(x-s*(1.3-b),y+b*h*.74,z),.13,.16,gun);
    }
    box(x,y+h*.72,z,.35,h*.56,.35,iron);
    box(x,y+h*.8,z,3.8,.2,.24,ceramic);
    box(x+1.65,y+h*.77,z,.33,2,.38,ivory);lamps.push([x,y+h+.15,z,.28]);
  }
  for(const [x,y,z] of towers)mast(x,y,z,R(8,15));
  mast(-43,14.28,vz,13);mast(62,14.28,vz,10);
  const ringPoint=(a,r,d)=>V(21+cos(a)*r,23+sin(a)*r,-96+d+cos(a)*r*.17);
  function arc(a,b,ri,ro,d,thick,k,n=4){
    const p=(u,r,z)=>ringPoint(u,r,z);
    for(let j=0;j<n;j++){
      const u=a+(b-a)*j/n,v=a+(b-a)*(j+1)/n;
      const A=p(u,ri,d),B=p(u,ro,d),D=p(v,ri,d),E=p(v,ro,d);
      const F=p(u,ri,d-thick),G=p(u,ro,d-thick),H=p(v,ri,d-thick),I=p(v,ro,d-thick);
      quad(A,B,E,D,k);quad(H,I,G,F,k);quad(B,G,I,E,k);quad(F,A,D,H,k);
      if(!j)quad(F,G,B,A,k);if(j===n-1)quad(D,E,I,H,k);
    }
  }
  arc(0,TAU,19.7,25.3,0,5.5,iron,72);
  arc(0,TAU,20.2,21.5,.35,.55,gun,72);
  for(let i=0;i<24;i++){
    const a=i*TAU/24,b=(i+1)*TAU/24;
    arc(a+.012,b-.012,21.9,25.6,.83,1.6,i%6===0?steel:i%3===0?ceramic:ivory);
    arc(a+.025,b-.025,24.76,25.05,.87,.06,i%6===0?yellow:gun,3);
    if(i%3===0)arc(a-.033,a+.033,19.4,26.2,1.13,2.3,steel,2);
    if(i%6===0)arc(a-.018,a+.018,22.1,25.5,1.18,.11,yellow,1);
  }
  for(const s of [-1,1]){
    const x=21+s*20;
    beam(V(x+s*5,0,-96),V(x,14,-96),4,7,steel);
    box(x+s*4,1.2,-96,8,2.4,10,iron);stripe(x+s*4,2,-90.95,6,.85);
  }
  flush(lit,false,true);
  for(let i=0;i<24;i++)arc(i*TAU/24+.035,(i+1)*TAU/24-.035,19.8,20.13,.44,.12,0xff713a,3);
  for(const [x,y,z,r] of lamps)box(x,y,z,r*1.4,r*1.8,r*1.4,ember);
  flush(unlit,false,false);

  const ao=canvas(128,128),grad=ao.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#351719ad');grad.addColorStop(.57,'#491e2080');grad.addColorStop(1,'#51272100');
  ao.fillStyle=grad;ao.fillRect(0,0,128,128);
  const shade=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:texture(ao),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3
  }),shadows.length);
  const dummy=new T.Object3D();
  shadows.forEach(([x,z,w,d],i)=>{
    dummy.position.set(x,.032,z);dummy.rotation.x=-PI/2;dummy.scale.set(w,d,1);dummy.updateMatrix();shade.setMatrixAt(i,dummy.matrix);
  });
  shade.renderOrder=1;scene.add(shade);

  const air=[],uv=[],params=[];
  function particle(x,y,z,w,h,type){
    const phase=rand()*TAU;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      air.push(x,y,z);uv.push(u,v);params.push(w,h,phase,type);
    }
  }
  for(let i=0;i<39;i++)particle(R(-68,68),R(.4,3.7),R(-100,65),R(5,16),R(.32,1.5),0);
  for(let i=0;i<390;i++)particle(R(-47,47),R(.25,9),R(-68,65),R(.009,.032),R(.012,.035),1);
  for(const [x,y,z] of lamps)particle(x,y,z,1.65,1.65,2);
  const ag=new T.BufferGeometry();
  for(const [name,data,size] of [['position',air,3],['uv',uv,2],['info',params,4]])
    ag.setAttribute(name,new T.Float32BufferAttribute(data,size));
  const dust=new T.Mesh(ag,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:clock},
    vertexShader:`attribute vec4 info;uniform float t;varying vec2 q;varying vec3 v;
      void main(){
        q=uv;float p=info.z,k=info.w;vec3 a=position;
        if(k<1.5){a.x+=sin(p+t*.18)*(k<.5?7.:1.7);a.y+=sin(p*3.+t*.48)*(k<.5?.18:.44);}
        vec4 mv=modelViewMatrix*vec4(a,1.);v=vec3(p,k,-mv.z);
        mv.xy+=uv*info.xy;gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`uniform float t;varying vec2 q;varying vec3 v;${noiseGLSL}
      void main(){
        float r=dot(q,q),a=0.;vec3 c=vec3(1.,.52,.235);
        if(v.y<.5){
          float f=fbm(q*vec2(2.2,4.)+vec2(v.x-t*.17,v.x));
          a=max(0.,1.-r)*smoothstep(.24,.72,f)*(.105+.044*sin(v.x+t*.37));
          a*=smoothstep(2.,12.,v.z)*(1.-smoothstep(90.,180.,v.z));
        }else if(v.y<1.5){
          c=vec3(.94,.205,.065);
          a=(1.-smoothstep(.03,1.,r))*(.35+.2*sin(t*1.4+v.x));
          a*=smoothstep(.4,2.,v.z)*(1.-smoothstep(18.,48.,v.z));
        }else{
          c=vec3(1.,.085,.012);a=exp(-r*5.)*(.42+.29*sin(t*3.+v.x));
        }
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`
  }));
  dust.frustumCulled=false;dust.renderOrder=3;scene.add(dust);
  return (time,camera)=>{
    clock.value=time;
    camera.getWorldPosition(sky.position);
    const distance=camera.isOrthographicCamera?Math.abs(sky.position.y)/.8660254:0;
    scene.fog.near=camera.isOrthographicCamera?Math.max(8,distance-26):24;
    scene.fog.far=camera.isOrthographicCamera?distance+194:253;
  };
}