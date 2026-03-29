import {
	S3Client,
	GetObjectCommand,
	PutObjectCommand,
} from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
	DynamoDBDocumentClient,
	GetCommand,
	UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import sharp from "sharp";

const s3 = new S3Client({ region: "us-east-2" });
const dynamoClient = new DynamoDBClient({ region: "us-east-2" });
const docClient = DynamoDBDocumentClient.from(dynamoClient);

function getCurrentMonth() {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, "0");
	return `${year}-${month}`;
}

export const handler = async (event) => {
	const bucket_name = event.Records[0].s3.bucket.name;
	const bucket_key = event.Records[0].s3.object.key;

	const currentMonth = getCurrentMonth();

	// Determine mode based on DynamoDB quota
	const mode = await getQuotaMode(currentMonth);

	if (mode === "REJECT") {
		return { statusCode: 429, body: "Quota Exceeded" };
	}
	if (mode === "ERROR") {
		return { statusCode: 500, body: "Internal Server Error" };
	}

	const response = await s3.send(
		new GetObjectCommand({
			Bucket: bucket_name,
			Key: bucket_key,
		}),
	);

	const originalImage = await response.Body.transformToByteArray();
	const platformSpec = getImageSizes(mode);

	// Resize and upload each platform size
	for (const platform of platformSpec) {
		console.log(`Beginning Resize for ${platform.name}`);

		const processed = await sharp(originalImage)
			.resize(platform.width, platform.height)
			.jpeg({ quality: platform.quality })
			.toBuffer();

		await s3.send(
			new PutObjectCommand({
				Bucket: "processed-image-media-optimizer",
				Key: `${platform.name}-${bucket_key}`,
				Body: processed,
				ContentType: "image/jpeg",
			}),
		);
	}

	// Increment the quota after successful upload
	await docClient.send(
		new UpdateCommand({
			TableName: "qota-tracking",
			Key: {
				userID: "test-user",
				month: currentMonth,
			},
			UpdateExpression:
				"SET processCount = if_not_exists(processCount, :zero) + :inc",
			ExpressionAttributeValues: {
				":inc": 1,
				":zero": 0,
			},
		}),
	);

	return { statusCode: 200, body: "Success" };
};

async function getQuotaMode(month) {
	try {
		const response = await docClient.send(
			new GetCommand({
				TableName: "qota-tracking",
				Key: {
					userID: "test-user",
					month: month,
				},
			}),
		);

		const quota = response.Item?.processCount || 0;

		switch (true) {
			case quota < 30:
				return "FULL";
			case quota < 45:
				return "REDUCED";
			case quota < 50:
				return "THUMBNAIL";
			default:
				return "REJECT";
		}
	} catch (err) {
		console.error("DynamoDB Error:", err);
		return "ERROR";
	}
}

function getImageSizes(mode) {
	switch (mode) {
		case "FULL":
			return [
				{ name: "instagram-post", width: 1080, height: 1080, quality: 90 },
				{ name: "instagram-story", width: 1080, height: 1920, quality: 90 },
				{ name: "X-post", width: 1600, height: 900, quality: 90 },
				{ name: "linkedin-post", width: 1200, height: 627, quality: 90 },
				{ name: "tiktok", width: 1080, height: 1920, quality: 90 },
			];
		case "REDUCED":
			return [
				{ name: "instagram-post", width: 1080, height: 1080, quality: 75 },
				{ name: "X-post", width: 1600, height: 900, quality: 75 },
			];
		case "THUMBNAIL":
			return [{ name: "thumbnail", width: 400, height: 400, quality: 60 }];
		default:
			return [];
	}
}
