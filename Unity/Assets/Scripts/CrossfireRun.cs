using System;
using System.IO;
using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        string evidence;
        void Trace(string action)
        {
            if(!qa && !observe) return;
            string line=FormattableString.Invariant(
                $"{{\"action\":\"{action}\",\"round\":{Round},\"time\":{elapsed:F3},\"hp\":{hp},\"core\":{core},\"ammo\":{ammo},\"shieldOpen\":{(Exposed?"true":"false")}}}");
            File.AppendAllText(Path.Combine(evidence,"route.jsonl"),line+"\n");
            if(observe && action=="victory") StartCoroutine(ResultFrame());
            if(observe && action!="blur" && action!="focus")
                StartCoroutine(Frame($"{Time.frameCount}-{action}"));
        }
        IEnumerator ResultFrame()
        {
            yield return new WaitForSecondsRealtime(ClearDelay+.05f);
            if(stage==Stage.Victory) yield return Frame($"{Time.frameCount}-results");
        }
        IEnumerator Frame(string name)
        {
            yield return new WaitForEndOfFrame();
            var image=ScreenCapture.CaptureScreenshotAsTexture();
            File.WriteAllBytes(Path.Combine(evidence,name+".png"),image.EncodeToPNG());
            Destroy(image);
        }
        Controls Track(int at,float lateral,bool fire)
        {
            Vector3 aim=Quaternion.LookRotation(Anchor(at)-eye).eulerAngles;
            return new Controls {move=new Vector2(lateral,0),shoot=fire,
                look=new Vector2(Mathf.DeltaAngle(yaw,aim.y),Mathf.DeltaAngle(pitch,aim.x))};
        }
        IEnumerator CrossfireRun()
        {
            qa=true;
            Application.runInBackground=true;
            evidence=Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if (string.IsNullOrEmpty(evidence)) { Application.Quit(2); yield break; }
            Directory.CreateDirectory(evidence);
            if(Environment.GetEnvironmentVariable("FRONTLINE_MIX")=="1")
            {
                probe=view.gameObject.AddComponent<MixProbe>();
                musicOn=true;
                File.WriteAllText(Path.Combine(evidence,"mix.csv"),"sample,event,stage,round,elapsed,horizon,drive,rush,stemSample\n");
            }
            cleared=0;
            bool initialLanguage=english;
            if(!ExportCues()) { Debug.LogError("Sound export failed"); Application.Quit(2); yield break; }
            yield return new WaitForSecondsRealtime(.45f);
            yield return Frame("menu");
            if(probe)
            {
                yield return new WaitForSecondsRealtime(2);
                if(stems[0].volume<.31f || stems[1].volume>0) { Application.Quit(3); yield break; }
                ToggleScore();
                yield return new WaitForSecondsRealtime(.4f);
                if(stems[0].volume>0) { Application.Quit(4); yield break; }
                ToggleScore();
            }
            english=!initialLanguage;
            yield return Frame("menu-alt");
            english=initialLanguage;
            yield return MissionRun();
            yield return Frame("start");
            english=!initialLanguage;
            yield return Frame("start-alt");
            english=initialLanguage;
            while(elapsed<2.5f)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>1.2f),Mathf.Min(.05f,Time.deltaTime));
                yield return null;
            }
            yield return Frame("left");
            bool ok=!storm && !skyfall && missionPassed && !Done(Mission.Dock) && !Exposed && recording.bank==0;
            Step(new Controls{rewind=true},.01f);
            bool snapped=false;
            while(stage==Stage.Playing && Round==2 && elapsed<6)
            {
                Step(Track(Exposed?2:1,eye.x<7?1:0,elapsed>1.23f),Mathf.Min(.05f,Time.deltaTime));
                if(Exposed && !snapped)
                {
                    snapped=true;
                    for(int j=0;j<13;j++) {Step(default,1f/60); yield return null;}
                    yield return Frame("sync");
                }
                yield return null;
            }
            ok &= stage==Stage.Victory && snapped && core==0 && history.Count==1;
            yield return Frame("finisher");
            yield return new WaitForSecondsRealtime(.24f);
            yield return Frame("end");
            english=!initialLanguage;
            yield return Frame("end-alt");
            ok &= Done(Mission.Dock);
            ReturnToMenu();
            yield return Frame("trained-alt");
            english=initialLanguage;
            yield return Frame("trained");
            yield return BridgeRun();
            ok &= missionPassed;
            Deploy();
            ok &= history.Count==0 && hp==3 && ammo==Clip && core==Armour && !Exposed && coreAttempts==0 && coreHits==0 && priorTime==0;
            SetStage(Stage.Paused);
            Step(new Controls {shoot=true},.1f);
            ok &= elapsed==0 && ammo==Clip;
            yield return Frame("paused");
            english=!initialLanguage;
            yield return Frame("paused-alt");
            english=initialLanguage;
            if(probe)
            {
                yield return new WaitForSecondsRealtime(.33f);
                ok &= stems[0].volume==0 && stems[1].volume==0 && stems[2].volume==0;
            }
            SetStage(Stage.Playing);
            Trace("restart");
            yield return Frame("restart");

            // The next checks fast-forward multiple rounds in a single frame.
            // Do not stack their synthetic gunshots onto the real-time mix.
            fastForward=true;
            // A single track cannot open both locks. Late contact on the next track must fail too.
            for(int i=0;i<145;i++)
            {
                Step(i<48 ? Track(0,-1,true) : Track(1,1,true),1f/60);
                ok &= !Exposed;
            }
            ok &= contact[0]>0 && contact[1]>0;
            Trace("solo");
            Step(new Controls{rewind=true},.01f);
            for(int i=0;i<270;i++)
            {
                Step(Track(1,eye.x<6?1:0,i>=250),1f/60);
                ok &= !Exposed;
            }
            ok &= contact[1]>4;
            Trace("late");
            Step(new Controls{rewind=true},.01f);
            for(int i=0;i<1100 && stage==Stage.Playing;i++) Step(default,1f/60);
            ok &= stage==Stage.Defeat;
            yield return Frame("defeat");
            fastForward=false;
            // The harder flight path is deterministic on both passes. The
            // player first tanks a counter, then escapes the second one.
            Deploy(true);
            yield return Frame("storm");
            english=!initialLanguage;
            yield return Frame("storm-alt");
            english=initialLanguage;
            while(elapsed<2.5f)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>1.2f),Mathf.Min(.05f,Time.deltaTime));
                yield return null;
            }
            Step(new Controls{rewind=true},.01f);
            bool warned=false,escaped=false,marked=false;
            while(stage==Stage.Playing && Round==2 && elapsed<10)
            {
                var command=Track(counter || Exposed?2:1,counter || Exposed?0:eye.x<7?1:0,!counter && elapsed>1.23f);
                if(counter && cut==0)
                {
                    command.shoot=hp==3;
                    if(!warned)
                    {
                        warned=true;
                        yield return Frame("counter");
                    }
                    if(probe && hp==3 && musicOn) ToggleScore();
                    if(probe && hp==2 && !musicOn && danger.gameObject.activeSelf)
                    {
                        ok &= stems[0].volume==0 && stems[1].volume==0 && stems[2].volume==0;
                        ToggleScore();
                    }
                    if(hp==2 && danger.gameObject.activeSelf && Threatened)
                    {
                        command.move=Vector2.left;
                        command.dash=true;
                    }
                }
                Step(command,Mathf.Min(.05f,Time.deltaTime));
                if(counter) ok &= !Exposed && core==Armour;
                if(!marked && coreHits==1)
                {
                    marked=true;
                    ok &= impactFlash>0;
                    yield return Frame("impact");
                }
                if(Exposed && !escaped)
                {
                    escaped=hp==2;
                    yield return Frame("exposed");
                }
                yield return null;
            }
            ok &= Recommended==Mission.Rescue && warned && escaped && marked && stage==Stage.Victory && hp==2 && core==0 && coreHits==16;
            yield return new WaitForSecondsRealtime(.24f);
            yield return Frame("storm-end");
            english=!initialLanguage;
            yield return Frame("storm-end-alt");
            english=initialLanguage;
            if(probe) yield return new WaitForSecondsRealtime(1.65f);
            fastForward=true;
            Deploy(storm);
            ok &= storm && Round==1 && !counter && core==16 && !Exposed;
            // A dash pressed during the frozen cut must survive the transition.
            for(int i=0;i<148;i++) Step(Track(0,eye.x> -7?-1:0,elapsed>1.2f),1f/60);
            Step(new Controls{rewind=true},.01f);
            bool buffered=false;
            for(int i=0;i<270 && !Exposed;i++)
            {
                if(cut>0 && !buffered)
                {
                    Step(new Controls{dash=true,move=Vector2.left},1f/60);
                    buffered=true;
                }
                else Step(Track(1,!counter && eye.x<7?1:0,!counter && elapsed>1.23f),1f/60);
            }
            ok &= buffered && Exposed && hp==3 && core==16;
            Trace("buffered-dodge");

            // Deliberately stay in danger to return the blast, then finish the encounter.
            fastForward=false;
            Deploy(true);
            for(int i=0;i<148;i++)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>1.2f),1f/60);
                if(probe) yield return new WaitForSecondsRealtime(1f/60);
            }
            Step(new Controls{rewind=true},.01f);
            bool timed=false;
            for(int i=0;i<270 && !Exposed;i++)
            {
                var c=Track(counter?2:1,!counter && eye.x<7?1:0,!counter && elapsed>1.23f);
                if(counter && cut<=0 && Threatened && strikeAt-elapsed<.35f && !timed)
                {
                    timed=true;
                    yield return Frame("gold");
                    float clock=elapsed;
                    SetStage(Stage.Paused);
                    Step(new Controls {dash=true},.5f);
                    ok &= elapsed==clock && dash<=0;
                    SetStage(Stage.Playing);
                    c.move=Vector2.left;
                    c.dash=true;
                }
                Step(c,1f/60);
                if(probe) yield return new WaitForSecondsRealtime(1f/60);
            }
            ok &= timed && Exposed && hp==3 && core==12 && ammo==Clip && reload<=0;
            yield return Frame("perfect");
            // A deliberate miss on the exposed core must cost one round,
            // register in the denominator and produce no damage feedback.
            Step(new Controls {shoot=true,look=new Vector2(0,32)},1f/60);
            ok &= coreAttempts==1 && coreHits==0 && core==12 && impactFlash==0;
            yield return Frame("miss");
            for(int i=0;i<160 && stage==Stage.Playing;i++)
            {
                Step(Track(2,0,true),1f/60);
                if(probe) yield return new WaitForSecondsRealtime(1f/60);
            }
            ok &= stage==Stage.Victory && core==0 && hp==3 && coreHits==12 && coreAttempts==13;
            ok &= markers==40 && impactRequests==40;
            if(probe) ok &= impactPlayed==40 && GetComponents<AudioSource>().Length==4;
            if(probe)
            {
                yield return new WaitForSecondsRealtime(1.64f);
                float[] mix=probe.Snapshot(out int channels);
                ok &= mix.Length>0 && channels>0 && ExportWave("mix",mix,channels,AudioSettings.outputSampleRate);
                Destroy(probe);
            }
            Deploy();
            ok &= !storm && core==12 && Round==1 && !counter;
            yield return RaidRun();
            ok &= raidPassed;
            yield return SignalRun();
            ok &= raidPassed;
            yield return BountyRun();
            ok &= raidPassed;
            Debug.Log("FRONTLINE CROSSFIRE "+(ok?"OK":"FAILED"));
            Application.Quit(ok?0:1);
        }
    }
}
