import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand } from "@aws-sdk/lib-dynamodb";
const dynamoClient = new DynamoDBClient({
	region: process.env.AWS_REGION,
	credentials: {
		accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
		secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
	},
});

/**
 * Checks quota and determines processing mode
 * @param {string} userId - User identifier
 * @param {string} month - Month in format "2026-02"
 * @param {number} currentCount - Current processed image count
 * @returns {object} - { mode, allowed, platformCount, quality, message }
 */
export async function checkQuotaAndSelectMode(userId: string, month: string) {
	const response = await dynamoClient.send(
		new GetCommand({
			TableName: process.env.QUOTA_TABLE_NAME!,
			Key: {
				userID: userId,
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
}
