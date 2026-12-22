using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        int role;
        bool skillSpent;
        float sprintEnd;
        const float DomeRadius=4.3f;
        readonly float[] domeEnd=new float[3];
        readonly Transform[] domes=new Transform[3];
        int MaxLife => role==1?6:4;
        float YardSpeed => (carrying?6.6f:7.6f)*(elapsed<sprintEnd?1.48f:1);
        string PilotName(int id) => id==0?L("流火","CINDER"):id==1?L("桥塔","PYLON"):L("白鹭","EGRET");
        string SkillName(int id) => id==0?L("穿甲弹","PIERCER"):id==1?L("力场盾","DOME"):L("急救加速","RESCUE RUSH");
        string Trait(int id) => id==0?L("突击    /    瞄准后一击击落","STRIKE    /    ONE PRECISE SHOT"):
            id==1?L("重装    /    护盾覆盖圈内队友","HEAVY    /    PROTECT THE TEAM"):
            L("救护    /    回复生命并加速","MEDIC    /    HEAL AND SPRINT");

        void Brief()
        {
            for(int i=0;i<3;i++) domeEnd[i]=0;
            lineUp.gameObject.SetActive(true);
            rifle.gameObject.SetActive(false);
            view.transform.SetPositionAndRotation(new Vector3(0,1.32f,-18.8f),Quaternion.identity);
            view.fieldOfView=50;
            SetStage(Stage.Briefing);
        }
        void SelectPilot(int id)
        {
            if(stage!=Stage.Briefing) return;
            lineUp.gameObject.SetActive(false);
            role=recording.role=id;
            skillSpent=false;
            sprintEnd=0;
            hp=MaxLife;
            if(ControlMatch) TakePilot(id);
            for(int i=0;i<3;i++) variants[i].gameObject.SetActive(i==id);
            SetStage(Stage.Playing);
            RenderBattle(0);
            Trace("deploy-"+id);
        }
        void BriefingHud(float w,float h)
        {
            float cx=w*.5f;
            Panel(new Rect(0,0,w,124),Ink);
            Text(new Rect(0,10,w,32),ControlMatch?L("08   /   潮汐争夺     ·     3 对 3","08   /   TIDE CONTROL     ·     3 v 3"):Bounty?L("07   /   赏金撤离     ·     单命挑战","07   /   CASH OUT     ·     ONE LIFE"):L("06    /    浮空货场     ·     失联信号","06    /    FREIGHT     ·     LOST SIGNAL"),18,Ice,TextAnchor.MiddleCenter);
            Text(new Rect(0,41,w,47),ControlMatch?L("抢占中央光圈，率先达到 100%","TAKE THE RING. FIRST TO 100% WINS."):Bounty?L("三机全灭。带钱走，还是翻倍再战？","CLEAR THREE. CASH OUT OR DOUBLE DOWN?"):Round==1?L("维修员还在货场。谁先去接他？","ONE TECH LEFT BEHIND. WHO GOES FIRST?"):
                L("选一名队员，配合过去的自己","CHOOSE A PILOT TO JOIN YOUR ECHO"),29,Color.white,TextAnchor.MiddleCenter);
            string detail=L("第 ","LOOP ")+Round+" / 3     ·     "+L("进入金圈接人，守住任一绿区撤离","HOLD GOLD TO RESCUE, THEN HOLD EITHER GREEN EXIT");
            if(ControlMatch) detail=L("独占时得分    ·    双方在圈内时暂停计分    ·    F 充满后全队爆发","HOLD ALONE TO SCORE    /    CONTEST TO STALL    /    F TEAM SURGE AT FULL CHARGE");
            if(Bounty) detail=L("45 秒内撤离   ·   金色时按 F 反击   ·   每波刷新 Q","EXTRACT IN 45 s   /   F ON GOLD TO COUNTER   /   Q RESETS EACH WAVE");
            Text(new Rect(0,84,w,33),detail,17,Gold,TextAnchor.MiddleCenter);
            Panel(new Rect(0,h-139,w,139),Ink);
            for(int i=0;i<3;i++)
            {
                float x=cx+(i-1)*Mathf.Min(w*.31f,h*.52f);
                float width=Mathf.Min(h*.50f,w*.30f);
                var card=new Rect(x-width/2,h-129,width,48);
                if(Button(card,(i+1)+"    "+PilotName(i)+"     /     Q  "+SkillName(i),false,18))
                {
                    SelectPilot(i);
                    return;
                }
                Panel(new Rect(card.x,card.y,width,3),Badge(i));
                Text(new Rect(card.x,h-79,width,33),ControlMatch?TideTrait(i):Trait(i),16,Badge(i),TextAnchor.MiddleCenter);
            }
            string team=history.Count==0?L("按 1 / 2 / 3 选人出发     ·     E 回溯换人     ·     M 返回","1 / 2 / 3 DEPLOY     ·     E REWIND AND SWITCH     ·     M MENU"):
                L("回放小队   ","YOUR ECHOES   ")+PilotName(history[0].role)+(history.Count>1?"   +   "+PilotName(history[1].role):"");
            if(ControlMatch) team=L("1 / 2 / 3 选择首发     ·     E 接管队友     ·     阵亡后自动换人     ·     M 返回","1 / 2 / 3 DEPLOY    ·    E SWAP PILOT    ·    AUTO SWAP ON DEATH    ·    M MENU");
            if(Bounty) team=L("1 / 2 / 3 出发    ·    阵亡或超时失去全部赏金    ·    M 返回","1 / 2 / 3 DEPLOY   ·   DEATH OR TIMEOUT LOSES ALL   ·   M MENU");
            Text(new Rect(0,h-41,w,33),team,16,Color.white,TextAnchor.MiddleCenter);
        }

        void ProjectDome(Vector3 p,int source,bool enemy=false)
        {
            p.y-=1.72f;
            for(int i=0;i<56;i++)
            {
                float a=i*Mathf.PI/28;
                float x=Mathf.Sin(a)*DomeRadius,z=Mathf.Cos(a)*DomeRadius;
                Box(enemy?Ruby:Aqua,x,.13f,z,.43f,.105f,.074f,i*360f/56);
                if(i%4==0)
                {
                    Box(enemy?Red:Blue,x,.41f,z,.13f,.77f,.12f);
                    Box(enemy?Ruby:Aqua,x,.86f,z,.15f,.1f,.12f);
                }
                Box(enemy?Ruby:Aqua,x,2.95f,z,.33f,.035f,.055f,i*360f/56);
            }
            var dome=Assemble("Pylon shield",world,p);
            domes[source]=dome.transform;
            domeEnd[source]=elapsed+4.6f;
            if(!ControlMatch) Temporary(dome,30);
            if(!ControlMatch) Trace(source==history.Count?"raise-dome":"echo-dome");
        }
        bool Sheltered(Vector3 p)
        {
            for(int i=0;i<=history.Count;i++)
                if(domeEnd[i]>elapsed && domes[i] && Flat(domes[i].position,p)<=DomeRadius &&
                    Mathf.Abs(p.y-1.72f-domes[i].position.y)<3.2f) return true;
            return false;
        }
        void CrewTick()
        {
            for(int i=0;i<=history.Count;i++)
                if(domeEnd[i]>0 && elapsed>=domeEnd[i])
                {
                    if(domes[i]) domes[i].gameObject.SetActive(false);
                    domeEnd[i]=0;
                }
        }
        void Ability(Sample f,int source)
        {
            int id=source==history.Count?role:history[source].role;
            bool live=source==history.Count;
            if(live) { skillSpent=true; Tone(Cue.Reflect); }
            else WorldSound(f.eye,field,.22f);
            if(id==0)
            {
                SignalShot(f,source,true);
                Trace(live?"piercer":"echo-piercer");
            }
            else if(id==1) ProjectDome(f.eye,source);
            else
            {
                var flash=Wave(world,f.eye-Vector3.up*1.08f,Mint,6);
                flash.Play(.44f);
                Temporary(flash.gameObject,.47f);
                if(live || Flat(eye,f.eye)<5)
                {
                    hp=Mathf.Min(MaxLife,hp+2);
                    sprintEnd=elapsed+4.2f;
                    dash=0;
                    Trace(live?"rush":"echo-rush");
                }
            }
        }
    }
}
