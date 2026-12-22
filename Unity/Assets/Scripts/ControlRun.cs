using System.Collections;
using System.IO;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        IEnumerator VerifyControl()
        {
            qa=Application.runInBackground=musicOn=true;
            evidence=System.Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if(string.IsNullOrEmpty(evidence)) { Application.Quit(2); yield break; }
            Directory.CreateDirectory(evidence);
            if(System.Environment.GetEnvironmentVariable("FRONTLINE_MIX")=="1")
            {
                probe=view.gameObject.AddComponent<MixProbe>();
                File.WriteAllText(Path.Combine(evidence,"mix.csv"),"sample,event,stage,round,elapsed,horizon,drive,rush,stemSample\n");
            }
            english=false;
            yield return Frame("menu");
            Launch(Mission.Control);
            yield return Frame("squad");
            english=true;
            yield return Frame("squad-alt");
            english=false;
            yield return ControlRoute(true);
            yield return new WaitForSecondsRealtime(.33f);
            yield return Frame("control-end");
            bool ok=raidPassed;
            if(probe)
            {
                var pcm=probe.Snapshot(out int ch);
                ok &= ch==2 && pcm.Length>0 && ExportWave("mix",pcm,ch,AudioSettings.outputSampleRate);
            }
            // Abandon the objective. No fire, no abilities, no synthetic damage.
            fastForward=true;
            Launch(Next);
            ok &= stage==Stage.Briefing && blueScore==0 && redScore==0 && charge==0;
            SelectPilot(0);
            for(int i=0;i<5400 && stage==Stage.Playing;i++)
            {
                Step(new Controls(),1f/30);
                if(i%15==0) yield return null;
            }
            ok &= stage==Stage.Defeat && redScore>=100 && returns>0 && takeovers>0;
            yield return Frame("control-loss");
            Debug.Log($"CONTROL idle={stage} score={blueScore:F1}/{redScore:F1} returns={returns} takeovers={takeovers} t={elapsed:F1}");
            // Concede the opening, then retake at a different simulation rate.
            Launch(Mission.Control);
            SelectPilot(1);
            bool reversed=false;
            for(int f=0;f<2700 && stage==Stage.Playing;f++)
            {
                var target=Opponent(squad[role]);
                var aim=target!=null?target.Chest:new Vector3(0,1,14);
                var dest=eye.z< -5?new Vector3(4.3f,0,-4):new Vector3(2,0,1);
                var c=YardControls(dest,aim,target!=null && Vector3.Angle(Aim,aim-eye)<6,true);
                if(Flat(eye,dest)<.4f) c.move=Vector2.zero;
                c.focus=Inside(squad[role]) && c.shoot;
                c.guard=charge>=100 && bothInside;
                Step(elapsed<6?default:c,1f/30);
                if(redScore>0 && blueScore>redScore && !reversed)
                {
                    reversed=true;
                    yield return Frame("retake");
                }
                if(f%12==0) yield return null;
            }
            Debug.Log($"CONTROL retake={stage} score={blueScore:F1}/{redScore:F1} t={elapsed:F1} reversed={reversed}");
            ok &= reversed && stage==Stage.Victory;
            ReturnToMenu();
            Launch(Mission.Signal);
            SelectPilot(2);
            Step(new Controls{focus=true},1f/60);
            ok &= SignalMission && skillSpent && hp==MaxLife;
            Debug.Log($"CONTROL COMPLETE valid={ok}");
            Application.Quit(ok?0:2);
        }

        IEnumerator ControlRoute(bool capture)
        {
            raidPassed=false;
            if(!capture)
            {
                world.gameObject.SetActive(true);
                Brief();
                for(int i=0;i<136;i++) yield return null;
            }
            SelectPilot(1);
            bool ok=stage==Stage.Playing, contested=false,switched=false;
            for(int f=0;f<3240 && stage==Stage.Playing;f++)
            {
                var enemy=Opponent(squad[role]);
                var aim=enemy!=null?enemy.Chest:new Vector3(0,1.5f,13);
                bool support=role==2 && squad[1].life>0;
                if(support) aim=squad[1].Chest;
                var dest=eye.z< -5?new Vector3(4.3f,0,-4):new Vector3(1,0,.2f);
                var c=YardControls(dest,aim,enemy!=null && Vector3.Angle(Aim,aim-eye)<4,elapsed<1);
                if(support && Flat(eye,squad[1].pos)<4.5f) c.move=Vector2.zero;
                if(Flat(eye,dest)<.25f) c.move=Vector2.zero;
                c.zoom=support;
                c.focus=role==1?elapsed>1.28f:role==2?elapsed>4:c.shoot;
                c.guard=charge>=100 && enemy!=null;
                c.rewind=f==187 || f==300;
                float before=blueScore+redScore;
                int old=role;
                Step(c,1f/60);
                if(capture && f==218) yield return Frame("tether");
                if(c.rewind)
                {
                    switched |= old!=role;
                    if(capture) yield return Frame("swap-"+f);
                }
                if(bothInside)
                {
                    ok &= before==blueScore+redScore;
                    if(!contested && capture) yield return Frame("contest");
                    contested=true;
                }
                if(capture && f==148)
                {
                    SetStage(Stage.Paused);
                    float t=elapsed;
                    Step(c,1);
                    ok &= elapsed==t;
                    yield return Frame("control-paused");
                    SetStage(Stage.Playing);
                }
                if(capture && f==367) { english=true; yield return Frame("fight-alt"); english=false; }
                if(capture && f==844) yield return Frame("hold");
                if(capture && probe)
                {
                    while(probe.Position<(f+1)*AudioSettings.outputSampleRate/60) yield return null;
                }
                else if(!capture || f%3==0) yield return null;
            }
            raidPassed=ok && contested && switched && stage==Stage.Victory && blueScore>=100 && returns>0 && rallies>0 && kills>0 && restored>0 && sidePushes>=2;
            Debug.Log($"CONTROL assault={stage} score={blueScore:F1}/{redScore:F1} contested={contested} switched={switched} kills={kills} flanks={sidePushes} restored={restored} rallies={rallies} returns={returns} t={elapsed:F1} valid={raidPassed}");
        }
    }
}
