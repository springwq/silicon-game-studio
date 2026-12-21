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
            sun.transform.rotation=Quaternion.Euler(48,-32,0);
            sun.color=new Color(1,.9f,.78f);
            sun.intensity=.91f;
            sun.shadows=LightShadows.Soft;
            sun.shadowStrength=.78f;
            QualitySettings.shadowDistance=160;
            var deck=new Color32(88,114,135,255);
            Box(Navy,0,-2.2f,0,88,4,126);
            for(int i=-4;i<=4;i++)
            for(int j=-6;j<=6;j++)
                Box((i+j)%2==0 ? deck : new Color32(93,119,139,255),i*9.6f,-.11f,j*9.6f,9.53f,.22f,9.53f);
            for(int i=-1;i<=1;i++)
            {
                float x=i*23;
                Box(Steel,x,.012f,0,10,.02f,120);
                for(int s=-1;s<=1;s+=2) Box(Pearl,x+s*5,.03f,0,.13f,.03f,120);
                for(int j=-10;j<=10;j++) Box(Gold,x,.032f,j*5.6f,.19f,.04f,2.8f);
            }
            for(int s=-1;s<=1;s+=2)
            {
                for (int i=-7;i<=7;i++)
                {
                    Box(Pearl,s*43,.55f,i*8,1,1.1f,7.7f);
                    Box(Navy,s*43,1.13f,i*8,1.15f,.12f,7.7f);
                    Box(Lamp,s*43,1.23f,i*8,.44f,.1f,2.4f);
                    if(i%3==0)
                    {
                        Box(Steel,s*44,4,i*8,1,8,1);
                        Box(Pearl,s*43,8,i*8,3,.7f,1.5f);
                        Box(Aqua,s*42,7.56f,i*8,1,.25f,1);
                    }
                }
                Box(s>0?Red:Blue,0,.05f,s*38,83,.04f,.45f);
                Drum(Navy,22*s,.075f,0,10,.1f);
                Drum(Lamp,22*s,.15f,0,9,.1f);
                Drum(Steel,22*s,.22f,0,8.4f,.1f);
                Box(Pearl,0,1,62*s,87,2,1);
            }
            Assemble("Runway 01",world,Vector3.zero);
            for (int s=-1;s<=1;s+=2)
            {
                Cargo(14*s,17,5,s>0?5:4);
                Cargo(14*s,-17,5,s>0?4:5);
                Cargo(32*s,7*s,4,5);
                Cargo(32*s,-29*s,4.6f,5.5f);
                Cargo(29*s,32*s,3.4f,3);
                Cargo(7*s,0,2.1f,2);
            }
            for(int i=0;i<52;i++)
            {
                float a=i*2.4f, r=85+i%5*13;
                float x=Mathf.Sin(a)*r,z=Mathf.Cos(a)*r;
                float h=-20+Mathf.Sin(a*4)*12;
                Box(new Color32(55,74,110,255),x,h-10,z,10,20,10,45);
                for (int j=1;j<=4;j++) Box(Navy,x,h-j*4,z,10.3f,.5f,10.3f,45);
                Box(Pearl,x,h,z,11,2,11,45);
                Box(Aqua,x,h-3,z,10.5f,.6f,10.5f,45);
                Box(Navy,x,h+3,z,4,4,4,45);
                Box(Lamp,x,h+7,z,.4f,6,.4f);
            }
            Assemble("Outer spires",world,Vector3.zero);
        }

        void Cargo(float x,float z,float r,float h)
        {
            obstacles.Add(new Vector3(x,z,r));
            Drum(Navy,0,.22f,0,2*r,.44f);
            Box(Steel,0,h/2,0,r*1.55f,h,r*1.55f);
            for (int i=-1;i<=1;i+=2)
            {
                Box(Pearl,i*r*.68f,h/2,0,r*.3f,h+.16f,r*1.62f);
                Box(Gold,0,h*.75f,r*.79f*i,r*1.1f,h*.15f,.13f);
            }
            Box(Navy,0,h+.06f,0,r,.15f,r*1.4f);
            for(int j=-2;j<=2;j++) Box(Steel,0,h+.17f,j*r*.24f,r*.74f,.08f,.16f);
            Assemble("Cover",world,new Vector3(x,0,z));
        }

        void CreateModel(Unit u)
        {
            Color paint=u.side==0?Blue:Red, glow=u.side==0?Aqua:Ruby;
            float d=u.radius*2;
            if(!u.Mobile)
            {
                Drum(Navy,0,.32f,0,d,.65f);
                Drum(paint,0,.78f,0,d*.91f,.35f);
                if(u.kind==Kind.Reactor)
                {
                    Drum(Navy,0,3,0,4,4);
                    for(int i=0;i<5;i++) Drum(glow,0,1.5f+i*.79f,0,4.1f,.44f);
                    Drum(Pearl,0,5.55f,0,5,.8f);
                    Drum(glow,0,6,0,3,.35f);
                    for(int i=0;i<4;i++)
                    {
                        float a=i*Mathf.PI/2;
                        Box(paint,2.5f*Mathf.Cos(a),3,2.5f*Mathf.Sin(a),1,6,1);
                    }
                }
                else if(u.kind==Kind.Turret)
                {
                    Drum(Steel,0,1.7f,0,2.4f,1.7f);
                    Box(paint,0,3,0,3,1.5f,2.6f);
                    Box(glow,0,3.4f,1.35f,1.7f,.3f,.15f);
                    for(int s=-1;s<=1;s+=2) Box(Navy,.87f*s,3,2.3f,.45f,.55f,3);
                }
                else
                {
                    bool hq=u.kind==Kind.HQ;
                    Box(Pearl,0,2.22f,0,d*.77f,3.2f,d*.65f);
                    Box(paint,0,3.9f,0,d*.84f,.65f,d*.72f);
                    Box(Navy,0,1.9f,d*.33f,d*.5f,2.55f,.15f);
                    Box(glow,0,3.23f,d*.34f,d*.55f,.26f,.18f);
                    Box(Steel,0,4.5f,0,d*.52f,.7f,d*.38f);
                    if (hq)
                    {
                        Box(glow,0,5.35f,0,5.1f,.9f,3.6f);
                        Box(Navy,0,6,0,5.7f,.4f,4);
                        for(int s=-1;s<=1;s+=2) Box(paint,3*s,4,-1.4f,.7f,8,1.2f);
                    }
                }
            }
            else if (u.kind==Kind.Tank)
            {
                for(int s=-1;s<=1;s+=2)
                {
                    Box(Navy,s*1.24f,.55f,0,.76f,1,3.9f);
                    Box(paint,s*1.24f,1.13f,0,.86f,.36f,3.92f);
                    Box(glow,s*1.24f,1.1f,2,.53f,.18f,.14f);
                }
                Box(Steel,0,.83f,0,2.2f,1.1f,3.5f);
                Drum(paint,0,1.7f,0,2.3f,.92f);
                Box(Navy,0,1.92f,2,.36f,.4f,3);
                Box(Pearl,0,1.92f,3.4f,.52f,.55f,.76f);
                Box(glow,0,2.22f,0,.55f,.1f,1);
            }
            else if(u.kind==Kind.Drone)
            {
                Box(paint,0,4,0,2,.4f,.95f);
                for(int i=-1;i<=1;i+=2) Drum(glow,i,4,0,.82f,.2f);
            }
            else
            {
                Color trim=u.kind==Kind.Pulse?Gold:u.kind==Kind.Bastion?Steel:Pearl;
                for(int s=-1;s<=1;s+=2)
                {
                    Box(Navy,s*.23f,.46f,0,.32f,.92f,.36f);
                    Box(trim,s*.23f,.44f,.15f,.33f,.43f,.22f);
                    Box(Navy,s*.23f,.12f,.08f,.4f,.24f,.54f);
                    Box(paint,s*.49f,1.45f,0,.38f,.48f,.55f,0,s*13);
                    Box(Navy,s*.45f,1.23f,.3f,.26f,.31f,.8f);
                }
                Box(paint,0,1.23f,0,.84f,.89f,.56f);
                Box(trim,0,1.4f,-.32f,.67f,.6f,.21f);
                Drum(trim,0,1.92f,0,.7f,.63f);
                Box(Navy,0,1.93f,.23f,.67f,.27f,.27f);
                Box(glow,0,1.94f,.38f,.5f,.08f,.04f);
                Box(Navy,.26f,1.44f,.88f,.24f,.27f,1.34f);
                Box(trim,.26f,1.47f,.98f,.26f,.24f,.6f);
            }
            u.model=Assemble(u.kind.ToString(),world,Ground(u.pos));
            for(int i=0;i<18;i++)
            {
                float a=i*20*Mathf.Deg2Rad;
                Box(Aqua,(u.radius+.75f)*Mathf.Sin(a),.32f,(u.radius+.75f)*Mathf.Cos(a),
                    (u.radius+.75f)*.31f,.06f,.17f,i*20);
            }
            u.selector=Assemble("Selected",u.model.transform,Vector3.zero).transform;
            u.selector.gameObject.SetActive(false);
        }

        void Tracer(Unit u,Vector3 p)
        {
            var delta=p-u.Point;
            Box(u.side==0?Aqua:Lamp,0,0,0,.09f,.09f,delta.magnitude);
            var tracer=Assemble("Tracer",world,(p+u.Point)*.5f);
            if (delta.sqrMagnitude>.001f) tracer.transform.forward=delta;
            Destroy(tracer,.065f);
        }

        void Burst(Vector3 p,float size)
        {
            for (int i=0;i<8;i++) Box(i%2==0?Lamp:Ruby,0,0,0,size*.22f,size*.22f,size*1.5f,i*43,i*56);
            var burst=Assemble("Burst",world,p);
            Destroy(burst,.18f);
        }
    }

    sealed class PortGeometry : MonoBehaviour
    {
        void OnDestroy() => Destroy(GetComponent<MeshFilter>().sharedMesh);
    }
}
