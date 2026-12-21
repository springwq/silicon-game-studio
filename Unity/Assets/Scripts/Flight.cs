using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        void Label(float x,float y,float w,string value,Color c,int size=16)
        {
            Panel(new Rect(x-w/2,y-17,w,34),new Color(.018f,.044f,.094f,.9f));
            Text(new Rect(x-w/2,y-17,w,34),value,size,c,TextAnchor.MiddleCenter);
        }

        void Stroke(Rect rect,Color color)
        {
            Panel(new Rect(rect.x-1.6f,rect.y-1.6f,rect.width+3.2f,rect.height+3.2f),Ink);
            Panel(rect,color);
        }

        void Reticle(float x,float y,float flash)
        {
            Color color=hit>0?Gold:Color.white;
            float gap=12+recoil*4;
            for(int s=-1;s<=1;s+=2)
            {
                Stroke(new Rect(x+s*gap-4,y-1,8,2),color);
                Stroke(new Rect(x-1,y+s*gap-4,2,8),color);
            }
            Stroke(new Rect(x-2,y-2,4,4),color);
            if(flash<=0) return;
            var saved=GUI.matrix;
            // Rotate in the same scaled HUD space as the sight, including
            // non-16:9 windows. A screen-space pivot drifts on Retina displays.
            var pivot=new Vector3(x,y,0);
            GUI.matrix=saved*Matrix4x4.TRS(pivot,Quaternion.Euler(0,0,45),Vector3.one)
                *Matrix4x4.Translate(-pivot);
            float spread=20+flash*62;
            for(int s=-1;s<=1;s+=2)
            {
                Stroke(new Rect(x+s*spread-6,y-2,12,4),echoImpact?Ice:Gold);
                Stroke(new Rect(x-2,y+s*spread-6,4,12),echoImpact?Ice:Gold);
            }
            GUI.matrix=saved;
        }

        float ClearDelay => skyfall?3.85f:.20f;
        void FlightHud(float w,float h)
        {
            float cx=w/2, cy=h/2;
            if(stage==Stage.Briefing) { BriefingHud(w,h); return; }
            if(stage==Stage.Victory && Time.unscaledTime-clearAt<ClearDelay)
            {
                if(Time.unscaledTime-clearAt<.17f) Reticle(cx,cy,.095f);
                if(skyfall && Time.unscaledTime-clearAt>=1.1f)
                {
                    Panel(new Rect(0,0,w,52),Ink);
                    Panel(new Rect(0,h-72,w,72),Ink);
                    Text(new Rect(0,0,w,52),L("07    /    燕鸥号    ·    离港许可","TERN 07    /    CLEARED FOR DEPARTURE"),19,Ice,TextAnchor.MiddleCenter);
                    Text(new Rect(0,h-72,w,72),L("飞隼，我们穿过风暴了。谢谢你们三个。","Kestrel, we made it through. Thanks to all three of you."),23,Color.white,TextAnchor.MiddleCenter);
                }
                return;
            }
            if(stage!=Stage.Playing)
            {
                Panel(new Rect(0,0,w,h),new Color(.01f,.03f,.08f,.8f));
                if(stage==Stage.Recover)
                {
                    Text(new Rect(0,cy-142,w,88),L("回放已保留","ECHOES SAVED"),54,Ice,TextAnchor.MiddleCenter);
                    string saved=L("第 ","LOOP ")+Round+" / 3     ·     "+L("剩余重试 ","RETRIES LEFT  ")+retries;
                    Text(new Rect(0,cy-63,w,42),saved,23,Color.white,TextAnchor.MiddleCenter);
                    if(Button(new Rect(cx-180,cy+10,360,52),L("E   重录本轮","E   RETRY THIS LOOP"),true)) RestoreLoop();
                    if(Button(new Rect(cx-180,cy+75,360,52),L("M   返回主菜单","M   MAIN MENU"))) ReturnToMenu();
                    return;
                }
                bool paused=stage==Stage.Paused;
                if(paused && Button(new Rect(w-385,30,171,42),AimLabel,false,16)) ToggleAim();
                ScoreButton(w-202,30);
                if(skyfall && stage==Stage.Victory) MedalHud(cx,cy);
                if(SignalMission && !paused) SignalResult(cx,cy);
                if(Bounty && !paused) BountyResult(cx,cy);
                string title=paused?MapName(mission):Result();
                Text(new Rect(0,cy-142,w,88),title,62,Color.white,TextAnchor.MiddleCenter);
                string stats=L("第 ","LOOP ")+Round+"  /  3     ·     "+(priorTime+elapsed).ToString("0.00")+" s";
                if(ControlMatch) stats=TideStats();
                if(Bounty) stats=BountyStats(paused);
                if(Solo) stats=Order(mission)+"    "+objectives+" / 3";
                if(coreAttempts>0) stats+=L("     ·     核心命中 ","     ·     CORE HITS ")+coreHits+" / "+coreAttempts;
                Text(new Rect(0,cy-63,w,42),stats,20,Ice,TextAnchor.MiddleCenter);
                bool advance=stage==Stage.Victory && !InYard;
                string action=paused?L("Esc   继续","Esc   RESUME"):advance?L("下一站    ","NEXT    ")+MapName(Next)+"    →":L("再次挑战","PLAY AGAIN");
                if(Button(new Rect(cx-174,cy+10,348,52),action,true))
                {
                    if(paused) SetStage(Stage.Playing); else Launch(advance?Next:mission);
                    return;
                }
                if(advance && Button(new Rect(cx-150,cy+75,300,52),L("重玩本关","REPLAY"))) { Launch(mission); return; }
                float menuY=advance?140:75;
                if(Button(new Rect(cx-150,cy+menuY,300,52),L("M   返回主菜单","M   MAIN MENU"))) ReturnToMenu();
                if(paused)
                {
                    if(Button(new Rect(cx-150,cy+145,44,40),"-")) AdjustMouse(-1);
                    if(Button(new Rect(cx+106,cy+145,44,40),"+")) AdjustMouse(1);
                    Text(new Rect(cx-104,cy+145,208,40),L("鼠标灵敏度  ","MOUSE  ")+(MouseGain*100)+"%",18,Color.white,TextAnchor.MiddleCenter);
                    if(Solo)
                    {
                        Text(new Rect(0,cy+207,w,40),Bridge?L("A / D 横移，锁定后冲出红圈","A / D STRAFE   /   DASH OUT AFTER LOCK"):L("瞄准金色航标，按左键或空格开火","AIM AT GOLD   /   FIRE WITH CLICK OR SPACE"),19,Ice,TextAnchor.MiddleCenter);
                        return;
                    }
                    if(ControlMatch)
                    {
                        Text(new Rect(0,cy+195,w,42),L("WASD 移动    Shift 冲刺    左键射击    R 换弹    Q 技能    E 换人    F 全队爆发","WASD MOVE    SHIFT DASH    FIRE LMB    R RELOAD    Q SKILL    E SWAP    F TEAM SURGE"),17,Ice,TextAnchor.MiddleCenter);
                        return;
                    }
                    if(Bounty) { BountyHelp(cy,w); return; }
                    Text(new Rect(0,cy+197,w,36),L("WASD 移动    Shift 冲刺    E 回溯    R 换弹","WASD MOVE    SHIFT DASH    E REWIND    R RELOAD"),16,Ice,TextAnchor.MiddleCenter);
                    if(SignalMission)
                    {
                        Text(new Rect(0,cy+265,w,32),L("靠近维修员，站稳接应。去任一绿区留守至撤离。","HOLD AT THE TECHNICIAN, THEN HOLD EITHER GREEN EXIT"),16,Ice,TextAnchor.MiddleCenter);
                        Text(new Rect(0,cy+297,w,32),L("回放枪声能吸引守卫，侧后方伤害三倍。","ECHOES DRAW FIRE   /   SIDE AND REAR HITS DEAL TRIPLE DAMAGE"),16,Ice,TextAnchor.MiddleCenter);
                    }
                    if(skyfall)
                    {
                        Text(new Rect(0,cy+265,w,32),L("Q 减速或 F 格挡，共用一格能量    蓝色电池补充","Q SLOW OR F GUARD    /    ONE CHARGE    /    CELLS REFILL"),16,Ice,TextAnchor.MiddleCenter);
                        Text(new Rect(0,cy+297,w,32),L("金色时格挡可反杀干扰机    跟随回放射击蓝环造成双倍伤害","GUARD ON GOLD TO COUNTER    /    FIRE ON BLUE RINGS FOR x2"),16,Ice,TextAnchor.MiddleCenter);
                    }
                    Text(new Rect(0,cy+231,w,36),L("左键或空格射击    右键放大    方向键瞄准","LMB / SPACE FIRE    RMB ZOOM    ARROWS AIM"),16,Ice,TextAnchor.MiddleCenter);
                }
                return;
            }
            if(cut>0)
            {
                Panel(new Rect(0,0,w,68),Ink);
                Panel(new Rect(0,h-68,w,68),Ink);
                Text(new Rect(0,0,w,68),skyfall?L("三路同步   /   反击来袭","TRIPLE SYNC   /   INCOMING"):storm?L("双翼同步   /   反击来袭","CROSSFIRE   /   INCOMING"):L("双翼同步   /   护盾击破","CROSSFIRE   /   SHIELD DOWN"),26,Gold,TextAnchor.MiddleCenter);
                for(int i=0;i<Seals;i++)
                {
                    bool live=owner[i]==history.Count;
                    var pos=CutLabel(i,w,h);
                    Label(pos.x,pos.y,118,
                        live?L("飞隼","KESTREL"):L("回放  ","ECHO  ")+(owner[i]+1),live?Gold:Ice);
                }
                Text(new Rect(0,h-68,w,68),storm?(queuedDash.HasValue?L("闪避就绪","DASH QUEUED"):L("WASD + Shift 闪避    /    金色时冲刺可反射","WASD + SHIFT TO DODGE    /    DASH ON GOLD TO REFLECT")):L("下一枪，击中核心","NEXT SHOT   /   HIT THE CORE"),19,Color.white,TextAnchor.MiddleCenter);
                return;
            }
            if(damageFlash>0) Panel(new Rect(0,0,w,h),new Color(1,.06f,.03f,damageFlash*.34f));
            if(ControlMatch) { ControlHud(w,h); return; }
            if(InYard) { SignalHud(w,h); return; }
            if(Solo) { SoloHud(w,h); return; }
            Panel(new Rect(30,28,200,56),Ink);
            Text(new Rect(40,29,187,54),MapName(mission)+"  "+Round+" / 3",18,Color.white);
            for(int i=0;i<3;i++) Panel(new Rect(30+i*67,82,64,4),i<Round?Ice:Steel);
            bool alarm=skyfall && !counter && danger.gameObject.activeSelf && Threatened;
            if(alarm)
            {
                float remaining=Mathf.Max(0,strikeAt-elapsed);
                bool gold=CanGuard && remaining<=ReflectWindow && InRange;
                Color alarmColor=guarding?Blue:gold?Gold:new Color(.65f,.065f,.08f,.97f);
                Panel(new Rect(cx-166,27,332,60),alarmColor);
                string warning=guarding?(preciseGuard && InRange?L("反击就绪  ","COUNTER READY  "):L("格挡就绪  ","GUARDED  ")):
                    gold?L("F   反杀干扰机  ","F   COUNTER NOW  "):
                    CanGuard?L("F 格挡  /  Shift 闪避  ","F GUARD  /  SHIFT DASH  "):L("轰击  /  移动躲避   ","STRIKE  /  MOVE   ");
                Text(new Rect(cx-166,27,332,56),warning+remaining.ToString("0.0")+" s",20,gold?Ink:Color.white,TextAnchor.MiddleCenter);
                Panel(new Rect(cx-166,81,332f*remaining/1.35f,6),Gold);
                for(int side=0;side<2;side++) Panel(new Rect(side*(w-8),0,8,h),gold?Gold:Red);
            }
            else
            {
                Panel(new Rect(cx-166,27,332,60),Ink);
                Text(new Rect(cx-166,27,332,56),Jamming && !InRange?L("下一架   ","INBOUND   ")+(patrolIndex*Interval-elapsed).ToString("0.0")+"s":
                    Jamming?L("空域封锁   ","JAMMERS   ")+patrolIndex+" / 3":intercept?L("拦截护航机","INTERCEPT"):Exposed?L("核心暴露  ","EXPOSED  ")+(shieldUntil-elapsed).ToString("0.0")+"s":counter?L("守卫   /   反击","WARDEN   /   COUNTER"):L("守卫   /   双翼护盾","WARDEN   /   SHIELDED"),20,Color.white,TextAnchor.MiddleCenter);
                Panel(new Rect(cx-166,81,332f*core/Armour,6),Exposed?Gold:Ice);
            }
            if(skyfall && Round==1 && elapsed<3.3f)
                Label(w-115,95,164,L("燕鸥号   待航","TERN 07   HOLD"),Ice);
            if(skyfall && Round>1) Label(w-115,95,164,L("重试  ","RETRIES  ")+retries,Ice);
            Label(w-115,53,164,(endAt-elapsed).ToString("00.0")+" s",Color.white,21);
            float scale=Screen.height/h;
            bool raidGuide=skyfall && !counter && !Exposed;
            if(raidGuide) RaidHud(w,h,scale);
            for(int i=0;!raidGuide && i<3;i++)
            {
                if(counter || Exposed!=(i==2)) continue;
                var p=view.WorldToScreenPoint(Anchor(i));
                if(p.z<0) continue;
                float x=p.x/scale,y=h-p.y/scale;
                bool lit=i<2 && elapsed-contact[i]<=Window;
                bool ready=i==2 || (i==0?-eye.x:eye.x)>=Lane;
                string name=i==2?L("击破核心","FIRE"):lit?L("已命中","LINKED"):ready?L("开火","FIRE"):i==0?L("A  左移","A  LEFT"):L("D  右移","D  RIGHT");
                Label(x,y-75,112,name,lit?Ice:Gold);
            }
            string goal=Round==1 ? L("A 左移或 D 右移，瞄准同侧光锁开火","MOVE LEFT OR RIGHT   /   SHOOT THAT WING") :
                L("与回放同步，射击另一侧光锁","SHOOT THE OTHER WING WITH YOUR ECHO");
            if(recording.firstHit>=0 && Round<3) goal=L("E   回溯，去另一侧同步开火","E   REWIND AND SHOOT THE OTHER WING");
            if(history.Count>0)
            {
                var t=history.FindLast(a=>a.firstHit>=0);
                if(t!=null && !Exposed)
                {
                    float wait=t.firstHit-elapsed;
                    goal=(t.bank==0?L("D   向右移动","D   MOVE RIGHT"):L("A   向左移动","A   MOVE LEFT"))+
                        (wait>0?L("    /    回放命中倒计时 ","    /    ECHO IN ")+wait.ToString("0.0")+"s":L("    /    同步开火","    /    FIRE TOGETHER"));
                    if(elapsed-contact[t.bank]>Window && wait< -Window && Round<3) goal=L("E   回溯，再试一次","E   REWIND AND RETRY");
                }
            }
            if(hintUntil>elapsed) goal=hint;
            if(Exposed) goal=storm?L("追踪移动核心，持续开火","TRACK THE CORE AND KEEP FIRING"):L("瞄准中央核心，持续开火","KEEP FIRING AT THE CORE");
            if(danger.gameObject.activeSelf && Threatened) goal=StrikeTip;
            if(counter && !danger.gameObject.activeSelf) goal=L("准备下一次闪避","PREPARE TO DODGE AGAIN");
            if(counter && danger.gameObject.activeSelf)
            {
                bool unsafeZone=Threatened;
                goal=unsafeZone?L("A / D + Shift    冲出轰击区","A / D + SHIFT    DASH CLEAR"):L("已脱离，准备追击核心","CLEAR   /   TRACK THE CORE");
                if(unsafeZone && dash>0) goal=L("A / D    持续移动，躲开轰击","A / D    KEEP MOVING");
                float fraction=Mathf.Clamp01((strikeAt-elapsed)/1.35f);
                Panel(new Rect(cx-180,106,360,7),Ink);
                bool ready=unsafeZone && dash<=0 && strikeAt-elapsed<=ReflectWindow;
                if(ready) goal=null;
                if(reflecting && !unsafeZone) goal=L("保持圈外    /    反射就绪","STAY CLEAR    /    REFLECT ARMED");
                Panel(new Rect(cx-180,106,360*fraction,7),unsafeZone?(ready?Gold:Red):Ice);
                Panel(new Rect(cx-180,116,360*ReflectWindow/1.35f,3),Gold);
                if(ready) Label(cx,cy+72,236,L("Shift   反射","SHIFT   REFLECT"),Gold,23);
                if(unsafeZone)
                {
                    Panel(new Rect(0,0,9,h),ready?Gold:Red);
                    Panel(new Rect(w-9,0,9,h),ready?Gold:Red);
                }
            }
            if(elapsed<reflectUntil) Label(cx,cy+82,338,L("完美反射    -4    弹匣补满","REFLECT    -4    MAG REFILLED"),Gold,19);
            if(goal!=null && !raidGuide) Label(cx,Round==1?h-105:h-64,500,goal,Gold,18);
            if(skyfall) TacticsHud(w,h);
            Panel(new Rect(32,h-93,174,55),Ink);
            Text(new Rect(46,h-89,156,44),L("飞隼","KESTREL"),21,Color.white);
            for(int i=0;i<3;i++) Panel(new Rect(32+i*59,h-41,55,6),hp>i?Ice:Steel);
            if(Exposed) Label(w-121,h-105,178,L("核心  ","CORE  ")+core+" / "+Armour,Gold);
            Label(w-121,h-62,178,reload>0?L("换弹","RELOADING"):ammo+"  /  "+Clip,Color.white,22);
            if(aimHelp>0) Label(cx,Round==1?h-56:h-113,548,
                dragAim?L("按住左键拖动瞄准并开火","HOLD LEFT CLICK TO DRAG AND FIRE"):
                    L("鼠标不动？按 T 切换拖动瞄准","MOUSE STUCK? PRESS T FOR DRAG AIM"),Ice,18);
            else if(Round==1) Label(cx,h-56,548,L("WASD 移动    左键 射击    右键 瞄准    R 换弹    Esc 暂停","WASD MOVE    LMB FIRE    RMB AIM    R RELOAD    ESC PAUSE"),Color.white,15);
            Reticle(cx,cy,impactFlash);
        }
    }
}
