import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuidv4 } from "uuid";

// This API route generates a pre-signed URL for uploading files to S3
// TODO: perhaps add something to th request body to specify which S3 bucket the image is going to
export async function POST(request: NextRequest) {
	const s3Client = new S3Client({
		region: process.env.AWS_REGION,
		credentials: {
			accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
			secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
		},
	});

	const { filename, fileType } = await request.json(); // ← lowercase
	console.log("Received:", { filename, fileType }); // ← Add this debug line
	const command = new PutObjectCommand({
		Bucket: process.env.AWS_S3_BUCKET_NAME,
		Key: `${uuidv4()}-${filename}`, // Use a unique key for each file
		ContentType: fileType,
	});

	const uploadUrl = await getSignedUrl(s3Client, command, {
		expiresIn: 300,
	});

	console.log("Generated signed upload URL:", uploadUrl);
	return NextResponse.json({ uploadUrl });
}
