const { spawn } = require("node:child_process");
const path = require("node:path");

const backend = path.resolve(__dirname, "../backend");
const frontend = path.resolve(__dirname, "../frontend");
const children = [];
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;

  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM");
    }
  }
}

function start(name, directory, entry, env = process.env) {
  const child = spawn(process.execPath, [entry], {
    cwd: directory,
    env,
    stdio: "inherit",
  });
  children.push(child);

  child.once("error", (error) => {
    console.error(`Could not start the ${name}: ${error.message}`);
    stop(1);
  });
  child.once("exit", (code, signal) => {
    if (stopping) return;
    console.error(`The ${name} stopped (${signal || `exit code ${code}`}).`);
    stop(code || 1);
  });
}

function run() {
  let frontendEntry;
  try {
    require.resolve("mongoose", { paths: [backend] });
    frontendEntry = require.resolve("react-scripts/scripts/start.js", { paths: [frontend] });
  } catch {
    console.error("Run npm install from the project root before starting the app.");
    process.exitCode = 1;
    return;
  }

  const frontendEnv = { ...process.env };
  // Shell HOST and PORT configure the API. React reads its own .env files.
  delete frontendEnv.HOST;
  delete frontendEnv.PORT;

  process.on("SIGINT", () => stop(130));
  process.on("SIGTERM", () => stop(143));

  start("API", backend, "index.js");
  // Run the dev server directly so it receives shutdown signals.
  start("frontend", frontend, frontendEntry, frontendEnv);
}

run();
