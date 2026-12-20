# 午夜回响 · Midnight Echo

在吉隆坡的午夜，自己的上一条路线会变成下一轮的队友。每轮 9 秒，最多三轮。点击地面自动寻路，或用方向键、WASD 走格。第一轮在 A 上按空格或点「留下回声」，下一轮从同一起点出发。留下的猫会按原来的节奏移动，停在终点替你踩机关。粉色 B 同理。点金色门离开。每一关额外有一颗星，先考虑该由哪一轮去取。

回声重播已经走过的坐标。点击寻路同时考虑位置和剩余时间，会在门前等机关亮起。每次开始计时前都可以想好路线。Z 在移动时重试本轮，在还没动时撤销上一次录制。R 重开整关。语言按钮在中英文之间切换，旧版「夜市派对」保留中文。

## 开发记录

0.2.0 的像素字标、吉隆坡街景、机关、回声动效和操作面板由 Claude Desktop 中的 Opus 5.5 在独立副本中设计实现。Codex 整合并复验主玩法和夜市派对。

Dot 在 a2808ab 提交四张地图、含星解法与独立关卡验证。Codex 实现录制、重放、限时寻路、像素机关、音效、触控和双语界面。本机 Codex CLI 0.172.0 在已有登录下用 gpt-6.3-astra 运行两次独立开发请求。CLI 报告的 provider 为 custom。一次给出按场景切换的双语教学、450 毫秒倒放和预输入建议，一次生成吉隆坡天际线函数 paintKL，实现在 night-market/sky.js。该记录表明客户端选择的模型，无法独立核实服务端路由。旧版 Dot 账号的失败记录仍然有效。发布游戏不需要模型、账号或网络。

## 复验

在仓库根目录运行下列命令。浏览器流程使用 Playwright，CHROMIUM_BIN 可指定本机 Chrome。旧模式完整复验约 80 秒。

```sh
node night-market/build.mjs --single output/play
node night-market/verify-echo-levels.cjs
node night-market/verify-loop.cjs output/play/index.html
node night-market/verify-tour.cjs
APP_URL="file://$PWD/output/play/index.html" EVIDENCE_DIR="$PWD/output/party" node night-market/verify.cjs
```

触控流程用 390 × 844 视口和 Playwright 虚拟时间控制复现操作，不代表真人竞速成绩。
