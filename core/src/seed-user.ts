// Create the owner account from env, without putting credentials in git:
//   SEED_EMAIL=you@x.com SEED_PASSWORD=... pnpm seed
import "./lib/load-env.ts";
import { prisma } from "./db/index.ts";
import { signup } from "./services/auth-service.ts";

const email = process.env.SEED_EMAIL;
const password = process.env.SEED_PASSWORD;
if (!email || !password) throw new Error("Set SEED_EMAIL and SEED_PASSWORD");
await signup(email, password, process.env.SEED_NAME);
console.log(`Created ${email}`);
await prisma.$disconnect();
