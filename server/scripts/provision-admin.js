import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import readline from "readline";
import User from "../models/user.js";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(scriptDir, "..");
dotenv.config({ path: path.join(serverDir, ".env") });

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Run this script in an interactive terminal so the password can be entered safely.");
  }

  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    let value = "";
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
    };

    const onData = (key) => {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Provisioning cancelled."));
        return;
      }
      if (key === "\r" || key === "\n") {
        cleanup();
        resolve(value);
        return;
      }
      if (key === "\u0008" || key === "\u007f") {
        value = value.slice(0, -1);
        return;
      }
      if (key >= " " && key !== "\u007f") {
        value += key;
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from server/.env");
  }
  if (!process.env.JWT_SECRET?.trim()) {
    throw new Error("JWT_SECRET is missing from server/.env");
  }

  const name = await ask("Administrator name: ");
  const email = (await ask("Administrator email: ")).toLowerCase();
  const password = await askHidden("Administrator password (input hidden): ");
  const confirmation = await askHidden("Confirm password: ");

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid name and email address are required.");
  }
  if (password.length < 12) {
    throw new Error("Use a password with at least 12 characters.");
  }
  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existingAdminCount = await User.countDocuments({ role: "admin" });
  if (existingAdminCount > 0 && !process.argv.includes("--allow-additional")) {
    throw new Error(
      "An administrator already exists. Refusing to create another. Use --allow-additional only when intentionally provisioning an additional administrator."
    );
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("An account with that email already exists. No changes were made.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const admin = await User.create({
    name,
    email,
    password: hashedPassword,
    role: "admin"
  });

  console.log(`Administrator provisioned successfully: ${admin.email}`);
  console.log("You can now sign in through the admin login endpoint.");
}

main()
  .catch((error) => {
    console.error(`Provisioning failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
