using System.Collections.Generic;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        static float Angle(Vector2 d) => Mathf.Atan2(d.x,d.y)*Mathf.Rad2Deg;
        static Vector2 Center(Vector3 b) => new Vector2(b.x,b.y);

        bool Clear(Vector2 start, Vector2 end, float radius)
        {
            Vector2 delta = end-start;
            float len = delta.sqrMagnitude;
            if (len<.0001f) return true;
            foreach (Vector3 b in obstacles)
            {
                Vector2 to = Center(b)-start;
                if (to.sqrMagnitude<.001f || (Center(b)-end).sqrMagnitude<.001f) continue;
                float fraction = Mathf.Clamp01(Vector2.Dot(to,delta)/len);
                float r = radius+b.z;
                if ((to-fraction*delta).sqrMagnitude < r*r) return false;
            }
            return true;
        }

        Vector2 Slide(Vector2 pos, float radius)
        {
            for (int pass=0; pass<2; pass++)
            {
                foreach (var b in obstacles)
                {
                    Vector2 delta=pos-Center(b);
                    float gap=radius+b.z+.08f;
                    if (delta.sqrMagnitude < gap*gap)
                        pos=Center(b)+(delta.sqrMagnitude>.0001f?delta.normalized:Vector2.down)*gap;
                }
                pos.x=Mathf.Clamp(pos.x,-43+radius,43-radius);
                pos.y=Mathf.Clamp(pos.y,-62+radius,62-radius);
            }
            return pos;
        }

        void Separate(Unit u,float dt)
        {
            foreach (Unit other in army)
            {
                if (other==u || !other.Mobile || !other.Alive || (other.kind==Kind.Drone)!=(u.kind==Kind.Drone)) continue;
                Vector2 delta=u.pos-other.pos;
                float gap=u.radius+other.radius+.35f;
                if (delta.sqrMagnitude>=gap*gap) continue;
                u.pos+=(delta.sqrMagnitude<.001f?Vector2.right:delta.normalized)*
                    ((gap-delta.magnitude)*Mathf.Min(.5f,6*dt));
            }
            u.pos=Slide(u.pos,u.radius);
        }

        // A small visibility graph routes around circular cover, including newly built factories.
        void Order(Unit u, Vector2 goal, Unit focus=null)
        {
            u.focus=focus;
            u.path.Clear();
            float radius=u.radius;
            if (focus!=null) goal=focus.pos+(u.pos-focus.pos).normalized*(focus.radius+radius+.45f);
            goal=Slide(goal,radius);
            if (Clear(u.pos,goal,radius)) {u.path.Add(goal); return;}
            var nodes=new List<Vector2>{u.pos,goal};
            foreach (Vector3 b in obstacles)
                for(int i=0;i<8;i++)
                {
                    float angle=i*Mathf.PI/4;
                    Vector2 p=Center(b)+new Vector2(Mathf.Cos(angle),Mathf.Sin(angle))*((b.z+radius)*1.1f+.14f);
                    if ((p-Slide(p,radius)).sqrMagnitude<.001f) nodes.Add(p);
                }
            var costs=new float[nodes.Count];
            var prev=new int[nodes.Count];
            var closed=new bool[nodes.Count];
            for (int i=1;i<costs.Length;i++) costs[i]=float.MaxValue;
            while (true)
            {
                float best=float.MaxValue;
                int next=-1;
                for (int i=0;i<nodes.Count;i++)
                {
                    if (closed[i]) continue;
                    float f=costs[i]+Vector2.Distance(nodes[i],goal);
                    if (f<best) {best=f; next=i;}
                }
                if(next<0) return;
                if(next==1) break;
                closed[next]=true;
                for(int i=1;i<nodes.Count;i++)
                {
                    if(closed[i]) continue;
                    float d=costs[next]+Vector2.Distance(nodes[next],nodes[i]);
                    if(d>=costs[i] || !Clear(nodes[next],nodes[i],radius)) continue;
                    prev[i]=next;
                    costs[i]=d;
                }
            }
            for (int i=1;i!=0;i=prev[i]) u.path.Insert(0,nodes[i]);
        }
    }
}
