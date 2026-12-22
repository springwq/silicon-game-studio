Shader "Skyport/Atmosphere"
{
    Properties { _Horizon ("Horizon", Color) = (.48,.56,.72,1)
        _MainTex ("Sky", 2D) = "white" {} }
    SubShader
    {
        Tags { "Queue"="Background" "RenderType"="Background" }
        Cull Off ZWrite Off
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            sampler2D _MainTex;
            float4 _Horizon;
            struct Image { float4 pos:SV_POSITION; float2 uv:TEXCOORD0; };
            Image vert(appdata_base v)
            {
                Image o;
                o.pos=UnityObjectToClipPos(v.vertex);
                o.uv=v.texcoord.xy;
                return o;
            }
            fixed4 frag(Image i) : SV_Target
            {
                float2 uv=float2(i.uv.x*.7+.15, .08+.53*i.uv.y);
                return fixed4(tex2D(_MainTex,uv).rgb*_Horizon.rgb,1);
            }
            ENDCG
        }
    }
}
