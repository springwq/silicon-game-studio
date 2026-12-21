using System;
using System.IO;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        bool observe;
        MixProbe probe;
        float mouseTravel, mixNext;
        string lastLayer;
        int impactRequests,impactPlayed,markers;
        void TraceMix(string label)
        {
            string row=FormattableString.Invariant(
                $"{probe.Position},{label},{stage},{Round},{elapsed:F3},{stems[0].volume:F3},{stems[1].volume:F3},{stems[2].volume:F3},{stems[0].timeSamples}");
            File.AppendAllText(Path.Combine(evidence,"mix.csv"),row+"\n");
        }

        // This opt-in mode runs the ordinary input path. Only the game state
        // and game-rendered frames are saved. It does not direct the player.
        void ObserveInput()
        {
            evidence=Environment.GetEnvironmentVariable("FRONTLINE_QA");
            if(string.IsNullOrEmpty(evidence) || Directory.Exists(evidence))
            {
                Debug.LogError("Set FRONTLINE_QA to a new evidence directory");
                Application.Quit(2);
                return;
            }
            Directory.CreateDirectory(evidence);
            File.WriteAllText(Path.Combine(evidence,"pointer.csv"),"frame,stage,lock,kind,x,y,dx,dy,button,yaw,pitch\n");
            observe=true;
            Trace("menu");
        }

        int lastRequests,lastPlayed,lastMarkers;
        void TraceShot(int source,int target,int damage)
        {
            string line=FormattableString.Invariant(
                $"{{\"round\":{Round},\"source\":{source+1},\"time\":{elapsed:F3},\"target\":{target},\"damage\":{damage},\"marker\":{markers-lastMarkers},\"impactCue\":{impactRequests-lastRequests},\"played\":{impactPlayed-lastPlayed},\"exposed\":{(Exposed?1:0)},\"frame\":{Time.frameCount},\"mouseTravel\":{mouseTravel:F2},\"yaw\":{yaw:F2},\"pitch\":{pitch:F2}")+"}";
            lastRequests=impactRequests;
            lastPlayed=impactPlayed;
            lastMarkers=markers;
            File.AppendAllText(Path.Combine(evidence,"shots.jsonl"),line+"\n");
        }

        // Read back the same AudioClips used by the standalone player. WAVs
        // are evidence of the assets, not a recording of the output device.
        bool ExportCues()
        {
            for(int i=0;i<sounds.Length+stems.Length;i++)
            {
                var clip=i<sounds.Length?sounds[i]:stems[i-sounds.Length].clip;
                var samples=new float[clip.samples*clip.channels];
                if(!clip.GetData(samples,0)) return false;
                if(!ExportWave(clip.name,samples,clip.channels,clip.frequency)) return false;
            }
            return true;
        }
        bool ExportWave(string name,float[] samples,int channels,int frequency)
        {
            using var writer=new BinaryWriter(File.Create(Path.Combine(evidence,name+".wav")));
            int bytes=samples.Length*2;
            writer.Write("RIFF".ToCharArray());
            writer.Write(36+bytes);
            writer.Write("WAVEfmt ".ToCharArray());
            writer.Write(16);
            writer.Write((short)1);
            writer.Write((short)channels);
            writer.Write(frequency);
            writer.Write(frequency*channels*2);
            writer.Write((short)(channels*2));
            writer.Write((short)16);
            writer.Write("data".ToCharArray());
            writer.Write(bytes);
            float peak=0;
            foreach(float sample in samples)
            {
                if(float.IsNaN(sample) || Mathf.Abs(sample)>=1) return false;
                peak=Mathf.Max(peak,Mathf.Abs(sample));
                writer.Write((short)Mathf.RoundToInt(sample*32767));
            }
            if(peak<.001f) return false;
            Debug.Log($"CUE {name} samples={samples.Length/channels} peak={peak:F4}");
            return true;
        }
    }

    // QA only. Tap Unity's listener mix before the device and silence the
    // captured buffer. No microphone, other applications or system settings.
    sealed class MixProbe : MonoBehaviour
    {
        float[] pcm;
        int channels;
        volatile int written;
        public int Position => written/Math.Max(1,channels);
        void Awake() => pcm=new float[AudioSettings.outputSampleRate*2*60];
        void OnAudioFilterRead(float[] data,int count)
        {
            if(pcm!=null && written+data.Length<=pcm.Length)
            {
                channels=count;
                Array.Copy(data,0,pcm,written,data.Length);
                written+=data.Length;
            }
            Array.Clear(data,0,data.Length);
        }
        public float[] Snapshot(out int count)
        {
            var result=new float[written];
            count=channels;
            Array.Copy(pcm,result,result.Length);
            return result;
        }
    }
}
