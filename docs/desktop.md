# 桌面客户端构建

应用只打开内置的 `demo/index.html`。首次启动应出现「硅基游戏社」和工作室画面，断开网络后也能点击按钮、进入游戏。桌面存档由当前系统用户的应用数据目录保存，与浏览器版分开。

在 macOS 或 Windows 上使用 Node.js 24，运行 `npm ci` 和 `npm start`。本机运行 `npm run package:mac` 生成 DMG，Windows 上运行 `npm run package:win` 生成 x64 安装程序。产物在 `dist/` 下。

GitHub Actions 的 Desktop builds 在 main 更新后构建合入版本。也可以在 Actions 手动选择分支运行。打开对应提交的运行记录，在 Artifacts 下载匹配机器的文件，先解压外层 ZIP，再打开 DMG 或 EXE。PR 验证包和 main 产物使用不同的提交标识。

当前仅供内部试用。macOS 使用本地临时签名，未做 Developer ID 签名和公证，Windows 安装程序无发布者签名。系统可能提示发布者无法验证。构建不上传 GitHub Releases。
