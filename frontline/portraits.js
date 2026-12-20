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
 function draw(g,s,bars,route,selected){
   const placed=[]
   for(const pin of pins){
     const {el,kind}=pin
     const unit=heroFor(s,kind)
     const bar=unit&&bars.find(b=>b.unit===unit)
     if(!bar){el.hidden=true;continue}
     let best=Infinity
     for(const [dx,dy] of offsets){
       const x=Math.round(bar.x+dx),y=Math.round(bar.y+dy)
       if(placed.some(p=>Math.hypot(x-p.x,y-p.y)<30))continue
       let score=Math.hypot(dx,dy)
       if(x<15||y<15||x>innerWidth-15||y>innerHeight-15)score+=500
       if(bars.some(b=>Math.abs(b.y-y)<18&&Math.abs(b.x-x)<b.width/2+15))score+=200
       // Keep the gold route clear even where it turns north.
       if(route?.some((b,i)=>{
         if(!i)return false
         const a=route[i-1],vx=b.x-a.x,vy=b.y-a.y
         const t=Math.max(0,Math.min(1,((x-a.x)*vx+(y-a.y)*vy)/(vx*vx+vy*vy||1)))
         return Math.hypot(x-a.x-t*vx,y-a.y-t*vy)<18
       }))score+=100
       if(score<best){pin.x=x;pin.y=y;best=score}
       if(score===21)break
     }
     placed.push(pin)
     pin.unit=unit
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
