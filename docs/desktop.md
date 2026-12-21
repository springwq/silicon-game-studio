> 早期 Electron 原型安装归档。当前 [Unity 版本](../README.md) 直接打开本地客户端。

# 安装前线指挥官

| 设备 | 构建目标 | 安装 |
| --- | --- | --- |
| Mac，Apple 芯片 | macOS-arm64 | 打开以 `mac-arm64.dmg` 结尾的文件，把 Frontline 拖入“应用程序” |
| Mac，Intel 处理器 | macOS-x64 | 打开以 `mac-x64.dmg` 结尾的文件，把 Frontline 拖入“应用程序” |
| Windows x64 | Windows-x64 | 运行以 `win-x64.exe` 结尾的安装程序，按向导完成安装 |

从“应用程序”或开始菜单启动 Frontline。游戏直接进入云端港主菜单，可断网游玩。参见[首次战斗与操作](demo.md)。

演示版的 macOS 应用使用临时签名，未经 Developer ID 签名或 Apple 公证。Windows 安装程序没有发布者签名。系统可能提示无法验证开发者。

## 本地开发与打包

使用 Node.js 24，在仓库根目录运行 `npm ci` 和 `npm start`。启动和打包都会生成 Electron 内置的游戏资源。只分发桌面客户端。

- 在 Mac 上运行 `npm run package:mac -- --arm64` 或 `npm run package:mac -- --x64`。
- 在 Windows 上运行 `npm run package:win`。
- 构建产物位于 `dist/`。在与机器架构相符的打包环境执行 `npm run smoke`，检查离线启动、接管、暂停、继续和返回指挥。

## 获取自动构建

每次 main 更新后，GitHub Actions 的 Desktop builds 会同时构建三个目标。选择对应 main 提交的成功运行，在 Artifacts 中下载匹配设备的文件，解压后按上表安装。交付时三个安装包取自同一次成功运行。PR 构建用于验证，可能跳过签名。工作流不会创建 GitHub Release。
