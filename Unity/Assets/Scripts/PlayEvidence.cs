using System;
using System.IO;
using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        bool observe;
        float mouseTravel;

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
            observe=true;
            Trace("menu");
        }

        void TraceShot(int source,int target)
        {
            string line=FormattableString.Invariant(
                $"{{\"round\":{Round},\"source\":{source+1},\"time\":{elapsed:F3},\"target\":{target},\"damage\":{(target==2 && Exposed && !counter?1:0)},\"mouseTravel\":{mouseTravel:F2},\"yaw\":{yaw:F2},\"pitch\":{pitch:F2}")+"}";
            File.AppendAllText(Path.Combine(evidence,"shots.jsonl"),line+"\n");
        }

        // Read back the same AudioClips used by the standalone player. WAVs
        // are evidence of the assets, not a recording of the output device.
        bool ExportCues()
        {
            string[] names={"rifle","sync","clear","rewind-dash","echo","incoming"};
            for(int i=0;i<sounds.Length;i++)
            {
                var clip=sounds[i];
                var samples=new float[clip.samples*clip.channels];
                if(!clip.GetData(samples,0)) return false;
                using var writer=new BinaryWriter(File.Create(Path.Combine(evidence,names[i]+".wav")));
                int bytes=samples.Length*2;
                writer.Write("RIFF".ToCharArray());
                writer.Write(36+bytes);
                writer.Write("WAVEfmt ".ToCharArray());
                writer.Write(16);
                writer.Write((short)1);
                writer.Write((short)clip.channels);
                writer.Write(clip.frequency);
                writer.Write(clip.frequency*clip.channels*2);
                writer.Write((short)(clip.channels*2));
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
                Debug.Log($"CUE {names[i]} samples={clip.samples} peak={peak:F4}");
            }
            return true;
        }
    }
}
