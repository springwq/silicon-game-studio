const { app, BrowserWindow, session } = require("electron");
const path = require("node:path");

function openGame() {
  const window = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 660,
    title: "FRONTLINE · 前线指挥官",
    backgroundColor: "#14181e",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.loadFile(path.join(__dirname, "game", "index.html"));
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (_contents, _permission, respond) => respond(false),
  );
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ["http://*/*", "https://*/*"] },
    (_details, reply) => reply({ cancel: true }),
  );
  openGame();
  app.on("activate", () => {
    if (!BrowserWindow.getAllWindows().length) openGame();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
