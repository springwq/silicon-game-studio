# FRONTLINE · 前线指挥官

一局离线的 3D 战术射击。云端港上空，指挥装甲部队佯攻，再亲自接管飞隼绕后。炸毁电厂，让炮塔和总部护盾失效 32 秒。接管期间，其他部队仍然执行命令。

![飞隼和云端港](frontline/art/kestrel.png)

[安装 Frontline 客户端](docs/desktop.md) 后即可离线游玩。支持 macOS（Apple 芯片和 Intel）及 Windows x64，使用键盘鼠标，可切换中英文以及标准、精英难度。

本地开发使用 Node.js 24。在仓库根目录运行 `npm ci` 和 `npm start`。合并到 main 后，GitHub Actions 自动构建两个 DMG 和一个 Windows 安装程序。

[玩法、演示和复验](docs/demo.md) · [美术创作记录](docs/art-prompts.md) · [项目技能](.agents/skills/README.md)

历史题材的经营原型位于 demo/。本游戏的发行包不包含该原型。
