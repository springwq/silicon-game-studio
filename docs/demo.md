# 《谁在装 NPC？》演示与复验

[跟踪 Issue #1](https://github.com/springwq/silicon-game-studio/issues/1)。这是新的正式夜市入口；[旧经营模拟说明](legacy-studio-demo.md)和源码保留。

## 一分钟演示

1. 双击 `night-market/index.html`，或打开私密试玩入口。开场灯笼亮起；六只编号猫中，游戏只向玩家显示自己的角色和两个目标。
2. 点击摊位圈，或用方向键 / WASD 移动；空格或「停住」停止。两个指定摊位各停满一秒，第二章后离开最后一个圈，回到街面。第 5、11 秒会响钟，观察路人并跟着停。
3. 18 秒到，屏幕切到无标记的盲片。让观众看完盲片，再选一个编号并锁票。此时才揭晓真人、观众猜测和判读结果。集齐、离圈，且没有被判中才能获胜。
4. 点证据跳到对应秒数、半速回放和看轨迹。一键换只猫再来。

## 启动与构建

- 零安装：从离线 ZIP 解压，打开其中的 `index.html`（推荐桌面版 Chrome / Edge）。或在源码目录双击 `night-market/index.html`。
- 单文件构建：`node night-market/build.mjs --single /path/to/output`，随后双击输出的 `index.html`。浏览器游戏不请求模型、不需要账号或密钥。
- 用隔离的 HTTP 服务复验：`python3 -m http.server --bind 127.0.0.1 8000`，打开 `http://127.0.0.1:8000/night-market/`。
- 模型适配器与故障测试（均不发真实请求）：`node --test night-market/verify-blind.cjs`。
- 可选自动化复验：在临时 checkout 安装 Playwright 和 Chromium 后，运行 `node night-market/verify.cjs`。可指定 `APP_URL`、`CHROMIUM_BIN`、`PLAYWRIGHT_PACKAGE` 和 `EVIDENCE_DIR`；否则使用文件入口和默认 Chromium。

## 判读与盲片

- **本地规则**只是一种练习裁判，不是 Astra；根据公开可见的动作判断，不读取玩家身份或任务。默认不联网。
- **外部导入**经当前盲片编号校验并标示来源未验证。文件名不编码玩家编号。可以导出约 18 秒的盲片、复制提示并导入判读；坏格式或跨局编号不会覆盖结果。
- **真实 API 路径**是可选的本地服务端 CLI，不向网页放密钥。仅在已有授权、配置服务端 `OPENAI_API_KEY`、确认只发送游戏合成盲片时才用。先用 `node night-market/astra-review.cjs <盲片.mp4> --check` 验证媒体，不会上送。真实请求须显式使用 `--send-synthetic-only --clip-id <本局编号>`；若导出 WebM，先转成同规格 MP4。调用使用 Responses API 的 `gpt-6.3-astra` + `video_read`；失败不改判、不自动重试。浏览器界面不把人工粘贴当成真实 API。
- 盲片专用画布只渲染公开的夜市与统一样式的猫编号。声音由合成钟声生成，不捕获屏幕、鼠标、麦克风、任务、身份、轨迹或私人 UI。轨迹只在揭晓后的复盘中画出。

## 验收对照

- 正例：两个任务各停满一秒，第二章后离圈，看完盲放，再锁票揭晓。
- 反例：已集齐但仍站在最后的圈内不能赢；缺章不能赢；旧盲片编号拒收并保持本局原判。
- 模型接入在模拟响应中覆盖限流、响应损坏、无可核对的抽帧，以及无授权不请求；不将模拟响应或外部导入称为真实模型验收。
