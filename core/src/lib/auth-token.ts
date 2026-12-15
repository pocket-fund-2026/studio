/**
 * Local auth: scrypt password hashes + HS256 JWTs, node:crypto only.
 * Replaces Clerk. `sub` is the User.id.
 */
import {
	createHmac,
	randomBytes,
	scrypt,
	timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (
	pw: string,
	salt: Buffer,
	len: number,
) => Promise<Buffer>;

export interface AuthUserClaims {
	sub: string;
	email?: string;
	name?: string;
	exp?: number;
	[key: string]: unknown;
}

const TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

function secret(): string {
	const s = process.env.AUTH_SECRET;
	if (!s || s.length < 32) {
		throw new Error("AUTH_SECRET must be set (32+ chars)");
	}
	return s;
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const sign = (data: string) =>
	createHmac("sha256", secret()).update(data).digest("base64url");

export function signToken(claims: { sub: string; email: string; name: string }) {
	const head = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const body = b64(
		JSON.stringify({
			...claims,
			exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
		}),
	);
	return `${head}.${body}.${sign(`${head}.${body}`)}`;
}

export async function verifyToken(token: string): Promise<AuthUserClaims> {
	const [head, body, sig] = token.split(".");
	if (!head || !body || !sig) throw new Error("Malformed token");
	const expected = Buffer.from(sign(`${head}.${body}`));
	const given = Buffer.from(sig);
	if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
		throw new Error("Bad signature");
	}
	const claims = JSON.parse(
		Buffer.from(body, "base64url").toString(),
	) as AuthUserClaims;
	if (!claims.sub || typeof claims.sub !== "string") {
		throw new Error("Invalid token: missing subject");
	}
	if (!claims.exp || claims.exp < Date.now() / 1000) {
		throw new Error("Token expired");
	}
	return claims;
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const hash = await scryptAsync(password, salt, 64);
	return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function checkPassword(
	password: string,
	stored: string,
): Promise<boolean> {
	const [salt, hash] = stored.split(":");
	if (!salt || !hash) return false;
	const actual = await scryptAsync(password, Buffer.from(salt, "hex"), 64);
	const want = Buffer.from(hash, "hex");
	return actual.length === want.length && timingSafeEqual(actual, want);
}
