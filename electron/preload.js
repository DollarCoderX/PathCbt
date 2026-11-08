const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("pathcbt", {
  platform: process.platform,
  version: process.versions.electron,
});
