import { app, BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";

const web = fileURLToPath(new URL("../../web/dist/index.html", import.meta.url));

await app.whenReady();
const win = new BrowserWindow({ width: 1000, height: 700, autoHideMenuBar: true });
const url = process.env.ELECTRON_START_URL;
await (url ? win.loadURL(url) : win.loadFile(web));
app.on("window-all-closed", () => app.quit());
