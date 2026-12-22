using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        bool skyfall,linked,intercept;
        const int Charge=5,EscortHP=4,MaxRetries=2;
        int retries;

        void EndAttempt()
        {
            bool saved=skyfall && Round>1 && retries>0;
            SetStage(saved?Stage.Recover:Stage.Defeat);
            Trace(saved?"echo-preserved":"defeat");
        }

        void RestoreLoop()
        {
            if(stage!=Stage.Recover || retries<=0) return;
            retries--;
            priorTime+=elapsed;
            NewLoop();
            Tone(Cue.Rewind);
            Trace("restore-loop");
        }
        const float RelayWindow=1.6f;
        readonly int[] locks=new int[2], hull=new int[2];
        readonly Transform[] escorts=new Transform[2];
        float escortStart;
        bool InCentre => Mathf.Abs(eye.x)<Lane;
        int Seals => skyfall?3:2;

        void ResetRaid()
        {
            endAt=Limit;
            patrolHealth=PatrolHP;
            patrolIndex=cellHits=0;
            cellAt=0;
            linked=intercept=false;
            escortStart=0;
            locks[0]=locks[1]=0;
            hull[0]=hull[1]=EscortHP;
        }

        bool StoreRaidTape()
        {
            if(Round==3) return false;
            bool save=Round==1 ? recording.firstHit>=0 : linked;
            if(save) return true;
            // Voluntary retakes cost time only. A failed attempt uses a
            // recovery if there is a saved echo to protect.
            if(elapsed>=Limit || hp<=0) EndAttempt();
            else
            {
                priorTime+=elapsed;
                NewLoop();
                Tone(Cue.Rewind);
                Trace("retake");
            }
            return false;
        }

        void BuildEscorts()
        {
            BuildPatrol();
            for(int i=0;i<2;i++)
            {
                var pivot=escorts[i]=new GameObject("Interceptor").transform;
                pivot.SetParent(world,false);
                var aircraft=Craft("spaceCraft4",Vector3.zero,.32f,0);
                aircraft.SetParent(pivot,false);
                aircraft.localPosition=new Vector3(0,-.42f,4.55f);
                Wheel(Ruby,0,0,.1f,1.38f,.11f);
                Plate(Lamp,0,0,0,.86f,.86f,.15f,45);
                Assemble("Engine lock",pivot,Vector3.zero);
                pivot.gameObject.SetActive(false);
            }
        }

        Vector3 EscortAt(int i,float time)
        {
            float t=time-escortStart;
            int side=i==0?-1:1;
            return new Vector3(side*(6.1f+1.75f*Mathf.Cos(t*1.7f)),
                5.4f+2.1f*Mathf.Sin(i*Mathf.PI+t*1.26f),6+.72f*Mathf.Cos(t*1.17f));
        }
        void RenderEscorts()
        {
            RenderPatrol();
            for(int i=0;i<2;i++)
            {
                bool visible=intercept && hull[i]>0;
                escorts[i].gameObject.SetActive(visible);
                if(!visible) continue;
                escorts[i].localPosition=EscortAt(i,elapsed);
                escorts[i].localRotation=Quaternion.Euler(0,0,Mathf.Sin((elapsed-escortStart)*1.53f+i*3)*24);
            }
        }

        int InterceptTarget(Vector3 from,Vector3 dir,float time,out Vector3 end)
        {
            for(int i=0;i<2;i++)
            {
                if(hull[i]==0) continue;
                Vector3 offset=EscortAt(i,time)-from;
                float along=offset.z/dir.z;
                if(along<0 || (offset-dir*along).sqrMagnitude>1.46f*1.46f) continue;
                end=from+dir*along;
                return 3+i;
            }
            end=from+dir*90;
            return -1;
        }

        void HitEscort(int i)
        {
            hit=.1f;
            Tone(Cue.Link);
            if(--hull[i]>0) return;
            var pos=EscortAt(i,elapsed);
            Burst(pos,2.1f);
            HullSound(pos);
            Trace(i==0?"escort-left":"escort-right");
            if(hull[0]+hull[1]!=0) return;
            intercept=false;
            shieldUntil=endAt;
            Tone(Cue.Sync);
            Trace("breach");
        }

        void RaidWing(Sample f,int source,int wing)
        {
            bool live=source==history.Count;
            if((Round==3 && live) || source>1) return;
            if(source==1 && history[0].bank==wing) return;
            int bank=live?recording.bank:history[source].bank;
            if(source==0 && bank>=0 && bank!=wing) return;
            if(live) hit=.1f;
            if(locks[wing]<Charge) locks[wing]++;
            if(locks[wing]<Charge) return;
            if(live && recording.firstHit<0)
            {
                recording.firstHit=f.time;
                recording.bank=wing;
                Tone(Cue.Link);
                Trace("recorded");
            }
            contact[wing]=f.time;
            hits[wing]=f;
            owner[wing]=source;
            if(!linked && owner[0]>=0 && owner[1]>=0 && owner[0]!=owner[1] &&
                Mathf.Abs(contact[0]-contact[1])<=RelayWindow)
            {
                linked=true;
                if(Round==2) Tone(Cue.Sync);
                Trace("wing-pair");
            }
        }
        bool CentreReady => Round==3 && linked &&
            elapsed-Mathf.Min(contact[0],contact[1])<=RelayWindow;
        void CentreShot(Sample f)
        {
            if(!InCentre || !CentreReady) return;
            hits[2]=f;
            owner[2]=2;
            Trace("triple");
            BreakLocks();
        }
        void RaidHud(float w,float h,float scale)
        {
            float cx=w*.5f;
            if(!intercept) LaneHud();
            if(Jamming) { PatrolHud(w,h,scale); return; }
            string goal;
            if(intercept)
            {
                for(int i=0;i<2;i++)
                {
                    if(hull[i]==0) continue;
                    var p=view.WorldToScreenPoint(EscortAt(i,elapsed));
                    if(p.z>0) Label(p.x/scale,h-p.y/scale-69,132,L("护航机  ","ESCORT  ")+hull[i],Gold);
                }
                goal=L("击落两架护航机，解除封锁","DESTROY BOTH ESCORTS");
            }
            else
            {
                for(int i=0;i<2;i++)
                {
                    var p=view.WorldToScreenPoint(Anchor(i));
                    if(p.z<=0) continue;
                    if(Round==1 && recording.bank>=0 && recording.bank!=i) continue;
                    bool echo=Round==3 || (Round==2 && history[0].bank==i);
                    string source=echo?L("回放 ","ECHO "):i==0?"A   ":"D   ";
                    string name=locks[i]==Charge?L("已充能","ARMED"):source+locks[i]+" / "+Charge;
                    Label(p.x/scale,h-p.y/scale-72,128,name,echo || locks[i]==Charge?Ice:Gold);
                }
                if(Round==1) goal=recording.bank<0?L("越过蓝线，命中同侧翼锁 5 次","CROSS THE LINE   /   HIT ONE WING 5 TIMES"):L("持续命中可延长配合时间    /    E 保存","KEEP HITTING TO EXTEND SYNC    /    E SAVE");
                else if(Round==2)
                {
                    float left=history[0].firstHit-elapsed;
                    string side=history[0].bank==0?L("D   射击右翼","D   RIGHT WING"):L("A   射击左翼","A   LEFT WING");
                    goal=linked?L("E   双翼同步，回到中央","E   WINGS LINKED   /   RETURN TO CENTRE"):
                        side+L("  5 发    /    回放 ","  x5    /    ECHO ")+Mathf.Max(0,left).ToString("0.0")+"s";
                    if(!linked && elapsed>history[0].frames[history[0].frames.Count-1].time+RelayWindow)
                        goal=L("E   未同步，重录第二轮","E   MISSED SYNC   /   RETAKE LOOP 2");
                }
                else
                {
                    float wait=Mathf.Max(history[0].firstHit,history[1].firstHit)-elapsed;
                    goal=!InCentre?L("回到两条蓝线之间","RETURN BETWEEN THE BLUE LINES"):
                        CentreReady?L("开火！三路同步","FIRE NOW   /   TRIPLE SYNC"):
                        L("持续射击中央光锁    /    ","SHOOT THE CENTRE   /   ")+Mathf.Max(0,wait).ToString("0.0")+"s";
                    var p=view.WorldToScreenPoint(Anchor(2));
                    if(p.z>0) Label(p.x/scale,h-p.y/scale-82,146,L("中央光锁","CENTRE"),Gold);
                    if(!CentreReady && elapsed>Mathf.Min(history[0].frames[history[0].frames.Count-1].time,history[1].frames[history[1].frames.Count-1].time)+RelayWindow) goal=L("错过同步    /    E 重录中路","MISSED SYNC   /   E RETAKE CENTRE");
                }
            }
            if(danger.gameObject.activeSelf && Threatened) goal=StrikeTip;
            Label(cx,Round==1?h-110:h-69,542,goal,Gold,19);
        }
    }
}
