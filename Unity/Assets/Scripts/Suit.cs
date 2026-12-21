using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        Transform lineUp;
        readonly Transform[] operators=new Transform[3];
        readonly Transform[] variants=new Transform[3];
        readonly Color[] uniform={new Color32(255,87,26,255),new Color32(29,102,221,255),new Color32(30,172,143,255)};
        static readonly Color GreenHud=new Color32(80,255,178,255);
        Color Badge(int role) => role==0?Gold:role==1?Ice:GreenHud;

        // Build in local space facing -Z. The same armour and equipment are
        // used for the selection lineup and the animated recorded teammates.
        Transform Suit(int role,Transform parent,bool echo,bool rival=false,Transform[] legs=null)
        {
            bool heavy=role==1,medic=role==2;
            var paint=rival?Red:uniform[role];
            var light=rival?Ruby:echo?Aqua:role==0?Lamp:role==1?Aqua:Mint;
            float width=heavy?1.22f:medic?.86f:1;
            var dark=new Color32(17,27,49,255);
            for(int s=-1;s<=1;s+=2)
            {
                float hip=s*.205f*width,foot=s*.32f*width;
                float z=s*.105f;
                // Splayed boots, separate ankle, knee and plated thigh.
                Plate(dark,foot,.12f,z-.07f,.33f*width,.23f,.53f);
                Plate(Pearl,foot,.14f,z-.255f,.33f*width,.14f,.18f);
                Plate(Steel,foot,.36f,z,.27f*width,.42f,.31f,-s*5);
                Plate(paint,foot,.37f,z-.12f,.31f*width,.3f,.18f,-s*5);
                Plate(dark,foot*.91f,.59f,z,.305f*width,.32f,.34f);
                Plate(Pearl,foot*.91f,.6f,z-.18f,.25f*width,.22f,.16f,15*s);
                Plate(light,foot*.91f,.58f,z-.267f,.115f,.032f,.04f);
                Plate(dark,hip*1.17f,.82f,z*.54f,.33f*width,.43f,.39f,-s*11);
                Plate(medic?Pearl:paint,hip*1.34f,.83f,z*.5f-.15f,.26f*width,.32f,.16f,-s*11);
                if(legs!=null)
                {
                    var joint=new GameObject("Hip").transform;
                    joint.localPosition=new Vector3(hip,1,0);
                    Assemble("Greave",joint,-joint.localPosition);
                    legs[s<0?0:1]=joint;
                }
            }
            Plate(dark,0,1.09f,0,.69f*width,.33f,.46f);
            Plate(Steel,0,1.18f,0,.78f*width,.115f,.53f);
            Plate(light,0,1.18f,-.28f,.21f,.069f,.05f);
            Plate(dark,0,1.48f,0,.83f*width,.56f,.51f);
            Plate(paint,0,1.55f,-.03f,.94f*width,.405f,.57f);
            for(int s=-1;s<=1;s+=2)
            {
                Plate(Pearl,.235f*s*width,1.58f,-.30f,.435f*width,.17f,.13f,18*s);
                Plate(dark,.44f*s*width,1.49f,.11f,.235f,.57f,.39f);
                float arm=.59f*width;
                Plate(dark,s*arm,1.45f,-.015f,.315f,.51f,.39f,12*s);
                Plate(heavy?Pearl:paint,s*arm,1.66f,0,heavy?.61f:.396f,heavy?.48f:.28f,.62f,-15*s);
                Plate(light,s*arm,1.64f,-.32f,heavy?.41f:.26f,.052f,.046f,-15*s);
                Plate(dark,s*(arm+.07f),1.22f,-.04f,.274f,.23f,.29f);
                Plate(Pearl,s*(arm+.05f),1.071f,-.19f,heavy?.43f:.27f,.34f,.38f,-18*s);
                Plate(paint,s*(arm+.08f),1.095f,-.36f,heavy?.39f:.25f,.24f,.16f,-18*s);
                Plate(dark,s*arm,.91f,-.34f,.22f,.24f,.29f);
                if(medic)
                {
                    Plate(Pearl,s*.76f,1.82f,.25f,.25f,1.21f,.17f,-s*39);
                    Plate(light,s*.85f,1.89f,.14f,.084f,.8f,.07f,-s*39);
                    Plate(paint,s*.885f,1.65f,.31f,.19f,.85f,.18f,-s*55);
                }
                if(heavy)
                {
                    Plate(Steel,s*.47f,1.82f,.34f,.28f,.7f,.41f);
                    Plate(light,s*.47f,2.14f,.34f,.19f,.09f,.42f);
                    Plate(paint,s*.835f,1.42f,.04f,.2f,.52f,.52f,-s*10);
                }
            }
            Plate(dark,0,1.55f,-.377f,.22f,.22f,.06f,45);
            Plate(light,0,1.55f,-.416f,.121f,.121f,.04f,45);
            Plate(dark,0,1.84f,0,.334f,.28f,.36f);
            Plate(medic?Pearl:paint,0,2.056f,-.022f,.584f,.583f,.59f);
            Plate(dark,0,2.04f,-.163f,.558f,.357f,.412f);
            Plate(light,0,2.064f,-.377f,.432f,.084f,.042f);
            Plate(Pearl,0,1.908f,-.342f,.301f,.124f,.085f);
            for(int s=-1;s<=1;s+=2)
            {
                Plate(Steel,s*.3f,2.044f,-.02f,.105f,.302f,.305f);
                Plate(light,s*.31f,2.065f,-.186f,.074f,.163f,.033f);
                Plate(medic?paint:Pearl,s*.15f,2.18f,-.325f,.315f,.095f,.156f,s*14);
            }
            if(role==0)
            {
                Plate(Gold,0,2.32f,.01f,.14f,.18f,.56f);
                Plate(paint,-.36f,1.82f,.33f,.17f,.81f,.42f,29);
                Plate(Navy,-.612f,.84f,-.46f,.24f,.36f,.68f);
                Plate(paint,-.612f,.93f,-.69f,.235f,.17f,.44f);
                Plate(light,-.612f,.82f,-.85f,.12f,.12f,.11f);
            }
            else if(heavy)
            {
                Plate(Navy,.76f,1.02f,-.51f,.58f,.84f,.18f,-8);
                Plate(paint,.76f,1.02f,-.63f,.49f,.75f,.1f,-8);
                Plate(light,.76f,1.02f,-.693f,.23f,.23f,.053f,45);
            }
            else
            {
                Wheel(Mint,0,2.107f,.355f,.435f,.052f,28);
                Box(Mint,-.53f,1.107f,-.474f,.16f,.057f,.02f);
                Box(Mint,-.53f,1.107f,-.474f,.057f,.16f,.02f);
            }
            if(legs!=null)
            {
                // Match each deployed pilot's emitter to the receiver in first person.
                float grip=heavy?-.76f:-.58f, barrel=heavy?.45f:.26f;
                Plate(dark,grip,1.22f,-.72f,barrel,.32f,.96f);
                Plate(paint,grip,1.35f,-.77f,barrel+.06f,.13f,.67f);
                Plate(Steel,grip,1.22f,-1.15f,barrel+.07f,.38f,.23f);
                Plate(dark,grip,1.22f,-1.27f,barrel,.28f,.06f);
                Plate(light,grip,1.22f,-1.31f,barrel*.76f,.125f,.039f);
                Plate(Pearl,grip,1.4f,-.64f,.14f,.14f,.22f);
                for(int i=0;i<3;i++)
                    Box(light,grip-barrel*.52f,1.25f,-.74f+i*.09f,.036f,.08f,.038f);
            }
            var t=Assemble(PilotName(role),parent,Vector3.zero).transform;
            if(legs!=null)
                foreach(var leg in legs) leg.SetParent(t,false);
            t.localScale=Vector3.one*(echo?.86f:1);
            return t;
        }

        void Muster()
        {
            lineUp=new GameObject("Flight deck").transform;
            lineUp.SetParent(world,false);
            lineUp.localPosition=new Vector3(0,0,-13.6f);
            for(int i=0;i<3;i++)
            {
                float x=(i-1)*2.47f;
                var color=i==0?Lamp:i==1?Aqua:Mint;
                Box(Navy,x,1.77f,1.13f,3.13f,5.4f,.31f);
                for(int s=-1;s<=1;s+=2)
                {
                    Box(Steel,x+s*1.45f,1.41f,.81f,.24f,4.3f,.31f);
                    Box(color,x+s*1.29f,1.52f,.82f,.035f,3.68f,.09f);
                    for(int k=0;k<3;k++) Box(color,x+s*.78f,2.74f+.115f*k,.885f,.56f,.041f,.094f,16*s,14*s);
                }
                Drum(color,x,.035f,0,2.42f,.064f);
                Drum(Steel,x,.075f,0,2.31f,.033f);
                Assemble("Launch cradle",lineUp,Vector3.zero);
                operators[i]=Suit(i,lineUp,false);
                operators[i].localPosition=new Vector3(x,.1f,0);
                operators[i].localScale=Vector3.one*(i==1?1.06f:.97f);

                var paint=uniform[i];
                Plate(paint,0,.064f,-.26f,.18f,.054f,.24f);
                for(int s=-1;s<=1;s+=2)
                {
                    Plate(paint,s*.095f,.016f,.062f,.055f,.155f,.41f,s*11);
                    if(i==1)
                    {
                        Plate(Pearl,s*.136f,.05f,.18f,.115f,.19f,.36f);
                        Plate(Aqua,s*.14f,.071f,-.01f,.056f,.056f,.056f);
                    }
                    if(i==2) Plate(Mint,s*.096f,.112f,.16f,.032f,.065f,.42f,-s*16);
                }
                if(i==0) for(int j=0;j<3;j++) Box(Lamp,-.122f,.07f,-.12f+.047f*j,.022f,.038f,.02f);
                variants[i]=Assemble("Receiver",rifle,Vector3.zero).transform;
            }
        }
    }
}
