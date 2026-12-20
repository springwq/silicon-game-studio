const { app, BrowserWindow, session } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const gameFile = path.join(__dirname, "game", "index.html");
const gameURL = pathToFileURL(gameFile).href;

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
  // loadFile serializes brackets differently from the exact URL used below.
  window.loadURL(gameURL);
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (contents, permission, respond, details) => {
      respond(
        permission === "pointerLock" &&
        details.isMainFrame &&
        details.requestingUrl === gameURL &&
        contents.getURL() === gameURL
      );
    },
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
