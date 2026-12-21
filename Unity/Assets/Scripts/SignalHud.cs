using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        // The old aggregate record cannot identify the spawn site or team.
        string RunKey => "tern.fastest."+sortie+(history.Count==0?".solo":".relay");
        float BestRun => qa || observe?0:PlayerPrefs.GetFloat(RunKey,0);
        void SaveSignal()
        {
            if(qa || observe) return;
            float net=priorTime+elapsed;
            if(BestRun<=0 || net<BestRun) PlayerPrefs.SetFloat(RunKey,net);
            PlayerPrefs.SetInt(SortieKey,(sortie+1)%3);
        }
        void SignalResult(float x,float y)
        {
            string status=L("击落 ","DOWN ")+eliminated+" / 3      "+L("诱骗 ","DECOYS ")+diverted+
                "      "+L("侧击 ","FLANK ")+flanks;
            Label(x,y-166,510,status,Gold,18);
            string site=sortie==1?L("西","WEST"):sortie==2?L("东","EAST"):L("中","MID");
            string team=history.Count==0?L("单人","SOLO"):L("接力","RELAY");
            if(BestRun>0) Label(x,y-212,412,site+"  /  "+team+L(" 最快  "," BEST  ")+BestRun.ToString("0.00")+" s",Ice,18);
        }

        void Radar(float x,float y)
        {
            const float unit=4.2f;
            Panel(new Rect(x-83,y-90,166,180),new Color(.013f,.045f,.1f,.89f));
            void Dot(Vector3 p,float size,Color c)
                => Panel(new Rect(x+p.x*unit-size/2,y-p.z*unit-size/2,size,size),c);
            Panel(new Rect(x-16*unit,y-13*unit,5*unit,26*unit),new Color(.07f,.29f,.39f));
            foreach(var r in stacks)
                Panel(new Rect(x+r.min.x*unit,y-r.max.z*unit,r.size.x*unit,r.size.z*unit),Steel);
            if(!Bounty || ClearedWave) foreach(var g in gates) Dot(g,carrying || Bounty?16:10,GreenHud);
            if(!carrying && !Bounty) Dot(survivor,12,Gold);
            foreach(var b in hunters) if(b.health>0) Dot(b.pos,b.shot>0?10:7,b.capacity>HunterHP?Gold:Red);
            for(int j=0;j<history.Count;j++) if(PilotAt(j,out var p)) Dot(p,7,Ice);
            Dot(eye,9,Color.white);
            for(int i=1;i<=3;i++) Dot(eye+Quaternion.Euler(0,yaw,0)*Vector3.forward*(1+i),3,Color.white);
        }

        void BountyHud(float w,float h)
        {
            float cx=w/2;
            Label(w-127,89,188,L("赏金   ","SCORE   ")+unbanked,Gold,20);
            if(elapsed<chainUntil && chain>0)
            {
                Label(w-127,131,188,chain+L(" 连杀"," CHAIN"),Ice,17);
                Panel(new Rect(w-221,148,188*(chainUntil-elapsed)/ComboWindow,4),Ice);
            }
            if(elapsed<alertUntil) Label(cx,h/2+100,142,"+ "+lastPay,Gold,24);
            else if(elapsed<callUntil) Label(cx,156,351,L("王牌抵达   /   伤害翻倍","ACE INBOUND   /   DOUBLE DAMAGE"),Gold,18);
            if(ClearedWave)
            {
                if(CanRaise)
                    Label(cx,h-120,457,L("再战将关闭出口    ·    阵亡损失 ","NEXT WAVE LOCKS EXITS   /   RISK ")+unbanked,Gold,17);
                return;
            }
            bool ready=elapsed>=nextCounter;
            Label(127,h-158,192,ready?L("F  反击","F  COUNTER"):"F   "+(nextCounter-elapsed).ToString("0.0")+" s",ready?Ice:Color.white,17);
            // A directional cue for the closest off-screen hunter.
            float distance=100;
            Hunter nearest=null;
            foreach(var b in hunters)
            {
                if(b.health<=0) continue;
                var v=view.WorldToScreenPoint(b.pos);
                if(v.z>0 && v.x>0 && v.x<Screen.width && v.y>0 && v.y<Screen.height && VisibleFrom(eye,b.pos)) return;
                float d=Flat(eye,b.pos);
                if(d<distance) { distance=d; nearest=b; }
            }
            if(nearest==null) return;
            var toward=nearest.pos-eye;
            float angle=Mathf.DeltaAngle(yaw,Mathf.Atan2(toward.x,toward.z)*Mathf.Rad2Deg);
            if(Mathf.Abs(angle)<32) return;
            Label(angle<0?92:w-92,h*.5f,150,angle<0?L("<  猎机","<  HUNTER"):L("猎机  >","HUNTER  >"),Gold,18);
        }

        void SignalHud(float w,float h)
        {
            float cx=w/2,scale=Screen.height/h;
            string area=Bounty?L("第 ","WAVE ")+contract+L(" 波  ×","  ×")+Multiplier:L("货场  ","YARD  ")+Round+" / 3";
            Label(116,46,166,area,Bounty?Gold:Ice,19);
            Radar(116,162);
            Label(w-127,47,188,(endAt-elapsed).ToString("00.0")+" s",endAt-elapsed<4?Gold:Color.white,22);
            if(Bounty) BountyHud(w,h);
            else Label(w-127,89,188,L("诱骗  ","DECOYS  ")+diverted+"    /    "+L("击落  ","DOWN  ")+eliminated,Ice);
            bool leaving=Bounty?ClearedWave:carrying;
            var goal=leaving?(Flat(eye,gates[0])<Flat(eye,gates[1])?gates[0]:gates[1]):survivor;
            bool holding=leaving?exitSide>=0:secure>0;
            float p=leaving?evac/(Bounty?CashTime:EvacTime):secure/PickupTime;
            Color tint=leaving?GreenHud:Gold;
            string order=carrying?L("带维修员去任一绿区","REACH EITHER GREEN EXIT"):L("进入金圈接应维修员","REACH THE TECHNICIAN");
            if(holding) order=carrying?L("保持在撤离区内","HOLD THE EXIT"):L("保持在金圈内","HOLD FOR PICKUP");
            if(Bounty) order=leaving?(holding?L("守住绿区，结算赏金","HOLD TO BANK"):L("前往绿色出口结算","REACH GREEN TO BANK")):
                L("击落猎机    ","HUNT    ")+(eliminated%3)+" / 3";
            Label(cx,46,384,order,tint,20);
            Panel(new Rect(cx-192,63,384*(holding?Mathf.Clamp01(p):1),5),tint);
            if(!holding && (!Bounty || leaving))
            {
                var v=view.WorldToScreenPoint(goal+Vector3.up*(leaving?4:3.5f));
                float angle=Vector3.SignedAngle(Quaternion.Euler(0,yaw,0)*Vector3.forward,goal-eye,Vector3.up);
                bool off=v.z<=0 || v.x<0 || v.x>Screen.width;
                float x=off?(angle<0?95:w-95):Mathf.Clamp(v.x/scale,98,w-98);
                float y=off?h*.5f:Mathf.Clamp(h-v.y/scale,135,h-168);
                if(x<232) y=Mathf.Max(y,284);
                string label=leaving?L("撤离","EXIT"):L("接应","SOS");
                Label(x,y,157,(off && angle<0?"<   ":"")+label+"   "+Mathf.CeilToInt(Flat(eye,goal))+" m"+(off && angle>=0?"   >":""),tint);
            }
            float soonest=2;
            foreach(var b in hunters)
            {
                if(b.health<=0) continue;
                if(b.shot>0 && b.target==history.Count && Flat(eye,b.mark)<1.75f && VisibleFrom(b.pos,eye))
                    soonest=Mathf.Min(soonest,b.shot-elapsed);
                var v=view.WorldToScreenPoint(b.pos);
                if(v.z<=0 || v.x<0 || v.x>=Screen.width || !VisibleFrom(eye,b.pos)) continue;
                float x=v.x/scale,y=h-v.y/scale-Mathf.Clamp(830/v.z,30,164);
                bool fooled=b.shot>0 && b.target!=history.Count;
                Panel(new Rect(x-34,y,68,7),Ink);
                Panel(new Rect(x-32,y+2,64f*b.health/b.capacity,3),b.capacity>HunterHP?Gold:fooled?Ice:Red);
                if(b.capacity>HunterHP && y>150)
                    Label(x,y-21,116,b.shielded?L("护盾 ","SHIELD ")+Mathf.CeilToInt(Flat(eye,b.pos))+" m":L("王牌 ×2","ACE ×2"),b.shielded?Ice:Gold,14);
                if(fooled && y>120) Label(x,y-21,116,L("追踪回放","DECOY"),Ice,14);
            }
            if(soonest<1 && (!Sheltered(eye) || Bounty && elapsed>=nextCounter))
            {
                bool dodge=soonest<.39f;
                Label(cx,100,318,Bounty && dodge && elapsed>=nextCounter?L("F  反击！","F   COUNTER!"):dodge?L("立即横移！","MOVE NOW!"):L("即将锁定","TARGETED"),dodge?Gold:Color.white,19);
                Panel(new Rect(cx-159,117,318*soonest,5),Red);
                for(int s=0;s<2;s++) Panel(new Rect(s*(w-8),0,8,h),dodge?Gold:Red);
            }
            string skill=Sheltered(eye)?L("护盾生效","PROTECTED"):elapsed<sprintEnd?L("加速中","RUSH"):skillSpent?L("已使用","SPENT"):"Q  "+SkillName(role);
            Label(127,h-116,192,skill,skillSpent?Ice:Gold,17);
            Label(127,h-72,192,carrying?L("已接应","CARRYING"):PilotName(role),carrying?GreenHud:Badge(role),19);
            for(int i=0;i<MaxLife;i++) Panel(new Rect(31+i*(192/MaxLife),h-50,192/MaxLife-3,7),hp>i?Ice:Steel);
            Label(w-127,h-72,188,reload>0?L("换弹","RELOADING"):ammo+" / "+Clip,Color.white,21);
            Panel(new Rect(w-221,h-50,188*Mathf.Clamp01(1-dash/2.2f),7),Gold);
            string help=Round==3?L("最后一次机会   /   Shift 冲刺","LAST LOOP   /   SHIFT DASH"):
                L("E 留下回放吸引火力    /    Shift 冲刺","E REPLAY TO DRAW FIRE    /    SHIFT DASH");
            if(elapsed<3 && Round==1) help=L("WASD 绕过货箱    /    西侧斜坡通往高架","WASD MOVE    /    TAKE THE WEST RAMP FOR HIGH GROUND");
            if(carrying) help=L("两个出口任选其一    /    无需消灭全部守卫","EITHER EXIT   /   NO NEED TO KILL EVERY GUARD");
            if(Bounty)
            {
                help=ClearedWave?(CanRaise?L("进绿区结算    /    E  再战，下一波 ×","BANK IN GREEN    /    E   NEXT WAVE ×")+(Multiplier*2):
                    L("全场肃清！去绿区撤离","ALL CLEAR   /   EXTRACT NOW")):
                    L("金色时 F 反击，刷新 Q    /    Shift 冲刺","F ON GOLD TO REFILL Q    /    SHIFT DASH");
                foreach(var b in hunters) if(b.health>0 && b.shielded)
                    help=L("破盾   /   靠近至 9 m、F 反击或穿甲弹","BREAK SHIELD   /   MOVE WITHIN 9 m, COUNTER OR PIERCE");
                if(elapsed<3 && !ClearedWave) help=L("WASD 绕箱    /    四秒内连杀加分","WASD FLANK    /    CHAIN KILLS WITHIN 4 s");
            }
            if(holding)
            {
                string left=((1-Mathf.Clamp01(p))*(Bounty?CashTime:carrying?EvacTime:PickupTime)).ToString("0.0")+" s";
                Label(cx,h/2-80,129,left,tint,20);
            }
            if(aimHelp>0 && Round==1 && elapsed<6)
                help=dragAim?L("按住左键拖动瞄准","HOLD LEFT BUTTON TO DRAG AIM"):L("转不了视角？按 T 切换拖动瞄准","PRESS T FOR DRAG AIM");
            if(hit>0 && echoImpact) Label(cx,h/2+65,125,L("侧击 x3","FLANK x3"),Ice,18);
            Label(cx,h-64,568,help,Color.white,17);
            Reticle(cx,h/2,impactFlash);
        }
    }
}
