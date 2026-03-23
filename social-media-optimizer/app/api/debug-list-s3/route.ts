// app/api/debug-list-s3/route.ts
import { NextRequest, NextResponse } from "next/server";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
	},
});

export async function GET(request: NextRequest) {
	const searchParams = request.nextUrl.searchParams;
	const prefix = searchParams.get("prefix") || "";

	try {
		console.log(`Listing objects with prefix: "${prefix}"`);

		const listCommand = new ListObjectsV2Command({
			Bucket: process.env.AWS_S3_PROCESSED_BUCKET_NAME,
			Prefix: prefix,
			MaxKeys: 100,
		});

		const response = await s3Client.send(listCommand);

		if (!response.Contents || response.Contents.length === 0) {
			console.log("No objects found in bucket");
			return NextResponse.json({
				files: [],
				count: 0,
				bucket: process.env.AWS_S3_PROCESSED_BUCKET_NAME,
				prefix,
			});
		}

		const files = response.Contents.map((obj) => ({
			key: obj.Key,
			size: obj.Size,
			lastModified: obj.LastModified,
		}));

		console.log(`Found ${files.length} files`);
		console.log(
			"First 10 files:",
			files.slice(0, 10).map((f) => f.key),
		);

		// Look for files matching your pattern
		const matchingFiles = files.filter((f) =>
			f.key!.includes("1f7088d5-da74-4a28-b94f-7890a701de76"),
		);

		console.log(`Files matching the UUID: ${matchingFiles.length}`);
		matchingFiles.forEach((f) => console.log(`  - ${f.key}`));

		return NextResponse.json({
			files,
			count: files.length,
			bucket: process.env.AWS_S3_PROCESSED_BUCKET_NAME,
			prefix,
			matchingFiles: matchingFiles.map((f) => f.key),
		});
	} catch (error) {
		console.error("Error listing S3 objects:", error);
		return NextResponse.json(
			{
				error: error instanceof Error ? error.message : String(error),
				bucket: process.env.AWS_S3_PROCESSED_BUCKET_NAME,
			},
			{ status: 500 },
		);
	}
}
