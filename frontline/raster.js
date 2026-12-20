// Offline fallback for drivers without WebGL 2. Rasterize the same world, actors,
// articulated weapons and cameras into a bounded CPU colour/depth buffer.
import * as T from 'three'
import sky from './art/sky.png'
export function raster(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}), bg=new Image()
 bg.src=sky
 let W,H,image,pixels,depth,background
 const matrix=new T.Matrix4(),view=new T.Matrix4(),normal=new T.Matrix3()
 const frustum=new T.Frustum()
 const out=new Float64Array(9)
 const textures=new WeakMap()
 const lut=Array.from({length:4096},(_,i)=>Math.min(255,Math.round(255*Math.pow(i/2048,1/2.2))))
 const ramp=v=>lut[Math.min(4095,Math.max(0,(v*2048)|0))]
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,tint,tex,uv,i,j,k){
   const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay
   const det=dx*ey-dy*ex
   if(det>=-.03)return
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.max(ax,bx,cx)|0)
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.max(ay,by,cy)|0)
   if(x0>x1||y0>y1)return
   const da=ey/det,db=-dy/det
   for(let y=y0;y<=y1;y++){
     let a=((x0-ax)*ey-(y-ay)*ex)/det,b=((y-ay)*dx-(x0-ax)*dy)/det
     for(let x=x0,idx=y*W+x;x<=x1;x++,idx++,a+=da,b+=db){
       const c=1-a-b
       if(a<-.0001||b<-.0001||c<-.0001)continue
       const z=c*az+a*bz+b*cz
       if(z>depth[idx])continue
       depth[idx]=z
       if(tex){
         const u=uv[2*i]*c+uv[2*j]*a+uv[2*k]*b
         const v=uv[2*i+1]*c+uv[2*j+1]*a+uv[2*k+1]*b
         pixels[idx]=tex.data[((1-v)*(tex.h-1)|0)*tex.w+(u*(tex.w-1)|0)]
       }else pixels[idx]=tint
     }
   }
 }
 function draw(obj){
   if(!obj.isMesh||obj.material.isShaderMaterial||obj.material.visible===false)return
   if(obj.frustumCulled&&!frustum.intersectsObject(obj))return
   const geo=obj.geometry,m=obj.material
   const {position,color,uv,pbr}=geo.attributes
   const pos=position.array,n=geo.attributes.normal?.array,colors=color?.array,idx=geo.index?.array
   const len=idx?.length||position.count
   let tex
   if(m.map?.image?.getContext){
     if(!textures.has(m.map)){
       const w=Math.min(m.map.image.width,768),h=Math.min(m.map.image.height,1024)
       const small=document.createElement('canvas');small.width=w;small.height=h
       const c=small.getContext('2d');c.drawImage(m.map.image,0,0,w,h)
       textures.set(m.map,{w,h,data:new Uint32Array(c.getImageData(0,0,w,h).data.buffer)})
     }
     tex=textures.get(m.map)
   }
   const f=matrix.multiplyMatrices(view,obj.matrixWorld).elements
   const mat=normal.getNormalMatrix(obj.matrixWorld).elements
   const nx=-mat[0]*.47+mat[1]*.8-mat[2]*.35,ny=-mat[3]*.47+mat[4]*.8-mat[5]*.35,nz=-mat[6]*.47+mat[7]*.8-mat[8]*.35
   for(let t=0;t<len;t+=3){
     const a=idx?idx[t]:t,b=idx?idx[t+1]:t+1,c=idx?idx[t+2]:t+2
     let clipped=false
     for(let q=0;q<3;q++){
       const l=(q===0?a:q===1?b:c)*3,x=pos[l],y=pos[l+1],z=pos[l+2]
       const w=f[3]*x+f[7]*y+f[11]*z+f[15]
       if(w<=.025){clipped=true;break}
       out[q*3]=(1+(f[0]*x+f[4]*y+f[8]*z+f[12])/w)*W*.5
       out[q*3+1]=(1-(f[1]*x+f[5]*y+f[9]*z+f[13])/w)*H*.5
       out[q*3+2]=(f[2]*x+f[6]*y+f[10]*z+f[14])/w
     }
     if(clipped)continue
     const l=a*3,light=m.isMeshBasicMaterial||!n?1:.49+Math.max(0,n[l]*nx+n[l+1]*ny+n[l+2]*nz)*.86+(pbr?.array[l+2]||0)
     const r=ramp(light*(colors?colors[l]:m.color.r)),g=ramp(light*(colors?colors[l+1]:m.color.g)),bval=ramp(light*(colors?colors[l+2]:m.color.b))
     triangle(out[0],out[1],out[2],out[3],out[4],out[5],out[6],out[7],out[8],0xff000000|(bval<<16)|(g<<8)|r,tex,uv?.array,a,b,c)
   }
 }
 return {
   shadowMap:{},autoClear:true,setPixelRatio(){},
   setSize(w,h){
     background=null
     W=canvas.width=Math.min(840,w);H=canvas.height=Math.round(W*h/w)
     image=ctx.createImageData(W,H);pixels=new Uint32Array(image.data.buffer);depth=new Float32Array(W*H)
   },
   clearDepth(){depth.fill(Infinity)},
   render(scene,camera){
     if(this.autoClear){
       this.clearDepth()
       if(bg.naturalWidth){
         if(!background){
           ctx.drawImage(bg,0,0,W,H)
           background=new Uint32Array(ctx.getImageData(0,0,W,H).data.buffer)
         }
         pixels.set(background)
       }else pixels.fill(0xfff3be88)
     }
     camera.updateMatrixWorld();scene.updateMatrixWorld()
     view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
     frustum.setFromProjectionMatrix(view)
     scene.traverseVisible(draw)
     ctx.putImageData(image,0,0)
   }
 }
}
