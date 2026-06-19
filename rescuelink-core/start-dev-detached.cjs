/* eslint-disable @typescript-eslint/no-require-imports */
const { spawn } = require("child_process");
const path = require("path");

const root = __dirname;
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

const child = spawn(process.execPath, [nextBin, "dev"], {
  cwd: root,
  detached: true,
  stdio: "ignore",
  windowsHide: true,
});

child.unref();
console.log(child.pid);
