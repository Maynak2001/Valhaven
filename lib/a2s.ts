import "server-only";
import dgram from "node:dgram";

// Steam "A2S" server query over UDP. Valheim answers it on the game port + 1
// (2457 by default). We ask for the server info and the player list.
const HEAD = Buffer.from([0xff, 0xff, 0xff, 0xff]);

function ask(host: string, port: number, payload: Buffer, ms: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket("udp4");
    const timer = setTimeout(() => {
      sock.close();
      reject(new Error("timeout"));
    }, ms);
    sock.once("message", (msg) => {
      clearTimeout(timer);
      sock.close();
      resolve(msg);
    });
    sock.once("error", (e) => {
      clearTimeout(timer);
      sock.close();
      reject(e);
    });
    sock.send(payload, port, host, (err) => {
      if (err) {
        clearTimeout(timer);
        sock.close();
        reject(err);
      }
    });
  });
}

// Reads a zero-terminated string at `pos`.
function cstr(buf: Buffer, pos: number): [string, number] {
  const end = buf.indexOf(0, pos);
  const stop = end === -1 ? buf.length : end;
  return [buf.toString("utf8", pos, stop), stop + 1];
}

export type ServerStatus =
  | { online: false }
  | { online: true; name: string; map: string; players: number; max: number; names: string[] };

export async function queryServer(host: string, port: number): Promise<ServerStatus> {
  try {
    const info = Buffer.concat([HEAD, Buffer.from([0x54]), Buffer.from("Source Engine Query\0")]);
    let res = await ask(host, port, info, 2500);
    // Newer servers first answer with a "challenge" (0x41) we must send back.
    if (res[4] === 0x41) {
      res = await ask(host, port, Buffer.concat([info, res.subarray(5, 9)]), 2500);
    }
    if (res[4] !== 0x49) return { online: false };
    let pos = 6; // header(4) + 'I' + protocol
    const [name, afterName] = cstr(res, pos);
    const [map, afterMap] = cstr(res, afterName);
    pos = afterMap;
    [, pos] = cstr(res, pos); // folder
    [, pos] = cstr(res, pos); // game
    pos += 2; // app id
    const players = res[pos] ?? 0;
    const max = res[pos + 1] ?? 0;

    // Player names are a bonus: if this fails we still show the count.
    let names: string[] = [];
    try {
      const first = Buffer.concat([HEAD, Buffer.from([0x55, 0xff, 0xff, 0xff, 0xff])]);
      const ch = await ask(host, port, first, 2000);
      if (ch[4] === 0x41) {
        const list = await ask(
          host,
          port,
          Buffer.concat([HEAD, Buffer.from([0x55]), ch.subarray(5, 9)]),
          2000,
        );
        if (list[4] === 0x44) {
          const n = list[5];
          let p = 6;
          for (let i = 0; i < n && p < list.length; i++) {
            p += 1; // index
            let pname: string;
            [pname, p] = cstr(list, p);
            p += 8; // score + duration
            if (pname.trim()) names.push(pname.trim().slice(0, 40));
          }
        }
      }
    } catch {
      names = [];
    }
    return { online: true, name, map, players, max, names };
  } catch {
    return { online: false };
  }
}
