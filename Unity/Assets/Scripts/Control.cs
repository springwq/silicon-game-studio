using System.Collections.Generic;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        // Ownership follows the suit. A swap never refills a magazine, moves
        // a pilot out of danger or erases a cooldown.
        sealed class Pilot
        {
            public int id, life, rounds, volley;
            public int Kit => id%3;
            public bool RedTeam => id>=3;
            public int Capacity => Kit==1?235:Kit==0?150:130;
            public Transform model;
            public bool flank;
            public readonly Transform[] legs=new Transform[2];
            public Vector3 pos;
            public Vector3 Chest => pos-Vector3.up*.43f;
            public float facing, skillAt, dashAt, shotAt, loadAt, spawnAt, safeUntil, rushUntil, pace;
        }
        readonly Pilot[] squad=new Pilot[6];
        readonly Transform[] tideLights=new Transform[4];
        static readonly Vector3 station=new Vector3(0,0,2);
        const float ZoneRadius=4.7f;
        float blueScore,redScore,charge,surgeEnd,swapAt,noticeUntil;
        int kills,rallies,returns,zoneState,restored,takeovers,sidePushes;
        int tether=-1,noticeKit;
        bool allyLost;
        float dangerBearing;
        bool bothInside => zoneState==3;
        string Notice => (allyLost?L("我方阵亡  ","ALLY DOWN  "):L("击破  ","DOWN  "))+PilotName(noticeKit);
        bool Inside(Pilot p) => p.life>0 && Flat(p.pos,station)<=ZoneRadius;

        void BeginControl()
        {
            foreach(var h in hunters)
            {
                h.body.gameObject.SetActive(false);
                h.laser.gameObject.SetActive(false);
            }
            foreach(var pad in landing) pad.gameObject.SetActive(false);
            engineer.gameObject.SetActive(false);
            medkit.gameObject.SetActive(false);
            safeZone.gameObject.SetActive(false);
            blueScore=redScore=charge=surgeEnd=swapAt=noticeUntil=0;
            kills=rallies=returns=zoneState=restored=takeovers=sidePushes=0;
            tether=-1;
            echoImpact=false;
            BuildApproach();
            for(int i=0;i<6;i++)
            {
                var p=squad[i]=new Pilot{id=i};
                p.model=Suit(i%3,world,i<3,i>=3,p.legs);
                p.model.localScale=Vector3.one*.93f;
                p.model.gameObject.SetActive(false);
                Respawn(p);
            }
            for(int side=0;side<4;side++)
            {
                Color tint=side==0?Lamp:side==1?Aqua:side==2?Ruby:Pearl;
                for(int k=0;k<64;k++)
                {
                    float a=k*Mathf.PI/32, x=Mathf.Sin(a),z=Mathf.Cos(a);
                    Box(tint,x*ZoneRadius,.065f,z*ZoneRadius,.42f,.052f,.19f,k*5.625f);
                    if(k%4==0) Box(tint,x*4.39f,.068f,z*4.39f,.095f,.055f,.31f,k*5.625f);
                    if(k%16==8)
                    {
                        Box(Navy,x*ZoneRadius,.46f,z*ZoneRadius,.25f,.93f,.25f);
                        Box(tint,x*ZoneRadius,.94f,z*ZoneRadius,.28f,.21f,.28f);
                        Box(tint,x*ZoneRadius,1.68f,z*ZoneRadius,.035f,1.26f,.035f);
                    }
                }
                Drum(tint,0,.055f,0,2.2f,.054f);
                Drum(Navy,0,.095f,0,1.93f,.055f);
                Box(tint,0,.15f,0,.79f,.09f,.79f,45);
                tideLights[side]=Assemble("Tide beacon",world,station).transform;
                tideLights[side].gameObject.SetActive(side==0);
            }
        }

        void Respawn(Pilot p)
        {
            p.life=p.Capacity;
            p.rounds=Clip;
            p.loadAt=p.spawnAt=p.rushUntil=0;
            p.shotAt=elapsed+.42f;
            p.safeUntil=elapsed+1;
            p.facing=p.RedTeam?180:0;
            p.pos=p.RedTeam?new Vector3((p.Kit-1)*1.35f,1.72f,15+p.Kit):
                new Vector3(p.Kit==0?-4.35f:4.35f,1.72f,p.Kit==2?-15:-12);
            if(elapsed<=0) return;
            returns++;
            Trace("tide-respawn");
            // The second push comes from multiple gates. A team holding
            // the centre must turn to cover the two side approaches.
            if(p.RedTeam && p.Kit!=1)
            {
                p.pos.x=(p.Kit-1)*9;
                p.flank=true;
            }
        }

        void TakePilot(int id)
        {
            role=id;
#if UNITY_WEBGL && !UNITY_EDITOR
            if(stage==Stage.Playing) ReportWebState();
#endif
            var p=squad[id];
            eye=p.pos;
            yaw=p.facing;
            pitch=1;
            sight=false;
            recoil=damageFlash=0;
            for(int i=0;i<3;i++) variants[i].gameObject.SetActive(i==id);
            if(elapsed>0)
            {
                swapAt=elapsed+.72f;
                Tone(Cue.Rewind);
                Trace("tide-swap");
            }
            SyncSquad();
        }
        int NextAlive()
        {
            for(int j=1;j<=2;j++)
                if(squad[(role+j)%3].life>0) return (role+j)%3;
            return role;
        }

        void SyncSquad()
        {
            var pilot=squad[role];
            eye=pilot.pos;
            hp=pilot.life;
            ammo=pilot.rounds;
            reload=Mathf.Max(0,pilot.loadAt-elapsed);
            dash=pilot.dashAt-elapsed;
            foreach(var p in squad)
            {
                var offset=p.Chest-eye;
                // Let a close ally cross the sightline without filling the whole screen.
                bool occluding=!p.RedTeam && p.id!=tether && offset.sqrMagnitude<8 && Vector3.Cross(Aim,offset).sqrMagnitude<1.25f;
                bool show=p.life>0 && p.id!=role && !occluding && Flat(eye,p.pos)>.75f;
                p.model.gameObject.SetActive(show);
                if(!show) continue;
                for(int i=0;i<2;i++)
                    p.legs[i].localRotation=Quaternion.Euler(Mathf.Sin(p.pace)*(i==0?23:-23),0,0);
                p.model.SetPositionAndRotation(p.pos-Vector3.up*(1.72f-.045f*Mathf.Abs(Mathf.Sin(p.pace))),
                    Quaternion.Euler(0,p.facing+180,Mathf.Sin(p.pace)*2.4f));
            }
        }

        // Flood out from the point once. Even a pilot left by the player on
        // the far side of a container can find a route to the fight.
        readonly Dictionary<Vector2Int,Vector2Int> approach=new Dictionary<Vector2Int,Vector2Int>();
        static Vector3 Deck(Vector2Int cell) => new Vector3(cell.x,1.72f,cell.y);
        void BuildApproach()
        {
            if(approach.Count!=0) return;
            var root=new Vector2Int(0,2);
            var pending=new Queue<Vector2Int>();
            var directions=new[]{Vector2Int.up,Vector2Int.down,Vector2Int.left,Vector2Int.right};
            approach.Add(root,root);
            pending.Enqueue(root);
            while(pending.Count!=0)
            {
                var cell=pending.Dequeue();
                foreach(var dir in directions)
                {
                    var n=cell+dir;
                    if(approach.ContainsKey(n) || !Walkable(Deck(n))) continue;
                    approach.Add(n,cell);
                    pending.Enqueue(n);
                }
            }
        }
        Vector3 Approach(Pilot p)
        {
            if(OnRail(p.pos)) return new Vector3(-10.5f,p.pos.y,p.pos.z);
            var cell=new Vector2Int(Mathf.RoundToInt(p.pos.x),Mathf.RoundToInt(p.pos.z));
            if(approach.TryGetValue(cell,out var next))
            {
                var step=Deck(next);
                if(Walkable(Vector3.MoveTowards(p.pos,step,.32f))) return step;
                return Deck(cell);
            }
            float best=4;
            Vector3 goal=station;
            foreach(var n in approach.Keys)
            {
                float d=(Deck(n)-p.pos).sqrMagnitude;
                if(d<best) { best=d; goal=Deck(n); }
            }
            return goal;
        }

        Pilot Opponent(Pilot p)
        {
            Pilot best=null;
            float distance=32;
            foreach(var q in squad)
            {
                if(p.RedTeam==q.RedTeam || q.life==0 || q.safeUntil>elapsed) continue;
                float d=Vector3.Distance(q.Chest,p.pos);
                if(d>=distance || !VisibleFrom(p.pos,q.Chest)) continue;
                best=q;
                distance=d;
            }
            return best;
        }

        void Bot(Pilot p,float dt)
        {
            float side=p.RedTeam?1:-1;
            var goal=station+new Vector3((p.Kit-1)*2.75f+1.25f*Mathf.Sin(elapsed*1.65f+p.id),1.72f,
                side*(p.Kit==1?1:p.Kit==2?3.35f:1.85f)+.55f*Mathf.Cos(elapsed+p.id));
            // Fan out after the narrow north gate instead of filing into one firing line.
            if(Flat(p.pos,station)>5.2f && !(p.RedTeam && p.pos.z<9.8f && p.pos.z>6 && Mathf.Abs(p.pos.x)<4))
                goal=Approach(p);
            if(p.flank)
            {
                goal=new Vector3(Mathf.Sign(p.pos.x)*9,1.72f,5.4f);
                if(p.pos.z<5.55f)
                {
                    p.flank=false;
                    sidePushes++;
                    Trace("tide-flank");
                }
            }
            if(!p.RedTeam && Inside(p) && Flat(p.pos,eye)<1.9f)
                goal.x+=p.pos.x>=eye.x?1.2f:-1.2f;
            var step=Vector3.MoveTowards(p.pos,goal,dt*(p.rushUntil>elapsed?7:4.8f));
            if(p.RedTeam && Flat(step,eye)<1.65f && Flat(step,eye)<Flat(p.pos,eye)) step=p.pos;
            if(Walkable(step))
            {
                p.pace+=Flat(step,p.pos)*2.3f;
                p.pos=step;
                p.pos.y=1.72f+(OnRail(step)?RailHeight(step.z):0);
            }
            var target=Opponent(p);
            var dir=(target!=null?target.Chest:goal)-p.pos;
            p.facing=Mathf.Atan2(dir.x,dir.z)*Mathf.Rad2Deg;
            if(elapsed>=p.skillAt && target!=null)
            {
                bool injured=false;
                foreach(var ally in squad)
                    if(ally.RedTeam==p.RedTeam && ally.life>0 && ally.life<ally.Capacity*.55f && Flat(ally.pos,p.pos)<8) injured=true;
                if(p.Kit==2?injured:p.Kit==1?Inside(p) && p.life<180:Inside(p))
                    TideSkill(p,dir.normalized);
            }
            if(target==null || target.life==0 || p.shotAt>elapsed || p.loadAt>elapsed) return;
            p.shotAt=elapsed+(p.Kit==0?.32f:.49f);
            if(--p.rounds==0) p.loadAt=elapsed+1.15f;
            bool miss=(++p.volley+p.id)%4==0;
            var end=target.Chest+(miss?Vector3.up*1.55f:Vector3.zero);
            var muzzle=p.pos-Vector3.up*1.72f+Quaternion.Euler(0,p.facing+180,0)*new Vector3(p.Kit==1?-.71f:-.54f,1.22f,-1.1f);
            Beam(muzzle,end,p.RedTeam?Ruby:Aqua,.047f);
            WorldSound(muzzle,sounds[(int)Cue.Echo],.062f);
            if(!miss) TideHit(p,target,p.Kit==1?16:p.Kit==0?12:10);
        }

        void TideHit(Pilot source,Pilot victim,int damage,bool pierce=false)
        {
            if(victim.life<=0 || victim.safeUntil>elapsed) return;
            int index=victim.RedTeam?1:0;
            bool shielded=domeEnd[index]>elapsed && domes[index] && Flat(victim.pos,domes[index].position)<DomeRadius;
            if(!source.RedTeam && surgeEnd>elapsed) damage=Mathf.RoundToInt(damage*1.55f);
            if(shielded && !pierce) damage=Mathf.CeilToInt(damage*.35f);
            if(source.id==role)
            {
                hit=.12f;
                impactFlash=.08f;
                echoImpact=shielded && !pierce;
                if(elapsed>=surgeEnd) charge=Mathf.Min(100,charge+Mathf.Min(damage,victim.life)*.16f);
                Tone(Cue.Impact);
            }
            if(victim.id==role)
            {
                var v=source.pos-eye;
                dangerBearing=Mathf.Atan2(v.x,v.z)*Mathf.Rad2Deg;
                damageFlash=shielded?.32f:.74f;
                Tone(Cue.Hurt);
            }
            victim.life=Mathf.Max(0,victim.life-damage);
            if(victim.life>0) return;
            victim.spawnAt=elapsed+6;
            Burst(victim.Chest,1.5f);
            if(victim.RedTeam)
            {
                kills++;
                Tone(Cue.Link);
            }
            allyLost=!victim.RedTeam;
            noticeKit=victim.Kit;
            noticeUntil=elapsed+1.4f;
            Trace(victim.RedTeam?"tide-kill":"tide-down");
        }

        void TideShot(Pilot p,Vector3 dir,bool piercing)
        {
            var ray=new Ray(p.pos,dir);
            float reach=SightDistance(p.pos,dir,46);
            Pilot enemy=null;
            foreach(var q in squad)
            {
                if(q.RedTeam==p.RedTeam || q.life==0) continue;
                float width=q.Kit==1?1.44f:1.1f;
                var body=new Bounds(q.pos-Vector3.up*.61f,new Vector3(width,2.22f,width));
                if(!body.IntersectRay(ray,out float d) || d>=reach) continue;
                if(piercing) TideHit(p,q,p.id==role?100:37,true);
                else { reach=d; enemy=q; }
            }
            if(enemy!=null)
            {
                int damage=p.Kit==0?13:p.Kit==1?(reach<9?31:18):15;
                if(ray.GetPoint(reach).y>enemy.pos.y) damage+=damage/2;
                TideHit(p,enemy,damage);
            }
            var muzzle=p.id==role?p.pos+Quaternion.Euler(pitch,yaw,0)*new Vector3(.21f,-.17f,.85f):p.Chest;
            Beam(muzzle,ray.GetPoint(reach),p.RedTeam?Ruby:piercing?Aqua:Lamp,piercing?.18f:.045f);
        }

        void TideSkill(Pilot p,Vector3 dir)
        {
            p.skillAt=elapsed+(p.Kit==0?6:10);
            if(p.id==role) Tone(Cue.Reflect);
            if(p.Kit==0) TideShot(p,dir,true);
            else if(p.Kit==1)
            {
                ProjectDome(p.pos,p.RedTeam?1:0,p.RedTeam);
                domeEnd[p.RedTeam?1:0]=elapsed+3.2f;
            }
            else
            {
                var pulse=Wave(world,p.Chest,p.RedTeam?Ruby:Mint,8);
                pulse.Play(.56f);
                Temporary(pulse.gameObject,.6f);
                foreach(var q in squad)
                    if(q.RedTeam==p.RedTeam && q.life>0 && Flat(q.pos,p.pos)<=8 && VisibleFrom(p.pos,q.Chest))
                    {
                        q.life=Mathf.Min(q.Capacity,q.life+58);
                        q.rushUntil=elapsed+3;
                        q.dashAt=0;
                        if(q!=p) Beam(p.Chest,q.Chest,p.RedTeam?Ruby:Mint,.09f);
                    }
            }
            if(p.id==role) Trace(p.Kit==1?"tide-dome":p.Kit==2?"tide-heal":"tide-pierce");
        }

        // Egret trades aimed fire for a short-range sustained repair link.
        // Hit tests and ammo use the same coordinates and magazine as the rifle.
        void Mend(Pilot p)
        {
            float best=.86f;
            for(int i=0;i<2;i++)
            {
                var ally=squad[i];
                var v=ally.Chest-p.pos;
                float dot=Vector3.Dot(Aim,v.normalized);
                if(ally.life<=0 || v.sqrMagnitude>16*16 || dot<best || !VisibleFrom(p.pos,ally.Chest)) continue;
                best=dot;
                tether=i;
            }
            if(tether<0 || p.shotAt>elapsed || p.loadAt>0) return;
            var target=squad[tether];
            int amount=Mathf.Min(8,target.Capacity-target.life);
            if(amount==0) return;
            if(restored==0) Trace("tide-tether");
            restored+=amount;
            target.life+=amount;
            p.shotAt=elapsed+.115f;
            p.rounds--;
            if(surgeEnd<=elapsed) charge=Mathf.Min(100,charge+amount*.23f);
            var muzzle=eye+Quaternion.Euler(pitch,yaw,0)*new Vector3(.21f,-.17f,.85f);
            Beam(muzzle,target.Chest,Mint,.105f);
            if(p.rounds%4==0) Tone(Cue.Link);
        }

        void DrivePilot(Pilot p,Controls c,float dt)
        {
            yaw+=c.look.x;
            pitch=Mathf.Clamp(pitch+c.look.y,-78,73);
            p.facing=yaw;
            sight=c.zoom && role!=2;
            var facing=Quaternion.Euler(0,yaw,0);
            var motion=facing*Vector3.ClampMagnitude(new Vector3(c.move.x,0,c.move.y),1);
            eye=p.pos+motion*dt*(sight?4:p.rushUntil>elapsed?10:p.Kit==1?6.6f:7.8f);
            stride+=motion.magnitude*dt*12;
            if(c.dash && p.dashAt<=elapsed)
            {
                eye+=(motion.sqrMagnitude>.01f?motion.normalized:facing*Vector3.forward)*4.8f;
                p.dashAt=elapsed+2.6f;
                Tone(Cue.Dash);
            }
            CrossYard(p.pos);
            foreach(var foe in squad)
            {
                if(!foe.RedTeam || foe.life<=0 || Flat(eye,foe.pos)>=1.36f) continue;
                var push=eye-foe.pos;
                push.y=0;
                if(push.sqrMagnitude<.001f) push=p.pos-foe.pos;
                var clear=foe.pos+push.normalized*1.36f;
                eye=Walkable(clear)?clear:p.pos;
            }
            p.pos=eye;
            if(c.guard && charge>=100)
            {
                charge=0;
                rallies++;
                surgeEnd=elapsed+5;
                for(int i=0;i<3;i++)
                {
                    squad[i].rounds=Clip;
                    squad[i].loadAt=0;
                    squad[i].rushUntil=surgeEnd;
                }
                Tone(Cue.LinkBurst);
                var pulse=Wave(world,p.Chest,Lamp,10);
                pulse.Play(.56f);
                Temporary(pulse.gameObject,.6f);
                Trace("tide-rally");
            }
            if(c.focus && elapsed>=p.skillAt) TideSkill(p,Aim);
            else if(role==2 && c.zoom) Mend(p);
            else if(c.shoot && elapsed>=p.shotAt && p.loadAt<=0)
            {
                p.shotAt=elapsed+(role==0?.093f:role==1?.31f:.165f);
                p.rounds--;
                recoil=1;
                Tone(Cue.Rifle);
                TideShot(p,Aim,false);
            }
            if((p.rounds==0 || c.reload && p.rounds<Clip) && p.loadAt<=0)
            {
                p.loadAt=elapsed+1.15f;
                Tone(Cue.Reload);
            }
        }
        void ControlStep(Controls c,float dt)
        {
            elapsed+=dt;
            ClearShots(false);
            recoil=Mathf.Max(0,recoil-dt*9);
            damageFlash=Mathf.Max(0,damageFlash-dt*2);
            hit=Mathf.Max(0,hit-dt);
            impactFlash=Mathf.Max(0,impactFlash-dt);
            for(int i=0;i<2;i++)
                if(domeEnd[i]>0 && elapsed>=domeEnd[i])
                {
                    if(domes[i]) Destroy(domes[i].gameObject);
                    domeEnd[i]=0;
                }
            foreach(var p in squad)
            {
                if(p.life==0 && p.spawnAt<=elapsed) Respawn(p);
                if(p.loadAt>0 && p.loadAt<=elapsed) { p.rounds=Clip; p.loadAt=0; }
            }
            tether=-1;
            bool fallen=squad[role].life==0;
            if((fallen || c.rewind && elapsed>=swapAt) && NextAlive()!=role)
            {
                if(fallen) takeovers++;
                TakePilot(NextAlive());
                c=default;
            }
            if(!fallen && hp==0) { yaw=squad[role].facing; pitch=1; }
            if(squad[role].life>0) DrivePilot(squad[role],c,dt);
            foreach(var p in squad) if(p.life>0 && p.id!=role) Bot(p,dt);
            SyncSquad();
            RenderBattle(dt);
            if(hp==0) rifle.gameObject.SetActive(false);
            int state=0;
            foreach(var p in squad) if(Inside(p)) state|=p.RedTeam?2:1;
            if(state!=zoneState)
            {
                tideLights[zoneState].gameObject.SetActive(false);
                zoneState=state;
                tideLights[state].gameObject.SetActive(true);
                if(state!=0) Tone(state==1?Cue.Sync:Cue.Incoming);
                Trace(state==3?"tide-contest":state==2?"tide-red":state==1?"tide-blue":"tide-neutral");
            }
            if(elapsed>=surgeEnd && Inside(squad[role])) charge=Mathf.Min(100,charge+dt*5);
            float gain=dt*(elapsed>=90?12:5);
            if(state==1) blueScore=Mathf.Min(100,blueScore+gain);
            if(state==2) redScore=Mathf.Min(100,redScore+gain);
            if(blueScore<100 && redScore<100) return;
            bool won=blueScore>=100;
            Tone(won?Cue.Clear:Cue.Rewind);
            SetStage(won?Stage.Victory:Stage.Defeat);
            Trace(won?"victory":"defeat");
        }
    }
}
