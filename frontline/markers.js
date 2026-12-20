import {heroFor} from './portraits.js'

export function unitMarkers(layer,heroes){
 const active=new Map()
 let frame=0
 function show(s,unit,x,y){
   const index=heroes.indexOf(unit.kind)
   if(unit.team&&index<0)return
   const portrait=!unit.team&&index>=0&&unit===heroFor(s,unit.kind)
   let mark=active.get(unit)
   if(!mark){
     const el=document.createElement('span')
     el.dataset.kind=unit.kind
     el.dataset.index=index
     el.className='unit-mark '+(unit.team?'enemy':'ally')
     layer.append(el)
     mark={el}
     active.set(unit,mark)
   }
   mark.frame=frame
   const {el}=mark
   el.classList.toggle('face',portrait)
   // Enemy icons sit above the health strip. Friends have no health strip.
   y-=unit.team?17:6
   el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
   el.style.opacity=!unit.team&&Math.hypot(x-innerWidth/2,y-innerHeight/2)<60?'.33':'1'
 }
 function finish(){
   for(const [unit,mark] of active){
     if(mark.frame===frame)continue
     mark.el.remove()
     active.delete(unit)
   }
   frame++
 }
 return {show,finish}
}
