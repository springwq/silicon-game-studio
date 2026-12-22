using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        void BuildDistrict(Light sun)
        {
            var sky=cloudLayer.GetComponent<Renderer>().sharedMaterial;
            sky.SetColor("_Horizon",Lighthouse?new Color(.93f,.83f,.68f):
                Bridge?new Color(.36f,.28f,.68f):mission==Mission.Dock?new Color(.52f,.83f,.94f):
                mission==Mission.Storm?new Color(.25f,.45f,.62f):new Color(.48f,.56f,.72f));
            if(InYard)
            {
                if(Bounty)
                {
                    sky.SetColor("_Horizon",new Color(.29f,.16f,.62f));
                    sun.color=new Color(1,.56f,.38f);
                    sun.transform.rotation=Quaternion.Euler(26,52,0);
                    RenderSettings.ambientSkyColor=new Color(.37f,.50f,.96f);
                    return;
                }
                sky.SetColor("_Horizon",new Color(.89f,.56f,.51f));
                sun.color=new Color(1,.83f,.78f);
                sun.transform.rotation=Quaternion.Euler(46,-64,0);
                return;
            }
            if(Solo)
            {
                sun.color=Bridge?new Color(.65f,.51f,1):new Color(1,.81f,.53f);
                if(Bridge) BuildBridge(); else BuildBay();
                BuildSignals();
                return;
            }
            BuildApron();
            if(mission==Mission.Dock) BuildDock();
            else if(mission==Mission.Storm) BuildGate();
            if(!storm) return;
            sun.color=new Color(.7f,.78f,1);
            if(!skyfall) return;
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

        void BuildApron()
        {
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
        }
        void BuildBay()
        {
            // A circular observation platform, looking out over the cloud sea.
            Drum(Navy,0,-2,-12,15,3.8f);
            Drum(Pearl,0,-.11f,-12,14,.2f);
            for(int i=0;i<36;i++)
            {
                float a=i*Mathf.PI/18;
                Box(i%3==0?Lamp:Blue,Mathf.Sin(a)*6,.02f,-12+Mathf.Cos(a)*6,.82f,.05f,.28f,i*10);
            }
            for(int i=0;i<22;i++)
            {
                float x=i*5-52,z=37+Mathf.Sin(i*5)*11;
                float y=-8+4*Mathf.Cos(i*3);
                Drum(Steel,x,y-10,z,9,20);
                Drum(Pearl,x,y,z,10,.64f);
                Drum(Aqua,x,y-.65f,z,9.4f,.34f);
            }
            for(int s=-1;s<=1;s+=2)
            {
                float x=s*21;
                for(int i=0;i<9;i++)
                    Drum(i%2==0?Pearl:Red,x,-11+i*2.8f,18,7-i*.38f,2.8f);
                Drum(Navy,x,13,18,6,.66f);
                Drum(Lamp,x,14.45f,18,3.9f,2.3f);
                Drum(Red,x,15.8f,18,5.3f,.56f);
                Drum(Navy,x,17.5f,18,.35f,3);
                for(int j=0;j<8;j++)
                {
                    float a=j*Mathf.PI/4;
                    Box(Navy,x+2*Mathf.Cos(a),14.5f,18+2*Mathf.Sin(a),.16f,2.4f,.16f);
                }
            }
            Assemble("Sunrise lighthouse bay",world,Vector3.zero);
        }

        void BuildBridge()
        {
            for(int i=-7;i<=7;i++)
            {
                Box(i%2==0?Navy:Steel,i*2,-.5f,-12,1.95f,1,7.8f);
                for(int s=-1;s<=1;s+=2)
                    Box(Aqua,i*2,.05f,-12+s*3.58f,1.75f,.09f,.13f);
            }
            for(int s=-1;s<=1;s+=2)
            {
                for(int j=0;j<3;j++)
                {
                    float x=s*(15+j*7),z=-4+j*11;
                    Box(Navy,x,0,z,2,40,2);
                    Box(Pearl,x-s*.96f,4,z,.25f,26,1.1f);
                    Box(Ruby,x,20,z,2.25f,.41f,2.25f);
                    for(int k=0;k<5;k++)
                        Box(Blue,x-s*(2+k*1.3f),7,z+7,.15f,24+k*.95f,.15f,s*5,-s*(10+k*5));
                }
            }
            for(int i=-3;i<=3;i++)
            {
                Box(Navy,i*11,-10,22,3,28,3);
                for(int k=0;k<5;k++) Drum(k==4?Ruby:Steel,i*11,5+k*.86f,22,4-k*.26f,.52f);
            }
            Assemble("Suspension bridge",world,Vector3.zero);
        }

        void BuildSignals()
        {
            for(int i=0;i<3;i++)
            {
                var pos=Signal(i);
                float r=Bridge?1.07f:1.68f;
                Drum(Navy,0,-8,.8f,r*1.75f,14);
                Drum(Pearl,0,-2,.8f,2*r,.46f);
                for(int j=0;j<4;j++) Drum(Bridge?Ruby:Blue,0,-2.6f-j*.76f,.8f,1.83f*r,.18f);
                Plate(Navy,0,0,.41f,2.55f*r,2.55f*r,.86f);
                Wheel(Steel,0,0,-.1f,r,.26f);
                Plate(Steel,0,0,-.08f,r,r,.28f,45);
                Assemble("Receiver",world,pos);
                Wheel(Lamp,0,0,-.3f,r,.2f);
                Plate(Lamp,0,0,-.35f,r,r,.21f,45);
                for(int s=-1;s<=1;s+=2) Box(Lamp,s*1.48f*r,0,-.35f,.43f,.14f,.18f);
                if(Bridge)
                {
                    for(int s=-1;s<=1;s+=2) Box(Lamp,s*1.45f,-3.04f,-10.5f,.15f,.06f,7.7f);
                    Box(Lamp,0,-3.06f,-7,2.85f,.07f,.25f);
                }
                signals[i]=Assemble("Assigned station",world,pos).transform;
                signals[i].gameObject.SetActive(i==TargetIndex);
                Wheel(Aqua,0,0,-.32f,r,.14f);
                Plate(Aqua,0,0,-.35f,r,r,.21f,45);
                Box(Aqua,0,10,0,.19f,18,.19f);
                lamps[i]=Assemble("Restored station",world,pos).transform;
                lamps[i].gameObject.SetActive(false);
            }
        }

        void BuildDock()
        {
            Color orange=new Color32(252,125,23,255);
            for(int s=-1;s<=1;s+=2)
            {
                float x=s*17;
                Box(orange,x,6,5,2.7f,24,2.5f);
                Box(Navy,x-s*1.1f,9,5,.65f,18,1);
                Box(orange,s*14,17,5,16,1.45f,2.3f);
                Box(Pearl,x,14.3f,5,4,3.6f,3.7f);
                Box(Blue,x,14.6f,3.12f,3.4f,1.98f,.12f);
                for(int i=0;i<6;i++)
                {
                    Box(Navy,s*(7.5f+i*2.45f),17,3.78f,.56f,1.31f,.23f,0,-30);
                    Box(i%2==0?Blue:orange,s*(18+i*2),-1,11+i*2,4.5f,4+i,10);
                }
                for(int i=0;i<2;i++) Box(Steel,s*(13+i),14,5,.1f,5,.1f);
                Box(Lamp,s*13.5f,11.5f,5,2,.73f,1);
            }
            Assemble("Gantry cranes",world,Vector3.zero);
        }

        void BuildGate()
        {
            for(int i=0;i<4;i++)
            {
                float z=18+9*i;
                Wheel(Navy,0,4,z,17,2.5f,64);
                Wheel(i%2==0?Aqua:Ruby,0,4,z-1.33f,16.6f,.22f,64);
                for(int j=0;j<16;j++)
                {
                    float a=j*Mathf.PI/8;
                    Box(Steel,Mathf.Cos(a)*17,4+Mathf.Sin(a)*17,z-1.29f,3,.87f,.94f,0,j*22.5f);
                }
            }
            Assemble("Storm tunnel",world,Vector3.zero);
        }
    }
}
