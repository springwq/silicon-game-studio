using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        static readonly Color Mint=new Color32(55,255,153,0), Saffron=new Color32(236,119,35,255);
        static Bounds Container(float x,float z,float w,float d,float h)
            => new Bounds(new Vector3(x,h*.5f,z),new Vector3(w,h,d));
        readonly Bounds[] stacks={
            Container(0,-7,6,3,3.6f),
            Container(-7.9f,-.4f,4.4f,6.6f,2.8f),Container(7.9f,-.4f,4.4f,6.6f,3.7f),
            Container(-4.9f,11.6f,5.5f,2.6f,3.5f),Container(4.9f,11.6f,5.5f,2.6f,3.5f),
            Container(13.6f,7.7f,4,2.6f,3.8f)
        };
        static readonly Vector3[] gates={new Vector3(-11,0,18),new Vector3(11,0,18)};
        Transform engineer,medkit,safeZone;
        readonly Transform[] landing=new Transform[2];
        static float RailHeight(float z) => Mathf.Clamp(Mathf.Min(z+13,13-z)*.45f,0,3.6f);

        void BuildFreight()
        {
            // The playable floor, the ramp and each cover mesh share the
            // coordinates used by movement, line of sight and the radar.
            Box(Navy,0,-1,1.5f,35,1.9f,42);
            for(int i=-5;i<=5;i++)
            for(int j=-6;j<=6;j++)
            {
                float z=j*3.2f+1.5f;
                Box((i+j)%2==0?Steel:new Color32(64,83,108,255),i*3.15f,-.09f,z,3.12f,.18f,3.17f);
                if(i==0) Box(Pearl,0,.016f,z,.11f,.03f,1.83f);
                if(Mathf.Abs(i)==5) Box(Lamp,i*3.33f,.02f,z,.14f,.04f,2.7f);
            }
            for(int s=-1;s<=1;s+=2)
            {
                Box(Pearl,s*4.45f,.022f,-6,.12f,.04f,22);
                for(int j=0;j<5;j++)
                {
                    float z=j*9-17;
                    Box(Navy,17.6f*s,0,z,1.5f,2,9);
                    Box(Aqua,17.6f*s,1,z,1.5f,.1f,8.6f);
                    Box(Navy,s*20,2,z,3,26,2);
                    Box(Saffron,s*19,8,z,2.1f,13,1.88f);
                    Box(Lamp,s*18,10,z,.16f,4,.34f);
                    Box(Pearl,s*17.6f,14,z,2,8,2,0,-36*s);
                    Box(Navy,s*14.5f,16.9f,z,6,1.55f,2);
                    Box(Aqua,s*14.5f,16.1f,z,4,.1f,1.4f);
                }
                for(int j=0;j<5;j++)
                {
                    float x=s*(4+j*8),y=j%2==0?6:13;
                    Box(Steel,x,-7,35,7,2*y+14,9);
                    for(int k=0;k<5;k++) Box(Aqua,x,y-1-k*2,30.45f,6,.26f,.11f);
                    Box(Navy,x,y,35,7.3f,1,9.5f);
                    Box(Ruby,x,y+1,35,.4f,2,.4f);
                }
            }
            Box(Navy,0,12,24,35,2,3);
            for(int s=-1;s<=1;s+=2)
            {
                Box(Saffron,17*s,4,24,3,24,3);
                Box(Pearl,14*s,9,24,1.3f,8,2,0,-45*s);
                Box(Mint,11*s,11.7f,22.35f,6,.26f,.36f);
            }
            Assemble("Freight terminal",world,Vector3.zero);

            for(int j=0;j<3;j++)
            {
                float a=j==0?-13:j==1?-5:5,b=j==0?-5:j==1?5:13;
                float y0=RailHeight(a),y1=RailHeight(b);
                float h=Mathf.Atan2(y1-y0,b-a);
                float length=(b-a)/Mathf.Cos(h);
                var rot=Quaternion.Euler(-h*Mathf.Rad2Deg,0,0);
                for(int i=0;i<4;i++)
                {
                    float width=i==0?5:.14f;
                    var at=new Vector3(-13.5f+(i==2?2.28f:i==3?-2.28f:0),(y0+y1)/2,(a+b)/2);
                    Part(cube,i==0?Navy:i==1?Aqua:Pearl,at+rot*Vector3.up*(i==0?-.14f:.016f),
                        new Vector3(width,i==0?.28f:.032f,length),rot);
                }
            }
            Box(Saffron,-13.5f,1.68f,0,4.97f,3.3f,10);
            for(int i=-4;i<=4;i++) Box(Navy,-11.02f,1.7f,i,.09f,2.79f,.49f);
            Assemble("West loading ramp",world,Vector3.zero);

            for(int k=0;k<stacks.Length;k++)
            {
                var r=stacks[k];
                var a=r.extents;
                Color tint=k%3==0?Saffron:k%3==1?Blue:new Color32(24,157,161,255);
                Box(tint,0,0,0,r.size.x-.08f,r.size.y-.12f,r.size.z-.08f);
                for(int s=-1;s<=1;s+=2)
                {
                    for(int i=-3;i<=3;i++)
                    {
                        Box(Navy,i*a.x*.24f,0,s*a.z,.08f,r.size.y-.5f,.055f);
                        Box(Navy,s*a.x,0,i*a.z*.24f,.055f,r.size.y-.5f,.08f);
                    }
                    for(int j=-1;j<=1;j+=2)
                    {
                        Box(Navy,s*a.x,0,j*a.z,.21f,r.size.y,.21f);
                        Box(Pearl,0,s*(a.y-.13f),j*a.z,r.size.x,.19f,.12f);
                        Box(Pearl,j*a.x,s*(a.y-.13f),0,.12f,.19f,r.size.z);
                    }
                    Box(Navy,-a.x+.82f,.32f,s*(a.z+.05f),1.28f,.84f,.09f);
                    for(int j=0;j<3;j++) Box(Lamp,-a.x+.5f+j*.31f,.32f,s*(a.z+.12f),.14f,.47f,.05f,0,-18);
                }
                Assemble("Cargo cover",world,r.center);
            }

            for(int i=0;i<2;i++)
            {
                Drum(Navy,0,0,0,6,.09f);
                for(int k=0;k<24;k++)
                {
                    float a=k*Mathf.PI/12;
                    Box(Mint,Mathf.Sin(a)*2.7f,.067f,Mathf.Cos(a)*2.7f,.61f,.06f,.18f,k*15);
                }
                for(int s=-1;s<=1;s+=2)
                {
                    Box(Mint,s*2.75f,2,2.45f,.17f,4,.2f);
                    Box(Mint,s*.53f,3.5f,2.45f,1.42f,.2f,.2f,0,-32*s);
                    Box(Pearl,s*2.86f,2.5f,2.83f,.38f,5,.58f);
                }
                landing[i]=Assemble("Evacuation",world,gates[i]).transform;
            }
            for(int i=0;i<3;i++) BuildHunter(i);
            // A separate orange pressure suit distinguishes the technician
            // from the blue rifle-bearing echoes.
            for(int s=-1;s<=1;s+=2)
            {
                Plate(Navy,s*.23f,.48f,0,.35f,.94f,.4f,0);
                Plate(Saffron,s*.23f,.59f,0,.36f,.55f,.41f);
                Plate(Saffron,s*.55f,1.34f,0,.3f,.81f,.38f,s*12);
                Plate(Pearl,s*.61f,1.12f,0,.34f,.15f,.42f,s*12);
            }
            Plate(Saffron,0,1.31f,0,.9f,.92f,.63f);
            Plate(Pearl,0,1.37f,-.33f,.61f,.44f,.12f);
            Box(Red,0,1.38f,-.4f,.09f,.32f,.04f);
            Box(Red,0,1.38f,-.4f,.32f,.09f,.04f);
            Plate(Pearl,0,2,0,.72f,.67f,.7f);
            Plate(Navy,0,2,-.16f,.77f,.39f,.63f);
            Plate(Aqua,0,2.03f,-.49f,.49f,.1f,.06f);
            engineer=Assemble("Signal 217",world,Vector3.zero).transform;
            Drum(Lamp,0,.045f,0,4.2f,.07f);
            Drum(Navy,0,.09f,0,3.88f,.04f);
            safeZone=Assemble("Rescue ring",world,Vector3.zero).transform;
            Plate(Pearl,0,0,0,.17f,.16f,.2f);
            Box(Mint,0,0,-.11f,.1f,.03f,.02f);
            Box(Mint,0,0,-.11f,.03f,.1f,.02f);
            medkit=Assemble("Rescue pack",rifle,new Vector3(-.115f,.06f,.14f)).transform;
            medkit.localScale=Vector3.one*.44f;
            Muster();
        }

        void BuildHunter(int i)
        {
            Plate(Navy,0,0,0,1.85f,1.29f,1.37f);
            Plate(Red,0,.21f,.13f,1.92f,.92f,1.31f);
            Plate(Steel,0,0,.67f,1.29f,1.14f,.44f,45);
            Wheel(Ruby,0,0,.94f,.41f,.105f,20);
            Plate(Lamp,0,0,.97f,.47f,.47f,.1f,45);
            for(int s=-1;s<=1;s+=2)
            {
                Plate(Navy,s*1.02f,-.21f,.17f,.42f,.59f,1.53f);
                Plate(Ruby,s*1.02f,-.2f,.96f,.24f,.24f,.15f);
                Plate(Red,s*1.35f,.36f,.05f,.91f,.44f,1,s*31,s);
                Box(Pearl,s*1.36f,.47f,.15f,.38f,.11f,.76f,0,s*31);
                Plate(Aqua,s*.64f,.07f,-.74f,.5f,.32f,.37f);
            }
            var bot=hunters[i]=new Hunter();
            bot.body=Assemble("Kite "+i,world,Vector3.zero).transform;
            if(Bounty)
            {
                for(int n=-1;n<=1;n++)
                    Plate(Lamp,n*.43f,1.12f,0,.31f,n==0?.84f:.59f,.39f,-n*25);
                Box(Lamp,0,.88f,0,1.14f,.16f,.53f);
                bot.crown=Assemble("Ace",bot.body,Vector3.zero).transform;
                for(int k=0;k<12;k++)
                {
                    float a=k*Mathf.PI/6;
                    float x=Mathf.Cos(a),y=Mathf.Sin(a);
                    Box(Aqua,x*1.52f,y*1.52f,0,.13f,.73f,.14f,0,k*30);
                    if(k%3==0) Box(Pearl,x*1.31f,y*1.31f,0,.21f,.21f,.18f,0,k*30+45);
                }
                bot.armor=Assemble("Prism",bot.body,new Vector3(0,0,1.18f)).transform;
            }
            Box(Ruby,0,0,.5f,.035f,.035f,1);
            bot.laser=Assemble("Targeting ray",world,Vector3.zero).transform;
        }
    }
}
