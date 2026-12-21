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
        bool nativeDrag;
        void SetDragInput(bool enabled)
        {
            if(enabled==nativeDrag) return;
            try
            {
                SkyportDragEnable(enabled?1:0);
                nativeDrag=enabled;
            }
            catch(DllNotFoundException)
            {
                // Direct Editor builds can omit the optional macOS bundle.
                Debug.LogWarning("Using Unity drag events for pointer aim");
            }
        }
        void OnDestroy() => SetDragInput(false);
#endif
        bool dragAim, dragging;
        Vector2 dragOrigin, dragDelta;
        Vector2 lastPointer;
        float nextPointer;
        string AimLabel => dragAim?L("T   拖动瞄准","T   DRAG AIM"):L("T   锁定鼠标","T   MOUSE LOCK");

        void ToggleAim()
        {
            dragAim=!dragAim;
            if(!observe) PlayerPrefs.SetInt("dragAim",dragAim?1:0);
            Trace(dragAim?"drag-aim":"lock-aim");
        }

        void ResetPointer()
        {
#if UNITY_STANDALONE_OSX && !UNITY_EDITOR
            SetDragInput(dragAim && !qa && stage==Stage.Playing);
#endif
            dragging=false;
            dragDelta=Vector2.zero;
            bool locked=stage==Stage.Playing && !dragAim && !qa;
            Cursor.lockState=locked?CursorLockMode.Locked:CursorLockMode.None;
            Cursor.visible=!locked;
        }

        // Use window-space drags on touchpads and remote pointers that lack
        // raw relative axes. Releasing lets the player recenter without turning.
        void PointerEvent(Event e)
        {
            if(!e.isMouse || qa) return;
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
