using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        const float FocusSeconds=2.4f, LinkSeconds=1.25f;
        const string BestKey="skyfall.medals";
        bool guarding, preciseGuard;
        bool focusReady, tookDamage, returnedStrike, linkedDamage;
        float focusLeft, linkFlash;
        int assisted, medals, bestMedals;
        Transform linkHalo;

        void ResetTactics()
        {
            focusLeft=linkFlash=0;
            focusReady=skyfall;
            guarding=preciseGuard=false;
            linkedDamage=false;
            assisted=0;
            foreach(var tape in history) assisted+=tape.assists;
        }

        // Keep the weapon and the pilot in real time. Never alter the global
        // clock: the replay, target paths and strike warnings share one clock.
        float WorldStep(bool trigger,float dt)
        {
            if(trigger && focusReady && focusLeft<=0)
            {
                focusReady=false;
                focusLeft=FocusSeconds;
                Tone(Cue.Focus);
                Trace("focus-burst");
            }
            float slice=Mathf.Min(dt,focusLeft);
            focusLeft-=slice;
            linkFlash=Mathf.Max(0,linkFlash-dt);
            return dt-.75f*slice;
        }

        bool CanGuard => skyfall && !counter && focusReady && !guarding &&
            danger.gameObject.activeSelf && Threatened && strikeAt>=elapsed;

        string StrikeTip => guarding?L("保持圈内，等待拦截","HOLD YOUR GROUND"):
            CanGuard && InRange?L("金色时按 F 反杀，提前按可格挡","F ON GOLD TO COUNTER   /   EARLY F TO BLOCK"):
            L("轰击来袭    /    Shift 闪避","INCOMING    /    SHIFT TO DASH");

        void ArmGuard()
        {
            if(!CanGuard) return;
            focusReady=false;
            guarding=true;
            preciseGuard=strikeAt-elapsed<=ReflectWindow;
            Tone(Cue.Link);
            Trace(preciseGuard?"parry-armed":"block-armed");
        }

        void AbsorbStrike()
        {
            bool launch=preciseGuard && InRange;
            var flash=Wave(world,eye+Aim*2.6f,launch?Lamp:Aqua,4);
            flash.transform.rotation=Quaternion.LookRotation(Aim);
            flash.Play(.34f);
            Temporary(flash.gameObject,.36f);
            Tone(launch?Cue.Reflect:Cue.Sync);
            Trace(launch?"parry":"block");
            if(!launch) return;
            var target=PatrolAt(elapsed);
            Beam(strikePoint+Vector3.up,target,Aqua,.22f);
            DestroyJammer(target);
        }

        int LinkedPilot
        {
            get
            {
                if(!InRange) return -1;
                for(int i=history.Count-1;i>=0;i--)
                {
                    float stamp=history[i].tagTime[patrolIndex];
                    if(stamp>=0 && elapsed>=stamp && elapsed-stamp<LinkSeconds) return i;
                }
                return -1;
            }
        }
        bool Resonating => LinkedPilot>=0;
        void BuildLink()
        {
            Wheel(Aqua,0,0,0,1.66f,.065f,48);
            for(int j=0;j<12;j++)
            {
                float angle=j*30*Mathf.Deg2Rad;
                Box(j%3==0?Pearl:Aqua,Mathf.Cos(angle)*1.87f,Mathf.Sin(angle)*1.87f,0,
                    j%3==0?.46f:.16f,.085f,.08f,0,j*30);
            }
            linkHalo=Assemble("Echo relay",patrol,new Vector3(0,0,-.48f)).transform;
            linkHalo.gameObject.SetActive(false);
        }

        void LinkHit(int pilot,Vector3 target)
        {
            if(linkedDamage) return;
            linkedDamage=true;
            var tape=history[pilot];
            var past=tape.frames[Mathf.Clamp(tape.cursor-1,0,tape.frames.Count-1)];
            Beam(past.eye+past.direction*.9f-Vector3.up*.2f,target,Aqua,.105f);
            linkFlash=.3f;
            Tone(Cue.LinkBurst);
            Trace("echo-hit");
        }

        void FinishRaid()
        {
            medals=(assisted>=4?1:0)+(tookDamage?0:1)+(returnedStrike?1:0);
            int previous=qa || observe?0:PlayerPrefs.GetInt(BestKey,0);
            bestMedals=Mathf.Max(previous,medals);
            if(!qa && !observe && bestMedals>previous)
            {
                PlayerPrefs.SetInt(BestKey,bestMedals);
                PlayerPrefs.Save();
            }
        }

        void MedalHud(float cx,float cy)
        {
            Label(cx,cy-216,290,L("本局  ","RUN  ")+medals+" / 3     "+L("最佳  ","BEST  ")+bestMedals+" / 3",Gold,18);
            for(int i=0;i<3;i++)
            {
                bool earned=i==0?assisted>=4:i==1?!tookDamage:returnedStrike;
                string goal=i==0?(assisted>=4?L("联击  x","LINKS  x")+assisted:L("联击  ","LINKS  ")+assisted+" / 4"):i==1?L("全程无伤","NO DAMAGE"):L("完美反射","REFLECT");
                float x=cx+(i-1)*190;
                Label(x,cy-165,181,goal,earned?Gold:Pearl,17);
                Panel(new Rect(x-90,cy-150,180,4),earned?Gold:Steel);
            }
        }

        void TacticsHud(float w,float h)
        {
            float x=32,y=h-145;
            bool on=focusLeft>0;
            bool offer=CanGuard || guarding;
            Color tint=offer?(guarding?Ice:Gold):on?Ice:focusReady?Gold:Pearl;
            Panel(new Rect(x,y,174,43),Ink);
            Panel(new Rect(x+5,y+5,32,29),tint);
            Text(new Rect(x+5,y+5,32,29),offer?"F":"Q",19,Ink,TextAnchor.MiddleCenter);
            string name=offer?(guarding?L("格挡就绪","GUARDED"):L("格挡轰击","PARRY")):on?L("时缓  ","SLOW  ")+focusLeft.ToString("0.0")+"s":
                focusReady?L("时间减速","TIME SHIFT"):L("已消耗","SPENT");
            Text(new Rect(x+39,y,134,38),name,16,tint,TextAnchor.MiddleCenter);
            Panel(new Rect(x,y+38,174*(on?focusLeft/FocusSeconds:focusReady?1:0),5),tint);
            if(guarding && Threatened)
            {
                for(int side=0;side<2;side++) Panel(new Rect(side*(w-8),0,8,h),Ice);
            }
            if(on)
            {
                float t=focusLeft/FocusSeconds;
                float size=w*.5f*t;
                Panel(new Rect(w/2-size,0,size*2,5),Ice);
                Panel(new Rect(w/2-size,h-5,size*2,5),Ice);
                for(int side=0;side<2;side++)
                    for(int i=0;i<10;i++)
                    {
                        float fade=1-i*.1f;
                        Panel(new Rect(side==0?8+i*7:w-15-i*7,0,7,h),new Color(.12f,.72f,1,.22f*fade*fade));
                    }
            }
            if(linkFlash>0)
                Label(w*.5f,h*.5f+65,154,L("联击  x2","LINK  x2"),Ice,19);
        }
    }
}
