import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { MongoClient } from "mongodb";

const scrypt = promisify(scryptCallback);
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB;

if (!email || !password || !uri || !databaseName) {
  throw new Error("Set ADMIN_EMAIL, ADMIN_PASSWORD, MONGODB_URI, and MONGODB_DB before running this script.");
}
if (password.length < 12) {
  throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
}

const client = new MongoClient(uri);

try {
  await client.connect();
  const users = client.db(databaseName).collection("users");
  await users.createIndex({ email: 1 }, { unique: true });
  if (await users.findOne({ email })) {
    throw new Error(`An account already exists for ${email}.`);
  }
  const passwordSalt = randomBytes(16).toString("hex");
  const passwordHash = Buffer.from(await scrypt(password, passwordSalt, 64)).toString("hex");
  await users.insertOne({
    email,
    passwordSalt,
    passwordHash,
    role: "admin",
    createdAt: new Date(),
  });
  console.log(`Administrator account created for ${email}.`);
} finally {
  await client.close();
}
