using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        readonly Transform[] traffic=new Transform[3];
        readonly Transform[] dishes=new Transform[2];
        AudioSource flyby;
        // Two 10 Hz echoes with 240 ms tails, plus overlapping hull impacts.
        readonly AudioSource[] voices=new AudioSource[12];
        AudioClip engine,crunch,field;
        Transform Craft(string name, Vector3 position,float size,float yaw)
        {
            var t=new GameObject(name).transform;
            t.SetParent(world,false);
            t.localPosition=position;
            t.localScale=Vector3.one*size;
            t.localRotation=Quaternion.Euler(0,yaw,0);
            var mesh=Resources.Load<Mesh>("Harbor/"+name);
            if(!mesh || mesh.vertexCount==0) throw new System.IO.InvalidDataException(name);
            t.gameObject.AddComponent<MeshFilter>().sharedMesh=mesh;
            t.gameObject.AddComponent<MeshRenderer>().sharedMaterial=enamel;
            return t;
        }
        AudioSource MovingSource(Transform at)
        {
            var s=at.gameObject.AddComponent<AudioSource>();
            s.playOnAwake=false;
            s.spatialBlend=.82f;
            s.dopplerLevel=.25f;
            s.minDistance=7;
            s.maxDistance=85;
            s.rolloffMode=AudioRolloffMode.Linear;
            return s;
        }
        void BuildHarbor()
        {
            if(!engine)
            {
                engine=Resources.Load<AudioClip>("Harbor/spaceEngineSmall_002");
                crunch=Resources.Load<AudioClip>("Harbor/explosionCrunch_002");
                field=Resources.Load<AudioClip>("Harbor/forceField_001");
                if(!engine || !crunch || !field) throw new System.IO.InvalidDataException("Harbor audio");
                Debug.Log($"HARBOR AUDIO {engine.samples} {crunch.samples} {field.samples}");
            }
            for(int i=0;i<2;i++)
            {
                int s=i==0?-1:1;
                float x=27*s,z=21+i*4;
                Drum(Navy,x,-9,z,14,20);
                Drum(Steel,x,1,z,15,.6f);
                Drum(Aqua,x,.4f,z,14.4f,.18f);
                for(int j=0;j<8;j++)
                {
                    float a=j*Mathf.PI/4;
                    Box(Pearl,x+Mathf.Cos(a)*7,-3,z+Mathf.Sin(a)*7,.66f,6,.67f,45);
                }
                Assemble("Radar pier",world,Vector3.zero);
                dishes[i]=Craft("satelliteDishLarge",new Vector3(x,1.33f,z),1.08f,-s*53);
                for(int j=0;j<3;j++)
                {
                    var at=new Vector3(s*(34+j*6),-6+j,32+j*3);
                    Craft("stationLarge",at,2.1f+j*.36f,s*26);
                }
            }
            for(int i=0;i<3;i++)
            {
                var ship=traffic[i]=Craft(i==0?"spaceCraft6":"spaceCraft4",Vector3.zero,i==0?.57f:.33f,-90);
                for(int s=-1;s<=1;s+=2)
                {
                    float x=s*(i==0?5.8f:4.4f);
                    Plate(Aqua,x,1.15f,9,.92f,.85f,8);
                    Plate(Pearl,x,1.15f,7.4f,.62f,.55f,4);
                }
                Assemble("Plasma wake",ship,Vector3.zero);
            }
            flyby=MovingSource(traffic[0]);
            flyby.clip=engine;
            flyby.volume=.13f;
            for(int i=0;i<voices.Length;i++)
            {
                var point=new GameObject("World sound").transform;
                point.SetParent(world,false);
                var voice=voices[i]=MovingSource(point);
                voice.spatialBlend=.9f; // Keep a quiet opposite channel on headphones.
                voice.dopplerLevel=0;
            }
            if(skyfall) { BuildEscorts(); BuildFerry(); }
        }
        void TrafficFrame()
        {
            for(int i=0;i<2;i++) dishes[i].localRotation=Quaternion.Euler(0,(i==0?55:-55)+elapsed*13,0);
            for(int i=0;i<3;i++)
            {
                float t=elapsed-i*.46f;
                float x=Mathf.Repeat(15*t+35,135)-67.5f;
                traffic[i].localPosition=new Vector3(x,24+Mathf.Sin(t*.9f)*2+i*2.35f,34+i*7);
                traffic[i].localRotation=Quaternion.Euler(3,-90,Mathf.Sin(t*.72f)*16-11);
            }
            if(elapsed==0)
            {
                flyby.Stop();
                speaker.Stop();
                foreach(var voice in voices) voice.Stop();
                if(!qa || (probe && !fastForward)) flyby.Play();
            }
            if(skyfall) RenderEscorts();
        }
        void PauseEffects(bool paused)
        {
            void Set(AudioSource source)
            {
                if(!source) return;
                if(paused) source.Pause();
                else source.UnPause();
            }
            Set(speaker);
            Set(flyby);
            foreach(var voice in voices) Set(voice);
        }

        void HullSound(Vector3 at) => WorldSound(at,crunch,.53f);

        // Keep each origin in the arena, independent of actors that disappear
        // on impact. Only the moving engine should follow its aircraft.
        void WorldSound(Vector3 at,AudioClip clip,float gain)
        {
            if(qa && (!probe || fastForward)) return;
            foreach(var voice in voices)
            {
                if(voice.isPlaying) continue;
                voice.transform.position=at;
                voice.clip=clip;
                voice.volume=gain;
                voice.Play();
                if(probe && clip!=sounds[(int)Cue.Echo])
                    TraceMix(System.FormattableString.Invariant($"{clip.name}@{at.x:F2}/{at.y:F2}/{at.z:F2}"));
                return;
            }
            if(qa) Debug.LogError("World sound voice limit reached");
        }
    }
}
