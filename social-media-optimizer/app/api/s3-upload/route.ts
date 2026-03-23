import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

// Initialize the s3 client
const s3Client = new S3Client({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
	},
});

// Post request generates a pre-signed url as a path to upload the image to s3
export async function POST(request: NextRequest) {
	const { filename, fileType } = await request.json();

	const sanitizedFilename = filename
		.replace(/[^a-zA-Z0-9.-]/g, "_")
		.toLowerCase();
	const key = `${randomUUID()}-${sanitizedFilename}`;

	const command = new PutObjectCommand({
		Bucket: process.env.AWS_S3_BUCKET_NAME,
		Key: key,
		ContentType: fileType,
	});

	// Url expires after 5 mins
	const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });

	return NextResponse.json({
		uploadUrl,
		key,
	});
}
