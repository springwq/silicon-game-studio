using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        Transform cell;
        int cellHits;
        float cellAt;
        bool CanPulse => Jamming && !InRange && patrolIndex>0 && elapsed>=cellAt && cellHits<2;
        Vector3 CellPosition(float t)
        {
            float sign=(patrolIndex+Round)%2==1?-1:1;
            return new Vector3(sign*7.6f,7.5f+.45f*Mathf.Sin((t-cellAt)*3),6.3f);
        }

        void BuildCell()
        {
            Wheel(Aqua,0,0,0,1.32f,.085f,32);
            Plate(Navy,0,0,0,1.65f,1.65f,.5f,45);
            Plate(Aqua,0,0,-.3f,1.33f,1.33f,.18f,45);
            Plate(Blue,0,0,-.42f,.93f,.93f,.15f,45);
            Plate(Pearl,0,.2f,-.53f,.24f,.69f,.12f,-28);
            Plate(Pearl,0,-.2f,-.53f,.24f,.69f,.12f,-28);
            for(int side=-1;side<=1;side+=2)
                Plate(Aqua,1.59f*side,0,0,.18f,.94f,.16f);
            cell=Assemble("Pulse cell",world,Vector3.zero).transform;
        }

        void RenderCell()
        {
            cell.gameObject.SetActive(CanPulse);
            if(!CanPulse) return;
            cell.position=CellPosition(elapsed);
            cell.localRotation=Quaternion.Euler(0,0,Mathf.Sin((elapsed-cellAt)*4)*9);
        }

        void PulseShot(Sample f,int source,Vector3 muzzle)
        {
            var position=CellPosition(f.time);
            var offset=position-f.eye;
            float plane=f.direction.z>.01f?offset.z/f.direction.z:-1;
            bool hitCell=plane>0 && (offset-f.direction*plane).sqrMagnitude<=1.45f*1.45f;
            Beam(muzzle,f.eye+f.direction*(hitCell?plane:90),hitCell?Aqua:Lamp);
            if(observe || qa) TraceShot(source,hitCell?6:-1,0);
            if(!hitCell) return;
            hit=.12f;
            if(++cellHits<2) { Tone(Cue.Link); return; }
            dash=reload=0;
            focusReady=true;
            ammo=Clip;
            patrolHealth=PatrolHP/2;
            Wheel(Aqua,0,0,0,1.45f,.1f);
            var wave=Assemble("EMP",world,position);
            wave.AddComponent<Debris>().Init(.38f,4.5f);
            Temporary(wave,.38f);
            WorldSound(position,field,.36f);
            Tone(Cue.Reflect);
            Trace("pulse");
        }

        // Keep world labels out of the lane map, the sync timer and the reticle.
        float MarkerHeight(float x,float y,float w,float h)
        {
            float above=y-82;
            if(above<120 || (x<315 && above<202) ||
               (Mathf.Abs(x-w/2)<110 && Mathf.Abs(above-h/2)<40))
                return Mathf.Clamp(y+80,125,h-172);
            return Mathf.Min(above,h-172);
        }

        void PulseHud(float w,float h,float scale)
        {
            var p=view.WorldToScreenPoint(cell.position);
            if(p.z<=0 || p.x<0 || p.x>Screen.width || p.y<0 || p.y>Screen.height)
            {
                float side=Vector3.Dot(cell.position-eye,view.transform.right);
                Label(side<0?121:w-121,h*.5f,166,side<0?L("<   电池","<   CELL"):L("电池   >","CELL   >"),Ice);
                return;
            }
            float x=Mathf.Clamp(p.x/scale,95,w-95),y=MarkerHeight(x,h-p.y/scale,w,h);
            Label(x,y,158,L("电池  ","CELL  ")+cellHits+" / 2",Ice);
            for(int i=0;i<2;i++) Panel(new Rect(x-78+i*79,y+17,77,5),i<cellHits?Ice:Steel);
        }

        void LaneHud()
        {
            int lane=eye.x<=-Lane?0:eye.x>=Lane?2:1;
            int goal=Round==1?-1:Round==3?1:history[0].bank==0?2:0;
            for(int i=0;i<3;i++)
            {
                float x=30+67*i;
                bool ready=goal==i || (goal<0 && i!=1);
                Panel(new Rect(x,96,64,32),lane==i?Ice:Ink);
                string name=i==0?L("左","L"):i==2?L("右","R"):L("中","C");
                Text(new Rect(x,96,64,32),name,17,lane==i?Ink:Color.white,TextAnchor.MiddleCenter);
                if(ready) Panel(new Rect(x,128,64,4),Gold);
            }
            if(Round==1 || !Jamming) return;
            float t=history[0].firstHit;
            if(Round==3) t=Mathf.Max(t,history[1].firstHit);
            string side=goal==1?L("中央","CENTRE"):goal==0?L("左翼","LEFT"):L("右翼","RIGHT");
            float left=t-elapsed;
            string when=left>0?left.ToString("0.0")+"s":left>=-RelayWindow?L("开火","GO"):L("E 重录","RETAKE");
            Label(130,158,200,side+L(" 同步  "," SYNC  ")+when,lane==goal?Ice:Gold,16);
        }
    }
}
