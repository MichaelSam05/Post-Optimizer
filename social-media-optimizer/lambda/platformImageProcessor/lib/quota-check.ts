import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";

/**
 * Checks quota and determines processing mode
 * @param {string} userId - User identifier
 * @param {string} month - Month in format "2026-02"
 */
export async function checkQuotaAndSelectMode(userId: string, month: string) {
	const client = new DynamoDBClient({
		region: process.env.AWS_REGION,
		credentials: {
			accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
			secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
		},
	});
	const dynamoClient = DynamoDBDocumentClient.from(client);
	try {
		const response = await dynamoClient.send(
			new GetCommand({
				TableName: process.env.QUOTA_TABLE_NAME,
				Key: {
					userID: userId,
					month: month,
				},
			}),
		);

		const quota = response.Item?.processCount || 0;
		console.log("quota: ", quota);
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
		console.log("This is the error:", err);
	}
}
