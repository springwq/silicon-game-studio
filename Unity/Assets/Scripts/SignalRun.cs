using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        IEnumerator VerifyYard()
        {
            qa=Application.runInBackground=true;
            evidence=System.Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if(string.IsNullOrEmpty(evidence)) { Application.Quit(2); yield break; }
            System.IO.Directory.CreateDirectory(evidence);
            yield return Frame("menu");
            yield return SignalRun();
            Application.Quit(raidPassed?0:2);
        }

        Hunter VisibleHunter()
        {
            Hunter best=null;
            float distance=100;
            foreach(var b in hunters)
            {
                float d=Vector3.Distance(eye,b.pos);
                if(b.health<=0 || d>=distance || !VisibleFrom(eye,b.pos)) continue;
                best=b;
                distance=d;
            }
            return best;
        }

        Controls YardControls(Vector3 destination,Vector3 point,bool attack=false,bool boost=false)
        {
            Vector3 target=Quaternion.LookRotation(point-eye).eulerAngles;
            var look=Vector2.ClampMagnitude(new Vector2(Mathf.DeltaAngle(yaw,target.y),Mathf.DeltaAngle(pitch,target.x)),3.2f);
            var local=Quaternion.Euler(0,-yaw-look.x,0)*(destination-eye);
            return new Controls {look=look,move=new Vector2(local.x,local.z).normalized,
                shoot=attack,dash=boost && Flat(eye,destination)>5.5f};
        }

        IEnumerator YardRoute(bool loud,bool capture=false)
        {
            raidPassed=false;
            if(!capture) for(int f=0;f<130;f++) yield return null;
            SelectPilot(loud?1:0);
            int startRound=Round;
            const float dt=1f/60;
            // Record a west flank firing position. It will draw attention
            // away from the eastern pickup route after the rewind.
            if(loud)
            {
                for(int f=0;f<434 && Round==startRound;f++)
                {
                    var dest=f<116?new Vector3(-13,0,-16):new Vector3(-13,0,-2);
                    var bot=VisibleHunter();
                    var aim=bot==null?survivor+Vector3.up*2:bot.pos;
                    var c=YardControls(dest,aim,f>91 && f%22==0,f<150);
                    c.focus=f==173;
                    Step(c,dt);
                    if(capture && f==223) yield return Frame("dome");
                    if(capture && f==168) yield return Frame("yard-ramp");
                    if(capture && f==288) yield return Frame("yard-bait");
                    yield return null;
                }
                if(Round==startRound) Step(new Controls{rewind=true},dt);
                if(capture) yield return Frame("choose-echo");
                else for(int j=0;j<110;j++) yield return null;
                SelectPilot(2);
                yield return null;
            }
            int run=Round,leg=0;
            bool reached=false;
            int side=loud?1:-1;
            for(int f=0;f<1081 && stage==Stage.Playing && Round==run;f++)
            {
                Vector3 dest=eye;
                var bot=VisibleHunter();
                bool fire=false;
                switch(leg)
                {
                    case 0: dest=new Vector3(loud?4.4f:-13,0,-16); break;
                    case 1: dest=new Vector3(loud?4.4f:-13,0,loud?6:-2);break;
                    case 2:
                        if(!loud && eliminated<3) fire=bot!=null;
                        else { leg++; continue; }
                        break;
                    case 3: dest=new Vector3(loud?4.4f:-13,0,6);break;
                    case 4: dest=survivor+Vector3.right*(loud?1.5f:-1.5f);break;
                    case 5:
                        if(carrying) { leg++; continue; }
                        break;
                    case 6: dest=new Vector3(side*9.8f,0,6);break;
                    case 7: dest=new Vector3(side*9.8f,0,18);break;
                    case 8: dest=gates[loud?1:0];break;
                }
                if(leg!=2 && leg!=5 && leg<9 && Flat(eye,dest)<.24f) { leg++; continue; }
                var aim=carrying?gates[loud?1:0]+Vector3.up*3:survivor+Vector3.up*1.55f;
                if(leg<=2 && bot!=null) aim=bot.pos;
                if(loud && leg<=2 && bot!=null) fire=f>50 && f<137;
                if(leg==5) aim=survivor+Vector3.up*1.52f;
                if(leg>=8) aim=survivor+Vector3.up*2;
                var command=YardControls(dest,aim,fire,leg<2 || leg==7);
                command.focus=loud?carrying:fire && Vector3.Angle(Aim,aim-eye)<2;
                Step(command,dt);
                if(capture && f==91) yield return Frame(loud?"yard-echo":"yard-west");
                if(capture && loud && f==195) yield return Frame("cross-lanes");
                if(capture && !reached && carrying) { reached=true; yield return Frame(loud?"yard-carry":"yard-clear"); }
                if(capture && loud && evac>.85f && evac<.87f) yield return Frame("yard-exit");
                yield return null;
            }
            raidPassed=stage==Stage.Victory && carrying && exitSide==(loud?1:0) &&
                (loud?diverted>0 && eliminated<3 && run==2:eliminated==3 && run==1);
            Debug.Log($"SIGNAL decoy={loud} result={stage} leg={leg} round={Round} kills={eliminated} fooled={diverted} flank={flanks} hp={hp} t={elapsed:F2} pos={eye} valid={raidPassed}");
        }

        IEnumerator SignalMovie()
        {
            world.gameObject.SetActive(true);
            rifle.gameObject.SetActive(true);
            NewLoop();
            var route=YardRoute(true);
            while(route.MoveNext()) yield return route.Current;
        }

        IEnumerator SignalRun()
        {
            fastForward=true;
            Launch(Mission.Signal);
            yield return Frame("choose");
            english=!english;
            yield return Frame("choose-alt");
            english=!english;
            bool ok=stage==Stage.Briefing;
            SelectPilot(0);
            SelectPilot(1);
            ok &= role==0 && Mission.Signal==Next && Round==1 && !storm && hp==4;
            yield return Frame("yard");
            english=!english;
            yield return Frame("yard-alt");
            english=!english;
            Step(new Controls{move=Vector2.up,dash=true},1f/60);
            for(int i=0;i<169;i++) Step(new Controls{move=Vector2.up,shoot=i%24==0},1f/60);
            ok &= eye.z< -8.8f && eliminated==0 && !carrying && !VisibleFrom(eye,survivor+Vector3.up);
            yield return Frame("yard-cover");
            for(int i=0;i<3600 && stage!=Stage.Defeat;i++)
            {
                if(stage==Stage.Briefing) SelectPilot(0);
                Step(default,1f/60);
                if(i%350==0) yield return null;
            }
            ok &= stage==Stage.Defeat && Round==3 && !carrying;
            yield return Frame("yard-fail");
            Debug.Log($"YARD COVER valid={ok}");
            Launch(Mission.Signal);
            SelectPilot(0);
            for(int j=0;j<136;j++) Step(YardControls(new Vector3(15,0,-16),survivor+Vector3.up),1f/60);
            for(int j=0;j<365 && eye.z<17;j++)
            {
                var dest=eye.z<4.5f?new Vector3(11,0,5):new Vector3(10,0,18);
                Step(YardControls(dest,survivor+Vector3.up),1f/60);
            }
            ok &= Flat(eye,gates[1])<2.75f && !carrying && evac==0 && stage==Stage.Playing;
            float saved=elapsed;
            SetStage(Stage.Paused);
            Step(new Controls{rewind=true},1);
            ok &= elapsed==saved;
            SetStage(Stage.Playing);
            Debug.Log($"YARD EXIT valid={ok} pos={eye}");
            for(int j=0;j<2;j++)
            {
                Launch(Mission.Signal);
                var route=YardRoute(j==1,true);
                while(route.MoveNext()) if(route.Current!=null) yield return route.Current;
                ok &= raidPassed;
                yield return new WaitForSecondsRealtime(.25f);
                yield return Frame(j==0?"yard-west-end":"yard-end");
            }
            for(int variant=1;variant<=2;variant++)
            {
                Launch(Mission.Signal);
                sortie=variant;
                NewLoop();
                var route=YardRoute(false);
                while(route.MoveNext()) if(route.Current!=null) yield return route.Current;
                ok &= raidPassed && survivor.x==(variant==1?-5:5);
                Debug.Log($"YARD SITE {variant} valid={ok}");
            }
            Deploy();
            ok &= history.Count==0 && !SignalMission && hp==3;
            fastForward=false;
            raidPassed=ok;
            Debug.Log($"YARD COMPLETE valid={ok}");
        }
    }
}
