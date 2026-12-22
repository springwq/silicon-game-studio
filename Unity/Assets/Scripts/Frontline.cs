using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline : MonoBehaviour
    {
        Camera view;
        Texture2D cover, gradient;
        Font type;
        bool english;
        string L(string zh, string en) => english ? en : zh;
        static readonly Color Gold = new Color32(255, 188, 56, 255);
        static readonly Color Ink = new Color32(6, 17, 34, 255);
        static readonly Color Ice = new Color32(124, 222, 255, 255);

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            new GameObject("SkyportClient").AddComponent<Frontline>();
#else
            new GameObject("Skyport").AddComponent<Frontline>();
#endif
        }

        static Texture2D Illustration(string name)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            // StreamingAssets is an HTTP URL on Web. The sky is bundled in the data file.
            var image = new Texture2D(2, 2, TextureFormat.RGB24, false);
            if (!image.LoadImage(Resources.Load<TextAsset>(name).bytes, true))
                throw new InvalidDataException(name);
            return image;
#else
            string folder = Application.isEditor
                ? Path.GetFullPath(Path.Combine(Application.dataPath, "../../frontline/art"))
                : Path.Combine(Application.streamingAssetsPath, "Skyport");
            var image = new Texture2D(2, 2, TextureFormat.RGB24, false);
            if (!image.LoadImage(File.ReadAllBytes(Path.Combine(folder, name + ".png")), true))
                throw new InvalidDataException(name);
            return image;
#endif
        }

        void Awake()
        {
            view = new GameObject("Flight camera").AddComponent<Camera>();
            view.gameObject.AddComponent<AudioListener>();
            view.clearFlags = CameraClearFlags.SolidColor;
            view.backgroundColor = Ink;
            view.nearClipPlane = .04f;
            view.farClipPlane = 600;
            Application.targetFrameRate = 90;
            sensitivity=Mathf.Clamp(PlayerPrefs.GetInt("mouseStep",2),0,6);
            dragAim=PlayerPrefs.GetInt("dragAim",0)!=0;
            cleared=PlayerPrefs.GetInt(ProgressKey,PlayerPrefs.GetInt("trainingCleared",0)!=0?4:0);
            PrepareAudio();
#if UNITY_WEBGL && !UNITY_EDITOR
            WebGLInput.captureAllKeyboardInput=false;
            dragAim=PlayerPrefs.GetInt("webDragAim",0)!=0;
#else
            cover = Illustration("kestrel");
#endif
            type = Resources.Load<Font>("SkyportSans");
            english = PlayerPrefs.GetInt("english", 0) != 0;
            gradient = new Texture2D(256, 1, TextureFormat.RGBA32, false);
            gradient.wrapMode = TextureWrapMode.Clamp;
            for (int i = 0; i < 256; i++)
                gradient.SetPixel(i, 0, new Color(.02f,.055f,.12f, Mathf.SmoothStep(.93f, 0, i / 172f)));
            gradient.Apply();
            Debug.Log($"FRONTLINE BOOT {Application.version} {SystemInfo.graphicsDeviceType} {Screen.width}x{Screen.height}");
#if UNITY_WEBGL && !UNITY_EDITOR
            ReportWebState();
#else
            if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-input") >= 0)
                ObserveInput();
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-spatial") >= 0)
                StartCoroutine(SpatialRun());
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-showcase") >= 0)
                StartCoroutine(Showcase());
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-control") >= 0)
                StartCoroutine(VerifyControl());
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-yard") >= 0)
                StartCoroutine(VerifyYard());
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-bounty") >= 0)
                StartCoroutine(VerifyBounty());
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-crossfire") >= 0)
                StartCoroutine(CrossfireRun());
            else if (Array.IndexOf(Environment.GetCommandLineArgs(), "-qa-boot") >= 0)
            {
                Application.runInBackground = true;
                StartCoroutine(VerifyBoot());
            }
#endif
            ResetPointer();
        }

        IEnumerator VerifyBoot()
        {
            yield return new WaitForSecondsRealtime(1);
            yield return new WaitForEndOfFrame();
            var frame = ScreenCapture.CaptureScreenshotAsTexture();
            var output = Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if (!string.IsNullOrEmpty(output))
                File.WriteAllBytes(Path.Combine(output, "menu.png"), frame.EncodeToPNG());
            Destroy(frame);
            Debug.Log("FRONTLINE BOOT OK");
            Application.Quit();
        }

        static void Panel(Rect rect, Color color, Texture2D texture = null)
        {
            GUI.color = color;
            GUI.DrawTexture(rect, texture ? texture : Texture2D.whiteTexture);
            GUI.color = Color.white;
        }

        void Text(Rect box, string value, int size, Color color, TextAnchor align = TextAnchor.MiddleLeft,
                  FontStyle weight = FontStyle.Bold)
        {
            var style = new GUIStyle(GUI.skin.label) { font = type, fontSize = size, fontStyle = weight,
                alignment = align, clipping = TextClipping.Clip, padding = new RectOffset() };
            style.normal.textColor = color;
            GUI.Label(box, value, style);
        }

        float HudScale => Mathf.Min(Screen.width / 1280f, Screen.height / 720f);

        bool Button(Rect box, string label, bool primary = false, int size = 19)
        {
            bool hot = box.Contains(Event.current.mousePosition);
            Panel(box, hot ? Color.white : primary ? Gold : new Color(.04f,.12f,.22f,.92f));
            Text(box, label, size, hot || primary ? Ink : Color.white, TextAnchor.MiddleCenter);
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            if(nativeMode==2)
            {
                if(!clickStart.HasValue || !box.Contains(clickStart.Value) || !box.Contains(clickEnd)) return false;
                clickStart=null;
                Event.current.Use();
                return true;
            }
#endif
            return !qa && GUI.Button(box, GUIContent.none, GUIStyle.none);
        }

        void SwitchLanguage()
        {
            english=!english;
            PlayerPrefs.SetInt("english",english?1:0);
            if(observe) Trace(english?"menu-en":"menu-zh");
        }

        void OnGUI()
        {
#if !UNITY_WEBGL || UNITY_EDITOR
            PointerEvent(Event.current);
#endif
            float scale = HudScale;
            GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1));
            float w = Screen.width / scale, h = Screen.height / scale;
            if (stage != Stage.Menu) { FlightHud(w,h); return; }
#if UNITY_WEBGL && !UNITY_EDITOR
            return; // The responsive Site owns the menu and its keyboard shortcuts.
#else
            var screen = new Rect(0, 0, w, h);
            GUI.DrawTexture(screen, cover, ScaleMode.ScaleAndCrop);
            Panel(screen, Color.white, gradient);
            float x = w * .065f, y = h * .47f - 130;
            Panel(new Rect(x, 46, 42, 5), Gold);
            Text(new Rect(x+56, 29, 500, 36), L("最后一班船    /    燕鸥号","LAST DEPARTURE    /    TERN 07"), 16, Color.white);
            Text(new Rect(x, y-8, 550, 40), L("云  端  港     /     0 1", "S K Y P O R T    /    0 1"), 17, Ice);
            Text(new Rect(x-5, y+18, 630, 120), L("交叉火力", "CROSSFIRE"), 87, Color.white);
            Text(new Rect(x, y+136, 580, 46), L("飞隼，船上 216 人。我们还能离港吗？", "Kestrel, 216 aboard. Can you get us out?"), 24, Color.white, TextAnchor.MiddleLeft, FontStyle.Normal);
            Text(new Rect(x,y+185,550,32),L("三处光锁，只有你一人。回溯 18 秒，与自己合击。","Three locks. One pilot. Rewind 18 seconds."),18,Ice);
            if(Button(new Rect(w-499,30,171,42),AimLabel,false,16)) ToggleAim();
            ScoreButton(w-316,30);
            if (Button(new Rect(w-156,30,102,42), L("L   EN", "L   中文"), false, 16)) SwitchLanguage();
            MissionMenu(x,h);
            Text(new Rect(x,h-56,378,25),"SKYPORT    /    " + Application.version + (showcase ? "     /     自动操作实机演示" : ""), 14, Ice);
#endif
        }
    }
}
