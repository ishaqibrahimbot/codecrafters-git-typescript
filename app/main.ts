import * as fs from "fs";
import * as zlib from "node:zlib";

import crypto from "node:crypto";
import { buffer } from "node:stream/consumers";

const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case "init":
    // You can use print statements as follows for debugging, they'll be visible when running tests.
    console.error("Logs from your program will appear here!");

    // TODO: Uncomment the code below to pass the first stage
    fs.mkdirSync(".git", { recursive: true });
    fs.mkdirSync(".git/objects", { recursive: true });
    fs.mkdirSync(".git/refs", { recursive: true });
    fs.writeFileSync(".git/HEAD", "ref: refs/heads/main\n");
    console.log("Initialized git directory");
    break;
  case "cat-file": {
    const hash = args[2];
    const directory = hash.slice(0, 2);
    const fileName = hash.slice(2);
    const path = ".git/objects/" + directory + "/" + fileName;
    const fileContents = new Uint8Array(fs.readFileSync(path));
    const uncompressedContents = new Uint8Array(zlib.unzipSync(fileContents));
    let indexOfNullByte = 0;
    for (let i = 0; i < uncompressedContents.length; i++) {
      if (uncompressedContents[i] === 0) {
        indexOfNullByte = i;
        break;
      }
    }
    const content = Buffer.from(
      uncompressedContents.slice(indexOfNullByte + 1)
    ).toString("utf-8");
    process.stdout.write(content);
    break;
  }
  case "hash-object": {
    const path = args[2];
    const flag = args[1];
    const fileContents = new Uint8Array(fs.readFileSync(path));
    const fileSize = fileContents.length;
    const header = `blob ${fileSize}\0`;
    const blob = header + Buffer.from(fileContents).toString("utf-8");
    const hash = crypto.createHash("sha1");
    hash.update(blob);
    const hexHash = hash.digest("hex");
    process.stdout.write(hexHash);
    if (flag === "-w") {
      const compressedBlob = Bun.deflateSync(new Uint8Array(Buffer.from(blob)));
      fs.mkdirSync(`.git/objects/${hexHash.slice(0, 2)}`, { recursive: true });
      fs.writeFileSync(
        `.git/objects/${hexHash.slice(0, 2)}/${hexHash.slice(2)}`,
        compressedBlob
      );
    }
    break;
  }
  default:
    throw new Error(`Unknown command ${command}`);
}
