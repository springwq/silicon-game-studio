using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        bool raidPassed;
        Controls Approach(int lane)
        {
            float dir=lane==0?-1:lane==1?1:0;
            bool strafe=dir!=0 && dir*eye.x<7;
            Vector3 target=Jamming && InRange?PatrolAt(elapsed):Anchor(lane);
            var v=Quaternion.LookRotation(target-eye).eulerAngles;
            bool shooting=Jamming ? InRange && elapsed-patrolIndex*Interval>1.02f : elapsed>10.8f;
            var c=new Controls {shoot=shooting,move=strafe?new Vector2(dir,0):Vector2.zero,
                look=new Vector2(Mathf.Clamp(Mathf.DeltaAngle(yaw,v.y),-1.7f,1.7f),
                                 Mathf.Clamp(Mathf.DeltaAngle(pitch,v.x),-1.7f,1.7f))};
            if(danger.gameObject.activeSelf && Threatened && strikeAt-elapsed<.88f)
            {
                c.move=elapsed<6?Vector2.up:Vector2.down;
                c.dash=elapsed<9;
            }
            return c;
        }
        IEnumerator PulseRun()
        {
            Deploy(true,true);
            bool valid=!CanPulse && cellHits==0 && patrolHealth==6;
            for(int i=0;i<142;i++) Step(Approach(0),1f/60);
            valid &= CanPulse && patrolHealth==PatrolHP;
            var miss=Track(2,0,true);
            miss.dash=true;
            miss.move=Vector2.up;
            Step(miss,1f/60);
            valid &= dash>0 && cellHits==0;
            for(int n=0;n<3;n++)
            {
                for(int i=0;i<7;i++) Step(default,1f/60);
                var aim=Quaternion.LookRotation(CellPosition(elapsed)-eye).eulerAngles;
                Step(new Controls {shoot=true, look=new Vector2(Mathf.DeltaAngle(yaw,aim.y),
                    Mathf.DeltaAngle(pitch,aim.x))},1f/60);
                if(n==0)
                {
                    valid &= cellHits==1 && patrolHealth==PatrolHP && dash>0;
                    yield return Frame("battery");
                }
                else
                {
                    valid &= cellHits==2 && !CanPulse && patrolHealth==3 && dash<=0 && core==16;
                    if(n==1) valid &= ammo==Clip;
                }
            }
            yield return Frame("pulse");
            for(int i=0;i<540 && elapsed<5.2f;i++) Step(Approach(0),1f/60);
            valid &= InRange && patrolIndex==1 && patrolHealth==3;
            yield return Frame("weakened");
            for(int i=0;i<540 && elapsed<12.5f;i++) Step(Approach(0),1f/60);
            valid &= recording.bank==0;
            Step(new Controls{rewind=true},1f/60);
            valid &= Round==2 && cellHits==0 && !CanPulse && patrolHealth==8;
            for(int i=0;i<192;i++) Step(Approach(1),1f/60);
            valid &= CanPulse && cellHits==0 && patrolHealth==8;
            yield return Frame("second-cell");
            english=!english;
            yield return Frame("second-cell-alt");
            english=!english;
            Step(new Controls{rewind=true},1f/60);
            valid &= Round==2 && patrolIndex==0 && elapsed==0 && !CanPulse;
            raidPassed=valid;
            Debug.Log($"PULSE valid={valid}");
        }

        // Use only ordinary Step inputs. A missed recording can be retried,
        // but cannot advance the round or create an echo.
        IEnumerator RejectRaid(int kind)
        {
            string name=new[]{"fixed-aim","one-tape","late-centre"}[kind];
            Deploy(true,true);
            bool valid=true;
            int attempts=kind==0?3:3+MaxRetries;
            for(int attempt=0;attempt<attempts;attempt++)
            {
                int lane=Mathf.Min(attempt,kind==2?2:0);
                bool record=attempt<kind;
                int ticks=record?752:attempt>=2?1100:1060;
                int early=0,late=0,dodged=0;
                for(int i=0;i<ticks && stage==Stage.Playing;i++)
                {
                    var c=Approach(lane);
                    if(kind==0)
                    {
                        c.look=Vector2.zero;
                        c.shoot=true;
                    }
                    if(lane==2 && !Jamming)
                    {
                        c.shoot=elapsed<11.12f || elapsed>15;
                        if(c.shoot && rate<=1f/60 && reload<=0 &&
                           Target(eye,Aim,elapsed,out _)==2 && InCentre)
                        {
                            if(elapsed<11.12f) early++;
                            else late++;
                        }
                    }
                    if(danger.gameObject.activeSelf && Threatened && strikeAt-elapsed<.88f)
                    {
                        var direction=eye.z< -8?Vector3.forward:Vector3.back;
                        var local=Quaternion.Euler(0,-yaw-c.look.x,0)*direction;
                        c.move=new Vector2(local.x,local.z);
                        c.dash=true;
                    }
                    float before=strikeAt;
                    Step(c,1f/60);
                    if(strikeAt>before) dodged++;
                    valid &= hp==3 && core==16 && !counter && !Exposed && !intercept && cut==0;
                    if(kind==0 && attempt==0 && i==303) yield return Frame("strike-warning");
                    if(i%240==239) yield return null;
                }
                valid &= dodged>=(record?3:Round==1?4:5) && history.Count==Mathf.Min(attempt,kind);
                if(kind==0) valid &= recording.bank<0 && Jamming && yaw==0 && pitch== -7;
                else valid &= !Jamming;
                if(kind==1 && attempt>0) valid &= !linked && recording.bank<0 && owner[0]==0;
                if(lane==2) valid &= linked && early>0 && late>0 && owner[2]<0;
                Debug.Log($"RAID CHECK {name} attempt={attempt+1} tapes={history.Count} dodge={dodged} hp={hp} early={early} late={late} valid={valid}");
                if(attempt<2)
                {
                    valid &= stage==Stage.Playing;
                    Step(new Controls{rewind=true},1f/60);
                    valid &= history.Count==Mathf.Min(attempt+1,kind) && elapsed==0;
                }
                else if(attempt+1<attempts)
                {
                    valid &= stage==Stage.Recover && retries==MaxRetries-(attempt-2) && elapsed>=Limit;
                    if(kind==2 && attempt==2)
                    {
                        yield return Frame("retry");
                        english=!english;
                        yield return Frame("retry-alt");
                        english=!english;
                    }
                    var saved=history.ToArray();
                    RestoreLoop();
                    valid &= retries==MaxRetries-(attempt-1) && stage==Stage.Playing && elapsed==0 &&
                        owner[2]<0 && hp==3 && ammo==Clip && patrolIndex==0 && !linked && recording.bank<0;
                    for(int n=0;n<saved.Length;n++) valid &= history[n]==saved[n] && history[n].cursor==0;
                }
            }
            valid &= stage==Stage.Defeat && elapsed>=Limit && hp==3 && history.Count==kind && retries==(kind==0?MaxRetries:0);
            Trace(name+(valid?"-rejected":"-invalid"));
            raidPassed=valid;
        }

        IEnumerator RaidRun()
        {
            fastForward=true;
            yield return ResonanceRun();
            bool valid=raidPassed;
            yield return PulseRun();
            valid &= raidPassed;
            for(int kind=0;kind<3;kind++)
            {
                yield return RejectRaid(kind);
                valid &= raidPassed;
            }
            Deploy(true,true);
            for(int i=0;i<50;i++) Step(default,1f/60);
            Step(new Controls{rewind=true},1f/60);
            valid &= Round==1 && elapsed==0 && retries==MaxRetries;
            yield return Frame("skyfall");
            var comeback=WinningRaid(false,true);
            while(comeback.MoveNext()) if(comeback.Current!=null) yield return comeback.Current;
            valid &= raidPassed && retries==0 && stage==Stage.Victory && medals<3 && assisted<=6;
            Debug.Log($"RECOVERY result={stage} retries={retries} valid={raidPassed} active={priorTime+elapsed:F2}");
            yield return null;
            var rescue=WinningRaid(false,false,true);
            while(rescue.MoveNext()) if(rescue.Current!=null) yield return rescue.Current;
            valid &= raidPassed && medals==3 && assisted==5;
            Debug.Log($"TERN route={stage} links={assisted} medals={medals} valid={valid}");
            var run=WinningRaid(false);
            while(run.MoveNext()) if(run.Current!=null) yield return run.Current;
            valid &= raidPassed && retries==MaxRetries && medals==3 && assisted==6;
            yield return new WaitForSecondsRealtime(.43f);
            yield return Frame("blast");
            yield return new WaitForSecondsRealtime(1.09f);
            valid &= ferry && !rifle.gameObject.activeSelf && stage==Stage.Victory;
            yield return Frame("departure");
            yield return new WaitForSecondsRealtime(1.16f);
            yield return Frame("departure-far");
            yield return new WaitForSecondsRealtime(1.36f);
            yield return Frame("skyfall-end");
            english=!english;
            yield return Frame("skyfall-end-alt");
            english=!english;
            Debug.Log($"MEDALS count={medals} links={assisted}");
            Debug.Log($"SKYFALL result={stage} valid={valid} active={priorTime+elapsed:F2}");
            Deploy();
            raidPassed=valid && !skyfall && !intercept && history.Count==0 && core==12;
            fastForward=false;
        }

        // Every null advances one fixed gameplay tick. The regression route
        // drains ticks immediately, while the demo follows the listener clock.
        IEnumerator WinningRaid(bool movie,bool comeback=false,bool tactics=false)
        {
            bool valid=true;
            if(movie)
            {
                world.gameObject.SetActive(true);
                rifle.gameObject.SetActive(true);
                NewLoop();
            }
            else Deploy(true,true);
            bool capture=!movie && !comeback && !tactics;
            tactics |= movie;
            for(int side=0;side<2;side++)
            {
                int ticks=tactics && side==0?860:752;
                for(int j=0;j<ticks && stage==Stage.Playing && Round==side+1;j++)
                {
                    var c=Approach(side);
                    if(tactics && side==0 && j==48) c.focus=true;
                    if(tactics && side==1 && strikeAt<5 && danger.gameObject.activeSelf)
                    {
                        c.move=Vector2.zero;
                        c.dash=false;
                        c.guard=strikeAt-elapsed<.32f;
                    }
                    // Guard leaves us near the aft edge. Dash forward on the next strike.
                    if(tactics && side==1 && strikeAt>5 && strikeAt<9 && c.dash)
                        c.move=Vector2.up;
                    Step(c,1f/60);
                    yield return null;
                    if(capture && j==63 && side==0) yield return Frame("jammer");
                    if(capture && j==295 && side==1) yield return Frame("relay");
                }
                valid &= recording.bank==side && (side==0 || linked) && !counter;
                if(capture) yield return Frame(side==0?"arm":"pair");
                Step(new Controls{rewind=true},1f/60);
                yield return null;
                if(comeback)
                {
                    // Lose the second loop to bombardment and the third to the
                    // counterattack. The saved echoes must still win together.
                    if(side==1)
                    {
                        for(int j=0;j<940 && !counter && stage==Stage.Playing;j++)
                        {
                            Step(Approach(2),1f/60);
                            if(j%240==239) yield return new WaitForEndOfFrame();
                        }
                        valid &= counter && cut>0;
                    }
                    for(int j=0;j<1080 && stage==Stage.Playing;j++)
                    {
                        Step(default,1f/60);
                        if(j%240==239) yield return new WaitForEndOfFrame();
                    }
                    valid &= stage==Stage.Recover && hp==0 && retries==MaxRetries-side;
                    RestoreLoop();
                    valid &= Round==side+2 && elapsed==0 && hp==3 && !counter && !linked &&
                        retries==MaxRetries-side-1 && owner[2]<0 && !Exposed;
                }
            }
            valid &= Round==3 && patrolHealth==8;
            for(int i=0;i<900 && !counter && stage==Stage.Playing;i++)
            {
                Step(Approach(2),1f/60);
                if(capture && i==176) yield return Frame("centre-cell");
                yield return null;
            }
            valid &= counter && cut>0 && owner[2]==2;
            if(capture) yield return Frame("triple");
            for(int i=0;i<180 && !intercept;i++)
            {
                bool dodge=cut<=0 && counter && strikeAt-elapsed<.35f && Threatened;
                Step(new Controls {guard=true,move=dodge?Vector2.left:Vector2.zero,dash=dodge},1f/60);
                yield return null;
            }
            valid &= intercept && !Exposed && hp==3 && core==12 && focusReady && !guarding;
            for(int i=0;i<28;i++)
            {
                Step(Track(2,0,true),1f/60);
                yield return null;
            }
            valid &= core==12 && hull[0]==EscortHP && hull[1]==EscortHP;
            if(capture) yield return Frame("escorts");
            for(int i=0;i<250 && intercept;i++)
            {
                int target=hull[0]>0?0:1;
                var v=Quaternion.LookRotation(EscortAt(target,elapsed)-eye).eulerAngles;
                Step(new Controls {shoot=true,look=new Vector2(Mathf.Clamp(Mathf.DeltaAngle(yaw,v.y),-1.4f,1.4f),
                    Mathf.Clamp(Mathf.DeltaAngle(pitch,v.x),-1.4f,1.4f))},1f/60);
                yield return null;
            }
            valid &= Exposed && hull[0]+hull[1]==0;
            if(capture) yield return Frame("breach");
            for(int i=0;i<280 && stage==Stage.Playing;i++)
            {
                Step(Track(2,0,true),1f/60);
                yield return null;
            }
            valid &= stage==Stage.Victory && core==0;
            raidPassed=valid;
        }
    }
}
