import * as T from 'three'
import {building} from './rules.js'

// Keep a single shell per side. Erode it from the crown when the power cuts out.
export function canopy(color){
  const material=new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{tint:{value:new T.Color(color)},charge:{value:1},time:{value:0},hit:{value:0}},
    vertexShader:`
      varying vec3 local, n, view;
      void main(){
        local=position;
        n=normalMatrix*normal;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        view=-pos.xyz;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec3 local,n,view;
      uniform vec3 tint;
      uniform float charge,time,hit;
      void main(){
        vec3 p=normalize(local);
        float rim=pow(1.-abs(dot(normalize(n), normalize(view))),2.4);
        // Project a geodesic disk to avoid a seam in the pattern.
        vec2 q=p.xz*8./(1.+p.y);
        vec2 grid=vec2(1.,1.73205);
        vec2 a=mod(q,grid)-grid*.5;
        vec2 b=mod(q+grid*.5,grid)-grid*.5;
        vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
        float d=max(cell.x,dot(cell,vec2(.5,.866025)));
        float edge=smoothstep(.452-fwidth(d),.49,d);
        float y=p.y+.024*sin(4.*q.x+time*3.)+.018*cos(q.y*5.);
        float cut=charge*1.16-.08-y;
        if(cut<=0.)discard;
        float arc=1.-smoothstep(0.,.06,cut);
        float band=pow(max(0.,cos(p.y*6.28-time*1.25)),20.);
        float light=.06+.6*rim+.17*edge+.14*band+.44*hit+arc;
        gl_FragColor=vec4(mix(tint,vec3(1.),clamp(.6*arc+.26*rim+.35*hit,0.,1.)),min(.94,light));
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(new T.SphereGeometry(1,52,24,0,2*Math.PI,0,Math.PI/2),material)
}

export function defenses(scene,webgl,reduced,colors){
  const sides=colors.map(color=>{
    const ring=new T.Mesh(new T.RingGeometry(7.2,7.52,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color}))
    scene.add(ring)
    const shell=webgl?canopy(color):null
    if(shell){
      shell.scale.set(7.5,9,7.5)
      scene.add(shell)
    }
    return {ring,shell}
  })
  return (s,dt)=>{
    sides.forEach(({ring,shell},team)=>{
      const hq=building(s,team,'hq')
      const powered=!!hq&&!s.blackout[team]
      ring.visible=powered
      if(!hq){if(shell)shell.visible=false;return}
      ring.position.set(hq.x,.1,hq.z)
      if(!shell)return
      const u=shell.material.uniforms
      const level=Number(powered)
      u.charge.value=reduced||s.t<.2?level:T.MathUtils.damp(u.charge.value,level,4,dt)
      u.time.value=reduced?0:s.t
      u.hit.value=reduced?0:Math.min(1,hq.flash*7)
      shell.position.copy(ring.position)
      shell.visible=u.charge.value>.04
    })
  }
}
