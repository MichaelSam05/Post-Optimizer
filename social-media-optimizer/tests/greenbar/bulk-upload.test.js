import { S3Client, PUTObjectCommand } from "@aws-sdk/client-s3";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
describe("Bulk Upload Green-Bar Tests", () => {
	s3 = new S3Client({
		region: process.env.AWS_REGION,
		credentials: {
			accessKeyId: process.env.AWS_ACCESS_KEY_ID,
			secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
		},
	});

	test("GREENBAR: Should upload and process a large amount of images", async () => {
		const fileNames = fs.readdirSync("./test-photos");
		const photos = [];
		for (const fileName of fileNames) {
			const filePath = path.join("./test-photos", fileName);
			photos.push({ data: fs.readFileSync(filePath), name: fileName });
		}
		expect(photos.length).toBeEqual(30);
		for (const photo of photoes) {
			const res = await s3.send(
				new PUTObjectCommand({
					Bucket: process.env.AWS_S3_BUCKET_NAME,
					Key: `${randomUUID()}-${photo.name}`,
					Body: photo.data,
					ContentType: "image/jpeg",
				}),
			);
			expect(res.$metadata.httpStatusCode).toBe(200);
		}
	});
});
