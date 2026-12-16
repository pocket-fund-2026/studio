/**
 * Cloudflare R2 client (S3-compatible).
 *
 * R2 exposes an S3 API, so we use @aws-sdk/client-s3 pointed at the R2
 * endpoint. Region must be "auto" for R2. Credentials are an R2 API token's
 * access key id / secret access key.
 */

import { S3Client } from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const R2_BUCKET = process.env.R2_BUCKET ?? "";
// S3_ENDPOINT points at any S3-compatible store (MinIO, Backblaze...). Unset = Cloudflare R2.
export const R2_ENDPOINT =
	process.env.S3_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`;

let cachedClient: S3Client | null = null;

function isR2Configured(): boolean {
	return Boolean(accountId && accessKeyId && secretAccessKey && R2_BUCKET);
}

/**
 * Lazily build (and cache) the S3 client. Throws if R2 isn't configured so
 * callers fail loudly instead of silently uploading nowhere.
 */
export function getR2Client(): S3Client {
	if (!isR2Configured()) {
		throw new Error(
			"R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET.",
		);
	}

	if (!cachedClient) {
		cachedClient = new S3Client({
			// The default signs an empty-body CRC32 into upload URLs, which Garage rejects.
			requestChecksumCalculation: "WHEN_REQUIRED",
			region: process.env.S3_REGION || (process.env.S3_ENDPOINT ? "us-east-1" : "auto"),
			endpoint: R2_ENDPOINT,
			forcePathStyle: Boolean(process.env.S3_ENDPOINT),
			credentials: {
				accessKeyId: accessKeyId as string,
				secretAccessKey: secretAccessKey as string,
			},
		});
	}

	return cachedClient;
}

let publicClient: S3Client | null = null;

/**
 * Client for signing URLs the BROWSER will fetch. With S3_PUBLIC_ENDPOINT set
 * (laptop mode: storage sits behind a tunnel for guests) the signature must
 * name the public host; server-side reads keep the internal endpoint.
 */
export function presignClient(client: S3Client, internal = false): S3Client {
	const endpoint = process.env.S3_PUBLIC_ENDPOINT;
	if (!endpoint || internal || client !== cachedClient) return client;
	publicClient ??= new S3Client({
		requestChecksumCalculation: "WHEN_REQUIRED",
		region: process.env.S3_REGION || "us-east-1",
		endpoint,
		forcePathStyle: true,
		credentials: {
			accessKeyId: accessKeyId as string,
			secretAccessKey: secretAccessKey as string,
		},
	});
	return publicClient;
}
