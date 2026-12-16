#!/usr/bin/env node
// Valhaven sync: watches your Valheim character file and sends your skills to
// the Valhaven dashboard whenever the game saves. No dependencies.
//
//   valhaven-sync            first time: asks for your sync code, then runs
//   valhaven-sync run        watch and sync (this is what Windows starts)
//   valhaven-sync once       sync one time and exit
//   valhaven-sync parse <f>  print the skills inside a .fch file (for testing)
//   valhaven-sync remove     stop starting with Windows and forget the code
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";

const APPDATA = process.env.APPDATA || path.join(os.homedir(), ".config");
const CONFIG_DIR = path.join(APPDATA, "ValhavenSync");
const CONFIG = path.join(CONFIG_DIR, "config.json");
const STARTUP = path.join(
  APPDATA,
  "Microsoft",
  "Windows",
  "Start Menu",
  "Programs",
  "Startup",
  "ValhavenSync.vbs",
);
const POLL_MS = 20_000; // while the game is open
const IDLE_MS = 15_000; // while it is closed we only check if it started

// ---- .fch parsing ---------------------------------------------------------
// The character file ends with Skills.Save(): int version (2), int count, then
// per skill: int type, float level, float accumulator. We look for that block
// and keep the last one that makes sense, so we do not depend on the rest of
// the file format, which changes between game versions.
function parseSkills(buf) {
  let found = null;
  for (let p = 0; p + 8 <= buf.length; p++) {
    if (buf.readInt32LE(p) !== 2) continue;
    const n = buf.readInt32LE(p + 4);
    if (n < 3 || n > 40 || p + 8 + n * 12 > buf.length) continue;
    const skills = [];
    let ok = true;
    for (let k = 0; k < n; k++) {
      const o = p + 8 + k * 12;
      const type = buf.readInt32LE(o);
      const level = buf.readFloatLE(o + 4);
      const acc = buf.readFloatLE(o + 8);
      if (!(type >= 1 && type <= 110) || !(level >= 0 && level <= 100) || !(acc >= 0 && acc < 1e4)) {
        ok = false;
        break;
      }
      skills.push({ type, level: Math.round(level * 10) / 10 });
    }
    if (ok) found = skills;
  }
  return found;
}

// ---- the explored map ------------------------------------------------------
// For every world the character has seen, the file holds: the world id (8
// bytes), some spawn/home points (fixed size), then the map as a ZPackage:
// int version, int size, gzip bytes. Unzipped: int 2048, 2048*2048 bytes
// "explored" (0/1), the same again for "explored by others", then the pins.
// We find the gzip blocks and check the layout before the block, so we do not
// depend on the rest of the file format.
const MAP_PX = 2048 * 2048;

function readString(b, o) {
  let n = 0, shift = 0, byte;
  do {
    byte = b[o.p++];
    n |= (byte & 0x7f) << shift;
    shift += 7;
  } while (byte & 0x80 && shift < 35);
  const s = b.toString("utf8", o.p, o.p + n);
  o.p += n;
  return s;
}

function parseMaps(buf) {
  const worlds = [];
  for (let g = 72; g + 3 < buf.length; g++) {
    if (buf[g] !== 0x1f || buf[g + 1] !== 0x8b || buf[g + 2] !== 8 || buf[g + 3] !== 0) continue;
    const len = buf.readInt32LE(g - 4);
    if (len < 20 || g + len > buf.length || buf.readInt32LE(g - 8) !== 8) continue;
    let out;
    try {
      out = zlib.gunzipSync(buf.subarray(g, g + len), { maxOutputLength: 64 * 1024 * 1024 });
    } catch {
      continue;
    }
    if (out.length < 4 + 2 * MAP_PX + 4 || out.readInt32LE(0) !== 2048) continue;
    const pins = [];
    try {
      const o = { p: 4 + 2 * MAP_PX };
      const count = out.readInt32LE(o.p);
      o.p += 4;
      for (let i = 0; i < count && i < 2000; i++) {
        const n = readString(out, o);
        const x = out.readFloatLE(o.p), z = out.readFloatLE(o.p + 8);
        o.p += 12;
        const t = out.readInt32LE(o.p);
        o.p += 5; // type + "checked"
        o.p += 8; // who placed it
        readString(out, o);
        // shouts, pings, other players and random events are not worth keeping
        if (![7, 8, 10, 11, 12].includes(t)) pins.push({ n, x: Math.round(x), z: Math.round(z), t });
      }
    } catch {}
    worlds.push({ uid: buf.readBigInt64LE(g - 72).toString(), out, pins });
  }
  return worlds;
}

// One map for the world the site is about: everything any of this player's
// characters explored there, packed 1 bit per pixel and gzipped (a few KB).
function buildMap(files, uid) {
  const bits = Buffer.alloc(MAP_PX / 8);
  const seen = new Map();
  let any = false;
  for (const f of files) {
    for (const w of parseMaps(f)) {
      if (w.uid !== uid) continue;
      any = true;
      for (let i = 0; i < MAP_PX; i++) if (w.out[4 + i]) bits[i >> 3] |= 1 << (i & 7);
      for (const p of w.pins) seen.set(`${p.t}|${p.n}|${p.x}|${p.z}`, p);
    }
  }
  if (!any) return null;
  return { world: uid, explored: zlib.gzipSync(bits, { level: 9 }).toString("base64"), pins: [...seen.values()].slice(0, 800) };
}

// ---- finding the character -------------------------------------------------
function steamCloudDirs() {
  // With Steam Cloud on, the game keeps the live character in
  // <Steam>/userdata/<id>/892970/remote/characters (892970 = Valheim).
  const roots = new Set(["C:/Program Files (x86)/Steam", "C:/Program Files/Steam"]);
  try {
    const out = execFileSync("reg", ["query", "HKCU\\Software\\Valve\\Steam", "/v", "SteamPath"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const m = /SteamPath\s+REG_SZ\s+(.+)/.exec(out);
    if (m) roots.add(m[1].trim());
  } catch {}
  const dirs = [];
  for (const root of roots) {
    const ud = path.join(root, "userdata");
    let ids = [];
    try {
      ids = fs.readdirSync(ud);
    } catch {
      continue;
    }
    for (const id of ids) dirs.push(path.join(ud, id, "892970", "remote", "characters"));
  }
  return dirs;
}

function characterDirs() {
  const base = path.join(os.homedir(), "AppData", "LocalLow", "IronGate", "Valheim");
  return [
    ...steamCloudDirs(),
    path.join(base, "characters_local"),
    path.join(base, "characters"),
  ];
}

// Every character: plain "<name>.fch" files only (backups, ".old" and ".new"
// are ignored). If a name is in two folders, the newer file wins.
function allCharacters() {
  const byName = new Map();
  for (const dir of characterDirs()) {
    let names = [];
    try {
      names = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const f of names) {
      if (!/^[^_]+\.fch$/i.test(f)) continue;
      const full = path.join(dir, f);
      const mtime = fs.statSync(full).mtimeMs;
      const name = f.slice(0, -4);
      const old = byName.get(name);
      if (!old || mtime > old.mtime) byName.set(name, { file: full, name, mtime });
    }
  }
  return [...byName.values()];
}

// ---- talking to the site ---------------------------------------------------
const loadConfig = () => {
  try {
    return JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  } catch {
    return null;
  }
};

async function send(cfg, characters) {
  const res = await fetch(new URL("/api/skills", cfg.url), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cfg.token}` },
    body: JSON.stringify({ characters }),
  });
  if (res.status === 401) {
    // The code was revoked (Disconnect on the dashboard, or a new code was made).
    console.log("This code is no longer valid. Stopping.");
    uninstall(false);
    process.exit(0);
  }
  if (!res.ok) throw new Error(`site said ${res.status} ${await res.text()}`);
  return res.json().catch(() => ({}));
}

async function sendMap(cfg, map) {
  const res = await fetch(new URL("/api/map", cfg.url), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${cfg.token}` },
    body: JSON.stringify(map),
  });
  if (!res.ok) throw new Error(`map: site said ${res.status} ${await res.text()}`);
}

let lastSig = "";
async function syncOnce(cfg, force) {
  const found = allCharacters();
  if (found.length === 0) return console.log("No character file found yet. Start Valheim once.");
  // Only talk to the site when a character file changed.
  const sig = found.map((c) => `${c.name}:${c.mtime}`).sort().join("|");
  if (!force && sig === lastSig) return;
  // The game may be writing a file right now; wait for it to settle.
  await new Promise((r) => setTimeout(r, 1500));
  const characters = [];
  const files = [];
  for (const c of found) {
    const data = fs.readFileSync(c.file);
    files.push(data);
    const skills = parseSkills(data);
    if (skills) characters.push({ name: c.name, skills });
    else console.log(`Could not read skills from ${c.name}.fch`);
  }
  if (characters.length === 0) return;
  try {
    const reply = await send(cfg, characters);
    lastSig = sig;
    console.log(
      `${new Date().toLocaleTimeString()}  synced ${characters.map((c) => c.name).join(", ")}`,
    );
    // The site names the world it shows a map of; send our part of that map.
    if (reply?.world) {
      try {
        const map = buildMap(files, String(reply.world));
        if (map) {
          await sendMap(cfg, map);
          console.log(`  map sent (${map.pins.length} pins)`);
        }
      } catch (e) {
        console.log("Map not sent:", e.message);
      }
    }
  } catch (e) {
    console.log("Sync failed, will retry:", e.message);
  }
}

// ---- only while Valheim is open ---------------------------------------------
// The program waits quietly. It reads files and uses the network only while
// valheim.exe is running, plus one last sync right after the game closes.
function gameRunning() {
  try {
    const out = execFileSync("tasklist", ["/FI", "IMAGENAME eq valheim.exe", "/NH"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return /valheim\.exe/i.test(out);
  } catch {
    return false;
  }
}

function watchGame(cfg) {
  let was = false;
  const tick = async () => {
    const now = gameRunning();
    try {
      if (now) await syncOnce(cfg, !was); // game just opened: sync at once
      else if (was) await syncOnce(cfg, true); // game just closed: final sync
    } catch {}
    was = now;
    setTimeout(tick, now ? POLL_MS : IDLE_MS);
  };
  tick();
}

// ---- setup -----------------------------------------------------------------
// The dashboard shows a "sync code": base64 of "<site url>|<token>".
function decodeCode(code) {
  const [url, token] = Buffer.from(code.trim(), "base64").toString("utf8").split("|");
  if (!/^https?:\/\//.test(url ?? "") || !/^vhs_\d+_[0-9a-f]{32}$/.test(token ?? "")) {
    throw new Error("That sync code does not look right. Copy it again from the dashboard.");
  }
  return { url, token };
}

// Stops everything: no start with Windows, forgets the code, and (when asked)
// ends any copy of the program that is running in the background.
function uninstall(killOthers) {
  fs.rmSync(STARTUP, { force: true });
  fs.rmSync(CONFIG, { force: true });
  if (!killOthers) return;
  try {
    execFileSync(
      "taskkill",
      ["/F", "/IM", path.basename(process.execPath), "/FI", `PID ne ${process.pid}`],
      { stdio: "ignore" },
    );
  } catch {}
}

function installStartup() {
  const exe = process.execPath;
  // Packaged exe: run it directly. Plain node: run node + this script.
  const cmd = path.basename(exe).toLowerCase() !== "node.exe"
    ? `"${exe}" run`
    : `"${exe}" "${process.argv[1]}" run`;
  const vbs = `CreateObject("WScript.Shell").Run "${cmd.replaceAll('"', '""')}", 0, False\r\n`;
  fs.mkdirSync(path.dirname(STARTUP), { recursive: true });
  fs.writeFileSync(STARTUP, vbs);
  // Start it now, hidden, so nobody has to reboot.
  execFileSync("wscript.exe", [STARTUP], { stdio: "ignore" });
}

async function setup() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log("Valhaven sync. Open your dashboard, copy the Sync code and paste it here.");
  const cfg = decodeCode(await rl.question("Sync code: "));
  rl.close();
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG, JSON.stringify(cfg));
  await syncOnce(cfg, true);
  installStartup();
  console.log("\nDone. It starts with Windows but only works while Valheim is open.");
  console.log("You can close this window.");
}

// ---- main ------------------------------------------------------------------
async function main() {
  const cmd = process.argv[2];
  if (cmd === "parse") {
    console.log(JSON.stringify(parseSkills(fs.readFileSync(process.argv[3])), null, 1));
  } else if (cmd === "parse-map") {
    // For testing: which worlds are in a .fch, how much is explored, how many pins.
    for (const w of parseMaps(fs.readFileSync(process.argv[3]))) {
      let n = 0;
      for (let i = 0; i < MAP_PX; i++) if (w.out[4 + i]) n++;
      console.log(`world ${w.uid}: ${n} pixels explored, ${w.pins.length} pins`);
    }
  } else if (cmd === "remove" || cmd === "stop") {
    uninstall(true);
    console.log("Stopped and removed. Nothing runs in the background any more.");
  } else {
    const cfg = loadConfig();
    if (!cfg) {
      await setup();
    } else if (cmd === "once") {
      await syncOnce(cfg, true);
    } else if (cmd === "run") {
      // This is how Windows starts it, hidden, in the background.
      watchGame(cfg);
    } else {
      // Double-clicked while already set up: offer an easy way to stop it.
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      console.log("Valhaven sync is set up. It works only while Valheim is open.\n");
      console.log("  S     = Stop it completely (and do not start with Windows)");
      console.log("  Enter = just close this window, leave it as it is\n");
      const a = (await rl.question("Your choice: ")).trim().toLowerCase();
      rl.close();
      if (a === "s") {
        uninstall(true);
        console.log("\nStopped and removed. You can close this window.");
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
  }
}
main();
