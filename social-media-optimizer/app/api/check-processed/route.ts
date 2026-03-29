import { NextRequest, NextResponse } from "next/server";
import { S3Client, HeadObjectCommand } from "@aws-sdk/client-s3";
import { checkQuotaAndSelectMode } from "@/lambda/platformImageProcessor/lib/quota-check";
// Initlaize the s3 client
const s3Client = new S3Client({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
	},
});

// Helper function to get current month in "YYYY-MM" format
function getCurrentMonth(): string {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

export async function GET() {
	let platforms: string[] = [];
	let mode;
	try {
		mode = await checkQuotaAndSelectMode("test-user", getCurrentMonth());
	} catch (error) {
		return NextResponse.json({ error: "db error" }, { status: 500 });
	}

	if (mode === "FULL") {
		platforms = [
			"instagram-post",
			"instagram-story",
			"X-post",
			"linkedin-post",
			"tiktok",
		];
	} else if (mode === "REDUCED") {
		platforms = ["instagram-post", "X-post"];
	} else if (mode === "THUMBNAIL") {
		platforms = ["thumbnail"];
	}

	return NextResponse.json(platforms);
}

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
