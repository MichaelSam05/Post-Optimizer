require("dotenv").config({ path: ".env.local" });
console.log("REGION:", process.env.AWS_REGION);
console.log("BUCKET:", process.env.AWS_S3_BUCKET_NAME);
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

describe("Bulk Upload Green-Bar Tests", () => {
	s3 = new S3Client({
		region: process.env.AWS_REGION,
		credentials: {
			accessKeyId: process.env.AWS_ACCESS_KEY_ID,
			secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
		},
	});

	test("GREENBAR: Should upload and process a large amount of images", async () => {
		const fileNames = fs.readdirSync("./tests/test-photos");
		const photos = [];
		for (const fileName of fileNames) {
			const filePath = path.join("./tests/test-photos", fileName);
			photos.push({ data: fs.readFileSync(filePath), name: fileName });
		}
		expect(photos.length).toBe(30);
		const uploads = photos.map((photo) =>
			s3.send(
				new PutObjectCommand({
					Bucket: process.env.AWS_S3_BUCKET_NAME,
					Key: `${randomUUID()}-${photo.name}`,
					Body: photo.data,
					ContentType: "image/jpeg",
				}),
			),
		);
		const results = await Promise.all(uploads);
		results.forEach((res) => expect(res.$metadata.httpStatusCode).toBe(200));
	}, 120000); // Set timeout to 2 minutes for this test
});
