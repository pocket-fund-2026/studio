import { S3Client, PutBucketCorsCommand } from "@aws-sdk/client-s3";
const [, , origin] = process.argv;
const c = new S3Client({ region: process.env.S3_REGION, endpoint: process.env.S3_ENDPOINT || "http://127.0.0.1:3900", forcePathStyle: true,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY } });
await c.send(new PutBucketCorsCommand({ Bucket: process.env.R2_BUCKET, CORSConfiguration: { CORSRules: [{
  AllowedOrigins: process.argv.length > 2 ? process.argv.slice(2) : ["*"], AllowedMethods: ["GET","PUT","POST","DELETE","HEAD"],
  AllowedHeaders: ["*"], ExposeHeaders: ["ETag"], MaxAgeSeconds: 3600 }] } }));
console.log("cors set for", origin);
