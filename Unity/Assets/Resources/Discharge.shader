Shader "Skyport/Discharge"
{
    Properties { _Energy ("Energy", Vector) = (1, .48, .14, 0) }
    SubShader
    {
        Tags { "Queue"="Transparent+10" "RenderType"="Transparent" }
        Cull Off ZWrite Off Blend One One
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "UnityCG.cginc"
            float4 _Energy;
            struct Screen { float4 pos:SV_POSITION; float2 plane:TEXCOORD0; };
            Screen vert(appdata_base v)
            {
                Screen o;
                o.pos=UnityObjectToClipPos(v.vertex);
                o.plane=v.texcoord.xy*2-1;
                return o;
            }
            float4 frag(Screen i) : SV_Target
            {
                float2 p=i.plane;
                float r=length(p), t=saturate(_Energy.w);
                float angle=atan2(p.y,p.x+.00001);
                float ripple=sin(angle*7+t*9)*sin(angle*11-t*6);
                float radius=.08+.75*(1-(1-t)*(1-t));
                float edge=abs(r-radius*(1+.025*ripple));
                float width=max(.004,fwidth(r));
                float pulse=exp2(-edge/width)+.32*exp2(-edge*53);
                float lens=exp2(-abs(p.y)*135-abs(p.x)*5);
                float ray=pow(saturate(.5+.5*sin(angle*18+t*6+3*ripple)),9);
                float glow=exp2(-r*(9+4*ripple))*(1+.9*ray);
                float fade=(1-smoothstep(.5,1,t))*(1-smoothstep(.78,1,r));
                float3 light=_Energy.rgb*(glow*2.2+pulse*.81+lens*1.8);
                light+=float3(1,.92,.77)*(exp2(-r*20)+.36*lens);
                return float4(light*fade,0);
            }
            ENDCG
        }
    }
}
