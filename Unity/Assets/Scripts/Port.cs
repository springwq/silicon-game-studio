using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Skyport
{
    public sealed partial class Frontline
    {
        static readonly Color Pearl = new Color32(214,224,230,255);
        static readonly Color Navy = new Color32(29,44,69,255);
        static readonly Color Steel = new Color32(74,98,121,255);
        static readonly Color Blue = new Color32(13,123,248,255);
        static readonly Color Red = new Color32(236,53,44,255);
        static readonly Color Lamp = new Color32(255,192,57,0);
        static readonly Color Aqua = new Color32(38,214,255,0);
        static readonly Color Ruby = new Color32(255,54,36,0);
        Material enamel;
        Transform cloudLayer;
        Mesh cube, cylinder, plate, finLeft, finRight;
        Transform muzzleFlash;
        readonly List<CombineInstance> parts = new List<CombineInstance>();
        readonly List<Color32> tint = new List<Color32>();

        Mesh Template(PrimitiveType shape)
        {
            var obj=GameObject.CreatePrimitive(shape);
            obj.SetActive(false);
            var mesh=obj.GetComponent<MeshFilter>().sharedMesh;
            Destroy(obj);
            return mesh;
        }

        void Part(Mesh shape, Color paint, Vector3 p, Vector3 size, Quaternion rotation)
        {
            parts.Add(new CombineInstance { mesh=shape, transform=Matrix4x4.TRS(p,rotation,size) });
            for(int i=0;i<shape.vertexCount;i++) tint.Add(paint);
        }
        void Box(Color c,float x,float y,float z,float w,float h,float d,float yaw=0,float roll=0)
            => Part(cube,c,new Vector3(x,y,z),new Vector3(w,h,d),Quaternion.Euler(0,yaw,roll));
        void Drum(Color c,float x,float y,float z,float width,float h)
            => Part(cylinder,c,new Vector3(x,y,z),new Vector3(width,h/2,width),Quaternion.identity);

        GameObject Assemble(string label, Transform parent, Vector3 at)
        {
            var obj=new GameObject(label);
            obj.transform.SetParent(parent,false);
            obj.transform.localPosition=at;
            var mesh=new Mesh { name=label, indexFormat=IndexFormat.UInt32 };
            mesh.CombineMeshes(parts.ToArray());
            mesh.SetColors(tint);
            obj.AddComponent<MeshFilter>().sharedMesh=mesh;
            obj.AddComponent<MeshRenderer>().sharedMaterial=enamel;
            obj.AddComponent<PortGeometry>();
            tint.Clear();
            parts.Clear();
            return obj;
        }

        void BuildPort()
        {
            if (!enamel)
            {
                enamel=new Material(Resources.Load<Shader>("Port"));
                cube=Template(PrimitiveType.Cube);
                plate=Shell(0);
                finLeft=Shell(-1);
                finRight=Shell(1);
                cylinder=Template(PrimitiveType.Cylinder);
                cloudLayer=GameObject.CreatePrimitive(PrimitiveType.Quad).transform;
                cloudLayer.SetParent(view.transform,false);
                cloudLayer.localPosition=new Vector3(0,0,460);
                Destroy(cloudLayer.GetComponent<Collider>());
                var sky=cloudLayer.GetComponent<Renderer>();
                sky.sharedMaterial=new Material(Resources.Load<Shader>("Atmosphere")) { mainTexture=Illustration("sky") };
                sky.shadowCastingMode=ShadowCastingMode.Off;
            }
            view.backgroundColor=new Color32(129,193,223,255);
            RenderSettings.ambientMode=AmbientMode.Trilight;
            RenderSettings.ambientSkyColor=new Color(.46f,.57f,.71f);
            RenderSettings.ambientEquatorColor=new Color(.3f,.4f,.57f);
            RenderSettings.ambientGroundColor=new Color(.32f,.27f,.35f);
            var sun=new GameObject("Morning").AddComponent<Light>();
            sun.transform.SetParent(world);
            sun.type=LightType.Directional;
            sun.color=new Color(1,.9f,.78f);
            sun.shadows=LightShadows.Soft;
            sun.shadowStrength=.78f;
            QualitySettings.shadowDistance=160;
            view.orthographic=false;
            sun.transform.rotation=Quaternion.Euler(34,-36,0);
            sun.intensity=.83f;
            QualitySettings.antiAliasing=4;
            Box(Navy,0,-1.2f,-7,32,2.3f,24);
            for(int i=-5;i<=5;i++)
            for(int j=-3;j<=3;j++)
                Box((i+j)%2==0?Steel:new Color32(82,101,129,255),i*2.9f,-.085f,-7+j*3.4f,2.87f,.17f,3.37f);
            for(int s=-1;s<=1;s+=2)
            {
                Box(Aqua,s*Lane,.013f,-7,.16f,.025f,23);
                Box(Pearl,s*4.61f,.01f,-7,.06f,.02f,23);
                Box(Navy,s*15,.12f,-7,.88f,.3f,24);
                for(int j=-3;j<=3;j++)
                {
                    Box(Lamp,15*s,.28f,j*3.4f-7,.22f,.06f,2);
                    Box(Navy,11*s,.01f,j*3.4f-7,6,.02f,.08f);
                    for(int k=-1;k<=1;k++) Box(Pearl,s*(6+.65f*k),.035f,j*3.4f-7,.28f,.02f,.9f,s*22);
                }
                for(int j=0;j<5;j++)
                {
                    float x=s*(19+2*j), z=3-6*j;
                    Box(Pearl,x,-1,z,2,9,3,0,-s*16);
                    Box(Navy,x-s*.7f,2.6f,z,2.24f,1,3.2f,0,-s*16);
                    Box(Lamp,x-s*.84f,3.18f,z,1.82f,.23f,3.1f,0,-s*16);
                }
            }
            for(int i=-20;i<=20;i++) Box(Gold,i*.76f,.015f,4,.45f,.025f,.5f,28);
            Assemble("Launch deck",world,Vector3.zero);
            LaunchApron();
            for(int i=0;i<56;i++)
            {
                float a=i*2.4f, r=40+i%6*12;
                float x=Mathf.Sin(a)*r,z=Mathf.Cos(a)*r;
                float h=-4+Mathf.Sin(a*7)*9;
                if(Mathf.Abs(x)<r*.45f && z>0) h-=12;
                if(z< -16 && Mathf.Abs(x)<24) continue;
                Box(new Color32(65,83,118,255),x,h-22,z,8,44,8,45);
                for(int j=1;j<=7;j++) Box(Steel,x,h-j*4,z,8.3f,.45f,8.3f,45);
                Box(Pearl,x,h,z,8.8f,1.2f,8.8f,45);
                Box(Aqua,x,h-2,z,8.4f,.48f,8.4f,45);
                Box(Navy,x,h+2,z,3,4,3,45);
                Box(Lamp,x,h+5,z,.27f,5,.27f);
            }
            Assemble("Outer spires",world,Vector3.zero);
            if(storm)
            {
                sun.color=new Color(.7f,.78f,1);
                for(int j=0;j<30;j++)
                {
                    float a=j*2.4f;
                    float x=Mathf.Sin(a)*36,z=Mathf.Cos(a)*35;
                    if(z< -16 && Mathf.Abs(x)<24) continue;
                    Box(Navy,x,1,z,1.5f,22,1.5f,0,9);
                    Box(Ruby,x-1.92f,13,z,.25f,4,.25f,0,9);
                }
                Assemble("Warning pylons",world,Vector3.zero);
            }
            BuildGuardian();
            BuildHarbor();
            BuildRifle();
            for(int i=0;i<44;i++)
            {
                float a=i*Mathf.PI/22;
                Box(Ruby,Mathf.Sin(a)*3,.06f,Mathf.Cos(a)*3,.39f,.11f,.14f,a*Mathf.Rad2Deg);
            }
            danger=Assemble("Impact",world,Vector3.zero).transform;
        }

        void Wheel(Color color,float x,float y,float z,float r,float thickness,int segments=48)
        {
            for(int i=0;i<segments;i++)
            {
                float a=i*Mathf.PI*2/segments;
                Box(color,x+r*Mathf.Cos(a),y+r*Mathf.Sin(a),z,thickness,r*6.34f/segments,thickness,0,a*Mathf.Rad2Deg);
            }
        }

        // A chamfered octagonal shell and two handed, swept flight surfaces.
        // The sloped shoulders catch the sky light even on the weapon close-up.
        static Mesh Shell(int side)
        {
            Vector2[] edge=side==0 ? new[]{
                new Vector2(-.33f,-.5f), new Vector2(.33f,-.5f), new Vector2(.5f,-.33f), new Vector2(.5f,.33f),
                new Vector2(.33f,.5f), new Vector2(-.33f,.5f), new Vector2(-.5f,.33f), new Vector2(-.5f,-.33f)
            } : new[]{
                new Vector2(-.5f,-.32f),new Vector2(-.25f,-.5f),new Vector2(.29f,-.24f),
                new Vector2(.55f,.5f),new Vector2(-.32f,.31f),new Vector2(-.5f,.13f)
            };
            if(side<0)
            {
                for(int i=0;i<edge.Length;i++) edge[i].x*=-1;
                System.Array.Reverse(edge);
            }
            var verts=new List<Vector3>();
            var tris=new List<int>();
            void Face(Vector3 a,Vector3 b,Vector3 c,Vector3? d=null)
            {
                int n=verts.Count;
                verts.Add(a); verts.Add(b); verts.Add(c);
                tris.Add(n); tris.Add(n+1); tris.Add(n+2);
                if(!d.HasValue) return;
                verts.Add(d.Value);
                tris.Add(n); tris.Add(n+2); tris.Add(n+3);
            }
            Vector3 Point(int i,float depth,float width=1)
            {
                Vector2 v=edge[i%edge.Length]*width;
                return new Vector3(v.x,v.y,depth);
            }
            for(int i=0;i<edge.Length;i++)
            {
                int j=i+1;
                var a=Point(i,-.5f,.81f); var b=Point(j,-.5f,.81f);
                var c=Point(i,.5f,.87f); var d=Point(j,.5f,.87f);
                Face(Vector3.back*.5f,b,a);
                Face(a,b,Point(j,-.32f),Point(i,-.32f));
                Face(Point(i,-.32f),Point(j,-.32f),Point(j,.32f),Point(i,.32f));
                Face(Point(i,.32f),Point(j,.32f),d,c);
                Face(Vector3.forward*.5f,c,d);
            }
            var mesh=new Mesh {name="Ceramic shell"};
            mesh.SetVertices(verts);
            mesh.SetTriangles(tris,0);
            mesh.RecalculateNormals();
            return mesh;
        }

        void Plate(Color color,float x,float y,float z,float width,float height,float depth,float roll=0,int side=0)
        {
            Part(side==0?plate:side<0?finLeft:finRight,color,new Vector3(x,y,z),
                new Vector3(width,height,depth),Quaternion.Euler(0,0,roll));
        }

        void Rotor(float x,float y,float z,float radius,Color light)
        {
            for(int j=0;j<24;j++)
            {
                float a=j*Mathf.PI/12;
                Box(j%3==0?light:Steel,x+Mathf.Cos(a)*radius,y+Mathf.Sin(a)*radius,z,
                    j%3==0?.32f:.18f,.085f,.09f,0,j*15+18);
            }
        }

        void BuildGuardian()
        {
            Color body=storm?new Color32(181,30,46,255):Pearl;
            Color shadow=new Color32(14,22,43,255);
            for(int s=-1;s<=1;s+=2)
            {
                Plate(shadow,s*6.2f,7,12,10,3,3,18*s,s);
                for(int j=0;j<4;j++)
                {
                    float x=s*(4.7f+j*2.15f),y=7.25f+j*.91f, z=10.7f+j*.54f;
                    float angle=s*(30-j*4);
                    Plate(Navy,x,y,z,5.35f,2.8f,2.1f,angle,s);
                    Plate(body,x,y+.44f,z-.92f,5.12f,1.86f,1.14f,angle,s);
                    Plate(j==3?Lamp:Ruby,x,y-.29f,z-1.18f,3.93f,.26f,.22f,angle,s);
                    Plate(Steel,x,y-1.15f,z-.1f,3.65f,1.3f,1.5f,angle,s);
                    for(int k=0;k<3;k++) Box(shadow,x+s*(k-.7f)*.31f,y+.5f+k*.15f,z-1.51f,.15f,.49f,.09f,0,-18*s);
                }
                Plate(Navy,s*4.18f,2.48f,11.6f,3.9f,2.3f,3,-53*s,s);
                Plate(body,s*4.38f,2.4f,10.33f,4.38f,1.52f,1.35f,-58*s,s);
                Plate(Ruby,s*4.1f,2.41f,9.67f,3.24f,.22f,.27f,-58*s,s);
                Plate(Pearl,s*2.23f,8.55f,11,4.6f,1.15f,2.2f,48*s,s);
                Plate(shadow,s*1.64f,7.85f,9.1f,3.86f,1.34f,1.3f,14*s,s);
                Plate(Ruby,s*1.49f,7.85f,8.39f,2.14f,.27f,.14f,14*s,s);
                Plate(Lamp,s*.99f,7.72f,8.29f,.65f,.12f,.14f,14*s,s);
                Plate(Steel,s*9,6.7f,11,1,5,1);
                var t=Targets[s<0?0:1];
                Plate(shadow,t.x,t.y,9.37f,4.4f,4.4f,1.95f,22.5f);
                Wheel(Navy,t.x,t.y,t.z,2.02f,.63f);
                Wheel(Pearl,t.x,t.y,8.61f,2.08f,.16f);
                Rotor(t.x,t.y,8.35f,1.83f,Lamp);
                Wheel(Ruby,t.x,t.y,8.31f,1.5f,.16f);
                Plate(Red,t.x,t.y,8.29f,2.18f,2.18f,.23f,45);
                Plate(Lamp,t.x,t.y,8.13f,1.41f,1.41f,.21f,45);
                Plate(Pearl,t.x,t.y,8,.63f,.63f,.13f,45);
            }
            Plate(shadow,0,5,12,6.3f,6.3f,4,22.5f);
            Wheel(Steel,0,5,9.5f,2.4f,.8f);
            Wheel(Ruby,0,5,9,2.03f,.26f);
            Rotor(0,5,8.86f,1.8f,Lamp);
            Plate(Lamp,0,5,9,2.63f,2.63f,.52f,45);
            Plate(Pearl,0,5,8.67f,1.48f,1.48f,.27f,45);
            guardian=Assemble("The Warden",world,Vector3.zero).transform;
            for(int i=0;i<12;i++)
            {
                float a=i*Mathf.PI/6;
                Plate(i%3==0?Red:Pearl,Mathf.Cos(a)*2.55f,Mathf.Sin(a)*2.55f,0,.76f,1.07f,.78f,i*30+16);
                Box(Navy,Mathf.Cos(a)*2.55f,Mathf.Sin(a)*2.55f,-.4f,.13f,.41f,.05f,0,i*30+16);
            }
            ring=Assemble("Gyro",guardian, new Vector3(0,5,8.8f)).transform;
            Plate(shadow,0,0,0,4.24f,4.24f,.43f,22.5f);
            Wheel(Aqua,0,0,-.24f,1.22f,.08f);
            Rotor(0,0,-.31f,1.61f,Aqua);
            Plate(Blue,0,0,-.25f,1.24f,1.24f,.21f,45);
            Plate(Aqua,0,0,-.42f,.74f,.74f,.13f,45);
            shield=Assemble("Shield",guardian,new Vector3(0,5,8.48f)).transform;
            if(skyfall) BuildShutters();
        }

        void BuildRifle()
        {
            Color carbon=new Color32(15,26,48,255);
            Plate(carbon,0,0,0,.164f,.18f,.77f);
            Plate(Steel,0,.018f,.36f,.099f,.094f,.36f);
            Plate(carbon,0,.01f,.51f,.138f,.127f,.16f);
            Plate(Aqua,0,.01f,.56f,.141f,.13f,.018f);
            Plate(Blue,0,.096f,.084f,.144f,.047f,.56f);
            for(int i=0;i<11;i++) Plate(carbon,0,.12f,-.02f+.031f*i,.083f,.023f,.017f);
            for(int s=-1;s<=1;s+=2)
            {
                Plate(Pearl,s*.078f,.006f,-.06f,.065f,.175f,.49f,-s*12);
                Plate(Blue,s*.076f,.034f,.232f,.072f,.12f,.26f,-s*12);
                Plate(Aqua,s*.102f,.057f,.17f,.015f,.016f,.32f,-s*12);
                Plate(carbon,s*.051f,.167f,-.095f,.019f,.085f,.064f,s*11);
                Plate(Gold,s*.052f,.154f,-.13f,.013f,.046f,.01f,s*11);
                Plate(Aqua,s*.048f,.193f,-.13f,.01f,.012f,.009f);
                Plate(carbon,s*.026f,.21f,-.095f,.064f,.017f,.052f,-s*19);
            }
            Plate(Steel,0,.119f,-.1f,.147f,.048f,.108f);
            Plate(carbon,0,.124f,-.156f,.09f,.026f,.012f);
            Plate(Aqua,0,.124f,-.164f,.046f,.005f,.007f);
            Plate(Blue,0,-.024f,-.303f,.199f,.172f,.251f);
            Plate(carbon,-.103f,.032f,-.142f,.032f,.069f,.22f,-9);
            for(int i=0;i<6;i++)
            {
                Part(cube,i<4?Steel:Lamp,new Vector3(-.122f,.038f,-.215f+i*.029f),
                    new Vector3(.009f,.035f,.013f),Quaternion.Euler(26,0,-9));
                Plate(Aqua,-.076f,.093f,-.22f+i*.03f,.01f,.007f,.021f);
            }
            Plate(Gold,-.118f,.025f,.011f,.019f,.074f,.048f,-9);
            Plate(Pearl,0,.063f,-.284f,.169f,.048f,.19f);
            Plate(carbon,0,.088f,-.306f,.116f,.029f,.16f);
            for(int j=0;j<3;j++) Box(j==2?Lamp:Aqua,0,.105f,-.32f+j*.03f,.079f-j*.015f,.007f,.015f);
            Box(Navy,-.06f,-.144f,.22f,.19f,.13f,.18f);
            Box(Blue,-.19f,-.228f,.085f,.144f,.145f,.451f,39);
            Box(Pearl,-.13f,-.193f,.16f,.156f,.151f,.085f,39);
            for(int j=0;j<4;j++) Box(Steel,-.107f,-.072f,.15f+j*.039f,.049f,.088f,.031f);
            rifle=Assemble("Raptor 32",view.transform,Vector3.zero).transform;
            for(int i=0;i<5;i++) Plate(i==0?Pearl:Lamp,0,0,0,.045f,.27f,.26f,i*36);
            muzzleFlash=Assemble("Ion discharge",rifle,new Vector3(0,.01f,.69f)).transform;
        }

        Transform Ghost(bool live=false)
        {
            for(int s=-1;s<=1;s+=2)
            {
                Plate(live?Steel:Blue,s*.18f,.48f,0,.27f,.94f,.29f,0,s*9);
                Box(live?Lamp:Aqua,s*.19f,.46f,.12f,.15f,.46f,.12f);
                Plate(Pearl,s*.42f,1.29f,0,.28f,.34f,.39f);
                Plate(Blue,s*.39f,1.16f,.25f,.21f,.22f,.62f);
                Plate(live?Lamp:Aqua,s*.44f,1.16f,-.4f,.73f,.2f,.14f,-s*47,s);
                Plate(Navy,s*.25f,1.73f,0,.13f,.38f,.23f,-s*13);
                Plate(live?Lamp:Aqua,s*.28f,1.4f,-.3f,.16f,.4f,.15f,0,-s*24);
            }
            Plate(live?Gold:Blue,0,1.1f,0,.61f,.71f,.43f);
            Box(Navy,0,1.18f,-.24f,.49f,.58f,.19f);
            Box(live?Lamp:Aqua,0,1.21f,-.35f,.28f,.11f,.07f);
            Plate(Pearl,0,1.69f,0,.54f,.46f,.5f);
            Plate(Aqua,0,1.7f,0,.58f,.18f,.56f);
            Box(Navy,.27f,1.33f,.69f,.23f,.23f,1.1f);
            return Assemble("Afterimage",world,Vector3.zero).transform;
        }

        void Temporary(GameObject obj,float lifetime)
        {
            effects.RemoveAll(e=>!e);
            effects.Add(obj);
            Destroy(obj,lifetime);
        }

        // The simulation can take several fixed steps before rendering.
        // Retire stale tracers on that clock as well as on wall time.
        readonly Queue<(GameObject shot,float until)> tracers=new Queue<(GameObject,float)>();
        void ClearShots(bool all=true)
        {
            while(tracers.Count>0 && (all || elapsed>=tracers.Peek().until))
            {
                var item=tracers.Dequeue();
                if(item.shot) Destroy(item.shot);
            }
        }

        void Beam(Vector3 start,Vector3 end,Color tint,float width=.038f)
        {
            var d=end-start;
            Box(tint,0,0,0,width,width,d.magnitude);
            var obj=Assemble("Shot",world,(start+end)*.5f);
            obj.transform.forward=d;
            tracers.Enqueue((obj,elapsed+.063f));
            Temporary(obj,.063f);
        }

        void Burst(Vector3 p,float size)
        {
            bool finale=core==0 && p.y>1;
            int count=finale?96:22;
            for(int i=0;i<count;i++)
            {
                float y=1-2*(i+.5f)/count;
                float r=Mathf.Sqrt(1-y*y),a=i*2.399963f;
                var ray=new Vector3(r*Mathf.Cos(a),y,r*Mathf.Sin(a));
                var tint=i%5==0?Pearl:i%3==0?Ruby:Lamp;
                Part(plate,tint,ray*(.35f+.12f*(i%6))*size,
                    new Vector3(.034f,.034f,.11f+.045f*(i%7))*size,Quaternion.LookRotation(ray));
            }
            var sparks=Assemble("Shrapnel",world,p);
            float duration=finale?1.15f:.30f;
            sparks.AddComponent<Debris>().Init(duration,finale?2.4f:1.45f);
            Temporary(sparks,duration);
            if(!finale) return;
            Ignition(p);
            Wheel(Lamp,0,0,0,3,.066f,80);
            Wheel(Aqua,0,0,0,2.87f,.03f,80);
            var wave=Assemble("Pressure wave",world,p);
            wave.AddComponent<Debris>().Init(.65f,5.3f);
            Temporary(wave,.65f);
            for(int i=0;i<36;i++)
            {
                float a=i*2.39996f;
                var dir=new Vector3(Mathf.Sin(a),Mathf.Cos(a),-.22f-.07f*(i%7));
                Plate(i%2==0?Pearl:Navy,0,0,0,.56f+(.18f*(i%4)),.48f,.43f,i*32);
                Box(i%2==0?Ruby:Aqua,0,0,-.23f,.45f,.06f,.05f);
                var fragment=Assemble("Hull fragment",world,p+dir*2.45f);
                fragment.AddComponent<Debris>().Init(1.2f,1,dir*(5+i%8),i%2==0?240:-310);
                Temporary(fragment,1.2f);
            }
        }

        // Reconstruct the two successful shots from their original poses. The shot
        // clock and the six-second vulnerability window stay frozen for this cut.
        void BeginCut()
        {
            cut=CutLength;
            ClearShots();
            tableau=new GameObject("Synchronized breach").transform;
            tableau.SetParent(world,false);
            foreach(var tape in history) tape.actor.gameObject.SetActive(false);
            for(int i=0;i<Seals;i++)
            {
                var frame=hits[i];
                bool live=owner[i]==history.Count;
                var actor=Ghost(live);
                actor.SetParent(tableau,false);
                actor.SetPositionAndRotation(frame.eye-Vector3.up*1.72f,
                    Quaternion.Euler(0,Quaternion.LookRotation(frame.direction).eulerAngles.y,0));
                Vector3 start=actor.TransformPoint(.27f,1.33f,1.25f);
                Vector3 delta=Anchor(i)-start;
                var glow=live?Lamp:Aqua;
                Box(glow,0,0,0,.11f,.11f,delta.magnitude);
                Assemble("Crossfire",tableau,start+delta*.5f).transform.forward=delta;
                var impact=Anchor(i)-Vector3.forward*2.2f;
                arcs[i]=Wave(tableau,impact,glow,12);
                Wheel(glow,0,0,0,2.28f,.14f);
                charges[i]=Assemble("Broken seal",tableau,impact).transform;
                for(int j=0;j<28;j++)
                {
                    float a=j*2.4f,r=2.7f+(j%5)*.25f;
                    Box(glow,Mathf.Cos(a)*r,Mathf.Sin(a)*r,-1,.15f+.23f*(j%4),.06f,.16f,0,a*Mathf.Rad2Deg);
                }
                fractures[i]=Assemble("Shards",tableau,impact).transform;
            }
        }

        void RenderBattle(float dt)
        {
            guardian.localPosition=Offset(elapsed);
            TrafficFrame();
            rifle.gameObject.SetActive(cut<=0);
            muzzleFlash.gameObject.SetActive(recoil>.62f);
            muzzleFlash.localScale=Vector3.one*recoil;
            if(skyfall) RenderShutters();
            else shield.gameObject.SetActive(!Exposed);
            if(cut>0) { RenderCut(); return; }
            view.transform.SetPositionAndRotation(eye,Quaternion.Euler(pitch,yaw,0));
            view.fieldOfView=Mathf.Lerp(view.fieldOfView,sight?44:focusLeft>0?62:69,dt==0?1:dt*17);
            float height=920*Mathf.Tan(view.fieldOfView*Mathf.Deg2Rad*.5f);
            cloudLayer.localScale=new Vector3(height*view.aspect,height,1);
            float bob=.009f*Mathf.Sin(stride);
            float tilt=Mathf.Sin(Mathf.Clamp01(reload/1.15f)*Mathf.PI);
            rifle.localPosition=new Vector3(sight?.14f:.297f,-.277f+bob-tilt*.13f,.61f-recoil*.052f);
            rifle.localRotation=Quaternion.Euler(-recoil*4.5f+tilt*22,sight?-3:-9,tilt*-46);
            ring.localRotation=Quaternion.Euler(0,0,elapsed*(Exposed?145:22));
            guardian.gameObject.SetActive(core>0);
            if(elapsed==0) danger.gameObject.SetActive(false);
        }
    }
    sealed class Debris : MonoBehaviour
    {
        Vector3 start,velocity;
        float age,lifetime,scale,spin;
        public void Init(float seconds,float expansion,Vector3 impulse=default,float rotation=0)
        {
            start=transform.position;
            lifetime=seconds;
            scale=expansion;
            spin=rotation;
            velocity=impulse;
            transform.localScale=Vector3.one*(spin==0?.18f:1);
        }
        void Update()
        {
            age+=Time.deltaTime;
            float t=Mathf.Clamp01(age/lifetime);
            float growth=spin==0?Mathf.Lerp(.18f,scale,1-(1-t)*(1-t)):1;
            transform.localScale=Vector3.one*(growth*(1-Mathf.SmoothStep(0,1,Mathf.InverseLerp(.80f,1,t))));
            if(spin==0) return;
            transform.position=start+velocity*age+Vector3.down*(4.905f*age*age);
            transform.localRotation=Quaternion.Euler(age*spin,age*spin*.57f,age*spin*1.4f);
        }
    }
    sealed class PortGeometry : MonoBehaviour
    {
        void OnDestroy() => Destroy(GetComponent<MeshFilter>().sharedMesh);
    }
}
