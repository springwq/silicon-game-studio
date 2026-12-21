using System.Collections;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        // Record a real first pass, then deliberately withhold fire on the
        // second. The echo must open a window, never damage the new patrol.
        IEnumerator ResonanceRun()
        {
            const float dt=1f/60;
            Deploy();
            Step(new Controls{focus=true},dt);
            bool valid=focusLeft==0 && !focusReady && elapsed==dt;
            Deploy(true,true);
            for(int n=0;n<60;n++)
                Step(new Controls{focus=true,shoot=true,move=Vector2.right},dt);
            valid &= Mathf.Abs(elapsed-.25f)<.002f && eye.x>8.6f && ammo==Clip-10 &&
                !focusReady && Mathf.Abs(focusLeft-1.4f)<.002f;
            yield return Frame("focus");
            SetStage(Stage.Paused);
            float left=focusLeft;
            Step(new Controls{focus=true},dt);
            valid &= focusLeft==left;
            yield return Frame("pause-raid");
            SetStage(Stage.Playing);
            for(int n=0;n<98;n++) Step(new Controls{focus=true},dt);
            valid &= focusLeft==0 && !focusReady;
            Deploy(true,true);
            for(int n=0;n<752;n++) Step(Approach(0),dt);
            valid &= recording.bank==0 && recording.tagTime[0]>0;
            Step(new Controls{rewind=true},dt);
            valid &= Round==2 && focusReady && assisted==0;
            for(int n=0;n<78;n++)
            {
                var c=Approach(1);
                c.shoot=false;
                Step(c,dt);
            }
            valid &= Resonating && patrolHealth==8 && assisted==0;
            yield return Frame("echo-window");
            english=!english;
            yield return Frame("echo-window-alt");
            english=!english;
            Step(Approach(1),dt);
            valid &= patrolHealth==6 && assisted==0;
            for(int n=0;n<84;n++) Step(default,dt);
            valid &= !Resonating && patrolHealth==6;
            var aim=Quaternion.LookRotation(PatrolAt(elapsed)-eye).eulerAngles;
            Step(new Controls {shoot=true,look=new Vector2(Mathf.DeltaAngle(yaw,aim.y),
                Mathf.DeltaAngle(pitch,aim.x))},dt);
            valid &= patrolHealth==5;
            Step(new Controls{rewind=true},dt);
            for(int n=0;n<144;n++) Step(Approach(1),dt);
            valid &= assisted==1 && patrolIndex==1;
            Step(new Controls{rewind=true},dt);
            valid &= Round==2 && assisted==0 && !Resonating && patrolHealth==8;
            // Four otherwise identical passes: block, perfect return, spend
            // the charge on Q first, and dodge out after arming a return.
            for(int path=0;path<4;path++)
            {
                Deploy(true,true);
                Step(new Controls{guard=true},dt);
                valid &= focusReady && !guarding;
                if(path==2) Step(new Controls{focus=true},dt);
                for(int i=0;i<540 && elapsed<6.3f;i++)
                {
                    bool activate=elapsed>=(path==0?5.1f:5.87f);
                    bool escape=path==3 && guarding && elapsed>6;
                    var c=new Controls{guard=activate, dash=escape,
                        move=escape?Vector2.left:Vector2.zero};
                    Step(c,dt);
                    if(path==1 && elapsed>=5.8f && elapsed<5.8f+dt) yield return Frame("parry-ready");
                    if(path==1 && elapsed>=6.0f && elapsed<6.0f+dt) yield return Frame("parry-armed");
                }
                valid &= !guarding && !focusReady && hp==(path==2?2:3) &&
                    patrolIndex==(path==1?1:0) && core==16 && recording.bank<0;
                if(path==1) yield return Frame("parry-success");
            }
            // Spend Q at launch. A real two-shot cell restores exactly one use.
            Deploy(true,true);
            for(int j=0;j<340 && !CanPulse;j++)
            {
                var c=Approach(0);
                c.focus=j==0;
                Step(c,dt);
            }
            valid &= CanPulse && !focusReady;
            for(int j=0;j<60 && cellHits<2;j++)
            {
                var v=Quaternion.LookRotation(CellPosition(elapsed)-eye).eulerAngles;
                Step(new Controls{shoot=true,look=new Vector2(Mathf.DeltaAngle(yaw,v.y),
                    Mathf.DeltaAngle(pitch,v.x))},dt);
                if(cellHits<2) valid &= !focusReady;
            }
            valid &= cellHits==2 && focusReady && patrolHealth==3;
            Step(new Controls{focus=true},dt);
            valid &= !focusReady && focusLeft>2;
            Debug.Log($"RESONANCE valid={valid} loop={Round} hp={patrolHealth}");
            raidPassed=valid;
        }
    }
}
