using System.Collections.Generic;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        enum Stage { Menu, Briefing, Playing, Paused, Victory, Recover, Defeat }
        struct Controls
        {
            public Vector2 move, look;
            public bool shoot, dash, rewind, reload, zoom, focus, guard;
        }
        struct Sample
        {
            public float time;
            public Vector3 eye, direction;
            public bool fired, patrolShot,skill;
        }
        class Tape
        {
            public List<Sample> frames=new List<Sample>();
            public int cursor;
            public Transform actor;
            public float firstHit=-1;
            public int bank=-1, assists,role;
            public readonly float[] tagTime={-1,-1,-1};
        }

        const float Limit=18, Window=1.6f, Lane=4.3f;
        const int Clip=32;
        bool storm, counter, reflecting;
        const float ReflectWindow=.45f;
        float reflectUntil;
        int Armour => storm ? 16 : 12;
        Vector3 Offset(float t) => storm ? new Vector3(3.8f*Mathf.Sin(t*1.08f),1.2f*Mathf.Sin(t*1.58f),0) : Vector3.zero;
        Vector3 Anchor(int index) => Targets[index]+Offset(elapsed);
        static readonly Vector3[] Targets={
            new Vector3(-9,4,9), new Vector3(9,4,9), new Vector3(0,5,9)
        };
        readonly List<Tape> history=new List<Tape>();
        readonly float[] contact={-10,-10};
        readonly int[] owner={-1,-1,-1};
        readonly Sample[] hits=new Sample[3];
        float cut;
        Vector2? queuedDash;
        Transform tableau;
        readonly List<GameObject> effects=new List<GameObject>();
        Tape recording;
        Stage stage;
        Transform world, rifle, ring, danger, shield, guardian;
        Vector3 eye, strikePoint;
        float yaw, pitch, elapsed, shieldUntil, damageFlash, recoil, hit, rate, reload, dash, stride;
        float strikeAt, hintUntil;
        string hint;
        int hp, ammo, core;
        int coreHits, coreAttempts, sensitivity;
        float priorTime, clearAt, impactFlash;
        bool echoImpact;
        float MouseGain => .5f+.25f*sensitivity;
        void AdjustMouse(int direction)
        {
            sensitivity=Mathf.Clamp(sensitivity+direction,0,6);
            PlayerPrefs.SetInt("mouseStep",sensitivity);
        }
        bool qa, sight, waitForRelease;
        double lastFrame;
#if UNITY_WEBGL && !UNITY_EDITOR
        // Browser mouse buttons are sampled together with pointer deltas in SkyportInput.
        static bool Firing => Input.GetKey(KeyCode.Space);
#else
        static bool Firing => Input.GetMouseButton(0) || Input.GetKey(KeyCode.Space);
#endif
        static int Axis(KeyCode positive,KeyCode negative) =>
            (Input.GetKey(positive)?1:0)-(Input.GetKey(negative)?1:0);
        bool Exposed => elapsed<shieldUntil;
        int Round => history.Count+1;
        Vector3 Aim => Quaternion.Euler(pitch,yaw,0)*Vector3.forward;

        void SetStage(Stage next)
        {
            if(next==Stage.Playing)
            {
                waitForRelease=!qa && stage!=Stage.Playing && Firing;
                lastFrame=Time.realtimeSinceStartupAsDouble;
            }
            if(next==Stage.Paused) queuedDash=null;
            if(next==Stage.Paused) PauseEffects(true);
            else if(stage==Stage.Paused && next==Stage.Playing) PauseEffects(false);
            if(next==Stage.Victory)
            {
                clearAt=Time.unscaledTime;
                if(skyfall) FinishRaid();
                SaveMission();
            }
            stage=next;
#if UNITY_WEBGL && !UNITY_EDITOR
            ReportWebState();
#endif
            if(observe) Trace(next.ToString());
            ResetPointer();
        }

        void Deploy(bool challenge=false,bool raid=false)
            => Launch(raid?Mission.Rescue:challenge?Mission.Storm:Mission.Dock);

        void Launch(Mission destination)
        {
            mission=destination;
            if(SignalMission) sortie=qa || observe?0:Mathf.Clamp(PlayerPrefs.GetInt(SortieKey,0),0,2);
            objectives=0;
            skyfall=mission==Mission.Rescue;
            storm=mission==Mission.Storm || skyfall;
            if (world) Destroy(world.gameObject);
            if (rifle) Destroy(rifle.gameObject);
            world=new GameObject("Skyport").transform;
            priorTime=0;
            retries=MaxRetries;
            tookDamage=returnedStrike=false;
            medals=0;
            coreHits=coreAttempts=0;
            history.Clear();
            BuildPort();
            NewLoop();
        }

        void NewLoop()
        {
            foreach(var effect in effects) if(effect) Destroy(effect);
            effects.Clear();
            ClearShots();
            if(tableau) Destroy(tableau.gameObject);
            cut=0;
            ResetRaid();
            ResetTactics();
            counter=reflecting=false;
            reflectUntil=breakdown=0;
            queuedDash=null;
            recording=new Tape();
            foreach(var tape in history)
            {
                tape.cursor=0;
                tape.actor.gameObject.SetActive(false);
            }
            contact[0]=contact[1]=-10;
            owner[0]=owner[1]=owner[2]=-1;
            impactFlash=0;
            elapsed=yaw=shieldUntil=damageFlash=recoil=hit=rate=reload=dash=stride=hintUntil=0;
            pitch=Bridge?5:-7;
            eye=new Vector3(0,1.72f,-12);
            mouseTravel=0;
            core=Armour;
            hp=3;
            ammo=Clip;
            strikeAt=Bridge?0:skyfall && Round==1?6.2f:4.8f;
            sight=false;
            if(InYard) ResetSignal();
            SetStage(Stage.Playing);
            RenderBattle(0);
            if(InYard) Brief();
            Trace("start");
        }

        void Rewind()
        {
            if(Round==3)
            {
                EndAttempt();
                return;
            }
            if(skyfall && !StoreRaidTape()) return;
            priorTime+=elapsed;
            recording.actor=InYard?Suit(role,world,true):Ghost();
            history.Add(recording);
            NewLoop();
            Tone(Cue.Rewind);
        }

        void ReturnToMenu()
        {
            speaker.Stop();
            Destroy(world.gameObject);
            Destroy(rifle.gameObject);
            SetStage(Stage.Menu);
        }

        void SuspendBattle()
        {
            if(!qa && stage==Stage.Playing) SetStage(Stage.Paused);
        }

        void OnApplicationFocus(bool focused)
        {
            if(observe) Trace(focused?"focus":"blur");
            if(!focused) SuspendBattle();
        }

        void OnApplicationPause(bool paused)
        {
            if(paused) SuspendBattle();
        }

        void Update()
        {
            if(qa) return;
#if UNITY_WEBGL && !UNITY_EDITOR
            if(stage==Stage.Menu) return;
            if(webPause) { webPause=false; SuspendBattle(); return; }
#endif
            if(observe) ObservePointer();
            if((stage==Stage.Menu || stage==Stage.Paused || stage==Stage.Playing) && Input.GetKeyDown(KeyCode.T))
            {
                ToggleAim();
                return;
            }
            if(Input.GetKeyDown(KeyCode.B)) ToggleScore();
            if(stage!=Stage.Menu && stage!=Stage.Playing && Input.GetKeyDown(KeyCode.M))
            {
                ReturnToMenu();
                return;
            }
            if(stage==Stage.Menu && Input.GetKeyDown(KeyCode.L)) SwitchLanguage();
            if(stage==Stage.Briefing)
            {
                for(int i=1;i<=3;i++)
                    if(Input.GetKeyDown(KeyCode.Alpha0+i)) { SelectPilot(i-1); return; }
                if(Input.GetKeyDown(KeyCode.Return)) SelectPilot(0);
                return;
            }
            if(stage==Stage.Recover)
            {
                if(Input.GetKeyDown(KeyCode.E) || Input.GetKeyDown(KeyCode.Return)) RestoreLoop();
                return;
            }
            if(stage==Stage.Menu || stage==Stage.Defeat || stage==Stage.Victory)
            {
                if(Input.GetKeyDown(KeyCode.Return))
                {
                    if(stage==Stage.Menu) StartRecommended();
                    else Launch(stage==Stage.Victory?Next:mission);
                }
                else for(int i=1;i<=8;i++)
                    if(Input.GetKeyDown(KeyCode.Alpha0+i)) { Launch((Mission)i); break; }
                return;
            }
            if(Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.P))
            {
                SetStage(stage==Stage.Paused ? Stage.Playing : Stage.Paused);
                return;
            }
            if(stage==Stage.Paused)
            {
                if(Input.GetKeyDown(KeyCode.Minus)) AdjustMouse(-1);
                if(Input.GetKeyDown(KeyCode.Equals)) AdjustMouse(1);
            }
            if(stage!=Stage.Playing) return;
            double now=Time.realtimeSinceStartupAsDouble;
#if UNITY_WEBGL && !UNITY_EDITOR
            if(!Application.isFocused || now-lastFrame>2)
#else
            if(!Application.isFocused || (!dragAim && Cursor.lockState!=CursorLockMode.Locked) || now-lastFrame>1)
#endif
            {
                SuspendBattle();
                return;
            }
            lastFrame=now;
            if(skyfall && Round==3 && !counter && !Exposed && !intercept &&
                Input.GetKeyDown(KeyCode.Return)) { Deploy(true,true); return; }
            if(!Firing) waitForRelease=false;
            float dt=Mathf.Min(.06f,Time.deltaTime);
#if UNITY_WEBGL && !UNITY_EDITOR
            int webKeys=SkyportInput(out float x,out float y,out float dx,out float dy);
            bool zoom=(webKeys&64)!=0;
            bool scoped=zoom && !(ControlMatch && role==2);
            var mouse=new Vector2(dx,dy);
#else
            bool zoom=Input.GetMouseButton(1);
            bool scoped=zoom;
            var mouse=ReadAim();
#endif
            UpdateAimHint(mouse,dt);
            var arrows=new Vector2(Axis(KeyCode.RightArrow,KeyCode.LeftArrow),Axis(KeyCode.DownArrow,KeyCode.UpArrow));
            if(observe) mouseTravel+=mouse.magnitude;
            var c=new Controls {
                move=new Vector2(Axis(KeyCode.D,KeyCode.A),Axis(KeyCode.W,KeyCode.S)),
                look=mouse*MouseGain*(scoped?1.1f:2.1f)+arrows*dt*(scoped?22:55),
                shoot=Firing && !waitForRelease, dash=Input.GetKeyDown(KeyCode.LeftShift),
                focus=Input.GetKeyDown(KeyCode.Q),guard=Input.GetKeyDown(KeyCode.F),
                rewind=Input.GetKeyDown(KeyCode.E), reload=Input.GetKeyDown(KeyCode.R), zoom=zoom
            };
#if UNITY_WEBGL && !UNITY_EDITOR
            WebControls(ref c,webKeys,x,y);
#endif
            Step(c,dt);
        }

        void Step(Controls c,float dt)
        {
            if(stage!=Stage.Playing) return;
            if(ControlMatch) { ControlStep(c,dt); return; }
            if(cut>0)
            {
                if(counter && c.dash && dash<=0) queuedDash=c.move;
                cut=Mathf.Max(0,cut-dt);
                if(cut<=0)
                {
                    Destroy(tableau.gameObject);
                    if(counter) Tone(Cue.Incoming);
                    RenderBattle(0);
                }
                else RenderCut();
                return;
            }
            if(Solo)
            {
                c.rewind=false;
                if(Lighthouse) { c.move=Vector2.zero; c.dash=false; }
                else
                {
                    c.look=Vector2.zero;
                    c.shoot=c.reload=c.zoom=false;
                    c.move.y=0;
                    if(c.move.x==0) c.dash=false;
                }
            }
            if(Bounty)
            {
                if(c.rewind && CanRaise) RaiseBounty();
                c.rewind=false;
                if(c.guard) CounterLaser();
                c.guard=false;
            }
            if(c.rewind && skyfall && Round==3 && !counter && !Exposed && !intercept && elapsed>.45f)
            {
                priorTime+=elapsed;
                NewLoop();
                Tone(Cue.Rewind);
                Trace("retake-centre");
                return;
            }
            if(c.rewind && elapsed>.45f && Round<3) { Rewind(); return; }
            if(c.guard) ArmGuard();
            elapsed+=WorldStep(c.focus,dt);
            ClearShots(false);
            if(!Solo && elapsed>=endAt) { if(Bounty) EndAttempt(); else Rewind(); return; }
            if(queuedDash.HasValue)
            {
                c.move=queuedDash.Value;
                c.dash=true;
                queuedDash=null;
            }
            yaw+=c.look.x;
            if(Lighthouse) yaw=Mathf.Clamp(yaw,-36,36);
            pitch=Mathf.Clamp(pitch+c.look.y,Lighthouse?-24:-78,Lighthouse?9:73);
            sight=c.zoom;
            var motion=Quaternion.Euler(0,yaw,0)*Vector3.ClampMagnitude(new Vector3(c.move.x,0,c.move.y),1);
            bool canReflect=counter && danger.gameObject.activeSelf && Threatened &&
                strikeAt>=elapsed && strikeAt-elapsed<=ReflectWindow;
            var from=eye;
            eye+=motion*dt*(sight?4:InYard?YardSpeed:8.8f);
            stride+=motion.magnitude*dt*12;
            dash-=dt;
            if(c.dash && dash<=0)
            {
                eye+=(motion.sqrMagnitude>.01f?motion.normalized:Quaternion.Euler(0,yaw,0)*Vector3.forward)*4.8f;
                dash=2.2f;
                reflecting=canReflect;
                Tone(Cue.Dash);
            }
            if(InYard) CrossYard(from);
            else
            {
                eye.x=Mathf.Clamp(eye.x,Bridge?-13:-14,Bridge?13:14);
                eye.z=Mathf.Clamp(eye.z,-17,2);
            }
            if(reflecting && Threatened) reflecting=false;
            impactFlash=Mathf.Max(0,impactFlash-dt);
            hit=Mathf.Max(0,hit-dt);
            recoil=Mathf.Max(0,recoil-dt*9);
            damageFlash=Mathf.Max(0,damageFlash-dt*2);
            rate-=dt;
            if(reload>0 && (reload-=dt)<=0) ammo=Clip;
            if(c.reload && reload<=0 && ammo<Clip) { reload=1.15f; Tone(Cue.Reload); }
            for(int i=0;i<history.Count;i++) Replay(history[i],i);
            if(stage!=Stage.Playing || cut>0) { RenderBattle(dt); return; }
            bool skill=InYard && c.focus && !skillSpent;
            bool fire=!skill && c.shoot && rate<=0 && reload<=0;
            var frame=new Sample {time=elapsed,eye=eye,direction=Aim,fired=fire,skill=skill,patrolShot=Jamming};
            if(!Solo && !Bounty) recording.frames.Add(frame);
            if(skill) Ability(frame,history.Count);
            if(fire)
            {
                rate=.093f;
                if(--ammo==0) { reload=1.15f; Tone(Cue.Reload); }
                recoil=1;
                if(Lighthouse) Calibrate(frame); else Shoot(frame,history.Count);
            }
            if(InYard) SignalTick(dt);
            else if(Bridge) Lightning();
            else if(storm && stage==Stage.Playing && cut<=0) Bombard();
            if(stage!=Stage.Briefing) RenderBattle(dt);
        }

        void Replay(Tape tape,int source)
        {
            while(tape.cursor<tape.frames.Count && tape.frames[tape.cursor].time<=elapsed && stage==Stage.Playing)
            {
                var f=tape.frames[tape.cursor++];
                if(f.skill) Ability(f,source);
                if(f.fired) Shoot(f,source);
                tape.actor.SetPositionAndRotation(f.eye-Vector3.up*1.72f,Quaternion.Euler(0,Quaternion.LookRotation(f.direction).eulerAngles.y+(InYard?180:0),0));
            }
            tape.actor.gameObject.SetActive(tape.cursor>0 && tape.cursor<tape.frames.Count &&
                Vector3.Distance(tape.actor.position,eye-Vector3.up*1.72f)>1.25f);
        }

        int Target(Vector3 from, Vector3 dir, float time, out Vector3 end)
        {
            float distance=90;
            // The three locks are discs on the Warden's face. Test the same
            // plane the player sees, even for close, oblique shots.
            if(dir.z<=0) {end=from+dir*distance; return -1;}
            if(intercept) return InterceptTarget(from,dir,time,out end);
            int chosen=-1;
            for(int i=0;i<3;i++)
            {
                var offset=Targets[i]+Offset(time)-from;
                float along=offset.z/dir.z;
                float radius=i==2?2.05f:1.62f;
                if(along<=0 || along>=distance || (offset-dir*along).sqrMagnitude>radius*radius) continue;
                distance=along;
                chosen=i;
            }
            end=from+dir*distance;
            return chosen;
        }

        void Shoot(Sample f,int source)
        {
            if(InYard) { SignalShot(f,source); return; }
            bool live=source==history.Count;
            int target=Target(f.eye,f.direction,f.time,out Vector3 end);
            var right=Vector3.Cross(Vector3.up,f.direction).normalized;
            Vector3 muzzle=f.eye+right*(live?.21f:.34f)-Vector3.up*.17f+f.direction*.85f;
            if(live) Tone(Cue.Rifle);
            else WorldSound(muzzle,sounds[(int)Cue.Echo],.095f);
            if(f.patrolShot)
            {
                if(live) PatrolShot(f,source,muzzle);
                else
                {
                    Beam(muzzle,f.eye+f.direction*18,Aqua);
                    if(observe || qa) TraceShot(source,-1,0);
                }
                return;
            }
            Beam(muzzle,end,live?Lamp:Aqua);
            bool damage=target==2 && Exposed && !counter && (!skyfall || live);
            if(Exposed && !counter && live)
            {
                coreAttempts++;
                if(!damage && !echoImpact) impactFlash=0;
            }
            int before=core;
            if(damage)
            {
                core--;
                if(live) coreHits++;
                echoImpact=!live;
                impactFlash=.095f;
                markers++;
                Tone(Cue.Impact);
            }
            if(observe || qa) TraceShot(source,target,before-core);
            if(target<0 || counter) return;
            if(intercept) { if(live && target>=3) HitEscort(target-3); return; }
            if(skyfall && target==2 && !Exposed) { if(live) CentreShot(f); return; }
            if(target==2)
            {
                if(!Exposed)
                {
                    if(live) Hint(L("先同步击中两翼","SYNC BOTH WINGS FIRST"));
                    return;
                }

                if(core==0)
                {
                    HullSound(Anchor(2));
                    Burst(Anchor(2),5);
                    Tone(Cue.Clear);
                    SetStage(Stage.Victory);
                    Trace("victory");
                }
                return;
            }
            if(Exposed) return;
            if((target==0?-f.eye.x:f.eye.x)<Lane)
            {
                if(live) Hint(target==0?L("A   移到左侧蓝线外","A   MOVE LEFT OF THE LINE"):L("D   移到右侧蓝线外","D   MOVE RIGHT OF THE LINE"));
                return;
            }
            if(skyfall) { RaidWing(f,source,target); return; }
            if(live && recording.firstHit<0) { Tone(Cue.Link); recording.firstHit=elapsed; recording.bank=target; }
            if(live) hit=.12f;
            if(contact[target]<0) Trace((live?"self":"echo")+(target==0?"-left":"-right"));
            contact[target]=f.time;
            hits[target]=f;
            owner[target]=source;
            int other=1-target;
            if(owner[other]>=0 && owner[other]!=source && Mathf.Abs(contact[other]-f.time)<=Window)
                BreakLocks();
        }

        void BreakLocks()
        {
            if(storm)
            {
                counter=true;
                guarding=preciseGuard=false;
                strikeAt=elapsed+1.35f;
                strikePoint=new Vector3(eye.x,0,eye.z);
                danger.position=strikePoint;
                danger.gameObject.SetActive(true);
                Trace("counter");
            }
            else shieldUntil=elapsed+6;
            hintUntil=0;
            for(int i=0;i<Seals;i++) Burst(Anchor(i),1.7f);
            WorldSound(Anchor(2),field,.24f);
            Tone(Cue.Sync);
            BeginCut();
            Trace("sync");
        }

        void Hint(string message) { hint=message; hintUntil=elapsed+.72f; }

        void Bombard()
        {
            if(elapsed>=strikeAt-1.35f && !danger.gameObject.activeSelf)
            {
                strikePoint=new Vector3(eye.x,0,eye.z);
                danger.position=strikePoint;
                danger.gameObject.SetActive(true);
                Tone(Cue.Incoming);
            }
            if(elapsed<strikeAt) return;
            danger.gameObject.SetActive(false);
            Beam(Anchor(2),strikePoint,Ruby,.28f);
            Burst(strikePoint,2.5f);
            if(guarding && Threatened && !counter) AbsorbStrike();
            else if(Threatened)
            {
                hp--;
                tookDamage=true;
                damageFlash=1;
                Tone(Cue.Hurt);
                Trace("hurt");
            }
            guarding=preciseGuard=false;
            if(counter && !Threatened)
            {
                counter=false;
                if(skyfall)
                {
                    endAt=elapsed+12;
                    intercept=true;
                    escortStart=elapsed;
                    Trace("intercept");
                }
                else shieldUntil=elapsed+6;
                if(reflecting)
                {
                    returnedStrike=true;
                    core=Mathf.Max(1,core-4);
                    ammo=Clip;
                    reload=0;
                    reflectUntil=elapsed+1.25f;
                    Beam(strikePoint,Anchor(2),Lamp,.34f);
                    Burst(Anchor(2),1.75f);
                    Tone(Cue.Reflect);
                    Trace("perfect");
                }
                else Tone(Cue.Sync);
                Trace("dodge");
            }
            reflecting=false;
            strikeAt+=counter?1.75f:3.15f;
            if(hp<=0) Rewind();
        }
        bool Threatened => (strikePoint-new Vector3(eye.x,0,eye.z)).sqrMagnitude<9;
    }
}
