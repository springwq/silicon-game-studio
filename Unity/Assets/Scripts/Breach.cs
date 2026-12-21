using UnityEngine;
using UnityEngine.Rendering;

namespace Skyport
{
    public sealed partial class Frontline
    {
        const float CutLength=.92f;
        readonly EnergyWave[] arcs=new EnergyWave[3];
        readonly Transform[] charges=new Transform[3], fractures=new Transform[3];
        Material discharge;
        Mesh quad;

        EnergyWave Wave(Transform parent,Vector3 position,Color color,float diameter)
        {
            if(!discharge)
            {
                discharge=new Material(Resources.Load<Shader>("Discharge"));
                quad=Template(PrimitiveType.Quad);
            }
            var obj=new GameObject("Ion wave");
            obj.transform.SetParent(parent,false);
            obj.transform.position=position;
            obj.transform.localScale=Vector3.one*diameter;
            obj.AddComponent<MeshFilter>().sharedMesh=quad;
            var mesh=obj.AddComponent<MeshRenderer>();
            mesh.sharedMaterial=discharge;
            mesh.shadowCastingMode=ShadowCastingMode.Off;
            mesh.receiveShadows=false;
            var wave=obj.AddComponent<EnergyWave>();
            wave.Init(mesh,color);
            return wave;
        }

        void Ignition(Vector3 at)
        {
            var shock=Wave(world,at,Lamp,29);
            shock.transform.rotation=view.transform.rotation;
            shock.Play(1.04f);
            Temporary(shock.gameObject,1.06f);
            var inner=Wave(world,at-Vector3.forward*.6f,Aqua,13);
            inner.transform.rotation=view.transform.rotation;
            inner.Play(.54f);
            Temporary(inner.gameObject,.56f);
        }

        void LaunchApron()
        {
            // The pilot remains on the original playable deck. Only the
            // external camera can see these recessed launch tracks behind it.
            for(int j=0;j<10;j++)
            {
                float z=-20.5f-3*j;
                Box(Navy,0,-.27f,z,32,.44f,2.98f);
                for(int side=-1;side<=1;side+=2)
                {
                    Box(Steel,side*8,-.09f,z,14,.17f,2.89f);
                    Box(Navy,side*4.3f,0,z,.8f,.067f,3);
                    Box(Aqua,side*4.3f,.04f,z,.16f,.05f,2.53f);
                    Box(Lamp,side*14.2f,.02f,z,.24f,.05f,1.66f);
                    for(int line=0;line<2;line++)
                        Box(j%3==0?Lamp:Steel,side*.36f,.008f,z+line*.65f,.78f,.024f,.17f,side*25);
                }
            }
            Assemble("Launch tracks",world,Vector3.zero);
        }

        Vector2 CutLabel(int i,float w,float h)
        {
            Vector2 Project(int index)
            {
                var p=view.WorldToViewportPoint(hits[index].eye+Vector3.up*.87f);
                return new Vector2(Mathf.Clamp(p.x*w,64,w-64),Mathf.Clamp((1-p.y)*h,92,h-92));
            }
            var tag=Project(i);
            // An echo can be just across the line from the live pilot.
            if(i==2)
                for(int k=0;k<2;k++)
                {
                    var wing=Project(k);
                    if(Mathf.Abs(tag.x-wing.x)<126 && Mathf.Abs(tag.y-wing.y)<39)
                        tag.y=wing.y-40;
                }
            return tag;
        }

        void RenderCut()
        {
            float t=Mathf.Clamp01(1-cut/CutLength);
            float glide=1-(1-t)*(1-t);
            float back=11.6f, rear=2;
            for(int i=0;i<Seals;i++)
            {
                var at=hits[i].eye;
                rear=Mathf.Min(rear,at.z);
                back=Mathf.Max(back,(Mathf.Abs(at.x)+1.55f)/(.376f*view.aspect));
                float u=Mathf.Clamp01((t-(i==2?.15f:0))/.90f);
                arcs[i].Sample(.08f+.78f*u);
                charges[i].localScale=Vector3.one*Mathf.Lerp(.7f,1.65f,Mathf.Sin(u*Mathf.PI));
                fractures[i].localScale=Vector3.one*(.65f+1.09f*u);
                fractures[i].localRotation=Quaternion.Euler(0,0,(i==0?-1:1)*58*u);
            }
            back+=3.2f*(1-glide);
            float y=back*(.38f-.13f*glide)+.85f;
            float sweep=Mathf.Lerp(-1.24f,1.24f,glide);
            view.fieldOfView=49;
            view.transform.position=new Vector3(sweep,y,rear-back);
            float pitchAngle=Mathf.Atan2(y-1,back)*Mathf.Rad2Deg-9;
            view.transform.rotation=Quaternion.Euler(pitchAngle,-Mathf.Atan2(sweep,back)*Mathf.Rad2Deg,0);
            float height=920*Mathf.Tan(24.5f*Mathf.Deg2Rad);
            cloudLayer.localScale=new Vector3(height*view.aspect,height,1);
            ring.localRotation=Quaternion.Euler(0,0,cut*70);
        }
    }

    sealed class EnergyWave : MonoBehaviour
    {
        MeshRenderer surface;
        MaterialPropertyBlock props;
        Vector4 energy;
        float life,age;
        static readonly int Energy=Shader.PropertyToID("_Energy");
        public void Init(MeshRenderer renderer,Color tint)
        {
            surface=renderer;
            props=new MaterialPropertyBlock();
            energy=tint;
            Sample(0);
        }
        public void Sample(float t)
        {
            energy.w=t;
            props.SetVector(Energy,energy);
            surface.SetPropertyBlock(props);
        }
        public void Play(float duration) => life=duration;
        void Update()
        {
            if(life<=0) return;
            age+=Time.deltaTime;
            Sample(age/life);
        }
    }
}
