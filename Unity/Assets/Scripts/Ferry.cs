using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        Transform ferry, exhaust;
        AudioSource departureEngine;
        void BuildFerry()
        {
            Color rescue=new Color32(255,104,18,255);
            Plate(Navy,0,-.3f,0,3.36f,2.25f,10);
            Plate(Pearl,0,.18f,.25f,3.55f,2.24f,9.52f);
            Plate(rescue,0,-.41f,.24f,3.58f,.32f,9.54f);
            Plate(Blue,0,-.93f,-.21f,3.25f,.46f,9.68f);
            Plate(Navy,0,.33f,4.9f,3.06f,1.68f,2);
            Plate(Pearl,0,-.26f,5.35f,3.24f,1.26f,2.16f);
            Plate(rescue,0,-.23f,6.48f,2.54f,1.02f,.54f);
            Plate(Pearl,0,1.21f,.1f,2.25f,.63f,7.32f);
            Plate(Pearl,0,.05f,-5,2.87f,2.08f,1.13f);
            Plate(Navy,0,.05f,-5.62f,2.22f,1.52f,.33f);
            for(int i=0;i<3;i++) Box(Lamp,0,-.32f+i*.38f,-5.8f,1.56f,.12f,.08f);
            for(int s=-1;s<=1;s+=2)
            {
                Box(Navy,s*1.77f,.46f,.3f,.06f,.68f,8.66f);
                for(int i=0;i<16;i++) Box(i%5==0?Aqua:Lamp,s*1.81f,.46f,i*.52f-3.65f,.06f,.37f,.32f);
                Box(Navy,s*4.13f,-.34f,-.67f,6.66f,.38f,2.92f,s*24);
                Box(Pearl,s*4.17f,-.11f,-.42f,6.86f,.24f,2.65f,s*24);
                Box(rescue,s*6.92f,.26f,-1.74f,.17f,1.17f,1.56f,-3*s,-25*s);
                Box(Pearl,s*7.12f,.68f,-1.78f,.2f,.13f,1.53f,-3*s,-25*s);
                Box(s<0?Ruby:Aqua,s*7.17f,.79f,-2.25f,.25f,.17f,.68f);
                Box(Blue,s*1.86f,1.19f,-3.91f,.28f,3.58f,2.12f,0,-27*s);
                Box(rescue,s*2.55f,2.55f,-3.91f,.31f,.55f,2.16f,0,-27*s);
                Box(Pearl,s*2.35f,2.14f,-3.91f,.32f,.19f,2.14f,0,-27*s);
                float x=s*4.4f;
                Plate(Pearl,x,-.46f,-1.81f,2.04f,1.96f,4.58f);
                Plate(rescue,x,-.46f,-3.79f,2.13f,2.06f,.65f);
                Plate(Steel,x,-.46f,-4.39f,1.84f,1.74f,.59f);
                Plate(Navy,x,-.46f,-4.69f,1.58f,1.55f,.46f);
                Wheel(Aqua,x,-.46f,-4.96f,.66f,.12f);
                Wheel(Lamp,x,-.46f,-4.97f,.42f,.09f);
            }
            ferry=Assemble("Tern 07",world,Vector3.zero).transform;
            for(int s=-1;s<=1;s+=2)
            {
                Plate(Aqua,s*4.4f,0,-.7f,.69f,.69f,1.48f);
                Plate(Aqua,s*4.4f,0,-1.82f,.33f,.33f,.89f);
            }
            exhaust=Assemble("Ion engines",ferry,new Vector3(0,-.46f,-4.9f)).transform;
            departureEngine=MovingSource(ferry);
            departureEngine.clip=engine;
            departureEngine.volume=.28f;
            ferry.gameObject.SetActive(false);
        }

        void Departure(float age)
        {
            if(age<1.1f) return;
            if(!ferry.gameObject.activeSelf)
            {
                rifle.gameObject.SetActive(false);
                ferry.gameObject.SetActive(true);
                if(!qa || (probe && !fastForward)) departureEngine.Play();
            }
            float t=Mathf.Clamp01((age-1.1f)/(ClearDelay-1.1f));
            ferry.position=new Vector3(-9+23*t,5+5*t+12*t*t,-2+14*t+31*t*t);
            ferry.rotation=Quaternion.Euler(-8-11*t,49-39*t,15*Mathf.Sin(5*t-.52f));
            exhaust.localScale=new Vector3(1,1,1+2*t+.09f*Mathf.Sin(110*t));
            view.transform.position=new Vector3(3-5*t,9,-19+25*t);
            view.transform.LookAt(ferry.position+Vector3.up*.65f);
            view.fieldOfView=52;
            float height=920*Mathf.Tan(view.fieldOfView*Mathf.Deg2Rad*.5f);
            cloudLayer.localScale=new Vector3(height*view.aspect,height,1);
        }
    }
}
