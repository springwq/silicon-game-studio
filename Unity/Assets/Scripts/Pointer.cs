using System;
using System.IO;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
        [System.Runtime.InteropServices.DllImport("SkyportAim")]
        static extern void SkyportDragEnable(int enabled);
        [System.Runtime.InteropServices.DllImport("SkyportAim")]
        static extern void SkyportDragTake(out float x,out float y);
        [System.Runtime.InteropServices.DllImport("SkyportAim")]
        static extern int SkyportMenuPoint(int release,out float x,out float y);
        int nativeMode;
        Vector2? menuPress, clickStart;
        Vector2 clickEnd;
        bool nativeDrag => nativeMode==1;
        void SetWindowInput(int mode)
        {
            if(mode==nativeMode) return;
            try
            {
                SkyportDragEnable(mode);
                nativeMode=mode;
            }
            catch(DllNotFoundException)
            {
                // Direct Editor builds can omit the optional macOS bundle.
                Debug.LogWarning("Using Unity drag events for pointer aim");
            }
        }
        void OnDestroy() => SetWindowInput(0);
#endif
        bool dragAim, dragging, aimConfirmed;
        float idleAim, aimHelp;

        void UpdateAimHint(Vector2 mouse,float dt)
        {
            aimHelp=Mathf.Max(0,aimHelp-dt);
            if(mouse.sqrMagnitude>0)
            {
                aimConfirmed=true;
                aimHelp=0;
            }
            if(aimConfirmed || dragAim || cut>0) return;
            idleAim+=dt;
            if(idleAim<3) return;
            aimConfirmed=true;
            aimHelp=4;
            if(observe) Trace("aim-hint");
        }

        Vector2 dragOrigin, dragDelta;
        Vector2 lastPointer;
        float nextPointer;
        string AimLabel => dragAim?L("T   拖动瞄准","T   DRAG AIM"):L("T   锁定鼠标","T   MOUSE LOCK");

        void ToggleAim()
        {
            dragAim=!dragAim;
            aimConfirmed=true;
            aimHelp=dragAim?3:0;
            if(stage==Stage.Playing)
            {
                waitForRelease=Firing;
                ResetPointer();
            }
#if UNITY_WEBGL && !UNITY_EDITOR
            PlayerPrefs.SetInt("webDragAim",dragAim?1:0);
            PlayerPrefs.Save();
            ReportWebState();
#else
            if(!observe) PlayerPrefs.SetInt("dragAim",dragAim?1:0);
#endif
            Trace(dragAim?"drag-aim":"lock-aim");
        }

        void ResetPointer()
        {
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            menuPress=clickStart=null;
            SetWindowInput(qa?0:stage!=Stage.Playing?2:dragAim?1:0);
#endif
            dragging=false;
            dragDelta=Vector2.zero;
#if !UNITY_WEBGL || UNITY_EDITOR
            bool locked=stage==Stage.Playing && !dragAim && !qa;
            Cursor.lockState=locked?CursorLockMode.Locked:CursorLockMode.None;
            Cursor.visible=!locked;
#endif
        }

        // Use window-space drags on touchpads and remote pointers that lack
        // raw relative axes. Releasing lets the player recenter without turning.
        void PointerEvent(Event e)
        {
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            clickStart=null;
#endif
            if(!e.isMouse || qa) return;
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            // Read the window-local position attached to this native click.
            // Input.mousePosition may refer to the last locked cursor location.
            if(nativeMode==2 && Application.isFocused && e.button==0 &&
               (e.type==EventType.MouseDown || e.type==EventType.MouseUp))
            {
                bool release=e.type==EventType.MouseUp;
                if(SkyportMenuPoint(release?1:0,out float x,out float y)!=0)
                    e.mousePosition=new Vector2(x*Screen.width,y*Screen.height);
                // Unity's GUI clip transform can replace Event.mousePosition.
                // Retain the two endpoints in the same design space as Button.
                var point=e.mousePosition/HudScale;
                if(release)
                {
                    clickStart=menuPress;
                    clickEnd=point;
                    menuPress=null;
                }
                else menuPress=point;
            }
#endif
            if(observe) PointerLog(e.type.ToString(),e.mousePosition,e.delta);
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            if(nativeDrag) return;
#endif
            if(!dragAim || stage!=Stage.Playing || !Application.isFocused ||
                waitForRelease || e.button!=0) return;
            if(e.type==EventType.MouseDown)
            {
                dragging=true;
                dragOrigin=e.mousePosition;
            }
            else if(e.type==EventType.MouseDrag && dragging)
            {
                dragDelta+=e.mousePosition-dragOrigin;
                dragOrigin=e.mousePosition;
            }
            else if(e.type==EventType.MouseUp) dragging=false;
        }

        Vector2 ReadAim()
        {
            var mouse=new Vector2(Input.GetAxisRaw("Mouse X"),-Input.GetAxisRaw("Mouse Y"));
            if(!dragAim) return mouse;
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            if(nativeDrag)
            {
                SkyportDragTake(out float x,out float y);
                if(waitForRelease) return Vector2.zero;
                var movement=new Vector2(x*Screen.width,y*Screen.height);
                if(observe && movement!=Vector2.zero) PointerLog("NativeDrag",Vector2.zero,movement);
                return movement*.1f;
            }
#endif
            var result=dragDelta*.1f;
            dragDelta=Vector2.zero;
            return result;
        }

        // Only -qa-input records the game window. No key text or global coordinates.
        void PointerLog(string kind,Vector2 position,Vector2 delta)
        {
            if(!Application.isFocused) return;
            if(position.x<0 || position.y<0 || position.x>Screen.width || position.y>Screen.height)
                position=new Vector2(-1,-1);
            var line=FormattableString.Invariant($"{Time.frameCount},{stage},{Cursor.lockState},{kind},{position.x:F1},{position.y:F1},{delta.x:F2},{delta.y:F2},{Input.GetMouseButton(0)},{yaw:F2},{pitch:F2}\n");
            File.AppendAllText(Path.Combine(evidence,"pointer.csv"),line);
        }

        void ObservePointer()
        {
            if(!Application.isFocused) return;
            Vector2 point=Input.mousePosition;
            if(point.x<0 || point.x>Screen.width || point.y<0 || point.y>Screen.height)
                point=new Vector2(-1,-1);
            var delta=new Vector2(Input.GetAxisRaw("Mouse X"),Input.GetAxisRaw("Mouse Y"));
            if(point==lastPointer && delta==Vector2.zero && !Input.GetMouseButtonDown(0) &&
                !Input.GetMouseButtonUp(0) && Time.unscaledTime<nextPointer) return;
            lastPointer=point;
            nextPointer=Time.unscaledTime+.25f;
            PointerLog("Input",new Vector2(point.x,Screen.height-point.y),delta);
        }
    }
}
