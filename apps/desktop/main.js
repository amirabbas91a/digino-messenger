const { app, BrowserWindow, Menu, Tray, shell, session, dialog } = require("electron");
const fs = require("fs");
const path = require("path");

const DEFAULT_URL = "https://digino-messenger.vercel.app";
let mainWindow = null;
let tray = null;

function getUserConfigPath() {
  return path.join(app.getPath("userData"), "digino-server.json");
}

function loadServerUrl() {
  try {
    const userFile = getUserConfigPath();
    if (fs.existsSync(userFile)) {
      const parsed = JSON.parse(fs.readFileSync(userFile, "utf8"));
      if (parsed.serverUrl) return parsed.serverUrl;
    }
  } catch {}
  try {
    const bundled = JSON.parse(
      fs.readFileSync(path.join(__dirname, "server-config.json"), "utf8")
    );
    if (bundled.serverUrl) return bundled.serverUrl;
  } catch {}
  return DEFAULT_URL;
}

function createWindow() {
  const serverUrl = loadServerUrl();
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 620,
    title: "Digino",
    backgroundColor: "#07070D",
    icon: path.join(__dirname, "build", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Grant microphone & media permissions for voice notes
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => {
    const allowed = ["media", "audioCapture", "notifications", "clipboard-read"];
    cb(allowed.includes(permission));
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.loadURL(serverUrl);

  mainWindow.on("close", (e) => {
    if (!app.isQuitting && tray) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

function setupTray() {
  try {
    tray = new Tray(path.join(__dirname, "build", "tray.png"));
    tray.setToolTip("Digino Messenger");
    const menu = Menu.buildFromTemplate([
      {
        label: "Open Digino",
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        },
      },
      {
        label: "Reload",
        click: () => mainWindow?.reload(),
      },
      {
        label: "Server Info",
        click: () => {
          dialog.showMessageBox(mainWindow, {
            type: "info",
            title: "Digino Server",
            message: `Connected Server:\n${loadServerUrl()}`,
            detail: `To connect a custom server, edit:\n${getUserConfigPath()}`,
          });
        },
      },
      { type: "separator" },
      {
        label: "Quit Digino",
        click: () => {
          app.isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(menu);
    tray.on("click", () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
  } catch {}
}

const singleLock = app.requestSingleInstanceLock();
if (!singleLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    setupTray();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else mainWindow?.show();
  });
}
