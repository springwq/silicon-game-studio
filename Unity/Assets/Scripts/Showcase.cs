using System;
using System.IO;
using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        bool showcase;
        IEnumerator TrainingReel()
        {
            world.gameObject.SetActive(true);
            rifle.gameObject.SetActive(true);
            NewLoop();
            // First four stops. Use the same controls and transitions as the player.
            for(int i=0;i<3;i++)
            {
                for(int j=0;j<73;j++)
                {
                    var c=Track((i+2)%3,0,j==61);
                    c.look=Vector2.ClampMagnitude(c.look,1.04f);
                    Step(c,1f/60);
                    yield return null;
                }
            }
            if(stage!=Stage.Victory) yield break;
            for(int j=0;j<48;j++) yield return null;
            Launch(Next);
            for(int i=0;i<212;i++)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>2.1f && elapsed<2.8f),1f/60);
                yield return null;
            }
            Step(new Controls{rewind=true},1f/60);
            yield return null;
            for(int i=0;i<420 && stage==Stage.Playing;i++)
            {
                var c=Track(Exposed?2:1,eye.x<7?1:0,elapsed>2.12f);
                c.look=Vector2.ClampMagnitude(c.look,2);
                Step(c,1f/60);
                yield return null;
            }
            if(stage!=Stage.Victory || Round!=2 || core!=0) yield break;
            for(int j=0;j<60;j++) yield return null;
            Launch(Next);
            for(int j=0;j<760 && stage==Stage.Playing;j++)
            {
                float delta=Columns[objectives]-eye.x;
                bool locked=danger.gameObject.activeSelf;
                bool escape=locked && Threatened && strikeAt-elapsed<.77f;
                float x=escape?(objectives==1?-1:1):locked?0:Mathf.Clamp(delta,-1,1);
                Step(new Controls{move=new Vector2(x,0),dash=escape},1f/60);
                yield return null;
            }
            if(stage!=Stage.Victory || hp!=3) yield break;
            for(int j=0;j<60;j++) yield return null;
            Launch(Next);
            for(int i=0;i<156;i++)
            {
                Step(Track(0,eye.x> -7?-1:0,elapsed>1.4f),1f/60);
                yield return null;
            }
            Step(new Controls{rewind=true},1f/60);
            yield return null;
            for(int i=0;i<550 && stage==Stage.Playing;i++)
            {
                var c=Track(counter||Exposed?2:1,eye.x<7 && !counter && !Exposed?1:0,!counter && elapsed>1.4f);
                if(counter && cut<=0 && Threatened && strikeAt-elapsed<.34f)
                {
                    c.move=Vector2.left;
                    c.dash=true;
                }
                Step(c,1f/60);
                yield return null;
            }
            raidPassed=stage==Stage.Victory && hp==3 && Recommended==Mission.Rescue;
        }

        IEnumerator Showcase()
        {
            qa=showcase=musicOn=Application.runInBackground=true;
            english=false;
            evidence=Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if(string.IsNullOrEmpty(evidence) || Directory.Exists(evidence))
            {
                Debug.LogError("Showcase requires a new output directory");
                Application.Quit(2);
                yield break;
            }
            Directory.CreateDirectory(evidence);
            // Load and render the arena before starting the recording clock.
            // This prevents the initial asset import from skipping the approach.
            bool training=Array.IndexOf(Environment.GetCommandLineArgs(),"-training")>=0;
            bool signal=Array.IndexOf(Environment.GetCommandLineArgs(),"-signal")>=0;
            bool control=Array.IndexOf(Environment.GetCommandLineArgs(),"-control")>=0;
            bool bounty=Array.IndexOf(Environment.GetCommandLineArgs(),"-bounty")>=0;
            cleared=signal?62:training?0:30;
            if(control) Launch(Mission.Control); else if(bounty) Launch(Mission.Bounty); else StartRecommended();
            yield return new WaitForEndOfFrame();
            SetStage(Stage.Menu);
            world.gameObject.SetActive(false);
            rifle.gameObject.SetActive(false);
            yield return new WaitForEndOfFrame();
            probe=view.gameObject.AddComponent<MixProbe>();
            File.WriteAllText(Path.Combine(evidence,"mix.csv"),"sample,event,stage,round,elapsed,horizon,drive,rush,stemSample\n");
            var raid=control?ControlRoute(false):bounty?BountyMovie():signal?SignalMovie():training?TrainingReel():WinningRaid(true);
            int hz=AudioSettings.outputSampleRate, tick=0, frame=0, next=0, end=0;
            double timeout=Time.realtimeSinceStartupAsDouble+59;
            var rendered=new WaitForEndOfFrame();
            string timeline=Path.Combine(evidence,"frames.csv");
            while(Time.realtimeSinceStartupAsDouble<timeout)
            {
                int sample=probe.Position;
                if(sample>=hz*57) break;
                if(sample<next) { yield return null; continue; }
                // JPEG readback may slow a render. Keep fixed-step inputs and
                // skip missed captures instead of letting sound drift ahead.
                int target=(int)((sample-2L*hz)*60/hz);
                while(tick<target && end==0)
                {
                    if(!raid.MoveNext()) end=sample+(training || signal || bounty || control?3:6)*hz;
                    tick++;
                }
                yield return rendered;
                var shot=ScreenCapture.CaptureScreenshotAsTexture();
                string file=$"f{frame++:D5}.jpg";
                File.WriteAllBytes(Path.Combine(evidence,file),shot.EncodeToJPG(91));
                Destroy(shot);
                File.AppendAllText(timeline,$"{file},{sample}\n");
                if(end>0 && sample>=end)
                {
                    float[] pcm=probe.Snapshot(out int channels);
                    if(raidPassed && channels==2 && ExportWave(control?"control":bounty?"bounty":signal?"signal":training?"training":"skyfall",pcm,channels,hz))
                    {
                        Debug.Log($"FRONTLINE SHOWCASE OK frames={frame} rate={hz} ticks={tick}");
                        Application.Quit();
                        yield break;
                    }
                    break;
                }
                do next+=hz/30; while(next<=sample);
            }
            Debug.LogError("Incomplete showcase recording");
            Application.Quit(3);
        }
    }
}
