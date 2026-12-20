# 《谁在装 NPC？》验收记录

正式候选以本 PR 的 head SHA 为准。对照 [Issue #1](https://github.com/springwq/silicon-game-studio/issues/1) 和 [设计交接](https://github.com/springwq/silicon-game-studio/blob/8cff5b44a3c74ab9c61332315ad10d657e3056e5/docs/delivery.md)。设计分支未合并。本记录中的本地裁判与手填测试结果不是 Astra 实测。

| 验收项 | 证据 |
| --- | --- |
| 清洁静态构建与键鼠 | 云端 Chrome 加载独立目录中的单文件 HTML；方向键、空格和点击输入；18 秒回合、两枚章和明确的离圈提示。 |
| 本地胜负 | 28.7 秒完成开局至揭晓的加速盲看局：真人 06，观众 01，本地 04，2/2 后离圈，成功。另一局集齐撤离但本地猜中，判被识破。2/2 未离圈、1/2 与 0/2 均失败。 |
| 观众盲看和锁票 | 盲看时私有任务与结果隐藏；18.00 秒播放结束后才开放六个投票选项，未选编号不能锁票。确定性回归还逐步检查先锁两方猜测、后亮真值。 |
| 回放、轮次绑定 | 在 Chrome 中两次从同一证据跳到 05.27 秒，轨迹切换成功；有效注入显示「外部导入 · 来源未验证」。错局被拒且不改判，重开更换玩家和盲片 ID。 |
| 盲片与音轨 | 浏览器下载约 18 秒的 640×400 合成盲片。抽查开场、摊前、两声钟及结束画面；没有任务、私有 UI、光圈、输入提示。测试确认第 5/11 秒音频能量上升，其余窗口静音。证据附件含浏览器原始媒体的 H.264/AAC 兼容副本。 |
| 窄屏 | Chromium 内 390px 窄屏无水平溢出，完整进行了投票揭晓；另复验 1/2 和 0/2。不是实际手机，也不是 Safari。 |
| API 适配器 | 本地运行 `node --test night-market/verify-blind.cjs`，10 项替身/校验测试。验证载荷、服务端密钥、不自动重试、缺失权限、429、超时、断网、错误 JSON、越界证据及无抽帧。对实际盲片运行只读 `--check`，未向外上传或请求模型。 |

## 自主复验

1. 从 PR 的准确 SHA 将代码取到另一个目录。运行 `node night-market/build.mjs --single ./night-market-build` 并打开 `night-market-build/index.html`。支持原始源码 `night-market/index.html` 启动。
2. `node night-market/verify-rules.cjs` 为无依赖、带固定种子的规则回归，不代替浏览器测试。#4242 的胜局与输入时间序列会打印到日志。浏览器在本地文件或 loopback 可用 `?seed=4242` 重演；线上地址忽略测试参数。
3. `node --test night-market/verify-blind.cjs` 用请求替身；如要重新捕获浏览器媒体，使用 `node night-market/verify.cjs` 或 `node --test night-market/verify-blind-browser.cjs`（需要 Playwright + Chromium，媒体复验额外需要 FFmpeg）。
4. 开局后除游戏画面和合成钟声外不应有外送内容。模型请求失败时没有有效判读；已存在的本地练习判读保持原标签，不冒充真实 API。

## 未验证

- 未发现已授权的真实 Astra 凭据或消费授权，没有发起任何真实 API 请求。没有真实命中率、耗时或成本证据，也未跑 24 局与 5 人复玩实验。
- 窄屏 Chromium 已验证；物理触屏、Safari、正式场地网络及多人现场节奏仍待独立验收。
