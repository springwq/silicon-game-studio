import squad from './art/squad.png'

// The first living unit of each class is the same one the roster takes over.
export const heroFor=(s,kind)=>s.units.find(a=>a.speed&&!a.team&&a.kind===kind&&a.hp>0)

export function portraits(parent,kinds){
 const pins=kinds.map((kind,i)=>{
   const el=document.createElement('span')
   el.className='face hero-pin'
   el.dataset.index=i
   el.dataset.hero=kind
   el.setAttribute('aria-hidden','true')
   el.hidden=true
   parent.prepend(el)
   return {el,kind}
 })
 // Downsample the roster sheet once. Scaling 724px faces straight to 22px
 // makes their eyes and outlines break up on standard-density displays.
 const image=new Image()
 image.onload=()=>{
   const strip=document.createElement('canvas')
   const scaled=size=>{
     strip.width=size*kinds.length;strip.height=size
     const ctx=strip.getContext('2d')
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(image,0,0,strip.width,strip.height)
     return 'url('+strip.toDataURL()+')'
   }
   document.body.style.setProperty('--squad',scaled(116))
   const thumbnail=scaled(44)
   for(const {el} of pins)el.style.backgroundImage=thumbnail
 }
 image.src=squad
 const offsets=[[0,-21],[-30,-21],[30,-21],[0,-51],[-30,-51],[30,-51],[-60,-21],[60,-21]]
 function hide(){
   for(const {el} of pins)el.hidden=true
 }
 function draw(g,s,bars,route,selected,dt){
   const placed=[]
   for(const pin of pins){
     const unit=heroFor(s,pin.kind)
     const bar=unit&&bars.find(b=>b.unit===unit)
     if(!bar){pin.el.hidden=true;continue}
     const fresh=pin.unit!==unit||pin.el.hidden
     pin.cooldown=fresh?0:Math.max(0,pin.cooldown-dt)
     if(!pin.cooldown){
       // Keep a usable slot even if a slightly closer one becomes available.
       let best=Infinity,slot
       for(const offset of offsets){
         const [dx,dy]=offset,x=bar.x+dx,y=bar.y+dy
         let penalty=0
         if(x<15||y<15||x>innerWidth-15||y>innerHeight-15)penalty+=500
         if(placed.some(p=>Math.hypot(x-p.x,y-p.y)<30))penalty+=300
         if(bars.some(b=>Math.abs(b.y-y)<18&&Math.abs(b.x-x)<b.width/2+15))penalty+=200
         if(route?.some((b,i)=>{
           if(!i)return false
           const a=route[i-1],vx=b.x-a.x,vy=b.y-a.y
           const t=Math.max(0,Math.min(1,((x-a.x)*vx+(y-a.y)*vy)/(vx*vx+vy*vy||1)))
           return Math.hypot(x-a.x-t*vx,y-a.y-t*vy)<18
         }))penalty+=100
         const score=penalty+Math.hypot(dx,dy)-(!fresh&&pin.slot===offset?60:0)
         if(score<best){slot=offset;best=score}
       }
       if(!fresh&&slot!==pin.slot)pin.cooldown=.5
       pin.slot=slot
     }
     // Interpolate relative to the unit, so panning never leaves pins behind.
     const [dx,dy]=pin.slot
     const t=fresh?1:Math.min(1,dt*140/(Math.hypot(dx-pin.dx,dy-pin.dy)||1))
     pin.x=bar.x+(fresh?dx:pin.dx+(dx-pin.dx)*t)
     pin.y=bar.y+(fresh?dy:pin.dy+(dy-pin.dy)*t)
     pin.bar=bar
     pin.unit=unit
     placed.push(pin)
   }
   // Share collision correction across both portraits while paths cross.
   for(let pass=0;pass<6;pass++){
     let separated=true
     for(let i=0;i<placed.length;i++)for(let j=0;j<i;j++){
       const a=placed[i],b=placed[j]
       const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)
       if(d>=29)continue
       const push=(29-d)/2,x=d?dx/d*push:push,y=d?dy/d*push:0
       a.x+=x;a.y+=y;b.x-=x;b.y-=y
       separated=false
     }
     if(separated)break
   }
   for(const pin of placed){
     const {bar,unit,el}=pin
     pin.dx=pin.x-bar.x
     pin.dy=pin.y-bar.y
     el.hidden=false
     el.classList.toggle('picked',selected.includes(unit))
     el.style.transform='translate('+(pin.x-13)+'px,'+(pin.y-13)+'px)'
     g.beginPath();g.moveTo(pin.x,pin.y);g.lineTo(bar.x,bar.y-5)
     g.lineWidth=3;g.strokeStyle='#081a32';g.stroke()
     g.lineWidth=1;g.strokeStyle='#67ecff';g.stroke()
   }
 }
 function hit(x,y){
   return pins.find(p=>!p.el.hidden&&Math.hypot(p.x-x,p.y-y)<=13)?.unit
 }
 return {draw,hit,hide}
}
