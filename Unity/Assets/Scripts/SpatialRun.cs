using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        IEnumerator SpatialRun()
        {
            qa=musicOn=Application.runInBackground=true;
            evidence=Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if(string.IsNullOrEmpty(evidence)) { Application.Quit(2); yield break; }
            Directory.CreateDirectory(evidence);
            File.WriteAllText(Path.Combine(evidence,"mix.csv"),"sample,event,stage,round,elapsed,horizon,drive,rush,stemSample\n");
            yield return Frame("menu");
            Deploy(true,true);
            probe=view.gameObject.AddComponent<MixProbe>();
            yield return new WaitForSecondsRealtime(1);
            TraceMix("score-on");
            yield return new WaitForSecondsRealtime(.6f);
            ToggleScore();
            yield return new WaitForSecondsRealtime(.35f);
            TraceMix("score-off");
            yield return new WaitForSecondsRealtime(.55f);
            TraceMix("live-shot");
            Step(new Controls {shoot=true},1f/60);
            yield return new WaitForSecondsRealtime(.65f);

            // The same mono explosion, played at mirror positions and at
            // greater range in the real scene, with no change to the listener.
            var cameraPose=view.transform;
            Vector3 Origin(float side,float range) => cameraPose.position+
                cameraPose.TransformDirection(new Vector3(side,0,.65f).normalized)*range;
            foreach(string label in new[]{"left","right","far"})
            {
                yield return Frame(label);
                TraceMix(label);
                HullSound(Origin(label=="left"?-1:1,label=="far"?60:15));
                yield return new WaitForSecondsRealtime(1.5f);
            }
            HullSound(Origin(1,15));
            yield return new WaitForSecondsRealtime(.14f);
            SetStage(Stage.Paused);
            TraceMix("paused");
            yield return new WaitForSecondsRealtime(.62f);
            SetStage(Stage.Playing);
            TraceMix("resumed");
            yield return new WaitForSecondsRealtime(.55f);

            // Let the engine finish before sampling the recorded teammate.
            // A real rewind must cut a still-ringing world source.
            fastForward=true;
            Deploy(true,true);
            for(int i=0;i<752;i++) Step(Approach(0),1f/60);
            Step(new Controls{rewind=true},1f/60);
            fastForward=false;
            if(Round!=2) { Application.Quit(3); yield break; }
            yield return new WaitForSecondsRealtime(.4f);
            TraceMix("echo-shot");
            foreach(var f in history[0].frames)
                if(f.fired) { Shoot(f,0); break; }
            yield return new WaitForSecondsRealtime(.5f);
            HullSound(Origin(-1,15));
            yield return new WaitForSecondsRealtime(.14f);
            TraceMix("rewind");
            for(int i=0;i<32;i++) Step(default,1f/60);
            fastForward=true;  // Isolate carry-over by suppressing new rewind and engine cues.
            Step(new Controls{rewind=true},1f/60);
            yield return new WaitForSecondsRealtime(.15f);
            fastForward=false;
            TraceMix("after-reset");
            yield return new WaitForSecondsRealtime(1.3f);
            var pcm=probe.Snapshot(out int channels);
            bool ok=Round==2 && !musicOn && channels==2 && ExportWave("mix",pcm,channels,AudioSettings.outputSampleRate);
            if(ok) Debug.Log("FRONTLINE SPATIAL OK");
            Application.Quit(ok?0:3);
        }
    }
}
