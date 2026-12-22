using UnityEngine;

namespace Skyport
{
    public sealed partial class Frontline
    {
        const string BountyKey="tern.bounty";
        const float CashTime=1.35f, ComboWindow=4;
        int contract,chain,longest,unbanked,lastPay,counters,banked;
        float pingUntil,nextCounter,chainUntil,callUntil,alertUntil;
        bool recordSet;
        bool ClearedWave => eliminated==contract*3;
        bool CanRaise => ClearedWave && contract<3;
        int Multiplier => 1<<(contract-1);
        int BestBounty => qa || observe?0:PlayerPrefs.GetInt(BountyKey,0);

        void BeginBounty()
        {
            endAt=45;
            engineer.gameObject.SetActive(false);
            safeZone.gameObject.SetActive(false);
            medkit.gameObject.SetActive(false);
            contract=chain=longest=counters=banked=unbanked=lastPay=0;
            pingUntil=nextCounter=chainUntil=callUntil=alertUntil=0;
            recordSet=false;
            SpawnWave();
        }

        void SpawnWave()
        {
            contract++;
            evac=0;
            exitSide=-1;
            chain=0;
            skillSpent=false;
            reload=dash=0;
            ammo=Clip;
            foreach(var gate in landing) gate.gameObject.SetActive(false);
            // Reinforcements enter from the far end of the terminal. A
            // player already at an exit has to turn back to face them.
            int facing=eye.z>2?-1:1;
            for(int i=0;i<hunters.Length;i++)
            {
                Hunter b=hunters[i];
                float z=contract==1?(i==1?14:5):2+facing*(i==1?15:10);
                b.pos=new Vector3((i-1)*(contract==2?12:9),4.8f,z);
                b.body.SetPositionAndRotation(b.pos,Quaternion.LookRotation(eye-b.pos));
                b.target=-1;
                b.shot=0;
                b.ready=elapsed+1.45f+.48f*i;
                bool ace=contract==2?i==1:contract==3 && i!=1;
                b.health=b.capacity=ace?17:HunterHP;
                b.crown.gameObject.SetActive(ace);
                b.shielded=ace;
                b.armor.gameObject.SetActive(ace);
                b.body.localScale=Vector3.one*(ace?1.2f:1);
                b.body.gameObject.SetActive(true);
                b.laser.gameObject.SetActive(false);
            }
            Trace("wave-"+contract);
        }

        void Crack(Hunter b,string method)
        {
            b.shielded=false;
            b.armor.gameObject.SetActive(false);
            var pulse=Wave(world,b.pos,Aqua,7);
            pulse.Play(.35f);
            Temporary(pulse.gameObject,.42f);
            Tone(Cue.LinkBurst);
            Trace("break-"+method);
        }

        void RaiseBounty()
        {
            hp=Mathf.Min(MaxLife,hp+1);
            SpawnWave();
            Tone(Cue.Sync);
            callUntil=elapsed+1.65f;
            Trace("raise-stakes");
        }

        void PayHunter(Hunter b,bool flank)
        {
            chain=elapsed<=chainUntil?chain+1:1;
            longest=Mathf.Max(longest,chain);
            chainUntil=elapsed+ComboWindow;
            lastPay=((b.capacity>HunterHP?200:100)+(flank?50:0)+50*(chain-1))*Multiplier;
            unbanked+=lastPay;
            alertUntil=elapsed+1.18f;
            Trace("payout-"+lastPay);
            if(!ClearedWave) { Tone(chain>1?Cue.LinkBurst:Cue.Link); return; }
            foreach(var gate in landing) gate.gameObject.SetActive(true);
            dash=0;
            Tone(Cue.Sync);
            Trace("exit-open");
        }

        // Only reflect one beam that is actually about to hit this pilot.
        // Tapping early spends the cooldown. A successful counter refreshes Q.
        void CounterLaser()
        {
            if(ClearedWave || elapsed<nextCounter) return;
            nextCounter=elapsed+1.35f;
            Hunter incoming=null;
            foreach(var b in hunters)
            {
                if(b.health<=0 || b.shot<=0 || b.shot-elapsed>.39f || Flat(eye,b.mark)>=1.75f ||
                    !VisibleFrom(b.pos,eye) || incoming!=null && b.shot>=incoming.shot) continue;
                incoming=b;
            }
            if(incoming==null) { Trace("counter-miss"); return; }
            incoming.shot=0;
            incoming.ready=elapsed+2.2f;
            incoming.laser.gameObject.SetActive(false);
            Beam(eye-Vector3.up*.24f,incoming.pos,Aqua,.27f);
            Tone(Cue.Reflect);
            counters++;
            skillSpent=false;
            impactFlash=hit=.15f;
            echoImpact=true;
            Trace("return-laser");
            if(incoming.shielded) Crack(incoming,"counter");
            incoming.health-=8;
            if(incoming.health<=0) DownHunter(incoming,true,false);
        }

        void BountyTick(float dt)
        {
            if(!ClearedWave) return;
            int side=Flat(eye,gates[0])<2.75f?0:Flat(eye,gates[1])<2.75f?1:-1;
            if(side!=exitSide) evac=0;
            exitSide=side;
            if(side<0) return;
            evac+=dt;
            if(evac<CashTime) return;
            banked=unbanked+10*Mathf.CeilToInt(endAt-elapsed);
            Tone(Cue.Clear);
            Trace(side==0?"cash-west":"cash-east");
            Trace("bank-"+banked);
            SetStage(Stage.Victory);
            Trace("victory");
        }

        void BankBounty()
        {
            if(qa || observe || banked<=BestBounty) return;
            recordSet=true;
            PlayerPrefs.SetInt(BountyKey,banked);
            PlayerPrefs.Save();
        }

        string BountyStats(bool paused)
        {
            string total=paused?L("未结算  ","AT RISK  ")+unbanked:
                stage==Stage.Victory?L("赏金  ","SCORE  ")+banked:L("损失  ","LOST  ")+unbanked;
            return total+L("      击落  ","     DOWN  ")+eliminated+L("      反击  ","     COUNTERS  ")+counters;
        }

        void BountyResult(float x,float y)
        {
            string high=recordSet?L("新纪录","NEW RECORD"):L("最高分  ","BEST  ")+Mathf.Max(BestBounty,banked);
            Label(x,y-166,485,high+L("     /     最高连杀  ","     /     TOP CHAIN  ")+longest,Gold,19);
        }

        void BountyHelp(float y,float w)
        {
            void Tip(float dy,string cn,string en)
                => Text(new Rect(0,y+dy,w,32),L(cn,en),16,Ice,TextAnchor.MiddleCenter);
            Tip(197,"清场后进绿区撤离，或按 E 接下一波，赏金倍率翻倍。","CLEAR A WAVE. HOLD GREEN TO BANK OR PRESS E FOR DOUBLE RATES.");
            Tip(231,"贴近至 9 米、穿甲弹或 F 反击破盾。反击可刷新 Q。","BREAK SHIELDS WITHIN 9 m, WITH PIERCER OR F ON GOLD. COUNTERS REFILL Q.");
            Tip(265,"四秒内连杀、侧击收尾加分。阵亡或超时失去赏金。","CHAIN WITHIN 4 s. FLANK FOR BONUS. EXTRACT BEFORE TIME RUNS OUT.");
            Tip(299,"WASD 移动    Shift 冲刺    R 换弹    右键放大","WASD MOVE    SHIFT DASH    R RELOAD    RIGHT CLICK ZOOM");
        }
    }
}
