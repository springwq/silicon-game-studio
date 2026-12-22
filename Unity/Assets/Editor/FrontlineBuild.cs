using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class FrontlineBuild
{
    const string Scene = "Assets/Scenes/Skyport.unity";

    [MenuItem("Frontline/Build active target")]
    public static void Build()
    {
        BuildTarget target = EditorUserBuildSettings.activeBuildTarget;
        bool mac = target == BuildTarget.StandaloneOSX;
        bool web = target == BuildTarget.WebGL;
        if (!web && !mac && target != BuildTarget.StandaloneWindows64)
            throw new InvalidOperationException("Select a Mac, Windows x64 or Web build target.");
        string root = Directory.GetParent(Application.dataPath).Parent.FullName;
        string path = Path.Combine(root, "output/unity", web ? "web" : mac ? "mac/Frontline.app" : "win/Frontline.exe");

        if (!File.Exists(Scene))
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            if (!EditorSceneManager.SaveScene(scene, Scene)) throw new IOException(Scene);
        }

        if (web)
        {
            PlayerSettings.SplashScreen.show = false;
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = true;
            PlayerSettings.WebGL.dataCaching = false;
            PlayerSettings.WebGL.initialMemorySize = 128;
            PlayerSettings.WebGL.template = "APPLICATION:Minimal";
            PlayerSettings.SetIl2CppCompilerConfiguration(NamedBuildTarget.WebGL, Il2CppCompilerConfiguration.Release);
        }

        PlayerSettings.companyName = "Skyport";
        PlayerSettings.productName = "Frontline";
        PlayerSettings.bundleVersion = "0.9.3";
        PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Standalone, "com.springwq.frontline.unity");
        PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone, ScriptingImplementation.Mono2x);
        PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
        PlayerSettings.defaultScreenWidth = 1360;
        PlayerSettings.defaultScreenHeight = 860;
        PlayerSettings.resizableWindow = true;
        PlayerSettings.runInBackground = false;
        if (mac) UnityEditor.OSXStandalone.UserBuildSettings.architecture =
            OSArchitecture.x64ARM64;

        var options = new BuildPlayerOptions { scenes = new[]{ Scene }, locationPathName = path, target = target };
        var result = BuildPipeline.BuildPlayer(options).summary;
        if (result.result != BuildResult.Succeeded)
            throw new BuildFailedException($"Build {result.result}, {result.totalErrors} errors");
        Debug.Log($"FRONTLINE BUILD {target} {result.totalSize} bytes {path}");
    }
}

// Bundle the source illustrations without duplicating them in source control.
public sealed class FrontlineArt : BuildPlayerProcessor
{
    public override void PrepareForBuild(BuildPlayerContext context)
    {
        string root = Directory.GetParent(Application.dataPath).Parent.FullName;
        if (EditorUserBuildSettings.activeBuildTarget != BuildTarget.WebGL)
            context.AddAdditionalPathToStreamingAssets(Path.Combine(root, "frontline/art"), "Skyport");
        context.AddAdditionalPathToStreamingAssets(Path.Combine(Application.dataPath, "OFL.txt"), "Skyport/OFL.txt");
        context.AddAdditionalPathToStreamingAssets(Path.Combine(Application.dataPath, "Harbor-Credits.txt"), "Skyport/Harbor-Credits.txt");
    }
}
