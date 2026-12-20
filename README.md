# FRONTLINE · 前线指挥官

一局离线的 3D 战术射击。云端港上空，指挥装甲部队佯攻，再亲自接管飞隼绕后。炸毁电厂，让炮塔和总部护盾失效 32 秒。接管期间，其他部队仍然执行命令。

![飞隼和云端港](frontline/art/kestrel.png)

- 双击打包好的 index.html，或启动对应平台的 Frontline 客户端。支持键盘鼠标、中英文、标准和精英难度。
- 本地开发需要 Node.js 24，运行 `npm ci` 与 `npm start`。生成离线单文件用 `npm run prepare:game`。
- macOS 执行 `npm run package:mac`，Windows 执行 `npm run package:win`。合并到 main 后通过 GitHub Actions 同时构建 macOS arm64、x64 和 Windows x64。演示版未做开发者发行签名和 Apple 公证。

[玩法、演示和复验](docs/demo.md) · [美术创作记录](docs/art-prompts.md) · [项目技能](.agents/skills/README.md)

历史题材的经营原型位于 demo/。本游戏的发行包不包含该原型。
