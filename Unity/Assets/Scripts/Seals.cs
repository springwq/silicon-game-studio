using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        readonly Transform[] shutters=new Transform[2], replayGlow=new Transform[2];
        Transform centreCap;
        void BuildShutters()
        {
            for(int i=0;i<2;i++)
            {
                var t=Targets[i];
                Plate(Navy,0,0,0,3.82f,3.82f,.54f,22.5f);
                Wheel(Steel,0,0,-.31f,1.8f,.13f);
                for(int j=0;j<8;j++)
                {
                    float a=j*Mathf.PI/4;
                    Plate(j%2==0?Steel:Navy,Mathf.Cos(a)*1.13f,Mathf.Sin(a)*1.13f,-.29f,
                          1.05f,.58f,.24f,j*45+27);
                }
                Plate(Navy,0,0,-.5f,1.68f,1.68f,.24f,45);
                Plate(Steel,0,0,-.64f,1.17f,.17f,.08f);
                shutters[i]=Assemble("Iris",guardian,t-Vector3.forward*1.29f).transform;
                Wheel(Aqua,0,0,0,1.53f,.1f);
                Plate(Aqua,0,0,-.13f,.91f,.91f,.22f,45);
                replayGlow[i]=Assemble("Echo link",guardian,t-Vector3.forward*2.08f).transform;
            }
            Plate(Navy,0,0,0,3.44f,3.44f,.26f,22.5f);
            Wheel(Steel,0,0,-.17f,1.46f,.13f);
            for(int j=-1;j<=1;j++)
                Plate(Steel,0,j*.36f,-.19f,1.37f,.12f,.12f);
            centreCap=Assemble("Core hatch",guardian,Targets[2]-Vector3.forward*1.24f).transform;
        }

        void RenderShutters()
        {
            bool wings=!Jamming && !counter && !intercept && !Exposed && Round<3;
            for(int i=0;i<2;i++)
            {
                bool inLane=(i==0?-eye.x:eye.x)>=Lane;
                bool mine=Round==1?recording.bank<0 || recording.bank==i:history[0].bank!=i;
                bool open=cut>0 || (wings && inLane && mine);
                shutters[i].gameObject.SetActive(!open);
                replayGlow[i].gameObject.SetActive(!open && !counter && !intercept && !Exposed &&
                    owner[i]>=0 && elapsed-contact[i]<=RelayWindow);
            }
            bool middle=cut>0 || (Round==3 && !Jamming && !intercept && !counter && InCentre);
            centreCap.gameObject.SetActive(!middle && !Exposed);
            shield.gameObject.SetActive(!middle && !Exposed);
        }
    }
}
