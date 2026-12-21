using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEditor.AssetImporters;
using UnityEngine;

// The four CC0 meshes only need triangle positions and flat material groups.
// Expand the corners at import so a single draw can use our enamel shader.
[ScriptedImporter(1,"skyobj")]
public class HarborImporter : ScriptedImporter
{
    public override void OnImportAsset(AssetImportContext context)
    {
        var points=new List<Vector3>();
        var vertices=new List<Vector3>();
        var colors=new List<Color32>();
        var indices=new List<int>();
        Color32 paint=Color.white;
        float Read(string n) => float.Parse(n,CultureInfo.InvariantCulture);
        foreach(string line in File.ReadLines(context.assetPath))
        {
            var parts=line.Split(' ');
            switch(parts[0])
            {
                case "v":
                    points.Add(new Vector3(Read(parts[1]),Read(parts[2]),Read(parts[3])));
                    break;
                case "usemtl":
                    paint=parts[1] switch {
                        "metal"=>new Color32(242,94,37,255),
                        "glass"=>new Color32(12,86,126,255),
                        "pipe"=>new Color32(45,64,89,255),
                        _=>new Color32(216,230,245,255)};
                    break;
                case "f":
                    for(int i=1;i<=3;i++)
                    {
                        indices.Add(indices.Count);
                        vertices.Add(points[int.Parse(parts[i].Split('/')[0])-1]);
                        colors.Add(paint);
                    }
                    break;
            }
        }
        var mesh=new Mesh {name=Path.GetFileNameWithoutExtension(context.assetPath)};
        mesh.SetVertices(vertices);
        mesh.SetTriangles(indices,0);
        mesh.SetColors(colors);
        mesh.RecalculateNormals();
        context.AddObjectToAsset("Hull",mesh);
        context.SetMainObject(mesh);
    }
}
