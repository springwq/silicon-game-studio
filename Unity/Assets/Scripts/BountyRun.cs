using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        IEnumerator VerifyBounty()
        {
            qa=Application.runInBackground=true;
            evidence=System.Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if(string.IsNullOrEmpty(evidence)) { Application.Quit(2); yield break; }
            System.IO.Directory.CreateDirectory(evidence);
            yield return Frame("menu");
            yield return BountyRun();
            Application.Quit(raidPassed?0:2);
        }

        IEnumerator BountyRoute(int goal,bool capture,int loss=0)
        {
            raidPassed=false;
            bool checkedLock=false,success=true;
            int pilot=goal==1?1:goal==2?2:0;
            if(!capture) for(int i=0;i<130;i++) yield return null;
            SelectPilot(pilot);
            int near=0;
            bool trading=false;
            float decisionAt=0;
            bool gotGuard=false,gotCash=false,gotFight=false;
            for(int f=0;f<2750 && stage==Stage.Playing;f++)
            {
                if(loss>0 && ClearedWave)
                {
                    if(loss==2) Step(new Controls{rewind=true},1f/60);
                    while(stage==Stage.Playing && elapsed<46) Step(default,1f/60);
                    raidPassed=stage==Stage.Defeat && banked==0 && unbanked>0 &&
                        (loss==1?hp>0 && elapsed>=45:hp==0 && elapsed<45);
                    Debug.Log($"BOUNTY loss={loss} hp={hp} t={elapsed:F2} lost={unbanked} bank={banked} valid={raidPassed}");
                    yield break;
                }
                var enemy=VisibleHunter();
                bool engage=enemy!=null && !ClearedWave;
                Vector3 dest=eye;
                if(near==0)
                {
                    dest=new Vector3(-13,0,-16);
                    if(Flat(eye,dest)<.24f) near++;
                }
                else if(near==1)
                {
                    dest=new Vector3(-13,0,-2);
                    if(Flat(eye,dest)<.24f) near++;
                }
                else if(ClearedWave && (contract==goal || goal==2 && contract==1))
                {
                    if(near==2) { dest=new Vector3(-13,0,16); if(Flat(eye,dest)<.24f) near++; }
                    else dest=gates[0];
                }
                var aim=engage?enemy.pos:ClearedWave && near>=2?gates[0]+Vector3.up*3:new Vector3(0,4,6);
                if(exitSide>=0) aim=new Vector3(0,5,4);
                var c=YardControls(dest,aim,false,near<2 || ClearedWave);
                if(engage)
                {
                    float error=Vector3.Angle(Aim,aim-eye);
                    c.shoot=error<3;
                    if(enemy.shielded && pilot!=0 && Flat(eye,enemy.pos)>9 && near==3)
                        c=YardControls(new Vector3(-12,0,3),aim,true,false);
                    c.focus=pilot==0?error<2:near==2 && !skillSpent;
                }
                if(f==10) c.rewind=true;
                foreach(var b in hunters)
                    if(b.shot>0 && b.shot-elapsed<.28f && Flat(eye,b.mark)<1.75f && VisibleFrom(b.pos,eye))
                        c.guard=true;
                if(elapsed>=nextCounter && c.guard && !gotGuard && capture && goal==3)
                {
                    gotGuard=true;
                    yield return Frame("gold-return");
                }
                if(!ClearedWave) decisionAt=0;
                if(ClearedWave && decisionAt==0)
                {
                    decisionAt=elapsed+1.24f;
                    if(capture && goal==3) yield return Frame("clear-"+contract);
                }
                if(ClearedWave && contract<goal && (goal==2?evac>.42f:elapsed>=decisionAt))
                {
                    trading=evac>0;
                    c.rewind=true;
                }
                if(capture && goal==3 && !gotFight && engage && c.shoot && f>56)
                {
                    gotFight=true;
                    yield return Frame("bounty-fight");
                }
                Step(c,1f/60);
                if(f==10) success &= contract==1 && history.Count==0;
                if(trading)
                {
                    checkedLock=evac==0 && exitSide<0 && !ClearedWave && !landing[0].gameObject.activeSelf;
                    trading=false;
                }

                if(capture && goal==3 && contract==2 && callUntil-elapsed>1.29f && callUntil-elapsed<=1.31f)
                    yield return Frame("ace");
                if(capture && !gotCash && evac>.61f && contract==goal)
                {
                    gotCash=true;
                    yield return Frame("cash-"+goal);
                }
                yield return null;
            }
            raidPassed=success && stage==Stage.Victory && contract==goal && eliminated==goal*3 &&
                banked>=unbanked && unbanked>0 && history.Count==0 && (goal!=2 || checkedLock) && (goal!=3 || counters>0);
            Debug.Log($"BOUNTY route={goal} wave={contract} pilot={pilot} result={stage} kills={eliminated} chain={longest} returns={counters} hp={hp} bank={banked} held={unbanked} t={elapsed:F2} relock={checkedLock} valid={raidPassed}");
        }

        IEnumerator BountyMovie()
        {
            world.gameObject.SetActive(true);
            rifle.gameObject.SetActive(true);
            NewLoop();
            var route=BountyRoute(3,false);
            while(route.MoveNext()) yield return route.Current;
        }

        IEnumerator BountyRun()
        {
            fastForward=true;
            Launch(Mission.Bounty);
            bool ok=stage==Stage.Briefing && !ClearedWave;
            yield return Frame("bounty-pick");
            english=!english;
            yield return Frame("bounty-alt");
            english=!english;
            SelectPilot(1);
            Step(new Controls{guard=true},1f/60);
            ok &= nextCounter>elapsed && counters==0;
            float saved=elapsed;
            SetStage(Stage.Paused);
            Step(new Controls{rewind=true},1);
            ok &= elapsed==saved;
            SetStage(Stage.Playing);
            for(int i=0;i<2800 && stage==Stage.Playing;i++) Step(default,1f/60);
            ok &= stage==Stage.Defeat && history.Count==0 && banked==0;
            yield return Frame("bounty-fail");
            for(int loss=1;loss<=2;loss++)
            {
                Launch(Mission.Bounty);
                var fail=BountyRoute(1,true,loss);
                while(fail.MoveNext()) if(fail.Current!=null) yield return fail.Current;
                ok &= raidPassed;
                yield return Frame(loss==1?"cash-timeout":"cash-death");
            }
            int previous=0;
            for(int goal=1;goal<=3;goal++)
            {
                Launch(Mission.Bounty);
                ok &= banked==0 && unbanked==0 && contract==1 && stage==Stage.Briefing;
                var route=BountyRoute(goal,true);
                while(route.MoveNext()) if(route.Current!=null) yield return route.Current;
                ok &= raidPassed && banked>previous;
                previous=banked;
                yield return new WaitForSecondsRealtime(.24f);
                yield return Frame("bank-"+goal);
            }
            Launch(Mission.Signal);
            ok &= stage==Stage.Briefing && !Bounty && !carrying && endAt==Limit && safeZone.gameObject.activeSelf;
            Deploy();
            fastForward=false;
            raidPassed=ok;
            Debug.Log($"BOUNTY COMPLETE valid={ok}");
        }
    }
}
