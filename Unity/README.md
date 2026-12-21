# Skyport Crossfire for Unity

Open this directory in Unity 6000.3.31f1. The Skyport scene starts the runtime from the after-scene-load hook. Art is shared with the repository's `frontline/art` directory and copied into StreamingAssets at build time. The player does not need the repository or a server.

From the repository root, run `bash Unity/build.sh mac` and then `bash Unity/verify-mac.sh`. The smoke run denies outbound IP connections to the player, saves the rendered menu and checks the player log and exit status. Use `bash Unity/build.sh win` with Windows Build Support (Mono) installed.

Skyport Sans is a static weight 600 subset of [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc), renamed for this project. It covers GB2312, Latin and selected UI symbols. See [SIL Open Font License](Assets/OFL.txt), included with the player.

### Tide Control

Press 8, then 1, 2 or 3. Hold the ring with two AI allies against three opponents. E transfers control, Q uses your pilot's skill and F spends a full team charge. Egret heals with right click. Run `FRONTLINE_MIX=1 bash Unity/verify-mac.sh control` to capture a win, an idle loss and a comeback. Record a full match with `bash Unity/record-mac.sh /absolute/new/directory control`.

### Rescue campaign

Enter resumes the first unfinished stop. Keys 1–6 select campaign missions. Key 7 launches Cash Out. On victory Enter advances. On defeat it retries. In Beacon Bay (1), light the gold signals in order. On Arc Bridge (3), use A/D to enter the marked area, then dash out before lightning strikes. Complete three discharges. These two encounters have no mission timer.

### Twin Docks (2)

The Warden has two wing locks. Move left with A or right with D, then shoot the glowing lock on your side. Press E to rewind. Your previous run will repeat in real time. Move to the opposite side and fire within 1.6 seconds of your previous hit. A short cut shows both shots, then you have six seconds to break the exposed core. Each attempt lasts up to 18 seconds. You have three attempts. There is no bombardment at the docks. Right-click to aim, R to reload, Esc to pause.

After a Mac build, run `bash Unity/verify-mac.sh crossfire`. The standalone player runs with outbound IP connections denied. It records movement and fire, replays the first run against the second, checks victory, reset and pause, rejects solo and late contacts, then checks defeat. The printed directory contains `route.jsonl`, rendered frames and the player log. Scripted controls are separate from OS keyboard, mouse, focus and audio checks. See the [demo](Crossfire.md).

### Storm trial

Press 4 for Storm Gate. The Warden flies a repeatable path. Shooting both locks triggers a counterattack at your location. Move three metres clear or dash with WASD and Shift, even during the cut. If hit, dodge the next counter. Once a strike misses, track the exposed core and land 16 shots in six seconds. Choose Replay to repeat the challenge. The offline replay also verifies damage during the counter, immunity before the dodge, movement during the exposed phase, a dash queued during the cut and a clean restart.

### Input and audio checks

L switches languages in the menu. M returns to the menu from pause or a result. The arrow keys aim and Space fires if a mouse is unavailable. The `crossfire` run exports individual mono PCM cues from the player's AudioClips, plus `shots.jsonl` with per-shot damage. This does not measure the output device.

For an unscripted session, set `FRONTLINE_QA` to a new directory and launch the built player with `-qa-input`. Focus and ordinary controls remain active. This writes only game frames, battle events and aim/shot statistics to the local evidence directory. Without the flag normal play does not capture these files.

### Wake Vector

The score loops every 16 bars at 128 BPM. The same local stereo layers run in sync throughout each session. B toggles music independently of effects. Rewind drops the drums and the exposed phase adds a fast arpeggio. In Storm Trial, dash out from inside the target zone during the final gold 0.45 seconds and stay out. A successful reflection deals four damage and refills the magazine. Early dodges are still safe.

Use `FRONTLINE_MIX=1 bash Unity/verify-mac.sh crossfire` to also capture Unity's own listener mix before device playback. The probe silences its output and never reads a microphone. Compare `mix.wav` with the three stereo stems and twelve mono cues. The regular game never attaches this probe.

Use the pause screen's minus and plus controls to set mouse speed from 50% to 200%. The end card sums combat time across all loops, excluding freezes and pauses. Core hits count the player's hits and shots while the core was exposed, excluding reflections and echoes. Outlined gold and blue hit marks distinguish player and echo damage. When recording a mix, match `mix.csv` sample positions against `mix.wav` using the WAV sample rate. The three synchronized score layers run at 48 kHz.

### Skyfall

Press 5 for Skyfall. Spend a charge on Q to slow time or F to guard against ordinary strikes. Shots during a blue echo window deal double damage. Clear three airborne jammers each loop. Each kill restores ammunition. Follow the side markers after the third jammer, hit one wing five times and press E. Record the opposite wing in sync with the echo, then use E again. Fight from the centre on the last loop. Hit the central seal while both echoes are linked. Dash clear, shoot the two escorts and finish the exposed Warden within twelve seconds. E can retake a missed recording before the counter starts.

See `Assets/Harbor-Credits.txt` for the CC0 meshes and sound clips, original files and digests. The custom editor importer packs triangle surfaces into vertex-colored Unity meshes at build time. No asset download is required at runtime.

### Directional sound

In 0.8.1 the aircraft and shield use independent sound sources fixed at impact. Each replay fires from its recorded muzzle. Music, the local rifle and player feedback stay centred. B only changes music. Pause freezes world sounds, and rewinding stops old tails before the next pass.

Run `bash Unity/verify-mac.sh spatial` after a Mac build. The offline player sends the same explosion to the left and right at 15 metres, then to the right at 60 metres, and plays a shot from a recorded left-side run. The test also checks pause, resume and a retake with new cues suppressed to expose leaks. Python 3 reads the captured stereo mix and writes `levels.csv`. The comparisons measure listener PCM before the physical output device.

### Pulse cells

Skyfall 0.8.2 adds an optional blue cell after each of the first two early jammer kills. Shoot it twice before the next wave to halve the incoming jammer's health, refresh dash and refill the magazine. Echoes cannot activate it. The three lane indicators show your current lane in cyan and underline your destination in gold. On later loops, use the sync countdown to get into position before the last jammer falls.

### Mouse and trackpad

Move the mouse to turn in the default mode. Press T from the menu or while paused to switch to drag aim. Hold the left button and drag to turn and shoot. Release it to reposition between turns. Space fires independently. Both modes use the same sensitivity, zoom and aim controls. The setting persists in normal play.

The Mac build script uses Xcode command line tools to compile a universal plug-in from `Native/SkyportAim.m`. It reads only left-button drags inside the active game window while drag aim is enabled. The plug-in ignores other windows and never injects input. Windows uses Unity drag events. The optional `-qa-input` log includes pointer position, mouse axes, aim angles and cursor lock state for local diagnostics.

### Freight (6)

Tern 07 is clear, but one technician is stranded. Choose 1 Cinder, 2 Pylon or 3 Egret before each 18-second loop. Q fires a precise heavy round, projects a shield or heals and accelerates, respectively. Each pilot gets one use per loop. Hold beside the gold marker for 1.25 seconds, then hold either green exit for 1.85 seconds. Shoot from the west ramp, rewind with E and take the east lane while your echo draws the hunters away. Echoes repeat skills and fire but cannot carry the tech. The fastest total across loops is saved by rescue site, separately for solo and relay attempts. Winning rotates the next rescue site.

Run `bash Unity/verify-mac.sh yard` for just this arena, or `bash Unity/verify-mac.sh crossfire` for the campaign. Use `bash Unity/record-mac.sh /absolute/new/folder signal` to capture an offline two-pilot run.

### Cash Out (7)

Choose a pilot and clear three hunters. Hold either green exit for 1.35 s to bank your score, or press E to close both exits, recover one health, reload and refresh dash and Q. Each new wave doubles future payouts, up to ×4. You have one life and 45 seconds for the entire run. Death or timeout forfeits all points.

Press F on a gold warning to return one laser and refresh Q. Break an ace shield with that counter, Cinder’s heavy shot, or an unobstructed approach within 9 m. Aces deal double damage. Chain kills within four seconds and finish from the side for bonus points.

Use `bash Unity/verify-mac.sh bounty` for the standalone routes and `bash Unity/record-mac.sh /absolute/new/folder bounty` for a three-wave recording. The challenge has its own high score. It never advances the rescue campaign.
