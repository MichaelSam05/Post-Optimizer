# Claims list

List the claims you intend to prove. Each claim should link to a CCT entry and evidence block.

## Claim 1: Resource-Constrained Degradation

**Claim ID:** CLAIM-001

**Clause:**  
The system gracefully degrades processing quality when monthly quota is exceeded, without failing entirely.

**Enforcement point:** `lambda/platformImageProcessor/index.mjs` — handler function reads DynamoDB quota counter and selects degradation mode (FULL / REDUCED / THUMBNAIL / REJECT) before processing each upload.

**Evidence link:** `evidence/receipts/capstone-cloud-infra/FULL-Quota-Images`, `evidence/receipts/capstone-cloud-infra/REDUCED-Quota-Images`, `evidence/receipts/capstone-cloud-infra/THUMBNAIL-Quota-Images`

**Command:** `npx jest bulkUploadWithProcessing.test.js --forceExit`

**Timestamp:** March 25, 2026, 14:40:17 (UTC-07:00)

**Commit:** `99dae5e`

**Notes:**  
Original plan called for a fully automated test verifying all 5 platform sizes are produced per upload. Actual implementation: images were selectively uploaded with quota counts manually adjusted in DynamoDB before each upload to demonstrate each mode. Evidence was collected by inspecting the S3 processed bucket outputs and verifying the correct platform files were present for FULL, REDUCED, and THUMBNAIL modes. The 51st upload was attempted and confirmed rejected with a 429 response.

---

## Claim 2: Platform-Specific Optimization

**Claim ID:** CLAIM-002

**Clause:**  
Processed images meet platform requirements and maintain JPEG quality with correct dimensions per platform specification.

**Enforcement point:** `lambda/platformImageProcessor/index.mjs` — handler function uses Sharp to resize and compress images to platform-specific dimensions. Output verified by `tests/greenbar/output-image.test.js` (SSIM not tested — see Notes).

**Evidence link:** `evidence/receipts/capstone-cloud-infra/output-image-test-pass`

**Command:** `npx jest output-image.test.js`

**Timestamp:** March 28, 2026, 19:42:42 (UTC-07:00)

**Commit:** `2521564`

**Notes:**  
Test suite runs against images in three evidence folders (FULL-Quota-Images, REDUCED-Quota-Images, THUMBNAIL-Quota-Images) and verifies output dimensions exactly match platform specification and output file is a valid JPEG. SSIM was removed from the final test suite — scores were consistently in the 0.17–0.62 range regardless of actual image quality because SSIM requires pixel-aligned images and the comparison between Sharp's crop-to-fit output and a Jimp-resized original produces meaningless results across different aspect ratios. File size check was also removed as the THUMBNAIL mode intentionally produces ~16 KB files at 400x400 / quality 60, which correctly fell under the arbitrary 50 KB threshold.

---

## Claim 3: Zero-Cost Operation

**Claim ID:** CLAIM-003

**Clause:**  
The system operates within AWS free tier limits, incurring $0 monthly cost at 50 images/month usage.

**Enforcement point:** `lambda/platformImageProcessor/index.mjs` — handler function enforces a hard quota of 50 images/month via DynamoDB. All processing runs within Lambda, S3, and DynamoDB free tier limits.

**Evidence link:** `evidence/receipts/capstone-cloud-infra/aws-zero-cost`

**Command:** `npx jest bulkUploadWithProcessing.test.js --forceExit` (run twice to simulate full quota consumption)

**Timestamp:** March 28, 2026, 16:22:30 (UTC-07:00)

**Commit:** `2521564`

**Notes:**  
AWS free tier provides 1M Lambda requests/month, 5 GB S3 storage, and 2,000 PUT requests. Processing 50 images requires approximately 250 Lambda invocations, ~500 MB S3 storage, and ~250 PUT requests — all well within free tier limits. Evidence screenshots from AWS Console → Billing and Cost Management → Bills and Cost Explorer confirm $0.00 charges across Lambda, S3, and DynamoDB for the testing period.
