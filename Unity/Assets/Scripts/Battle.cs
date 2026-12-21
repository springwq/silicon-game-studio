using System.Collections.Generic;
using UnityEngine;

namespace Skyport
{
    enum Kind { Kestrel, Pulse, Bastion, Tank, Drone, HQ, Reactor, Turret, Barracks, Factory }

    sealed class Unit
    {
        internal readonly Kind kind;
        internal readonly int side;
        internal readonly float max, speed, radius, range, damage, interval;
        internal readonly int clip;
        internal int ammo;
        internal float hp, reload, fire, heading, flash, buff, cooldown;
        internal Vector2 pos;
        internal Unit focus;
        internal readonly List<Vector2> path = new List<Vector2>();
        internal bool Alive => hp > 0;
        internal bool Mobile => speed > 0;
        internal float Eye => kind == Kind.Drone ? 4 : kind == Kind.Tank ? 1.8f : Mobile ? 1.6f : 3;
        internal Vector3 Point => new Vector3(pos.x, Eye, pos.y);
        internal GameObject model;
        internal Transform selector;

        internal Unit(Kind kind, int side, Vector2 pos)
        {
            this.kind = kind;
            this.side = side;
            this.pos = pos;
            heading = side * 180;
            (max,speed,radius,range,damage,interval,clip) = kind switch
            {
                Kind.Kestrel => (190,9f,.62f,17,13,.105f,32),
                Kind.Pulse => (220,8f,.64f,16,16,.14f,26),
                Kind.Bastion => (330,6.6f,.74f,20,21,.145f,50),
                Kind.Tank => (600,5.8f,1.85f,24,92,1.45f,5),
                Kind.Drone => (105,10f,.85f,18,10,.24f,35),
                Kind.HQ => (2000,0f,5f,0,0,1f,0),
                Kind.Reactor => (460,0f,3.2f,0,0,1f,0),
                Kind.Turret => (650,0f,2f,26,48,.39f,0),
                Kind.Barracks => (620,0f,3.5f,0,0,1f,0),
                _ => (800,0f,3.5f,0,0,1f,0)
            };
            hp = max;
            ammo = clip;
        }
    }

    // World X points east. Unity +Z points into enemy territory.
    public sealed partial class Frontline
    {
        enum Stage { Menu, Playing, Paused, Victory, Defeat }
        Stage stage;
        readonly List<Unit> army = new List<Unit>();
        readonly List<Unit> selected = new List<Unit>();
        readonly List<Vector3> obstacles = new List<Vector3>(); // X, Z, radius
        readonly Unit[] headquarters = new Unit[2];
        readonly float[] offline = new float[2];
        readonly List<(Kind kind, float when)> orders = new List<(Kind,float)>();
        readonly List<(Kind kind, float when)> redOrders = new List<(Kind,float)>();
        float redCash;
        Unit player;
        float elapsed, cash, nextWave, strikeReady, blastAt;
        int wave;
        bool strikeAiming;
        Vector2 blast;
        Transform world;
        readonly float[] costs = {75,90,120,185,95,0,0,140,115,160};
        readonly float[] durations = {4,5,6,9,5,0,0,6,5,6};
        static Vector3 Ground(Vector2 p, float y = 0) => new Vector3(p.x,y,p.y);
        static float Distance(Unit a, Unit b) => Vector2.Distance(a.pos,b.pos);

        Unit Spawn(Kind kind, int team, float x, float z)
        {
            var u = new Unit(kind, team, new Vector2(x,z));
            if (!u.Mobile) obstacles.Add(new Vector3(x,z,u.radius));
            army.Add(u);
            CreateModel(u);
            return u;
        }

        Unit Find(Kind kind, int team = 0) => army.Find(u => u.side == team && u.kind == kind && u.Alive);

        void Deploy()
        {
            if (world) Destroy(world.gameObject);
            world = new GameObject("Cloud harbour").transform;
            army.Clear();
            selected.Clear();
            orders.Clear();
            redOrders.Clear();
            redCash = 320;
            rallyUntil = 0;
            obstacles.Clear();
            player = null;
            elapsed = offline[0] = offline[1] = blastAt = wave = 0;
            nextWave = 22;
            cash = 420;
            strikeReady = 28;
            strikeAiming = dragging = false;
            stage = Stage.Playing;
            BuildPort();
            for (int t = 0; t < 2; t++)
            {
                int s = t == 0 ? 1 : -1;
                headquarters[t] = Spawn(Kind.HQ,t,0,-53*s);
                Spawn(Kind.Reactor,t,-26*s,-48*s);
                Spawn(Kind.Turret,t,7*s,-32*s);
                Spawn(Kind.Barracks,t,12*s,-47*s);
                if (t == 1)
                {
                    Spawn(Kind.Factory,t,-12*s,-47*s);
                    Spawn(Kind.Turret,t,-7*s,-32*s);
                }
                Spawn(Kind.Kestrel,t,-5*s,-22*s);
                Spawn(Kind.Pulse,t,-9*s,-25*s);
                Spawn(Kind.Bastion,t,4*s,-23*s);
                Spawn(Kind.Tank,t,0,-27*s);
                Spawn(Kind.Tank,t,-5*s,-29*s);
            }
            SelectAll();
            cameraPoint = Vector2.zero;
            zoom = 66;
            CommandCamera();
            Debug.Log("FRONTLINE DEPLOY");
        }

        void Recruit(Kind k, int side=0)
        {
            var queue = side==0 ? orders : redOrders;
            float price = costs[(int)k];
            if (queue.Count >= 4 || (side==0 ? cash : redCash) < price) return;
            if (k == Kind.Factory && (Find(k,side) != null || queue.Exists(o => o.kind == k))) return;
            if (k < Kind.HQ)
            {
                Kind origin = k==Kind.Tank || k==Kind.Drone ? Kind.Factory : Kind.Barracks;
                if (Find(origin,side)==null) return;
                int count=0;
                foreach (var u in army) if(u.side==side && u.Mobile && u.Alive) count++;
                foreach (var o in queue) if(o.kind<Kind.HQ) count++;
                if (count >= 22) return;
            }
            if (side==0) cash -= price;
            else redCash -= price;
            queue.Add((k,elapsed+durations[(int)k]));
        }

        void Reinforce(int side)
        {
            var queue = side==0 ? orders : redOrders;
            int sign = side==0 ? 1 : -1;
            for (int i=queue.Count-1;i>=0;i--)
            {
                if (elapsed < queue[i].when) continue;
                Kind k=queue[i].kind;
                if (k==Kind.Factory) Spawn(k,side,-12*sign,-47*sign);
                else
                {
                    var origin=Find(k==Kind.Tank || k==Kind.Drone ? Kind.Factory : Kind.Barracks,side) ?? headquarters[side];
                    Spawn(k,side,origin.pos.x,origin.pos.y+sign*7);
                }
                queue.RemoveAt(i);
            }
        }

        void Economy(float dt)
        {
            cash += dt * (offline[0] > 0 ? 2 : 5);
            redCash += dt * (offline[1] > 0 ? 2 : 5);
            for (int i=0; i<2; i++)
            {
                if (offline[i] <= 0) continue;
                offline[i] = Mathf.Max(0, offline[i]-dt);
                if (offline[i] == 0) Spawn(Kind.Reactor,i,i==0?-26:26,i==0?-48:48);
            }
            Reinforce(0);
            Reinforce(1);
            if (army.TrueForAll(u=>!u.Alive || u.side!=0 || !u.Mobile) && !orders.Exists(o=>o.kind<Kind.HQ))
                orders.Add((Kind.Kestrel,elapsed+5));
            if (elapsed < nextWave) return;
            nextWave += 28;
            wave++;
            int n = 2 + wave/2;
            foreach (var u in army)
            {
                if (!u.Alive || !u.Mobile || u.side == 0 || u.path.Count>0) continue;
                Order(u,headquarters[0].pos,headquarters[0]);
                if (--n <= 0) break;
            }
            Recruit(Kind.Tank,1);
            Recruit(Kind.Kestrel,1);
            Recruit(wave%2==1?Kind.Drone:Kind.Bastion,1);
        }

        void Damage(Unit target, float amount)
        {
            if (!target.Alive || stage != Stage.Playing) return;
            if (target.kind == Kind.HQ && offline[target.side]<=0) amount *= .26f;
            if (target.kind == Kind.Bastion && target.buff > 0) amount *= .22f;
            target.hp = Mathf.Max(0,target.hp-amount);
            target.flash = .12f;
            if (target.Alive) return;
            target.model.SetActive(false);
            selected.Remove(target);
            if (target.side == 1) cash += target.Mobile ? 20 : 60;
            if (!target.Mobile) obstacles.Remove(new Vector3(target.pos.x,target.pos.y,target.radius));
            Burst(target.Point,target.Mobile?2:5);
            if (target.kind == Kind.Reactor)
            {
                offline[target.side] = 32;
                Debug.Log($"FRONTLINE BLACKOUT {target.side} {elapsed:F2}");
            }
            if (target.kind != Kind.HQ) return;
            Finish(target.side==1);
        }

        void Finish(bool won)
        {
            stage = won ? Stage.Victory : Stage.Defeat;
            Debug.Log($"FRONTLINE {stage} {elapsed:F2}");
        }

        void Fire(Unit u, Unit victim, Vector3 point)
        {
            if (u.fire > 0 || u.reload > 0) return;
            u.fire = u.interval;
            if (u.Mobile && --u.ammo == 0) u.reload = u.kind == Kind.Tank ? 2.4f : 1.55f;
            Tracer(u,point);
            float impact = u.damage * (u == player ? 1.75f : 1);
            if (victim != null) Damage(victim,impact);
            if (u.kind==Kind.Tank)
                foreach (var v in army)
                    if(v!=victim && v.side!=u.side && Vector2.Distance(v.pos,new Vector2(point.x,point.z))<4)
                        Damage(v,impact*.4f);
        }

        bool CanHit(Unit u, Unit v) => v != null && v.Alive && v.side != u.side &&
            !(v.kind == Kind.Kestrel && v.buff > 0) && Distance(u,v)<u.range+v.radius &&
            (u.kind == Kind.Drone || Clear(u.pos,v.pos,0));

        void Repair(Unit u)
        {
            u.cooldown=16;
            foreach (var ally in army)
                if (ally.side==u.side && ally.Alive && Distance(u,ally)<16)
                    ally.hp=Mathf.Min(ally.max,ally.hp+(ally.Mobile?160:280));
        }

        void Think(Unit u, float dt)
        {
            if (u.range<=0 || (!u.Mobile && offline[u.side]>0)) return;
            Unit target = CanHit(u,u.focus) ? u.focus : null;
            if (target == null)
            {
                float best = float.MaxValue;
                foreach (Unit v in army)
                {
                    if (!CanHit(u,v)) continue;
                    float score = Distance(u,v) + (v.Mobile ? 0 : v.kind==Kind.Turret ? 1 : 7);
                    if (score < best) { best=score; target=v; }
                }
            }
            if (u.kind==Kind.Pulse && u.cooldown<=0)
                foreach (var friend in army)
                    if (friend.side==u.side && friend.Alive && friend.hp<friend.max*.55f && Distance(u,friend)<10)
                    {
                        Repair(u);
                        break;
                    }
            if (target != null)
            {
                u.heading = Angle(target.pos-u.pos);
                Fire(u,target,target.Point);
                if (target==u.focus || u.side==1) return;
            }
            if (!u.Mobile || u.path.Count == 0) return;
            if (u.path.Count>1 && Clear(u.pos,u.path[1],u.radius)) u.path.RemoveAt(0);
            Vector2 delta = u.path[0]-u.pos;
            if (delta.magnitude<.65f) { u.path.RemoveAt(0); return; }
            if (target==null) u.heading = Angle(delta);
            u.pos = Vector2.MoveTowards(u.pos,u.path[0],u.speed*(u.kind==Kind.Tank?.8f:.68f)*dt);
        }

        void Simulate(float dt)
        {
            elapsed += dt;
            Economy(dt);
            if (blastAt > 0 && elapsed>=blastAt)
            {
                blastAt = 0;
                Burst(Ground(blast,1),10);
                foreach (var v in army)
                {
                    float d = Mathf.Max(0,Vector2.Distance(v.pos,blast)-v.radius);
                    if (v.side==1 && d<11) Damage(v,410*(1-.78f*d/11));
                }
            }
            foreach (Unit u in army)
            {
                if (!u.Alive || stage != Stage.Playing) continue;
                u.flash = Mathf.Max(0,u.flash-dt);
                u.cooldown = Mathf.Max(0,u.cooldown-dt);
                u.buff = Mathf.Max(0,u.buff-dt);
                u.fire -= dt;
                if (u.reload>0 && (u.reload-=dt)<=0) u.ammo=u.clip;
                if (u!=player) Think(u,dt);
                if (u.Mobile) Separate(u,dt);
                u.model.transform.SetPositionAndRotation(Ground(u.pos),Quaternion.Euler(0,u.heading,0));
                u.selector.gameObject.SetActive(selected.Contains(u));
            }
            if (elapsed>=480 && stage==Stage.Playing) Finish(headquarters[0].hp>headquarters[1].hp);
        }
    }
}
