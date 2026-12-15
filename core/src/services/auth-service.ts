import { prisma } from "../db/index.ts";
import {
	type AuthUserClaims,
	checkPassword,
	hashPassword,
	signToken,
} from "../lib/auth-token.ts";

const MIN_PASSWORD = 8;

/** The signed-in user's row. The token subject is User.id. */
export async function findOrCreateUser(authUser: AuthUserClaims) {
	const user = await prisma.user.findUnique({ where: { id: authUser.sub } });
	if (!user) throw new Error("USER_NOT_FOUND");
	return user;
}

const session = (u: { id: string; email: string; name: string }) => ({
	token: signToken({ sub: u.id, email: u.email, name: u.name }),
});

export async function signup(email: string, password: string, name?: string) {
	email = email.trim().toLowerCase();
	if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email.");
	if (password.length < MIN_PASSWORD) {
		throw new Error(`Password needs at least ${MIN_PASSWORD} characters.`);
	}
	// The first account owns the studio; after that signup is closed unless opened.
	const existing = await prisma.user.count();
	if (existing > 0 && process.env.ALLOW_SIGNUP !== "true") {
		throw new Error("Sign-ups are closed. Ask the studio owner for access.");
	}
	if (await prisma.user.findUnique({ where: { email } })) {
		throw new Error("An account with that email already exists.");
	}
	const id = crypto.randomUUID();
	const user = await prisma.user.create({
		data: {
			id,
			clerkId: id, // legacy column, kept unique; no longer an external id
			email,
			name: name?.trim() || email.split("@")[0] || "User",
			avatar: "",
			passwordHash: await hashPassword(password),
		},
	});
	return session(user);
}

export async function login(email: string, password: string) {
	const user = await prisma.user.findUnique({
		where: { email: email.trim().toLowerCase() },
	});
	if (
		!user?.passwordHash ||
		!(await checkPassword(password, user.passwordHash))
	) {
		throw new Error("Wrong email or password.");
	}
	return session(user);
}

export async function changePassword(userId: string, current: string, next: string) {
	const user = await prisma.user.findUnique({ where: { id: userId } });
	if (!user?.passwordHash || !(await checkPassword(current, user.passwordHash))) {
		throw new Error("Current password is wrong.");
	}
	if (next.length < MIN_PASSWORD) {
		throw new Error(`Password needs at least ${MIN_PASSWORD} characters.`);
	}
	await prisma.user.update({
		where: { id: userId },
		data: { passwordHash: await hashPassword(next) },
	});
}

/** True until the owner account exists, so the UI can show "create your studio". */
export async function needsSetup() {
	return (await prisma.user.count()) === 0;
}
