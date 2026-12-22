using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        enum Mission { Lighthouse=1, Dock, Bridge, Storm, Rescue, Signal, Bounty, Control }
        Mission mission;
        int cleared, objectives;
        bool Lighthouse => mission==Mission.Lighthouse;
        bool Bridge => mission==Mission.Bridge;
        bool Solo => Bridge || Lighthouse;
        readonly Transform[] signals=new Transform[3];
        readonly Transform[] lamps=new Transform[3];
        static readonly float[] Columns={-7,7,0};
        const string ProgressKey="tern.completed";
        bool Done(Mission m) => (cleared & (1<<(int)m))!=0;
        bool Bounty => mission==Mission.Bounty;
        bool ControlMatch => mission==Mission.Control;
        bool InYard => SignalMission || Bounty || ControlMatch;
        Mission Next => InYard?mission:mission+1;
        Mission Recommended
        {
            get
            {
                for(var m=Mission.Lighthouse;m<Mission.Signal;m++) if(!Done(m)) return m;
                return Mission.Signal;
            }
        }
        string MapName(Mission m)
        {
            switch(m)
            {
                case Mission.Lighthouse: return L("灯塔湾","Beacon Bay");
                case Mission.Dock: return L("双翼船坞","Twin Docks");
                case Mission.Bridge: return L("引雷桥","Arc Bridge");
                case Mission.Storm: return L("风暴环门","Storm Gate");
                case Mission.Control: return L("潮汐争夺","Tide Control");
                case Mission.Bounty: return L("赏金撤离","Cash Out");
                case Mission.Signal: return L("浮空货场","Freight");
                default: return L("离港甲板","Skyfall");
            }
        }
        string Order(Mission m)
        {
            switch(m)
            {
                case Mission.Lighthouse: return L("点亮航标","Light beacons");
                case Mission.Dock: return L("与自己合击","Echo sync");
                case Mission.Bridge: return L("引雷清障","Draw lightning");
                case Mission.Storm: return L("冲出反击圈","Dodge the strike");
                case Mission.Signal: return L("营救维修员","Extract the tech");
                default: return L("护送燕鸥号","Escort Tern 07");
            }
        }
        string Result()
        {
            if(ControlMatch) return stage==Stage.Victory?L("潮汐站已占领","STATION SECURED"):L("潮汐站失守","STATION LOST");
            if(Bounty) return stage==Stage.Victory?L("赏金已入账","BOUNTY BANKED"):hp<=0?L("阵亡，赏金丢失","BOUNTY LOST"):L("错过撤离","MISSED EXTRACTION");
            if(stage!=Stage.Victory) return hp<=0?L("飞隼失联","SIGNAL LOST"):L("回溯耗尽","OUT OF TIME");
            switch(mission)
            {
                case Mission.Lighthouse: return L("航标已点亮","BEACONS ONLINE");
                case Mission.Dock: return L("船坞已开启","DOCK OPEN");
                case Mission.Bridge: return L("桥面已畅通","BRIDGE CLEAR");
                case Mission.Storm: return L("环门已突破","GATE OPEN");
                case Mission.Signal: return L("维修员获救","TECH RESCUED");
                default: return L("216 人脱险","216 RESCUED");
            }
        }
        void SaveMission()
        {
            if(ControlMatch) return;
            if(Bounty) { BankBounty(); return; }
            cleared|=1<<(int)mission;
            if(SignalMission) SaveSignal();
            if(qa || observe) return;
            PlayerPrefs.SetInt(ProgressKey,cleared);
            PlayerPrefs.Save();
        }
        void StartRecommended() => Launch(Recommended);
        void MissionMenu(float x,float h)
        {
            float right=Screen.width/HudScale-x-366;
            if(Button(new Rect(right,h-149,366,69),L("8    潮汐争夺     /     3 对 3","8    TIDE CONTROL    /    3 v 3"),true,22))
            {
                Launch(Mission.Control);
                return;
            }
            var next=Recommended;
            if(Button(new Rect(x,h-210,469,60),$"0{(int)next}    {MapName(next)}   /   {Order(next)}    →",true,english?18:21))
            {
                StartRecommended();
                return;
            }
            for(int i=1;i<=5;i++)
            {
                var m=(Mission)i;
                float u=x+(i-1)*95;
                if(Button(new Rect(u,h-136,89,56),i+"\n"+MapName(m),false,english?12:15))
                {
                    Launch(m);
                    return;
                }
                Panel(new Rect(u,h-83,89,3),Done(m)?Ice:m==next?Gold:Steel);
            }
            if(Button(new Rect(x,h-265,230,43),L("6    浮空货场","6    FREIGHT"),false,18))
            {
                Launch(Mission.Signal);
                return;
            }
            if(Button(new Rect(x+239,h-265,230,43),L("7    赏金撤离","7    CASH OUT"),false,18))
            {
                Launch(Mission.Bounty);
                return;
            }
            Panel(new Rect(x+239,h-225,230,3),Gold);
            if(Button(new Rect(x+383,h-63,86,34),L("退出","EXIT"),false,15)) Application.Quit();
        }

        int TargetIndex => Lighthouse?(objectives+2)%3:objectives;
        Vector3 Signal(int index) => Lighthouse ? Anchor(index) :
            new Vector3(Columns[index],3.1f,-1.5f);
        void SignalHit()
        {
            int index=TargetIndex;
            var pos=Signal(index);
            signals[index].gameObject.SetActive(false);
            lamps[index].gameObject.SetActive(true);
            var pulse=Wave(world,pos,Aqua,6);
            pulse.Play(.43f);
            Temporary(pulse.gameObject,.48f);
            WorldSound(pos,field,.32f);
            hit=.13f;
            impactFlash=.095f;
            objectives++;
            Trace((Bridge?"conductor-":"beacon-")+objectives);
            if(objectives==3)
            {
                Tone(Cue.Clear);
                SetStage(Stage.Victory);
                Trace("victory");
            }
            else
            {
                signals[TargetIndex].gameObject.SetActive(true);
                Tone(Cue.Link);
            }
        }
        void Calibrate(Sample f)
        {
            Tone(Cue.Rifle);
            var muzzle=f.eye+Quaternion.Euler(pitch,yaw,0)*new Vector3(.21f,-.17f,.85f);
            int target=Target(f.eye,f.direction,f.time,out var end);
            bool hitNow=target==TargetIndex;
            Beam(muzzle,end,Lamp);
            if(qa || observe) TraceShot(0,target,0);
            if(hitNow) SignalHit();
        }

        // The bridge is a lateral crossing. A conductor stays armed until
        // the strike lands. Only a clean escape grounds its charge.
        void Lightning()
        {
            if(!danger.gameObject.activeSelf)
            {
                if(elapsed<strikeAt || Mathf.Abs(eye.x-Columns[objectives])>1.45f) return;
                strikePoint=new Vector3(eye.x,0,eye.z);
                strikeAt=elapsed+1.85f-objectives*.28f;
                danger.position=strikePoint;
                danger.gameObject.SetActive(true);
                Tone(Cue.Incoming);
                Trace("lightning-locked");
                return;
            }
            if(elapsed<strikeAt) return;
            danger.gameObject.SetActive(false);
            var source=Signal(objectives);
            var bolt=source+Vector3.up*14;
            for(int j=1;j<=8;j++)
            {
                var tip=source+new Vector3(j==8?0:Mathf.Sin(j*4.1f)*.67f,14-j*1.75f,0);
                Beam(bolt,tip,Aqua,.17f);
                bolt=tip;
            }
            Beam(source,strikePoint,Ruby,.32f);
            Burst(strikePoint,2.3f);
            HullSound(strikePoint);
            strikeAt=elapsed+.52f;
            dash=0;
            if(!Threatened) { SignalHit(); return; }
            hp--;
            damageFlash=1;
            Tone(Cue.Hurt);
            Trace("hurt");
            if(hp==0) EndAttempt();
        }

        void SoloHud(float w,float h)
        {
            float cx=w*.5f;
            Label(148,54,234,$"0{(int)mission}    /    {MapName(mission)}",Ice,20);
            Label(w-163,54,258,Order(mission)+"   "+objectives+" / 3",Gold,17);
            if(Bridge)
            {
                for(int i=0;i<3;i++) Panel(new Rect(31+i*79,76,74,6),hp>i?Ice:Steel);
                bool active=danger.gameObject.activeSelf;
                bool left=eye.x>Columns[objectives];
                string task=left?L("A   向左进入金色引雷区","A    MOVE LEFT INTO GOLD"):L("D   向右进入金色引雷区","D    MOVE RIGHT INTO GOLD");
                if(!active && Mathf.Abs(eye.x-Columns[objectives])<=1.45f)
                    task=L("就位，等待锁定","HOLD FOR LOCK");
                if(active)
                {
                    task=Threatened?L("立即离开红圈！","LEAVE THE RED ZONE!"):L("安全，等落雷","SAFE   /   WAIT FOR IMPACT");
                    task+="    "+Mathf.Max(0,strikeAt-elapsed).ToString("0.0")+" s";
                }
                Color color=active?(Threatened?new Color(1,.49f,.35f):Ice):Gold;
                Label(cx,55,410,task,color,21);
                // A plan view keeps the strike boundary visible even at our feet.
                Panel(new Rect(cx-274,h-129,548,56),Ink);
                Panel(new Rect(cx-249,h-103,498,4),Steel);
                if(active) Panel(new Rect(cx+strikePoint.x*19-57,h-118,114,34),Red);
                else Panel(new Rect(cx+Columns[objectives]*19-27,h-117,54,32),Gold);
                Panel(new Rect(cx+eye.x*19-5,h-123,10,44),Color.white);
                Label(cx,h-47,548,L("A / D 横移    ·    左 Shift 冲刺    ·    不用开枪","A / D STRAFE    ·    LEFT SHIFT DASH    ·    NO SHOOTING"),Ice,17);
                return;
            }
            var p=view.WorldToScreenPoint(Signal(TargetIndex));
            float scale=Screen.height/h;
            Label(Mathf.Clamp(p.x/scale,84,w-84),Mathf.Clamp(h-p.y/scale-75,112,h-154),148,L("开火","FIRE"),Gold,19);
            Label(cx,h-99,560,reload>0?L("换弹中","RELOADING"):L("瞄准金色航标，按左键点亮","AIM AT THE GOLD BEACON AND FIRE"),Gold,21);
            Label(cx,h-54,568,dragAim?L("按住左键拖动射击    /    T 切换瞄准","DRAG LEFT BUTTON TO FIRE    /    T AIM MODE"):
                L("鼠标或方向键瞄准    ·    左键或空格开火    ·    T 切换瞄准","MOUSE OR ARROWS TO AIM    ·    CLICK OR SPACE    ·    T AIM MODE"),Ice,15);
            Reticle(cx,h*.5f,impactFlash);
        }
    }
}
