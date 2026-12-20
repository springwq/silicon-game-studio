# Midnight Echo 离线客户端

从对应平台的构建附件取出 DMG 或 EXE。Mac 打开 DMG 后将 Midnight Echo 拖到应用程序目录，Windows 运行安装程序。应用内置全部图形、关卡、提示和游戏代码。游戏运行时无需联网、账号、Node 或 API 密钥。关卡星星保存在本机。Mac 使用临时签名，未公证。Windows 安装程序未配置发布证书。

## 开发和打包

先用 Node 24 执行 `npm ci`。首次构建会下载 Electron 及打包依赖。所有启动与打包脚本先生成 `desktop/game/index.html`，不会打进旧版经营原型。

| 平台 | 命令 | 输出 |
| --- | --- | --- |
| 本地开发 | `npm start` | Electron 窗口 |
| Apple Silicon | `npm run package:mac -- --arm64` | `dist/*-arm64.dmg` |
| Intel Mac | `npm run package:mac -- --x64` | `dist/*-x64.dmg` |
| Windows x64 | `npm run package:win` | `dist/*.exe` |

GitHub Actions 的 Desktop builds 工作流在三个原生 runner 上并行执行。游戏与打包相关的 PR 更新、合并到 main、手动 dispatch 均可触发。各平台执行 `npm run smoke`，对打包后的可执行文件使用临时配置，断网重载并实测第一关、语言切换、重试及派对入口。通过后分别上传安装包，保留 14 天。冒烟测试覆盖打包后的程序，未运行 Windows 安装向导。

手动测试从 DMG 拷贝的 Mac 版可设置 `GAME_BINARY` 指向应用包内的 `Contents/MacOS/Midnight Echo`。可选 `SMOKE_SCREENSHOT` 为首关结算截图指定绝对路径。测试在退出后删除临时配置。
