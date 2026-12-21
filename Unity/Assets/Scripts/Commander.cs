using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        Vector2 cameraPoint, dragOrigin;
        float zoom;
        bool dragging;
        Vector2 rally;
        float rallyUntil;
        bool qa;
        float GuiScale => Mathf.Min(Screen.width/1280f,Screen.height/720f);

        void CommandCamera()
        {
            view.orthographic=true;
            view.orthographicSize=zoom;
            cloudLayer.localScale=new Vector3(2*zoom*view.aspect,2*zoom,1);
            view.transform.rotation=Quaternion.Euler(62,0,0);
            view.transform.position=Ground(cameraPoint)-view.transform.forward*103;
        }

        Vector2 ScreenPoint(Vector3 point)
        {
            Vector3 p=view.WorldToScreenPoint(point);
            return new Vector2(p.x, Screen.height-p.y)/GuiScale;
        }

        Vector2 Mouse => new Vector2(Input.mousePosition.x,Screen.height-Input.mousePosition.y)/GuiScale;
        Vector2 MouseGround(Vector2 at)
        {
            Ray ray=view.ScreenPointToRay(new Vector3(at.x*GuiScale, Screen.height-at.y*GuiScale,0));
            Vector3 p=ray.origin-ray.direction*(ray.origin.y/ray.direction.y);
            return new Vector2(p.x,p.z);
        }

        void SelectAll()
        {
            selected.Clear();
            foreach(var u in army) if(u.side==0 && u.Mobile && u.Alive) selected.Add(u);
        }

        void SelectKind(Kind k)
        {
            selected.Clear();
            foreach(var u in army) if(u.kind==k && u.side==0 && u.Alive) selected.Add(u);
        }

        void MoveSelection(Vector2 p, Unit target=null)
        {
            if (selected.Count==0) return;
            int cols=Mathf.CeilToInt(Mathf.Sqrt(selected.Count));
            for(int i=0;i<selected.Count;i++)
            {
                Vector2 offset=new Vector2((i%cols-(cols-1)*.5f)*4,-i/cols*4);
                if (selected[i]!=player) Order(selected[i],p+offset,target);
            }
            rally=p;
            rallyUntil=elapsed+2;
            Debug.Log($"FRONTLINE ORDER {selected.Count} {p} {target?.kind}");
        }

        void Assault()
        {
            SelectAll();
            MoveSelection(headquarters[1].pos,headquarters[1]);
        }

        Unit Pick(int team, Vector2 at)
        {
            float closest=30;
            Unit pick=null;
            foreach (var u in army)
            {
                if (!u.Alive || u.side!=team || (team==0 && !u.Mobile)) continue;
                float dist=Vector2.Distance(ScreenPoint(u.Point),at)-u.radius*360/zoom;
                if (dist>=closest) continue;
                closest=dist;
                pick=u;
            }
            return pick;
        }

        static Rect Area(Vector2 a, Vector2 b) => Rect.MinMaxRect(
            Mathf.Min(a.x,b.x),Mathf.Min(a.y,b.y),Mathf.Max(a.x,b.x),Mathf.Max(a.y,b.y));

        void Pause(bool pause)
        {
            stage=pause?Stage.Paused:Stage.Playing;
            dragging=false;
        }
        void OnApplicationFocus(bool focused)
        {
            if (!focused && stage==Stage.Playing && !qa) Pause(true);
        }

        void Update()
        {
            if (stage==Stage.Menu)
            {
                if (Input.GetKeyDown(KeyCode.Return)) Deploy();
                return;
            }
            if (stage==Stage.Victory || stage==Stage.Defeat)
            {
                if (Input.GetKeyDown(KeyCode.Return)) Deploy();
                return;
            }
            if (Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.P)) Pause(stage==Stage.Playing);
            if (stage!=Stage.Playing) return;
            float dt=Mathf.Min(Time.deltaTime,.065f);
            if (!qa) Commands(dt);
            Simulate(dt);
        }

        void CallStrike(Vector2 point)
        {
            if (elapsed<strikeReady) return;
            strikeAiming=false;
            blast=point;
            blastAt=elapsed+1.75f;
            strikeReady=elapsed+47;
        }

        void Commands(float dt)
        {
            Vector2 pan=new Vector2(Input.GetAxisRaw("Horizontal"),Input.GetAxisRaw("Vertical"));
            cameraPoint+=pan*(dt*zoom);
            cameraPoint.x=Mathf.Clamp(cameraPoint.x,-38,38);
            cameraPoint.y=Mathf.Clamp(cameraPoint.y,-55,55);
            zoom=Mathf.Clamp(zoom-Input.mouseScrollDelta.y*2,16,74);
            if (Input.GetKeyDown(KeyCode.Space)) cameraPoint=new Vector2(0,-30);
            CommandCamera();
            for (int i=0;i<5;i++)
                if (Input.GetKeyDown(KeyCode.Alpha1+i)) SelectKind((Kind)i);
            if (Input.GetKeyDown(KeyCode.G)) Assault();
            if (Input.GetKeyDown(KeyCode.F) && elapsed>=strikeReady) strikeAiming=!strikeAiming;
            if (Mouse.y<84 || Mouse.y>Screen.height/GuiScale-92)
            {
                if (Input.GetMouseButtonUp(0)) dragging=false;
                return;
            }
            if (Input.GetMouseButtonDown(1)) RightClick(Mouse);
            if (Input.GetMouseButtonDown(0))
            {
                if (strikeAiming)
                {
                    CallStrike(MouseGround(Mouse));
                    return;
                }
                dragging=true;
                dragOrigin=Mouse;
            }
            if (dragging && Input.GetMouseButtonUp(0))
            {
                dragging=false;
                SelectArea(dragOrigin,Mouse);
            }
        }

        void RightClick(Vector2 at)
        {
            strikeAiming=false;
            Unit pick=Pick(1,at);
            MoveSelection(pick!=null?pick.pos:MouseGround(at),pick);
        }

        void SelectArea(Vector2 start,Vector2 end)
        {
            if ((start-end).sqrMagnitude<36)
            {
                var unit=Pick(0,end);
                if (unit==null) MoveSelection(MouseGround(end));
                else {selected.Clear(); selected.Add(unit);}
                return;
            }
            var rect=Area(start,end);
            selected.Clear();
            foreach(var u in army)
                if(u.side==0 && u.Alive && u.Mobile && rect.Contains(ScreenPoint(u.Point))) selected.Add(u);
        }

        void Home()
        {
            if(world) Destroy(world.gameObject);
            stage=Stage.Menu;
        }

        void CommandHud(float w,float h)
        {
            foreach(var u in army)
            {
                if (!u.Alive) continue;
                Vector2 p=ScreenPoint(u.Point+Vector3.up*(u.Mobile?1:4));
                if(p.y<68 || p.y>h-80 || p.x<0 || p.x>w) continue;
                float width=u.Mobile?30:62;
                Panel(new Rect(p.x-width/2-1,p.y-1,width+2,6),Ink);
                Panel(new Rect(p.x-width/2,p.y,width*u.hp/u.max,4),u.flash>0?Color.white:u.side==1?new Color(1,.21f,.16f):Ice);
                if(u.kind==Kind.Reactor || u.kind==Kind.HQ)
                {
                    Panel(new Rect(p.x-37,p.y-24,74,22),Ink);
                    Text(new Rect(p.x-37,p.y-24,74,22),u.kind==Kind.HQ?L("总部","HQ"):L("电厂","POWER"),13,Color.white,TextAnchor.MiddleCenter);
                }
            }
            if (dragging) Panel(Area(dragOrigin,Mouse),new Color(.23f,.79f,1,.34f));
            if (elapsed<rallyUntil)
            {
                Vector2 p=ScreenPoint(Ground(rally));
                Text(new Rect(p.x-28,p.y-30,56,60),"◎",40,Ice,TextAnchor.MiddleCenter);
            }
            if (blastAt>0)
            {
                Vector2 p=ScreenPoint(Ground(blast));
                Text(new Rect(p.x-40,p.y-40,80,80),"◎",65,Gold,TextAnchor.MiddleCenter);
            }
            Panel(new Rect(0,0,w,66),Ink);
            Text(new Rect(25,10,250,46),L("蓝方总部  ","BLUE HQ  ")+Mathf.CeilToInt(headquarters[0].hp/20)+"%",23,Ice);
            Text(new Rect(w-275,10,250,46),L("红方总部  ","RED HQ  ")+Mathf.CeilToInt(headquarters[1].hp/20)+"%",23,new Color(1,.41f,.36f),TextAnchor.MiddleRight);
            int time=Mathf.CeilToInt(480-elapsed);
            Text(new Rect(w/2-65,7,130,52),$"{time/60:00}:{time%60:00}",29,Color.white,TextAnchor.MiddleCenter);
            string goal=strikeAiming?L("左键指定空袭地点","CLICK TO STRIKE"):offline[1]>0 ? L("敌方停电  ","RED OFFLINE  ")+Mathf.CeilToInt(offline[1])+"s   /   G" :
                L("右键沿右翼推进，摧毁电厂","FLANK EAST  /  CUT POWER");
            Panel(new Rect(22,90,286,89),new Color(.02f,.06f,.12f,.89f));
            Text(new Rect(38,98,252,30),L("行动目标","OBJECTIVE"),14,Ice);
            Text(new Rect(38,124,255,48),goal,16,Gold);
            Panel(new Rect(0,h-82,w,82),Ink);
            float y=h-64;
            Text(new Rect(22,y,108,45),"$ "+(int)cash,22,Gold);
            GUI.enabled=stage==Stage.Playing;
            if(Button(new Rect(135,y,135,45),L("全选  ","ALL  ")+selected.Count)) SelectAll();
            bool factory=Find(Kind.Factory)!=null;
            if(Button(new Rect(280,y,173,45),factory?L("坦克  $185","TANK  $185"):L("战车厂  $160","FACTORY  $160"),false,17))
                Recruit(factory?Kind.Tank:Kind.Factory);
            if(Button(new Rect(463,y,161,45),L("飞隼  $75","KESTREL  $75"),false,17)) Recruit(Kind.Kestrel);
            if(Button(new Rect(634,y,145,45),L("堡垒  $120","HEAVY  $120"),false,17)) Recruit(Kind.Bastion);
            if (orders.Count>0)
            {
                Panel(new Rect(22,h-120,178,38),Ink);
                Text(new Rect(35,h-120,160,38),L("增援","QUEUE")+$"  +{orders.Count}  {Mathf.CeilToInt(orders[0].when-elapsed)}s",16,Ice);
            }
            if(Button(new Rect(w-490,y,170,45),elapsed>=strikeReady?L("F  空袭","F  STRIKE"):$"F   {Mathf.CeilToInt(strikeReady-elapsed)}s"))
                strikeAiming=elapsed>=strikeReady && !strikeAiming;
            if(Button(new Rect(w-310,y,180,45),L("G  总攻","G  ASSAULT"),true)) Assault();
            if(Button(new Rect(w-120,y,100,45),"ESC")) Pause(true);
            GUI.enabled=true;
            if (stage==Stage.Playing) return;
            Panel(new Rect(0,0,w,h),new Color(.01f,.03f,.08f,.8f));
            bool paused=stage==Stage.Paused;
            string title=paused?L("战斗暂停","PAUSED"):stage==Stage.Victory?L("胜利","VICTORY"):L("战败","DEFEAT");
            Text(new Rect(0,h/2-120,w,95),title,70,Color.white,TextAnchor.MiddleCenter);
            if(Button(new Rect(w/2-150,h/2,300,52),paused?L("继续","RESUME"):L("再战一局","RETRY"),true))
            {
                if (paused) Pause(false); else Deploy();
            }
            if(Button(new Rect(w/2-150,h/2+65,300,52),L("返回主菜单","MAIN MENU"))) Home();
        }
    }
}
