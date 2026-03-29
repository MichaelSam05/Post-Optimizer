require("dotenv").config({ path: ".env.local" });
const fs = require("fs");
const path = require("path");
const Jimp = require("jimp");

const ORIGINAL_NAME = "deer-original.jpg";
const SKIP_FILES = ["deer-ig-post.jpg"];

const QUOTA_FOLDERS = [
	{
		name: "FULL-Quota-Images",
		path: "../evidence/receipts/capstone-cloud-infra/FULL-Quota-Images",
	},
	{
		name: "REDUCED-Quota-Images",
		path: "../evidence/receipts/capstone-cloud-infra/REDUCED-Quota-Images",
	},
	{
		name: "THUMBNAIL-Quota-Images",
		path: "../evidence/receipts/capstone-cloud-infra/THUMBNAIL-Quota-Images",
	},
];

const PLATFORM_SPECS = {
	"instagram-post": { width: 1080, height: 1080, maxSizeKB: 500 },
	"instagram-story": { width: 1080, height: 1920, maxSizeKB: 800 },
	"X-post": { width: 1600, height: 900, maxSizeKB: 800 },
	"linkedin-post": { width: 1200, height: 627, maxSizeKB: 600 },
	tiktok: { width: 1080, height: 1920, maxSizeKB: 800 },
	thumbnail: { width: 400, height: 400, maxSizeKB: 150 },
};

describe("Image Quality and Dimension Tests", () => {
	for (const folder of QUOTA_FOLDERS) {
		describe(`${folder.name}`, () => {
			const folderPath = folder.path;

			const files = fs
				.readdirSync(folderPath)
				.filter(
					(f) =>
						f !== ORIGINAL_NAME &&
						!SKIP_FILES.includes(f) &&
						f.endsWith(".jpg"),
				);

			for (const file of files) {
				const platformName = Object.keys(PLATFORM_SPECS).find((p) =>
					file.startsWith(p),
				);

				if (!platformName) {
					console.warn(`No spec found for file: ${file}, skipping.`);
					continue;
				}

				const spec = PLATFORM_SPECS[platformName];
				const filePath = path.join(folderPath, file);

				test(`${file} — should match dimensions ${spec.width}x${spec.height}`, async () => {
					const image = await Jimp.read(filePath);
					expect(image.bitmap.width).toBe(spec.width);
					expect(image.bitmap.height).toBe(spec.height);
				});

				test(`${file} — should be JPEG format`, async () => {
					const image = await Jimp.read(filePath);
					expect(image.getMIME()).toBe("image/jpeg");
				});

				test(`${file} — should have file size ≤ ${spec.maxSizeKB} KB`, async () => {
					const stats = fs.statSync(filePath);
					const sizeKB = stats.size / 1024;
					expect(sizeKB).toBeLessThanOrEqual(spec.maxSizeKB);
				});
			}
		});
	}
});
