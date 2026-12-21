using System;
using System.IO;
using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        string evidence;
        IEnumerator Frame(string name)
        {
            yield return new WaitForEndOfFrame();
            var image=ScreenCapture.CaptureScreenshotAsTexture();
            File.WriteAllBytes(Path.Combine(evidence,name+".png"),image.EncodeToPNG());
            Destroy(image);
        }

        void Record(string action)
        {
            string line=FormattableString.Invariant(
                $"{{\"action\":\"{action}\",\"time\":{elapsed:F2},\"blue\":{headquarters[0].hp:F1},\"red\":{headquarters[1].hp:F1},\"reactor\":{Find(Kind.Reactor,1)?.hp??0:F1},\"offline\":{offline[1]:F2},\"friendly\":{army.FindAll(u=>u.Alive && u.Mobile && u.side==0).Count}}}");
            File.AppendAllText(Path.Combine(evidence,"route.jsonl"),line+"\n");
        }

        IEnumerator CommandRun()
        {
            qa=true;
            Application.runInBackground=true;
            evidence=Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if (string.IsNullOrEmpty(evidence)) { Application.Quit(2); yield break; }
            Directory.CreateDirectory(evidence);
            yield return new WaitForSecondsRealtime(.5f);
            yield return Frame("menu");
            Deploy();
            for(int i=0;i<3;i++) Recruit(Kind.Bastion);
            while (elapsed<3.1f) yield return null;
            Recruit(Kind.Kestrel);
            while (elapsed<7.2f) yield return null;
            SelectArea(ScreenPoint(new Vector3(-22,0,-12)),ScreenPoint(new Vector3(22,0,-46)));
            bool selectionOk=selected.Count==9;
            RightClick(ScreenPoint(new Vector3(36,0,-23)));
            Record("east");
            yield return Frame("east");
            while (elapsed<16) yield return null;
            RightClick(ScreenPoint(new Vector3(37,0,34)));
            Record("flank");
            while (elapsed<24) yield return null;
            yield return Frame("flank");
            bool ordered=false;
            float next=24;
            while(stage==Stage.Playing && elapsed<75)
            {
                if (elapsed>=next) {Record("advance"); next+=3;}
                if (!ordered && offline[1]>0)
                {
                    Record("blackout");
                    yield return Frame("blackout");
                    Assault();
                    Record("assault");
                    ordered=true;
                }
                if(ordered && elapsed>=strikeReady) CallStrike(headquarters[1].pos);
                yield return null;
            }
            Record(stage.ToString());
            yield return Frame("end");
            bool won=stage==Stage.Victory && ordered && selectionOk && headquarters[1].hp==0;
            if(won)
            {
                Deploy();
                yield return null;
                Record("restart");
                won=headquarters[0].hp==2000 && headquarters[1].hp==2000 &&
                    army.Count==20 && Find(Kind.Reactor,1)!=null && offline[1]==0 && orders.Count==0 && redOrders.Count==0 && rallyUntil==0 && blastAt==0;
                yield return Frame("restart");
            }
            Debug.Log("FRONTLINE COMMAND "+(won?"OK":"FAILED"));
            Application.Quit(won?0:1);
        }
    }
}
