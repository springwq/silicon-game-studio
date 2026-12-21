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
            bool valid=!CanPulse && cellHits==0;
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
                    valid &= cellHits==2 && !CanPulse && patrolHealth==4 && dash<=0 && core==16;
                    if(n==1) valid &= ammo==Clip;
                }
            }
            yield return Frame("pulse");
            for(int i=0;i<540 && elapsed<5.2f;i++) Step(Approach(0),1f/60);
            valid &= InRange && patrolIndex==1 && patrolHealth==4;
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

        IEnumerator RaidRun()
        {
            fastForward=true;
            yield return PulseRun();
            bool valid=raidPassed;
            for(int kind=0;kind<3;kind++)
            {
                Deploy(true,true);
                for(int j=0;j<1200 && stage==Stage.Playing && Round==1;j++)
                {
                    var c=kind==0 ? new Controls {shoot=true,move=Vector2.left} :
                        kind==1 ? Approach(0) : Track(2,0,true);
                    Step(c,1f/60);
                    valid &= !counter && !Exposed;
                }
                if(kind==1)
                {
                    valid &= Round==2;
                    for(int j=0;j<1200 && stage==Stage.Playing;j++) Step(default,1f/60);
                }
                valid &= stage==Stage.Defeat;
                Trace(new[]{"fixed-aim-rejected","one-tape-rejected","stationary-rejected"}[kind]);
                yield return null;
            }
            Deploy(true,true);
            for(int i=0;i<50;i++) Step(default,1f/60);
            Step(new Controls{rewind=true},1f/60);
            valid &= Round==1 && elapsed==0;
            yield return Frame("skyfall");
            var run=WinningRaid(false);
            while(run.MoveNext()) if(run.Current!=null) yield return run.Current;
            valid &= raidPassed;
            yield return new WaitForSecondsRealtime(.43f);
            yield return Frame("blast");
            yield return new WaitForSecondsRealtime(.77f);
            yield return Frame("skyfall-end");
            Debug.Log($"SKYFALL result={stage} valid={valid} active={priorTime+elapsed:F2}");
            Deploy();
            raidPassed=valid && !skyfall && !intercept && history.Count==0 && core==12;
            fastForward=false;
        }

        // Every null advances one fixed gameplay tick. The regression route
        // drains ticks immediately, while the demo follows the listener clock.
        IEnumerator WinningRaid(bool movie)
        {
            bool valid=true;
            if(movie)
            {
                world.gameObject.SetActive(true);
                rifle.gameObject.SetActive(true);
                NewLoop();
            }
            else Deploy(true,true);
            for(int side=0;side<2;side++)
            {
                for(int j=0;j<752 && stage==Stage.Playing && Round==side+1;j++)
                {
                    Step(Approach(side),1f/60);
                    yield return null;
                    if(!movie && j==63 && side==0) yield return Frame("jammer");
                    if(!movie && j==295 && side==1) yield return Frame("relay");
                }
                valid &= recording.bank==side && (side==0 || linked) && !counter;
                if(!movie) yield return Frame(side==0?"arm":"pair");
                Step(new Controls{rewind=true},1f/60);
                yield return null;
            }
            valid &= Round==3;
            for(int i=0;i<900 && !counter && stage==Stage.Playing;i++)
            {
                Step(Approach(2),1f/60);
                if(!movie && i==176) yield return Frame("centre-cell");
                yield return null;
            }
            valid &= counter && cut>0 && owner[2]==2;
            if(!movie) yield return Frame("triple");
            for(int i=0;i<180 && !intercept;i++)
            {
                bool dodge=cut<=0 && counter && strikeAt-elapsed<.35f && Threatened;
                Step(new Controls {move=dodge?Vector2.left:Vector2.zero,dash=dodge},1f/60);
                yield return null;
            }
            valid &= intercept && !Exposed && hp==3 && core==12;
            for(int i=0;i<28;i++)
            {
                Step(Track(2,0,true),1f/60);
                yield return null;
            }
            valid &= core==12 && hull[0]==EscortHP && hull[1]==EscortHP;
            if(!movie) yield return Frame("escorts");
            for(int i=0;i<250 && intercept;i++)
            {
                int target=hull[0]>0?0:1;
                var v=Quaternion.LookRotation(EscortAt(target,elapsed)-eye).eulerAngles;
                Step(new Controls {shoot=true,look=new Vector2(Mathf.Clamp(Mathf.DeltaAngle(yaw,v.y),-1.4f,1.4f),
                    Mathf.Clamp(Mathf.DeltaAngle(pitch,v.x),-1.4f,1.4f))},1f/60);
                yield return null;
            }
            valid &= Exposed && hull[0]+hull[1]==0;
            if(!movie) yield return Frame("breach");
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
