#!/usr/bin/env node
/**
 * Zero-dependency AES-256-GCM encrypted vault for syncing the single root `.env`
 * safely through GitHub across multiple developer computers.
 *
 * Usage:
 *   pnpm env:lock    -> encrypts ./.env  into ./.env.enc (safe to git push)
 *   pnpm env:unlock  -> decrypts ./.env.enc into ./.env
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const envPath = path.join(rootDir, ".env");
const vaultPath = path.join(rootDir, ".env.enc");

const mode = process.argv[2];
if (mode !== "lock" && mode !== "unlock") {
  console.error("Usage: node scripts/env-vault.mjs <lock|unlock>");
  process.exit(1);
}

function promptPassphrase(question) {
  if (process.env.ENV_VAULT_PASSPHRASE) {
    return Promise.resolve(process.env.ENV_VAULT_PASSPHRASE);
  }
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    // Hide typed characters on TTY terminals
    if (process.stdin.isTTY) {
      const origWrite = rl._writeToOutput;
      rl._writeToOutput = function writeMuted(str) {
        if (str.startsWith(question)) {
          origWrite.call(this, str);
        } else if (str === "\r\n" || str === "\n" || str === "\r") {
          origWrite.call(this, str);
        } else {
          origWrite.call(this, "*");
        }
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function run() {
  if (mode === "lock") {
    if (!fs.existsSync(envPath)) {
      console.error("Error: Root .env file not found at", envPath);
      process.exit(1);
    }
    const pass1 = await promptPassphrase("Enter vault passphrase to lock .env: ");
    if (!pass1 || pass1.length < 6) {
      console.error("Passphrase must be at least 6 characters.");
      process.exit(1);
    }
    if (!process.env.ENV_VAULT_PASSPHRASE) {
      const pass2 = await promptPassphrase("Confirm vault passphrase: ");
      if (pass1 !== pass2) {
        console.error("Passphrases do not match. Aborted.");
        process.exit(1);
      }
    }

    const plaintext = fs.readFileSync(envPath);
    const salt = crypto.randomBytes(16);
    const iv = crypto.randomBytes(12);
    const key = crypto.scryptSync(pass1, salt, 32, { N: 16384, r: 8, p: 1 });

    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag = cipher.getAuthTag();

    const payload = {
      v: 1,
      alg: "aes-256-gcm",
      kdf: "scrypt",
      updatedAt: new Date().toISOString(),
      salt: salt.toString("base64"),
      iv: iv.toString("base64"),
      tag: tag.toString("base64"),
      data: encrypted.toString("base64"),
    };

    fs.writeFileSync(vaultPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
    console.log("Encrypted root .env -> .env.enc (safe to commit & git push to GitHub).");
    return;
  }

  // mode === "unlock"
  if (!fs.existsSync(vaultPath)) {
    console.error("Error: .env.enc not found. Run `pnpm env:lock` on your primary PC first.");
    process.exit(1);
  }
  const pass = await promptPassphrase("Enter vault passphrase to unlock .env.enc: ");
  if (!pass) {
    console.error("Passphrase required.");
    process.exit(1);
  }

  try {
    const payload = JSON.parse(fs.readFileSync(vaultPath, "utf8"));
    const salt = Buffer.from(payload.salt, "base64");
    const iv = Buffer.from(payload.iv, "base64");
    const tag = Buffer.from(payload.tag, "base64");
    const data = Buffer.from(payload.data, "base64");
    const key = crypto.scryptSync(pass, salt, 32, { N: 16384, r: 8, p: 1 });

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);

    fs.writeFileSync(envPath, decrypted, { mode: 0o600 });
    console.log("Unlocked .env.enc -> root .env successfully!");
  } catch {
    console.error("Failed to decrypt .env.enc — wrong passphrase or corrupted file.");
    process.exit(1);
  }
}

void run();
