using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        sealed class Hunter
        {
            public Transform body,laser;
            public Vector3 pos,mark;
            public int health,target,capacity;
            public Transform crown,armor;
            public bool shielded;
            public float ready,shot;
        }
        readonly Hunter[] hunters=new Hunter[3];
        readonly float[] noise=new float[3];
        const int HunterHP=11;
        const float PickupTime=1.25f,EvacTime=1.85f;
        const string SortieKey="tern.freight";
        int sortie,diverted,eliminated,flanks,exitSide;
        float secure,evac,invulnerable;
        Vector3 survivor;
        bool carrying;
        bool SignalMission => mission==Mission.Signal;
        static float Flat(Vector3 a,Vector3 b) => new Vector2(a.x-b.x,a.z-b.z).magnitude;
        static bool OnRail(Vector3 p) => p.x<=-11 && p.x>=-16;
        void ResetSignal()
        {
            diverted=eliminated=flanks=0;
            secure=evac=invulnerable=0;
            exitSide=-1;
            carrying=false;
            endAt=Limit;
            eye=new Vector3(0,1.72f,-16);
            pitch=-3;
            hp=4;
            if(ControlMatch) { BeginControl(); return; }
            if(Bounty) { BeginBounty(); return; }
            survivor=new Vector3(sortie==1?-5:sortie==2?5:0,0,6);
            safeZone.position=engineer.position=survivor;
            safeZone.gameObject.SetActive(true);
            engineer.gameObject.SetActive(true);
            medkit.gameObject.SetActive(false);
            for(int i=0;i<3;i++)
            {
                var b=hunters[i];
                b.pos=new Vector3((i-1)*9,3.4f,i==1?14:5);
                b.body.position=b.pos;
                b.body.rotation=Quaternion.Euler(0,180,0);
                b.body.gameObject.SetActive(true);
                b.laser.gameObject.SetActive(false);
                b.health=b.capacity=HunterHP;
                b.target=-1;
                b.ready=1.25f+.38f*i;
                b.shot=0;
                noise[i]=-10;
            }
        }

        bool Walkable(Vector3 p)
        {
            if(Mathf.Abs(p.x)>16 || p.z< -18 || p.z>20.5f) return false;
            if(OnRail(p) && p.y<1.72f+RailHeight(p.z)-.25f) return false;
            foreach(var c in stacks)
                if(Mathf.Abs(p.x-c.center.x)<c.extents.x+.39f && Mathf.Abs(p.z-c.center.z)<c.extents.z+.39f) return false;
            return true;
        }
        void CrossYard(Vector3 start)
        {
            var delta=eye-start;
            int steps=Mathf.Max(1,Mathf.CeilToInt(delta.magnitude/.16f));
            delta/=steps;
            eye=start;
            for(int i=0;i<steps;i++)
            {
                var p=eye;
                p.x+=delta.x;
                if(Walkable(p)) eye=p;
                p=eye;
                p.z+=delta.z;
                if(Walkable(p)) eye=p;
                eye.y=1.72f+(OnRail(eye)?RailHeight(eye.z):0);
            }
        }

        float SightDistance(Vector3 from,Vector3 aim,float limit)
        {
            var ray=new Ray(from,aim);
            foreach(var c in stacks)
                if(c.IntersectRay(ray,out float d)) limit=Mathf.Min(d,limit);
            if(aim.y<0) limit=Mathf.Min(limit,-from.y/aim.y);
            // Intersect the three inclined deck segments as half spaces.
            if(from.x<=-11 || from.x+aim.x*limit<=-11)
            {
                for(int i=0;i<3;i++)
                {
                    float lo=i==0?-13:i==1?-5:5,hi=i==0?-5:i==1?5:13;
                    float enter=0,leave=limit;
                    bool ClipPlane(float start,float v)
                    {
                        if(Mathf.Abs(v)<.00001f) return start>=0;
                        if(v>0) enter=Mathf.Max(enter,-start/v);
                        else leave=Mathf.Min(leave,-start/v);
                        return enter<=leave;
                    }
                    float slope=(RailHeight(hi)-RailHeight(lo))/(hi-lo);
                    if(ClipPlane(-11-from.x,-aim.x) && ClipPlane(from.x+16,aim.x) &&
                        ClipPlane(from.z-lo,aim.z) && ClipPlane(hi-from.z,-aim.z) &&
                        ClipPlane(RailHeight(lo)+(from.z-lo)*slope-from.y,aim.z*slope-aim.y))
                        limit=enter;
                }
            }
            return limit;
        }
        bool VisibleFrom(Vector3 a,Vector3 b)
        {
            var v=b-a;
            // Keep the distance calculation separate from the vector argument.
            // The inline comparison incorrectly hides clear targets on x86_64.
            float length=v.magnitude;
            if(length<.01f) return true;
            Vector3 direction=v/length;
            float reach=SightDistance(a,direction,length);
            return reach>=length-.01f;
        }
        void SignalShot(Sample f,int source,bool pierce=false)
        {
            bool live=source==history.Count;
            noise[source]=elapsed;
            var muzzle=f.eye+f.direction*.72f+Vector3.Cross(Vector3.up,f.direction)*.19f-Vector3.up*.18f;
            if(live) Tone(Cue.Rifle);
            else WorldSound(muzzle,sounds[(int)Cue.Echo],.1f);
            float range=SightDistance(f.eye,f.direction,65);
            int victim=-1;
            for(int i=0;i<hunters.Length;i++)
            {
                var b=hunters[i];
                if(b.health<=0) continue;
                var delta=b.pos-f.eye;
                float along=Vector3.Dot(delta,f.direction);
                float miss=(delta-along*f.direction).sqrMagnitude;
                if(along<=0 || miss>1.1f) continue;
                float front=Mathf.Max(.1f,along-Mathf.Sqrt(1.1f-miss));
                if(front>=range) continue;
                range=front;
                victim=i;
            }
            Beam(muzzle,f.eye+f.direction*range,live?Lamp:Aqua,pierce?.24f:.038f);
            if(victim<0)
            {
                if(qa || observe) TraceShot(source,-1,0);
                return;
            }
            var target=hunters[victim];
            bool flank=Vector3.Dot(target.body.forward,(f.eye-target.pos).normalized)<.45f;
            if(Bounty && target.shielded)
            {
                if(pierce) Crack(target,"pierce");
                else
                {
                    if(qa || observe) TraceShot(source,victim+10,0);
                    if(elapsed>=pingUntil) { Tone(Cue.Impact); Trace("deflected"); }
                    pingUntil=elapsed+.38f;
                    return;
                }
            }
            int damage=Mathf.Min(target.health,pierce?HunterHP:flank?3:1);
            if(qa || observe) TraceShot(source,victim+10,damage);
            target.health-=damage;
            if(live)
            {
                hit=impactFlash=.11f;
                echoImpact=flank;
                if(flank && flanks++==0) Trace("side-hit");
                Tone(flank?Cue.LinkBurst:Cue.Link);
            }
            if(target.health>0) return;
            DownHunter(target,live,flank);
        }

        void DownHunter(Hunter target,bool live,bool flank)
        {
            target.body.gameObject.SetActive(false);
            target.laser.gameObject.SetActive(false);
            Burst(target.pos,1.65f);
            HullSound(target.pos);
            eliminated++;
            Trace(live?"hunter-down":"echo-takedown");
            if(Bounty) PayHunter(target,flank);
        }

        bool PilotAt(int id,out Vector3 p)
        {
            p=eye;
            if(id==history.Count) return true;
            var t=history[id];
            if(t.cursor<1 || t.cursor>=t.frames.Count) return false;
            p=t.frames[t.cursor-1].eye;
            return true;
        }

        void Hunt(int i,float dt)
        {
            var b=hunters[i];
            if(b.health<=0) return;
            bool locked=b.shot>0;
            int choice=-1;
            float best=float.NegativeInfinity;
            Vector3 goal=eye;
            if(!locked)
            {
                for(int j=0;j<=history.Count;j++)
                {
                    if(!PilotAt(j,out var pilot) || !VisibleFrom(b.pos,pilot)) continue;
                    float sound=elapsed-noise[j];
                    float threat=(sound<1.6f?33-9*sound:0)-Flat(b.pos,pilot)+(j==b.target?2:0);
                    if(threat>best) { best=threat; choice=j; goal=pilot; }
                }
                b.target=choice;
                if(choice>=0 && elapsed>=b.ready)
                {
                    b.shot=elapsed+(Bounty?.99f-.08f*(contract-1):.96f);
                    b.mark=goal;
                    locked=true;
                    if(choice==history.Count) WorldSound(b.pos,sounds[(int)Cue.Incoming],.14f);
                }
                else
                {
                    // A hunter without line of sight leaves its lane to flank the stack.
                    var offset=new Vector3((i-1)*5,0,6+Mathf.Sin(elapsed*1.4f+i)*2.6f);
                    var destination=goal+offset;
                    if(choice<0) destination.x=goal.x+(i==0?-10:i==2?10:Mathf.Sin(elapsed)*8);
                    destination.x=Mathf.Clamp(destination.x,-14,14);
                    destination.z=Mathf.Clamp(destination.z,-12,19);
                    destination.y=b.pos.y;
                    b.pos=Vector3.MoveTowards(b.pos,destination,dt*(choice<0?4.7f:3.35f));
                }
            }
            b.pos.y=4.8f+.36f*Mathf.Sin(elapsed*2.6f+i*2);
            b.body.position=b.pos;
            if(Bounty && b.shielded)
            {
                if(Flat(eye,b.pos)<9 && VisibleFrom(eye,b.pos)) Crack(b,"close");
                else b.armor.localRotation=Quaternion.Euler(0,0,elapsed*66);
            }
            if(locked)
            {
                if(b.shot-elapsed>.39f && PilotAt(b.target,out var pilot) && VisibleFrom(b.pos,pilot)) b.mark=pilot;
                goal=b.mark;
            }
            b.body.rotation=Quaternion.RotateTowards(b.body.rotation,Quaternion.LookRotation(goal-b.pos),dt*140);
            b.laser.gameObject.SetActive(locked);
            if(!locked) return;
            Vector3 dir=(b.mark-b.pos).normalized;
            float span=SightDistance(b.pos,dir,Vector3.Distance(b.pos,b.mark));
            b.laser.SetPositionAndRotation(b.pos,Quaternion.LookRotation(dir));
            float thickness=b.shot-elapsed<.39f?2.4f:1;
            b.laser.localScale=new Vector3(thickness,thickness,Mathf.Max(0,span-1.25f));
            if(elapsed<b.shot) return;
            b.laser.gameObject.SetActive(false);
            b.shot=0;
            b.ready=elapsed+1.13f+i*.19f;
            Beam(b.pos,b.pos+dir*span,Ruby,.18f);
            WorldSound(b.pos,sounds[(int)Cue.Rifle],.24f);
            if(b.target!=history.Count)
            {
                if(++diverted==1) Trace("echo-divert");
            }
            else if(elapsed>=invulnerable && Flat(eye,b.mark)<1.75f && VisibleFrom(b.pos,eye))
            {
                if(Sheltered(eye))
                {
                    Tone(Cue.Link);
                    Trace("shield-block");
                    return;
                }
                hp=Mathf.Max(0,hp-(Bounty && b.capacity>HunterHP?2:1));
                if(Bounty) chain=0;
                damageFlash=1;
                invulnerable=elapsed+.5f;
                Tone(Cue.Hurt);
                Trace("hurt");
            }
        }

        void SignalTick(float dt)
        {
            CrewTick();
            for(int i=0;i<3;i++) Hunt(i,dt);
            if(hp<=0) { if(Bounty) EndAttempt(); else Rewind(); return; }
            if(Bounty) { BountyTick(dt); return; }
            if(!carrying)
            {
                float distance=Flat(eye,survivor);
                engineer.gameObject.SetActive(distance>1.03f);
                if(distance>1.03f) engineer.rotation=Quaternion.LookRotation((survivor-eye)+Vector3.up*eye.y);
                secure=distance<=2.15f?secure+dt:0;
                if(secure<PickupTime) return;
                carrying=true;
                engineer.gameObject.SetActive(false);
                safeZone.gameObject.SetActive(false);
                medkit.gameObject.SetActive(true);
                Tone(Cue.Sync);
                ammo=Clip;
                dash=reload=0;
                Trace("pickup");
            }
            int side=Flat(eye,gates[0])<2.75f?0:Flat(eye,gates[1])<2.75f?1:-1;
            if(side!=exitSide) evac=0;
            exitSide=side;
            if(side<0) return;
            evac+=dt;
            if(evac<EvacTime) return;
            Tone(Cue.Clear);
            Trace(side==0?"evac-west":"evac-east");
            SetStage(Stage.Victory);
            Trace("victory");
        }
    }
}
