Shader "Skyport/Enamel"
{
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        CGPROGRAM
        #pragma surface surf Standard fullforwardshadows vertex:vert
        #pragma target 3.0
        struct Input { float4 tint : COLOR; float3 viewDir; };
        void vert (inout appdata_full v, out Input o) {
            UNITY_INITIALIZE_OUTPUT(Input,o);
            o.tint = v.color;
        }
        void surf (Input i, inout SurfaceOutputStandard o)
        {
            half rim = pow(1-saturate(dot(normalize(i.viewDir),o.Normal)), 3);
            o.Albedo = i.tint.rgb;
            o.Metallic = 0.16;
            o.Smoothness = .29;
            o.Emission = i.tint.rgb * ((1-i.tint.a)*1.4 + .07) + rim*half3(.04,.08,.13);
        }
        ENDCG
    }
    FallBack "Diffuse"
}
