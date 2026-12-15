import express from "express";
import rateLimit from "express-rate-limit";
import { getMe } from "../controllers/auth-controller.ts";
import {
	changePassword,
	login,
	needsSetup,
	signup,
} from "../services/auth-service.ts";
import {
	type AuthenticatedRequest,
	authMiddleware,
} from "../middlewares/auth-middleware.ts";

const router = express.Router();

// Brute-force guard on the public credential endpoints.
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });

const handle =
	(fn: (req: AuthenticatedRequest) => Promise<unknown>) =>
	async (req: AuthenticatedRequest, res: express.Response) => {
		try {
			res.json({ success: true, data: await fn(req), message: "ok" });
		} catch (e) {
			res.status(400).json({
				success: false,
				data: null,
				message: e instanceof Error ? e.message : "Request failed",
			});
		}
	};

router.get("/status", handle(async () => ({
		needsSetup: await needsSetup(),
		// Set when the studio runs on a laptop behind a tunnel: the link guests can open.
		publicUrl: process.env.PUBLIC_URL || null,
	})));
router.post(
	"/signup",
	limiter,
	handle((req) => signup(req.body.email ?? "", req.body.password ?? "", req.body.name)),
);
router.post(
	"/login",
	limiter,
	handle((req) => login(req.body.email ?? "", req.body.password ?? "")),
);
router.post(
	"/password",
	authMiddleware,
	handle(async (req) => {
		await changePassword(req.user?.sub ?? "", req.body.current ?? "", req.body.next ?? "");
		return null;
	}),
);
router.get("/me", authMiddleware, getMe);

export default router;
