# Frontline for Unity

Open this directory in Unity 6000.3.31f1. The Skyport scene starts the runtime from the after-scene-load hook. Art is shared with the repository's `frontline/art` directory and copied into StreamingAssets at build time. The player does not need the repository or a server.

From the repository root, run `bash Unity/build.sh mac` and then `bash Unity/verify-mac.sh`. The smoke run denies outbound IP connections to the player, saves the rendered menu and checks the player log and exit status. Use `bash Unity/build.sh win` with Windows Build Support (Mono) installed.

Skyport Sans is a static weight 600 subset of [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc), renamed for this project. It covers GB2312, Latin and selected UI symbols. See [SIL Open Font License](Assets/OFL.txt), included with the player.

### Command mode

Deploy with Enter. Drag to select troops, right-click to send them to a location or target, scroll to zoom and pan with WASD. Use G to attack the red HQ with every available unit. Press F and click to call an airstrike. Esc pauses and Enter restarts after a result. The enemy reactor disables its towers and headquarters protection for 32 seconds when destroyed.

After a Mac build, run `bash Unity/verify-mac.sh command`. This starts the standalone player with outbound IP connections denied. The route uses the game's recruitment, screen-space selection, right-click, assault and strike handlers. It must select nine units, cut power, defeat the red HQ and reset the battlefield. Look for `route.jsonl`, six frames and the player log in the printed directory. This route does not exercise operating-system input or window focus.
