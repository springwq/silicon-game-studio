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
            if(!qa) return;
            string line=FormattableString.Invariant(
                $"{{\"action\":\"{action}\",\"round\":{Round},\"time\":{elapsed:F3},\"hp\":{hp},\"core\":{core},\"ammo\":{ammo},\"shieldOpen\":{(Exposed?"true":"false")}}}");
            File.AppendAllText(Path.Combine(evidence,"route.jsonl"),line+"\n");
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
            Vector3 aim=Quaternion.LookRotation(Targets[at]-eye).eulerAngles;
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
            Debug.Log("FRONTLINE CROSSFIRE "+(ok?"OK":"FAILED"));
            Application.Quit(ok?0:1);
        }
    }
}
