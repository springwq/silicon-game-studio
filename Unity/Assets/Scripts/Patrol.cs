using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        const int PatrolCount=3;
        int PatrolHP => Round==1?6:8;
        const float Interval=4.4f;
        int patrolIndex,patrolHealth;
        Transform patrol;
        float endAt;
        bool Jamming => skyfall && patrolIndex<PatrolCount;
        bool InRange => Jamming && elapsed>=patrolIndex*Interval;
        Vector3 PatrolAt(float time)
        {
            float t=time-patrolIndex*Interval;
            float side=(patrolIndex+Round)%2==1?-1:1;
            if(Round==2)
                return new Vector3(side*(8.4f*Mathf.Cos(t*.96f)-1.25f),
                    9.1f+3.25f*Mathf.Cos(1.24f*t+patrolIndex*.63f),6.05f-2.1f*Mathf.Sin(t*1.3f));
            if(Round==3)
                return new Vector3(side*(5.8f*Mathf.Cos(t*1.48f)+1.65f),
                    8.75f-3.45f*Mathf.Sin(1.76f*t-.83f+patrolIndex*.4f),5.4f+2.1f*Mathf.Cos(t*1.6f));
            return new Vector3(side*(6.3f*Mathf.Cos(t*1.13f)+2*Mathf.Sin(Round*2)),
                7.3f+2.25f*Mathf.Sin(t*1.6f+patrolIndex*2),
                4.5f+Mathf.Cos(t*1.85f));
        }
        void BuildPatrol()
        {
            BuildCell();
            patrol=new GameObject("Jammer").transform;
            patrol.SetParent(world,false);
            var hullModel=Craft("spaceCraft6",Vector3.zero,.27f,0);
            hullModel.SetParent(patrol,false);
            hullModel.localPosition=new Vector3(0,-.6f,3.2f);
            Wheel(Ruby,0,0,.12f,1.43f,.115f);
            for(int s=-1;s<=1;s+=2) Plate(Lamp,s*1.65f,0,0,.68f,.14f,.18f);
            Plate(Navy,0,0,0,1.75f,1.75f,.27f,45);
            Plate(Lamp,0,0,-.15f,1.24f,1.24f,.17f,45);
            Plate(Pearl,0,0,-.28f,.54f,.54f,.12f,45);
            Assemble("Jammer lens",patrol,Vector3.zero);
            BuildLink();
        }
        void RenderPatrol()
        {
            RenderCell();
            patrol.gameObject.SetActive(InRange);
            if(!InRange) return;
            linkHalo.gameObject.SetActive(Resonating);
            if(Resonating) linkHalo.localRotation=Quaternion.Euler(0,0,elapsed*140);
            patrol.localPosition=PatrolAt(elapsed);
            patrol.localRotation=Quaternion.Euler(0,0,18*Mathf.Sin(elapsed*2.6f));
        }
        void PatrolShot(Sample f,int source,Vector3 muzzle)
        {
            if(CanPulse) { PulseShot(f,source,muzzle); return; }
            float along=90;
            bool connected=false;
            if(InRange && f.direction.z>.01f)
            {
                var offset=PatrolAt(f.time)-f.eye;
                float plane=offset.z/f.direction.z;
                connected=plane>0 && (offset-f.direction*plane).sqrMagnitude<=1.54f*1.54f;
                if(connected) along=plane;
            }
            Beam(muzzle,f.eye+f.direction*along,Lamp);
            if(observe || qa) TraceShot(source,connected?5:-1,0);
            if(!connected) return;
            hit=.1f;
            if(recording.tagTime[patrolIndex]<0) recording.tagTime[patrolIndex]=f.time;
            int pilot=LinkedPilot;
            if(pilot>=0) LinkHit(pilot,PatrolAt(f.time));
            else Tone(Cue.Link);
            patrolHealth=Mathf.Max(0,patrolHealth-(pilot>=0?2:1));
            if(patrolHealth==0) DestroyJammer(PatrolAt(f.time));
        }

        void DestroyJammer(Vector3 position)
        {
            if(linkedDamage)
            {
                recording.assists++;
                assisted++;
                Trace("echo-kill");
            }
            linkedDamage=false;
            Burst(position,1.8f);
            HullSound(position);
            patrolIndex++;
            cellHits=0;
            cellAt=elapsed+.28f;
            patrolHealth=PatrolHP;
            ammo=Clip;
            reload=0;
            Trace("jammer-"+patrolIndex);
        }

        void PatrolHud(float w,float h,float scale)
        {
            float cx=w/2;
            if(InRange)
            {
                var p=view.WorldToScreenPoint(patrol.position);
                if(p.z>0 && p.x>=0 && p.x<=Screen.width)
                {
                    float x=Mathf.Clamp(p.x/scale,85,w-85),y=MarkerHeight(x,h-p.y/scale,w,h);
                    bool linkedNow=Resonating;
                    Label(x,y,148,linkedNow?L("回放联击 x2","ECHO x2"):
                        L("干扰机   ","JAMMER   ")+(patrolIndex+1)+" / 3",linkedNow?Ice:Gold);
                    float step=144f/PatrolHP;
                    for(int j=0;j<PatrolHP;j++) Panel(new Rect(x-72+j*step,y+17,step-2,5),j<patrolHealth?(linkedNow?Ice:Gold):Ink);
                }
                else Label(cx+(p.x>Screen.width/2?1:-1)*(cx-110),h/2,150,
                    p.x>Screen.width/2?L("向右   >","RIGHT   >"):L("<   向左","<   LEFT"),Gold);
            }
            string task=InRange?L("瞄准空中金色光锁，击落干扰机","TRACK THE GOLD AIRBORNE LOCK"):
                L("干扰机接近   /   ","INBOUND   /   ")+(patrolIndex*Interval-elapsed).ToString("0.0")+"s";
            if(Resonating)
                task=L("跟着过去的你开火    /    双倍伤害","FIRE WITH YOUR ECHO    /    DOUBLE DAMAGE");
            if(CanPulse)
            {
                PulseHud(w,h,scale);
                task=L("电池 2 发   /   充能 Q，下一架耐久减半","CELL x2   /   REFILL Q + HALVE JAMMER HP");
            }
            else if(!InRange && cellHits==2)
                task=L("脉冲命中   /   冲刺已恢复，下一架只需 ","EMP   /   DASH READY   /   ")+(PatrolHP/2)+L(" 发"," HITS NEXT");
            if(Threatened && danger.gameObject.activeSelf) task=StrikeTip;
            Label(cx,Round==1?h-110:h-66,520,task,Gold,18);
        }
    }
}
