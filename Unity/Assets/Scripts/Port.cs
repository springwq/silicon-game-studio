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
        Mesh cube, cylinder;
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
            for(int i=0;i<56;i++)
            {
                float a=i*2.4f, r=40+i%6*12;
                float x=Mathf.Sin(a)*r,z=Mathf.Cos(a)*r;
                float h=-4+Mathf.Sin(a*7)*9;
                if(Mathf.Abs(x)<r*.45f && z>0) h-=12;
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
                    Box(Navy,x,1,z,1.5f,22,1.5f,0,9);
                    Box(Ruby,x-1.92f,13,z,.25f,4,.25f,0,9);
                }
                Assemble("Warning pylons",world,Vector3.zero);
            }
            BuildGuardian();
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

        void BuildGuardian()
        {
            for(int s=-1;s<=1;s+=2)
            {
                for(int j=0;j<5;j++)
                {
                    float x=s*(3+j*1.78f), y=5.9f+j*.84f;
                    Box(Navy,x,y,12,2.4f,3.2f,3.7f,12*s,23*s);
                    Box(storm?Red:Pearl,x,y+.96f,11,2.03f,1.7f,3.3f,12*s,23*s);
                    Box(Red,x,y+.58f,9.26f,1.66f,.31f,.19f,12*s,23*s);
                    Box(Ruby,x,y-.35f,10,.91f,.15f,.37f,0,23*s);
                    Box(Steel,x,y-1.8f,12,1.5f,2,2.8f,0,23*s);
                }
                Box(Navy,s*4,2.4f,12,2.4f,5.5f,3.6f,0,-26*s);
                Box(Red,s*4,2.4f,10,1.4f,4.4f,.7f,0,-26*s);
                Box(Lamp,s*4,2.4f,9.6f,.27f,3,.15f,0,-26*s);
                Box(Pearl,s*2.35f,8.23f,11,1.55f,4.25f,2.7f,0,-33*s);
                Box(Navy,s*1.35f,7.7f,9,3,1.1f,1.25f,0,18*s);
                Box(Ruby,s*1.35f,7.55f,8.33f,1.75f,.22f,.16f,0,18*s);
                Box(Steel,s*9,6.7f,11,1,5,1);
                int k=s<0?0:1;
                var t=Targets[k];
                Wheel(Navy,t.x,t.y,t.z,1.94f,.83f);
                Wheel(Pearl,t.x,t.y,t.z-.45f,1.9f,.33f);
                Wheel(Ruby,t.x,t.y,t.z-.21f,1.5f,.24f);
                Box(Red,t.x,t.y,t.z,1.96f,1.96f,.6f,0,45);
                Box(Lamp,t.x,t.y,t.z-.37f,1.2f,1.2f,.32f,0,45);
            }
            Box(Navy,0,5,12,5.3f,5.3f,4,0,45);
            Wheel(Steel,0,5,9.5f,2.4f,.8f);
            Wheel(Ruby,0,5,9,2.03f,.35f);
            Box(Lamp,0,5,9,2.45f,2.45f,.3f,0,45);
            guardian=Assemble("The Warden",world,Vector3.zero).transform;
            for(int i=0;i<12;i++)
            {
                float a=i*Mathf.PI/6;
                Box(Pearl,Mathf.Cos(a)*2.5f,Mathf.Sin(a)*2.5f,0,.62f,1.07f,.71f,0,i*30);
            }
            ring=Assemble("Gyro",guardian, new Vector3(0,5,8.8f)).transform;
            for(int j=-3;j<=3;j++)
                Box(Navy,0,j*.49f,0,3.88f-Mathf.Abs(j)*.44f,.48f,.24f);
            Wheel(Aqua,0,0,-.15f,1.1f,.12f);
            Box(Aqua,0,0,-.23f,.68f,.68f,.13f,0,45);
            shield=Assemble("Shield",guardian,new Vector3(0,5,8.48f)).transform;
        }

        void BuildRifle()
        {
            Box(Navy,0,0,0,.155f,.18f,.67f);
            Box(Steel,0,.018f,.36f,.099f,.094f,.36f);
            Box(Navy,0,.01f,.51f,.138f,.127f,.16f);
            Box(Aqua,0,.01f,.56f,.141f,.13f,.018f);
            for(int i=0;i<7;i++) Box(Steel,0,.108f,.034f*i,.087f,.04f,.02f);
            for(int s=-1;s<=1;s+=2)
            {
                Box(Pearl,s*.078f,.006f,-.06f,.051f,.15f,.44f,0,-s*12);
                Box(Blue,s*.076f,.034f,.232f,.063f,.107f,.236f,0,-s*12);
                Box(Aqua,s*.102f,.057f,.17f,.015f,.016f,.31f,0,-s*12);
                Box(Navy,s*.051f,.154f,-.095f,.014f,.104f,.042f,0,s*11);
                Box(Gold,s*.049f,.189f,-.118f,.008f,.023f,.01f);
            }
            Box(Navy,0,.205f,-.095f,.11f,.014f,.042f);
            Box(Blue,0,-.024f,-.29f,.185f,.153f,.19f);
            for(int i=0;i<6;i++)
            {
                Box(Navy,-.103f,.022f,-.235f+i*.033f,.014f,.045f,.018f,6,0);
                Box(Aqua,-.076f,.093f,-.22f+i*.03f,.01f,.007f,.021f);
            }
            Box(Gold,-.118f,.025f,-.012f,.019f,.055f,.038f);
            Box(Steel,0,.043f,-.29f,.149f,.041f,.15f);
            Box(Aqua,0,.06f,-.31f,.095f,.021f,.048f);
            Box(Navy,-.06f,-.144f,.22f,.19f,.13f,.18f);
            Box(Blue,-.19f,-.228f,.085f,.144f,.145f,.451f,39);
            Box(Pearl,-.13f,-.193f,.16f,.156f,.151f,.085f,39);
            for(int j=0;j<4;j++) Box(Steel,-.107f,-.072f,.15f+j*.039f,.049f,.088f,.031f);
            rifle=Assemble("Raptor 32",view.transform,Vector3.zero).transform;
        }

        Transform Ghost(bool live=false)
        {
            for(int s=-1;s<=1;s+=2)
            {
                Box(live?Steel:Blue,s*.18f,.48f,0,.27f,.94f,.29f,0,s*9);
                Box(live?Lamp:Aqua,s*.19f,.46f,.12f,.15f,.46f,.12f);
                Box(Pearl,s*.42f,1.29f,0,.28f,.34f,.39f);
                Box(Blue,s*.39f,1.16f,.25f,.21f,.22f,.62f);
                Box(live?Lamp:Aqua,s*.28f,1.4f,-.3f,.16f,.4f,.15f,0,-s*24);
            }
            Box(live?Gold:Blue,0,1.1f,0,.61f,.71f,.43f);
            Box(Navy,0,1.18f,-.24f,.49f,.58f,.19f);
            Box(live?Lamp:Aqua,0,1.21f,-.35f,.28f,.11f,.07f);
            Box(Pearl,0,1.69f,0,.54f,.46f,.5f);
            Box(Aqua,0,1.7f,0,.58f,.18f,.56f);
            Box(Navy,.27f,1.33f,.69f,.23f,.23f,1.1f);
            return Assemble("Afterimage",world,Vector3.zero).transform;
        }

        void Temporary(GameObject obj,float lifetime)
        {
            effects.RemoveAll(e=>!e);
            effects.Add(obj);
            Destroy(obj,lifetime);
        }

        void Beam(Vector3 start,Vector3 end,Color tint,float width=.038f)
        {
            var d=end-start;
            Box(tint,0,0,0,width,width,d.magnitude);
            var obj=Assemble("Shot",world,(start+end)*.5f);
            obj.transform.forward=d;
            Temporary(obj,.063f);
        }

        void Burst(Vector3 p,float size)
        {
            for(int i=0;i<14;i++) Box(i%2==0?Lamp:Ruby,0,0,0,size*.1f,size*.11f,size*1.45f,i*43,i*56);
            Temporary(Assemble("Blast",world,p),.24f);
        }

        // Reconstruct the two successful shots from their original poses. The shot
        // clock and the six-second vulnerability window stay frozen for this cut.
        void BeginCut()
        {
            cut=.92f;
            tableau=new GameObject("Synchronized breach").transform;
            tableau.SetParent(world,false);
            foreach(var tape in history) tape.actor.gameObject.SetActive(false);
            for(int i=0;i<2;i++)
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
                Box(glow,0,0,0,.105f,.105f,delta.magnitude);
                Assemble("Crossfire",tableau,start+delta*.5f).transform.forward=delta;
                Wheel(glow,0,0,0,2.28f,.18f);
                Assemble("Broken seal",tableau,Anchor(i)-Vector3.forward);
                for(int j=0;j<28;j++)
                {
                    float a=j*2.4f,r=2.7f+(j%5)*.25f;
                    Box(glow,Mathf.Cos(a)*r,Mathf.Sin(a)*r,-1,.15f+.23f*(j%4),.06f,.16f,0,a*Mathf.Rad2Deg);
                }
                Assemble("Shards",tableau,Anchor(i));
            }
        }

        void RenderCut()
        {
            Vector3 a=hits[0].eye,b=hits[1].eye;
            float back=Mathf.Max(12,Mathf.Max(-a.x,b.x)*2.6f/view.aspect);
            view.fieldOfView=49;
            view.transform.position=new Vector3(0,5.2f,Mathf.Min(a.z,b.z)-back-cut*2);
            view.transform.LookAt(new Vector3(0,3,-3));
            float height=920*Mathf.Tan(24.5f*Mathf.Deg2Rad);
            cloudLayer.localScale=new Vector3(height*view.aspect,height,1);
            ring.localRotation=Quaternion.Euler(0,0,cut*70);
        }

        void RenderBattle(float dt)
        {
            guardian.localPosition=Offset(elapsed);
            rifle.gameObject.SetActive(cut<=0);
            shield.gameObject.SetActive(!Exposed);
            if(cut>0) { RenderCut(); return; }
            view.transform.SetPositionAndRotation(eye,Quaternion.Euler(pitch,yaw,0));
            view.fieldOfView=Mathf.Lerp(view.fieldOfView,sight?44:69,dt==0?1:dt*17);
            float height=920*Mathf.Tan(view.fieldOfView*Mathf.Deg2Rad*.5f);
            cloudLayer.localScale=new Vector3(height*view.aspect,height,1);
            float bob=.009f*Mathf.Sin(stride);
            float tilt=Mathf.Sin(Mathf.Clamp01(reload/1.15f)*Mathf.PI);
            rifle.localPosition=new Vector3(sight?.14f:.275f,-.247f+bob-tilt*.13f,.61f-recoil*.052f);
            rifle.localRotation=Quaternion.Euler(-recoil*4.5f+tilt*22,sight?-3:-9,tilt*-46);
            ring.localRotation=Quaternion.Euler(0,0,elapsed*(Exposed?145:22));
            guardian.gameObject.SetActive(core>0);
            if(elapsed==0) danger.gameObject.SetActive(false);
        }
    }
    sealed class PortGeometry : MonoBehaviour
    {
        void OnDestroy() => Destroy(GetComponent<MeshFilter>().sharedMesh);
    }
}
