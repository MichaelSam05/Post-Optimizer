import { NextRequest, NextResponse } from "next/server";
import { S3Client, HeadObjectCommand } from "@aws-sdk/client-s3";

// Initlaize the s3 client
const s3Client = new S3Client({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
	},
});

// POST route that returns the image keys that have been uploaded to the processed s3 bucket
export async function POST(request: NextRequest) {
	const { originalKey, platforms } = await request.json();

	const checkPromises = platforms.map(async (platform: string) => {
		const processedKey = `${platform}-${originalKey}`;
		console.log(`Checking for processed image with key: ${processedKey}`);

		try {
			const response = await s3Client.send(
				new HeadObjectCommand({
					Bucket: process.env.AWS_S3_PROCESSED_BUCKET_NAME,
					Key: processedKey,
				}),
			);

			console.log(`✅ Found processed image for key: ${processedKey}`);
			return { exists: true, key: processedKey };
		} catch (error) {
			return { exists: false, key: processedKey };
		}
	});

	const results = await Promise.all(checkPromises);
	const existingKeys = results
		.filter((result) => result.exists)
		.map((result) => result.key);

	const allExist = existingKeys.length === platforms.length;

	return NextResponse.json({ allExist, existingKeys });
}
