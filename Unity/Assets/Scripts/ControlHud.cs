using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        static readonly Color Coral=new Color32(255,105,95,255);
        string TideTrait(int id) => id==0?L("突击   /   穿透敌阵和护盾","STRIKE   /   PIERCE ENEMIES AND SHIELDS"):
            id==1?L("重装   /   近战重炮，护盾减伤","HEAVY   /   CLOSE CANNON AND DOME"):
            L("救护   /   右键治疗，Q 群体急救","MEDIC   /   RMB HEAL + Q TEAM HEAL");
        string TideStats() => $"{(int)blueScore}%    /    {(int)redScore}%      ·      "+L("全队击破  ","TEAM KILLS  ")+kills+
            "      ·      "+L("爆发  ","SURGES  ")+rallies+"      ·      "+elapsed.ToString("0.0")+" s";

        readonly Rect[] tags=new Rect[5];
        void ControlHud(float w,float h)
        {
            float cx=w/2,cy=h/2;
            int used=0;
            foreach(var p in squad)
            {
                if(p.life==0 || p.id==role || !p.model.gameObject.activeSelf || !VisibleFrom(eye,p.Chest)) continue;
                var screen=view.WorldToScreenPoint(p.pos+Vector3.up*.91f);
                if(screen.z<.1f) continue;
                float x=screen.x/HudScale,y=h-screen.y/HudScale;
                if(x<40 || x>w-40 || y<120 || y>h-124) continue;
                var tag=new Rect(x-40,y-23,80,28);
                for(int j=0;j<used;j++)
                    if(tag.Overlaps(tags[j])) { tag.y=tags[j].y-30; j=-1; }
                if(tag.y<125) continue;
                tags[used++]=tag;
                y=tag.y+23;
                var color=p.RedTeam?Coral:p.id==tether?GreenHud:Ice;
                Panel(new Rect(x-40,y-23,80,28),Ink);
                Text(new Rect(x-40,y-23,80,22),PilotName(p.Kit),13,color,TextAnchor.MiddleCenter);
                Panel(new Rect(x-38,y,76f*p.life/p.Capacity,4),color);
            }
            for(int i=0;i<2;i++)
            {
                float x=i==0?cx-264:cx+45;
                float amount=i==0?blueScore:redScore;
                var tint=i==0?Ice:Coral;
                Panel(new Rect(x,25,219,56),Ink);
                Panel(new Rect(x,75,219,6),Steel);
                Panel(new Rect(i==0?x+219-amount*2.19f:x,75,amount*2.19f,6),tint);
                Text(new Rect(x+11,25,197,50),i==0?L("我方","ALLIES"):L("敌方","RIVALS"),17,tint,i==0?TextAnchor.MiddleLeft:TextAnchor.MiddleRight);
                Text(new Rect(x+11,25,197,50),((int)amount)+"%",29,Color.white,i==0?TextAnchor.MiddleRight:TextAnchor.MiddleLeft);
            }
            Color state=bothInside?Gold:zoneState==2?Coral:Ice;
            Panel(new Rect(cx-42,25,84,56),state);
            Text(new Rect(cx-42,25,84,56),"A",31,Ink,TextAnchor.MiddleCenter);
            string status=bothInside?L("争夺中    /    清除圈内敌人","CONTESTED    /    CLEAR THE RING"):
                zoneState==1?L("我方占领    /    守住据点","SECURED    /    HOLD THE POINT"):
                zoneState==2?L("敌方占领    /    进入光圈阻断","LOSING    /    GET IN THE RING"):L("抢占中央光圈","CAPTURE THE RING");
            Label(cx,103,335,status,state,17);
            if(!Inside(squad[role]) && hp>0)
            {
                var local=Quaternion.Euler(0,-yaw,0)*(station-eye);
                string bearing=local.z<0?L("转身","TURN"):local.x>2?"→":local.x< -2?"←":"↑";
                Label(cx,141,168,bearing+"    A    "+Mathf.CeilToInt(Flat(eye,station))+" m",Gold);
            }
            if(domeEnd[0]>elapsed && domes[0] && Flat(eye,domes[0].position)<DomeRadius)
                Label(149,h-233,234,L("护盾减伤   ","DOME   ")+(domeEnd[0]-elapsed).ToString("0.0")+"s",Ice);
            if(noticeUntil>elapsed) Label(w-137,64,220,Notice,allyLost?Coral:Gold);
            if(surgeEnd>elapsed) Label(cx,cy-120,224,L("全队爆发   ","TEAM SURGE   ")+(surgeEnd-elapsed).ToString("0.0"),Gold,19);
            if(damageFlash>0 && hp>0)
            {
                var old=GUI.matrix;
                Vector3 pivot=new Vector3(cx,cy,0);
                GUI.matrix=old*Matrix4x4.TRS(pivot,Quaternion.Euler(0,0,dangerBearing-yaw),Vector3.one)*Matrix4x4.Translate(-pivot);
                Stroke(new Rect(cx-21,cy-80,42,5),Coral);
                GUI.matrix=old;
            }
            var live=squad[role];
            int next=NextAlive();
            for(int j=1;j<=2;j++)
            {
                int id=(role+j)%3;
                var mate=squad[id];
                float y=h-190+(j-1)*41;
                string prefix=next==id?"E    ":"";
                string value=mate.life==0?Mathf.CeilToInt(mate.spawnAt-elapsed)+" s":mate.life.ToString();
                Label(149,y,234,prefix+PilotName(id)+"      "+value,mate.life==0?Coral:Ice);
                Panel(new Rect(32,y+14,234f*mate.life/mate.Capacity,3),Ice);
            }
            Panel(new Rect(32,h-117,281,83),Ink);
            Text(new Rect(46,h-112,117,53),PilotName(role),22,Badge(role));
            Text(new Rect(143,h-112,153,53),hp+" / "+live.Capacity,24,hp<live.Capacity*.3f?Coral:Color.white,TextAnchor.MiddleRight);
            Panel(new Rect(46,h-56,253,9),Steel);
            Panel(new Rect(46,h-56,253f*hp/live.Capacity,9),Ice);
            Label(cx-126,h-66,195,"Q    "+SkillName(role)+(live.skillAt>elapsed?"    "+Mathf.CeilToInt(live.skillAt-elapsed)+"s":""),live.skillAt>elapsed?Color.white:Ice);
            Label(cx+100,h-66,245,"F    "+L("全队爆发   ","TEAM SURGE   ")+(int)charge+"%",charge>=100?Gold:Color.white);
            Panel(new Rect(cx-22,h-49,2.45f*charge,4),Gold);
            Label(cx,h-108,244,elapsed<swapAt?L("接管  ","PILOT   ")+PilotName(role):next==role?L("等待队友复活","TEAM RESPAWNING"):L("E    接管  ","E    SWAP TO   ")+PilotName(next),Ice);
            Label(w-143,h-83,222,reload>0?L("换弹中","RELOADING"):ammo+"   /   "+Clip,Color.white,22);
            Label(w-143,h-46,222,dash>0?"SHIFT     "+dash.ToString("0.0")+" s":L("SHIFT    冲刺","SHIFT    DASH"),Ice);
            if(role==2 && hp>0)
                Label(w-143,h-122,222,tether>=0?PilotName(tether)+"    +    "+squad[tether].life:L("右键   治疗队友","RMB   HEAL ALLY"),GreenHud);
            if(hp>0) Reticle(cx,cy,impactFlash);
            else Label(cx,cy,360,L("阵亡    /    等待队友","DOWN    /    WAITING FOR TEAM"),Coral,20);
        }
    }
}
