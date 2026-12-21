using UnityEngine;
using System;

namespace Skyport
{
    public sealed partial class Frontline
    {
        enum Cue { Rifle, Sync, Clear, Rewind, Echo, Incoming, Impact, Hurt, Reflect, Link, Dash, Reload, Focus, LinkBurst }
        AudioSource speaker;
        readonly AudioClip[] sounds=new AudioClip[(int)Cue.LinkBurst+1];
        readonly AudioSource[] stems=new AudioSource[3];
        bool musicOn, fastForward;
        float breakdown;
        const float Tau=2*Mathf.PI;

        static AudioClip ClipFrom(string name,float[] pcm,int channels,int rate,float level)
        {
            float peak=.001f;
            foreach(float x in pcm) peak=Mathf.Max(peak,Mathf.Abs(x));
            for(int n=0;n<pcm.Length;n++) pcm[n]*=level/peak;
            var clip=AudioClip.Create(name,pcm.Length/channels,channels,rate,false);
            if(!clip.SetData(pcm,0)) throw new InvalidOperationException(name);
            return clip;
        }

        static AudioClip Effect(Cue cue)
        {
            var random=new System.Random(120+(int)cue);
            float seconds=cue switch {
                Cue.Clear=>1.65f, Cue.Sync or Cue.Reflect=>.88f, Cue.Incoming=>.53f,
                Cue.Rifle or Cue.Impact or Cue.Link=>.24f, _=>.45f };
            var data=new float[(int)(44100*seconds)];
            float low=0,mid=0;
            float[] chord={293.66f,440,587.33f,739.99f,880};
            for(int n=0;n<data.Length;n++)
            {
                float t=n/44100f, noise=(float)random.NextDouble()*2-1;
                low+=(noise-low)*.047f;
                mid+=(noise-mid)*.31f;
                float x=0;
                switch(cue)
                {
                    case Cue.Rifle:
                    case Cue.Echo:
                        bool far=cue==Cue.Echo;
                        x=(far?mid:noise)*Mathf.Exp(-68*t)+low*1.8f*Mathf.Exp(-15*t);
                        x+=Mathf.Sin(Tau*((far?132:76)*t+2.2f*(1-Mathf.Exp(-92*t))))*.73f*Mathf.Exp(-26*t);
                        if(t>.056f) x+=(noise-mid)*.32f*Mathf.Exp(-125*(t-.056f));
                        if(far) x+=.22f*Mathf.Sin(Tau*660*t)*Mathf.Exp(-7*t);
                        break;
                    case Cue.Sync:
                    case Cue.Reflect:
                    case Cue.Clear:
                        float interval=cue==Cue.Clear?.143f:.051f;
                        x=low*1.6f*Mathf.Exp(-9*t);
                        for(int i=0;i<5;i++)
                        {
                            float a=t-i*interval,f=chord[i]*(cue==Cue.Reflect?1.5f:1);
                            if(a>0) x+=(Mathf.Sin(Tau*a*f)+.23f*Mathf.Sin(Tau*a*f*2.005f))*
                                (1-Mathf.Exp(-320*a))*Mathf.Exp(-(cue==Cue.Clear?4:8)*a);
                        }
                        break;
                    case Cue.Hurt:
                        x=(low*3+Mathf.Sin(Tau*(110*t-120*t*t)))*Mathf.Exp(-9*t);
                        break;
                    case Cue.Link:
                    case Cue.Impact:
                        float hz=cue==Cue.Link?880:1220;
                        x=(Mathf.Sin(Tau*t*hz)+.53f*Mathf.Sin(Tau*t*hz*1.506f))*Mathf.Exp(-24*t)
                            +noise*Mathf.Exp(-108*t);
                        break;
                    case Cue.Focus:
                        x=Mathf.Exp(-6*t)*(.65f*Mathf.Sin(Tau*(94*t+27*(1-Mathf.Exp(-24*t))))+3*low)
                            +.18f*Mathf.Sin(Tau*225*t)*Mathf.Sin(Mathf.PI*t/seconds);
                        break;
                    case Cue.LinkBurst:
                        x=.6f*Mathf.Sin(Tau*(t<.068f?740:1109)*t)*Mathf.Exp(-18*(t<.068f?t:t-.068f));
                        break;
                    case Cue.Incoming:
                        float pulse=t%.26f;
                        x=Mathf.Sin(Tau*(t<.26f?659:880)*pulse)*Mathf.Sin(Mathf.PI*Mathf.Min(1,pulse/.16f));
                        break;
                    case Cue.Reload:
                        x=(mid+.27f*Mathf.Sin(Tau*t*310))*Mathf.Exp(-60*(t%.32f));
                        break;
                    default:
                        x=(low*2+mid*.45f)*Mathf.Sin(Mathf.PI*t/seconds);
                        if(cue==Cue.Rewind) x+=.4f*Mathf.Sin(Tau*(970*t-950*t*t));
                        break;
                }
                data[n]=x*Mathf.Clamp01(n/32f)*Mathf.Clamp01((data.Length-1-n)/850f);
            }
            return ClipFrom(cue.ToString().ToLowerInvariant(),data,1,44100,.84f);
        }

        void PrepareAudio()
        {
            speaker=gameObject.AddComponent<AudioSource>();
            for(int i=0;i<sounds.Length;i++) sounds[i]=Effect((Cue)i);
            musicOn=PlayerPrefs.GetInt("score",1)!=0;
            var tracks=new Soundtrack().Compose();
            for(int i=0;i<stems.Length;i++)
            {
                var source=stems[i]=gameObject.AddComponent<AudioSource>();
                source.loop=true;
                source.volume=0;
                source.clip=tracks[i];
            }
        }

        void Start()
        {
            double downbeat=AudioSettings.dspTime+.12;
            foreach(var source in stems) source.PlayScheduled(downbeat);
        }

        void Tone(Cue cue)
        {
            if(cue==Cue.Rewind) breakdown=.68f;
            if(cue==Cue.Impact) impactRequests++;
            if(probe && !fastForward && (cue==Cue.Rewind || cue==Cue.Sync || cue==Cue.Incoming ||
                cue==Cue.Focus || cue==Cue.LinkBurst || cue==Cue.Reflect || cue==Cue.Clear || (!musicOn && cue==Cue.Rifle))) TraceMix(cue.ToString());
            if(qa && (!probe || fastForward)) return;
            float gain=cue switch {
                Cue.Rifle=>.32f,Cue.Link or Cue.Impact=>.16f,
                Cue.LinkBurst=>.22f,Cue.Reload=>.18f,Cue.Clear or Cue.Reflect=>.44f,_=>.34f };
            speaker.PlayOneShot(sounds[(int)cue],gain);
            if(cue==Cue.Impact) impactPlayed++;
        }

        void ToggleScore()
        {
            musicOn=!musicOn;
            if(!qa) PlayerPrefs.SetInt("score",musicOn?1:0);
            if(observe) Trace(musicOn?"music-on":"music-off");
        }
        void ScoreButton(float x,float y)
        {
            string label=musicOn?L("B   音乐开","B   MUSIC ON"):L("B   音乐关","B   MUSIC OFF");
            if(Button(new Rect(x,y,148,42),label,false,16)) ToggleScore();
        }

        void LateUpdate()
        {
            if(stage==Stage.Briefing)
                for(int i=0;i<3;i++)
                    operators[i].localRotation=Quaternion.Euler(0,(i-1)*21+Mathf.Sin(Time.unscaledTime*1.4f+i)*6,0);
            if(stage==Stage.Victory && skyfall) Departure(Time.unscaledTime-clearAt);
            float dt=Time.unscaledDeltaTime;
            breakdown-=dt;
            bool active=stage==Stage.Playing && breakdown<=0 && cut<=0;
            bool intense=active && (counter || Exposed || focusLeft>0 || (ControlMatch && (bothInside || surgeEnd>elapsed)) || (SignalMission && carrying) || (Bounty && (contract>1 || chain>1)));
            bool mute=(qa ? !probe : !Application.isFocused) || !musicOn || stage==Stage.Paused;
            for(int i=0;i<3;i++)
            {
                float gain=i==0?(stage==Stage.Menu?.32f:.18f):i==1?(active?.34f:0):intense?.24f:0;
                var source=stems[i];
                source.volume=Mathf.MoveTowards(source.volume,mute?0:gain,dt*(mute?4:1.6f));
            }
            if(probe && !fastForward)
            {
                string layer=mute?"muted":intense?"rush":active?"drive":stage==Stage.Menu?"menu":"horizon";
                if(layer!=lastLayer || Time.unscaledTime>=mixNext)
                {
                    lastLayer=layer;
                    TraceMix(layer);
                    mixNext=Time.unscaledTime+.15f;
                }
            }
        }

        // "Wake Vector" — 16 bars at 128 BPM. Each layer runs on the same
        // sample clock. Release tails wrap into bar one, including delay taps.
        sealed class Soundtrack
        {
            const int Rate=48000, Frames=Rate*30;
            readonly float[] air=new float[Frames*2], drive=new float[Frames*2], rush=new float[Frames*2];
            readonly System.Random rng=new System.Random(873);
            enum Voice { Pad, Bell, Bass, Kick, Snare, Hat, Pluck }
            void Play(float[] track,Voice voice,int step,int key,float length,float gain,float pan=0)
            {
                int start=step*5625, count=(int)(length*Rate);
                float hz=440*Mathf.Pow(2,(key-69)/12f);
                float left=gain*(1-pan),right=gain*(1+pan),smooth=0;
                for(int n=0;n<count;n++)
                {
                    float t=n/(float)Rate,p=t*hz*Tau,u=n/(float)count;
                    float x;
                    switch(voice)
                    {
                        case Voice.Pad:
                            x=(Mathf.Sin(p)+.64f*Mathf.Sin(1.004f*p)+.26f*Mathf.Sin(1.997f*p))*
                                Mathf.Min(1,Mathf.Min(t*4,(1-u)*4));
                            break;
                        case Voice.Bell:
                        case Voice.Pluck:
                            x=(Mathf.Sin(p+.58f*Mathf.Sin(2*p)*Mathf.Exp(-14*t))+.22f*Mathf.Sin(p*2.002f))
                                *Mathf.Exp(-5*u);
                            break;
                        case Voice.Bass:
                            x=(Mathf.Sin(p)+.43f*Mathf.Sin(2*p)+.13f*Mathf.Sin(3*p))*Mathf.Exp(-1.8f*u);
                            break;
                        case Voice.Kick:
                            x=Mathf.Sin(Tau*(51*t+2.85f*(1-Mathf.Exp(-67*t))))*Mathf.Exp(-12*t);
                            break;
                        default:
                            float noise=(float)rng.NextDouble()*2-1;
                            smooth+=(noise-smooth)*.6f;
                            x=voice==Voice.Snare?(smooth+.5f*Mathf.Sin(Tau*181*t))*Mathf.Exp(-22*t)
                                :(noise-smooth)*Mathf.Exp(-5*u);
                            break;
                    }
                    x*=Mathf.Min(1,n/(voice==Voice.Pad?240f:32f))*Mathf.Min(1,(count-n)/270f);
                    int j=(start+n)%Frames*2;
                    track[j]+=x*left;
                    track[j+1]+=x*right;
                }
            }
            public AudioClip[] Compose()
            {
                int[][] chords={new[]{38,53,57,64},new[]{34,53,57,62},new[]{41,53,60,64},new[]{36,55,62,64}};
                int[][] melody={new[]{74,81,77,76},new[]{74,69,72,74},new[]{69,72,79,77},new[]{76,72,67,69}};
                int[] accents={0,6,14,24};
                int[] pattern={1,2,3,2,1,3,2,3};
                for(int bar=0;bar<16;bar++)
                {
                    int at=bar*16,k=bar/2%4;
                    var c=chords[k];
                    if(bar%2==0)
                    {
                        for(int j=0;j<4;j++) Play(air,Voice.Pad,at,c[j],4.25f,j==0?.34f:.21f,(j-1.5f)*.27f);
                        for(int j=0;j<4;j++)
                        {
                            int key=melody[k][j]+(bar>=8 && j==3?12:0);
                            int beat=at+accents[j];
                            Play(air,Voice.Bell,beat,key,1.86f,.43f,.15f);
                            Play(air,Voice.Bell,beat+3,key,1.5f,.14f,-.59f);
                        }
                    }
                    for(int i=0;i<16;i++)
                    {
                        if(i==0 || i==6 || i==10 || (bar%2==1 && i==14)) Play(drive,Voice.Kick,at+i,0,.38f,.98f);
                        if(i==4 || i==12) Play(drive,Voice.Snare,at+i,0,.25f,.64f);
                        if(i%2==0 || (bar%4==3 && i>11))
                            Play(drive,Voice.Hat,at+i,0,i%4==2?.14f:.07f,.36f,i%4==2?-.28f:.3f);
                        if(i==0 || i==3 || i==6 || i==8 || i==11 || i==14)
                            Play(drive,Voice.Bass,at+i,c[0]-12+(i==11?12:0),.23f,.53f);
                        Play(rush,Voice.Pluck,at+i,c[pattern[i%8]]+(i%4==3?12:0),.27f,i%2==0?.47f:.24f,i%2==0?-.42f:.42f);
                    }
                }
                return new[]{ClipFrom("horizon",air,2,Rate,.72f),ClipFrom("drive",drive,2,Rate,.79f),
                    ClipFrom("rush",rush,2,Rate,.65f)};
            }
        }
    }
}
