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
            if(observe && action!="blur" && action!="focus")
                StartCoroutine(Frame($"{Time.frameCount}-{action}"));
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
            if(!ExportCues()) { Debug.LogError("Sound export failed"); Application.Quit(2); yield break; }
            yield return new WaitForSecondsRealtime(.45f);
            yield return Frame("menu");
            Deploy();
            yield return Frame("start");
            while(elapsed<2.5f)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>1.2f),Mathf.Min(.05f,Time.deltaTime));
                yield return null;
            }
            yield return Frame("left");
            bool ok=!Exposed && recording.bank==0;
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
            yield return Frame("end");
            Deploy();
            ok &= history.Count==0 && hp==3 && ammo==Clip && core==Armour && !Exposed;
            SetStage(Stage.Paused);
            Step(new Controls {shoot=true},.1f);
            ok &= elapsed==0 && ammo==Clip;
            SetStage(Stage.Playing);
            Trace("restart");
            yield return Frame("restart");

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
            // The harder flight path is deterministic on both passes. The
            // player first tanks a counter, then escapes the second one.
            Deploy(true);
            yield return Frame("storm");
            while(elapsed<2.5f)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>1.2f),Mathf.Min(.05f,Time.deltaTime));
                yield return null;
            }
            Step(new Controls{rewind=true},.01f);
            bool warned=false,escaped=false;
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
                    if(hp==2 && danger.gameObject.activeSelf && Threatened)
                    {
                        command.move=Vector2.left;
                        command.dash=true;
                    }
                }
                Step(command,Mathf.Min(.05f,Time.deltaTime));
                if(counter) ok &= !Exposed && core==Armour;
                if(Exposed && !escaped)
                {
                    escaped=hp==2;
                    yield return Frame("exposed");
                }
                yield return null;
            }
            ok &= warned && escaped && stage==Stage.Victory && hp==2 && core==0;
            yield return Frame("storm-end");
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
            ok &= buffered && Exposed && hp==3;
            Trace("buffered-dodge");
            Deploy();
            ok &= !storm && core==12 && Round==1 && !counter;
            Debug.Log("FRONTLINE CROSSFIRE "+(ok?"OK":"FAILED"));
            Application.Quit(ok?0:1);
        }
    }
}
