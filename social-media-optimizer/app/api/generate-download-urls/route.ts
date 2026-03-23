import { NextRequest, NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Initalize the client
const s3Client = new S3Client({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
	},
});
// POST route that returns the download url after an image is processed
export async function POST(request: NextRequest) {
	const { keys } = await request.json();

	const urls = [];

	for (const key of keys) {
		const command = new GetObjectCommand({
			Bucket: process.env.AWS_S3_PROCESSED_BUCKET_NAME,
			Key: key,
		});

		// Create a pre-signed url that expires after an hour for user to download
		const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

		// Extract platform name from key (e.g., "instagram-post-uuid-file.jpg" to "instagram-post")
		const platform = key.split("-").slice(0, 2).join("-");

		urls.push({ platform, url });
	}

	return NextResponse.json({ urls });
}
