Shader "Skyport/Enamel"
{
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        CGPROGRAM
        #pragma surface surf Standard fullforwardshadows vertex:vert
        #pragma target 3.0
        struct Input { float4 tint : COLOR; float3 viewDir; float3 worldPos; };
        void vert (inout appdata_full v, out Input o) {
            UNITY_INITIALIZE_OUTPUT(Input,o);
            o.tint = v.color;
        }
        void surf (Input i, inout SurfaceOutputStandard o)
        {
            half rim = pow(1-saturate(dot(normalize(i.viewDir),o.Normal)), 3);
            o.Albedo = i.tint.rgb;
            o.Metallic = .28;
            o.Smoothness = .47;
            o.Emission = i.tint.rgb * ((1-i.tint.a)*1.4 + .07) + rim*half3(.085,.15,.23);
            half haze = saturate((distance(_WorldSpaceCameraPos, i.worldPos)-32)/95);
            o.Albedo *= 1-.57*haze;
            o.Emission = lerp(o.Emission,half3(.23,.32,.49),haze*.81);
        }
        ENDCG
    }
    FallBack "Diffuse"
}
