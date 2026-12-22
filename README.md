# 云端港 · 交叉火力 / Skyport Crossfire

风暴封港。载着 216 人的燕鸥号等着起飞。解除封锁需要三个岗位同时开火，甲板上却只剩你。

支持桌面离线版和浏览器版的单人 Unity 第一人称射击。重返同一段 18 秒，把前两轮的自己留在左右两翼，第三轮由你在中路完成合击。

**[最后一班船 · 世界观与玩法](docs/design.md)**　·　[操作指南](Unity/Crossfire.md)　·　[演示与验收](docs/demo.md)

![飞隼和云端港](frontline/art/kestrel.png)

## 浏览器版

安装匹配的 Unity Web Build Support，执行 `bash Unity/build.sh web`。用 `python3 -m http.server 8078 --directory output/unity/web` 启动后打开 [本地游戏](http://127.0.0.1:8078/)。点击「潮汐争夺」直接选人，按 1 从灯塔湾练习射击。[浏览器验收与部署](docs/demo.md#浏览器版--云端港)

## 8 潮汐争夺 · 离线 3 对 3

按 **8 → 2** 从桥塔开始。冲到中央开盾，按 E 接管白鹭，用右键给桥塔回血。再按 E 切到流火，穿透敌方护盾。两名队友始终在场，各自保留位置、生命、弹药和冷却。双方同在圈内时暂停计分，先到 100% 的队伍获胜。

## 六站救援

1. **灯塔湾**　用三枪点亮航标，不限时。
2. **双翼船坞**　录下左翼火力，回到右侧与自己合击。
3. **引雷桥**　用自己吸引落雷，冲出危险区，为三根导体放电。
4. **风暴环门**　跟踪移动守卫，冲刺反射。
5. **离港甲板**　完成三路同步，护送燕鸥号离港。
6. **浮空货场**　选三种装备中的一种，救出留在货场的维修员。可以上西侧高台清场，也可以回溯换人，让上轮的自己掩护撤离。

## 7 赏金撤离

45 秒，一条命。击落三架后去绿区结算，或按 E 接第二波，把接下来的赏金翻倍。用 F 反击激光、破盾并重置 Q。第三波的击落奖励四倍，超时或阵亡整局归零。[试玩评审与路线](docs/review.md)

## 在本地玩

macOS 打开 `Frontline.app`，Windows x64 打开完整目录中的 `Frontline.exe`。按 L 切换语言，回车继续第一项未完成任务，按 1–6 自选地点。WASD 移动，鼠标瞄准，左键射击，E 回溯，左 Shift 冲刺。决战中 Q 时间减速、F 格挡，共用一格能量。

## 构建

在安装了 [项目对应版本](Unity/ProjectSettings/ProjectVersion.txt) Unity 及目标平台支持的 Mac 上，从仓库根目录运行以下命令。

```sh
bash Unity/build.sh mac
FRONTLINE_MIX=1 bash Unity/verify-mac.sh control
FRONTLINE_MIX=1 bash Unity/verify-mac.sh crossfire
bash Unity/build.sh win
```

本地输出在 `output/unity/`。Windows 构建需要单独在 Windows 机器上试玩。现有 Electron 打包流程适用于[早期原型](docs/legacy-frontline.md)。[美术创作记录](docs/art-prompts.md) · [项目技能](.agents/skills/README.md)
