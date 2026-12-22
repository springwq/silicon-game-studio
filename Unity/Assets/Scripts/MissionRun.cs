using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        bool missionPassed;
        IEnumerator MissionRun()
        {
            StartRecommended();
            const float dt=1f/60;
            bool ok=Lighthouse && Recommended==Mission.Lighthouse;
            // Advance only negative cases silently. Multiple simulated impacts
            // in one audio buffer would not represent normal gameplay.
            fastForward=true;
            for(int i=0;i<1200;i++) Step(new Controls{rewind=true,move=Vector2.right},dt);
            Step(Track(0,0,true),dt);
            ok &= hp==3 && stage==Stage.Playing && objectives==0 && history.Count==0 && eye.x==0;
            fastForward=false;
            Step(Track(2,0,false),dt);
            yield return Frame("beacons");
            english=!english;
            yield return Frame("beacons-alt");
            english=!english;
            for(int i=0;i<3;i++)
            {
                for(int j=0;j<20 && objectives==i;j++) Step(Track((i+2)%3,0,true),dt);
                ok &= objectives==i+1;
                if(probe) yield return new WaitForSecondsRealtime(.45f);
            }
            ok &= stage==Stage.Victory && Next==Mission.Dock && Recommended==Mission.Dock;
            yield return new WaitForSecondsRealtime(.25f);
            yield return Frame("bay-end");
            Launch(Next);
            ok &= mission==Mission.Dock && hp==3 && history.Count==0;
            missionPassed=ok;
            Debug.Log($"BEACONS ready={Recommended} valid={ok}");
        }

        IEnumerator BridgeRun()
        {
            StartRecommended();
            const float dt=1f/60;
            bool ok=Bridge && !rifle.gameObject.activeSelf && objectives==0;
            yield return Frame("bridge");
            english=!english;
            yield return Frame("bridge-alt");
            english=!english;
            fastForward=true;
            for(int j=0;j<120;j++) Step(new Controls{rewind=true,shoot=true},dt);
            ok &= ammo==Clip && hp==3 && objectives==0;
            for(int j=0;j<520 && stage==Stage.Playing;j++)
                Step(new Controls{move=eye.x> -7?Vector2.left:Vector2.zero},dt);
            ok &= hp==0 && stage==Stage.Defeat && Recommended==Mission.Bridge;
            yield return Frame("bridge-failed");
            fastForward=false;
            Launch(mission);
            for(int i=0;i<3;i++)
            {
                float dir=i==1?1:-1;
                for(int j=0;j<240 && !danger.gameObject.activeSelf;j++)
                    Step(new Controls{move=new Vector2(Mathf.Clamp(Columns[i]-eye.x,-1,1),0)},dt);
                ok &= danger.gameObject.activeSelf && Threatened;
                if(i==0)
                {
                    yield return Frame("bridge-locked");
                    SetStage(Stage.Paused);
                    float now=elapsed;
                    Step(new Controls{dash=true,move=Vector2.right},2);
                    ok &= elapsed==now && Threatened;
                    SetStage(Stage.Playing);
                }
                Step(new Controls{dash=true,move=new Vector2(-dir,0)},dt);
                if(i==0) yield return Frame("bridge-safe");
                for(int j=0;j<130 && objectives==i;j++)
                {
                    Step(default,dt);
                    if(probe) yield return new WaitForSecondsRealtime(dt);
                }
                ok &= objectives==i+1 && hp==3;
            }
            ok &= stage==Stage.Victory && Recommended==Mission.Storm && Next==Mission.Storm;
            yield return new WaitForSecondsRealtime(.25f);
            yield return Frame("bridge-end");
            Launch(Next);
            ok &= mission==Mission.Storm && rifle.gameObject.activeSelf && hp==3 && !danger.gameObject.activeSelf;
            missionPassed=ok;
            Debug.Log($"BRIDGE ready={Recommended} valid={ok}");
        }
    }
}
