import { pbkdf2, randomBytes } from "node:crypto";
import { emitKeypressEvents } from "node:readline";
import { promisify } from "node:util";

const iterations = 100000;
const derive = promisify(pbkdf2);

if (!process.stdin.isTTY || !process.stdin.setRawMode) {
  console.error("Run this command in an interactive terminal so the password can be entered without echo.");
  process.exitCode = 1;
} else {
  process.stdout.write("Admin password: ");
  emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  let password = "";
  const finish = async () => {
    process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdout.write("\n");
    if (password.length < 12) {
      console.error("Use a password with at least 12 characters.");
      process.exitCode = 1;
      return;
    }
    const salt = randomBytes(16);
    const hash = await derive(password, salt, iterations, 32, "sha256");
    password = "";
    console.log(`pbkdf2-sha256$${iterations}$${salt.toString("base64")}$${hash.toString("base64")}`);
  };
  process.stdin.on("keypress", (character, key) => {
    if (key.ctrl && key.name === "c") {
      process.stdin.setRawMode(false);
      process.exit(130);
    }
    if (key.name === "return") {
      void finish();
    } else if (key.name === "backspace") {
      password = password.slice(0, -1);
    } else if (character && !key.ctrl && !key.meta) {
      password += character;
    }
  });
}
