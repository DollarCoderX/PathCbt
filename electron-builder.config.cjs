module.exports = {
  appId: "com.pathcbt.desktop",
  productName: "PathCBT",
  directories: {
    output: "dist-electron",
  },
  files: [
    "electron/**/*",
    "package.json",
    "node_modules/**/*",
  ],
  extraResources: [
    {
      from: ".output/public",
      to: "app",
    },
  ],
  win: {
    target: [
      {
        target: "nsis",
        arch: ["x64"],
      },
    ],
    artifactName: "PathCBT-Windows-Setup-${version}.exe",
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
  },
};
