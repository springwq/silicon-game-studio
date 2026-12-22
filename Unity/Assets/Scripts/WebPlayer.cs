#if UNITY_WEBGL && !UNITY_EDITOR
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.Scripting;

namespace Skyport
{
    public sealed partial class Frontline
    {
        [DllImport("__Internal")]
        static extern void SkyportState(int stage,int mission,int role,int music,int language,int cleared);
        [DllImport("__Internal")]
        static extern int SkyportInput(out float x,out float y,out float dx,out float dy);
        bool webPause;

        void ReportWebState() => SkyportState((int)stage,(int)mission,role,musicOn?1:0,english?1:0,cleared);

        [Preserve]
        public void WebLaunch(int id)
        {
            if(stage==Stage.Menu && id>=1 && id<=8) Launch((Mission)id);
        }

        [Preserve]
        public void WebOption(int action)
        {
            if(action==1 && stage==Stage.Menu) SwitchLanguage();
            if(action==2) ToggleScore();
            if(action==3 && stage==Stage.Playing) webPause=true;
            if(action==1 || action==2) PlayerPrefs.Save();
            ReportWebState();
        }

        void WebControls(ref Controls c)
        {
            int keys=SkyportInput(out float x,out float y,out float dx,out float dy);
            c.move+=new Vector2(x,y);
            c.look+=new Vector2(dx,dy)*MouseGain;
            c.shoot|=(keys&1)!=0;
            c.dash|=(keys&2)!=0;
            c.focus|=(keys&4)!=0;
            c.rewind|=(keys&8)!=0;
            c.guard|=(keys&16)!=0;
            c.reload|=(keys&32)!=0;
        }
    }
}
#endif
