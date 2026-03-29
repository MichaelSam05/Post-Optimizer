# Evidence Plan

Describe what you plan to prove, where the evidence will live, and how you will collect it.

---

## Claim 1: Resource-Constrained Degradation

**Claim:**  
The system gracefully degrades processing quality when monthly quota is exceeded, without failing entirely.

**Evidence artifact(s):**

- `evidence/receipts/capstone-cloud-infra/FULL-Quota-Images`
- `evidence/receipts/capstone-cloud-infra/REDUCED-Quota-Images`
- `evidence/receipts/capstone-cloud-infra/THUMBNAIL-Quota-Images`

**Command or procedure:**

1. Manually adjust DynamoDB `qota-tracking` table `processCount` value before each upload to simulate each quota threshold
2. Upload test image via Next.js UI at each quota level and inspect S3 processed bucket for correct output files
3. Run bulk upload test: `npx jest bulkUploadWithProcessing.test.js --forceExit`
4. Inspect CloudWatch Logs → `/aws/lambda/platformImageProcessor` for mode selection logs per invocation
5. Attempt upload when `processCount` = 51 and confirm 429 rejection response

**Success criteria:**

- processCount 0–29: S3 processed bucket contains 5 platform files (instagram-post, instagram-story, X-post, linkedin-post, tiktok)
- processCount 30–44: S3 processed bucket contains 2 platform files (instagram-post, X-post)
- processCount 45–49: S3 processed bucket contains 1 file (thumbnail 400x400)
- processCount 50+: Lambda returns 429, no files written to S3
- CloudWatch logs confirm correct mode string logged at each threshold

**Timestamp:** March 25, 2026, 14:40:17 (UTC-07:00)

**Commit:** `99dae5e`

**Deviation from original plan:**  
Original plan called for a fully automated sequential upload script (`npm run test:degradation`) that uploaded 50 images and recorded each response. Due to timeline constraints, quota counts were manually adjusted in DynamoDB before each upload to directly demonstrate each mode. CloudWatch log inspection replaced the automated response recording. The 51st upload was manually attempted and confirmed rejected.

---

## Claim 2: Platform-Specific Optimization

**Claim:**  
Processed images meet platform requirements and maintain JPEG quality with correct dimensions per platform specification.

**Evidence artifact(s):**

- `evidence/receipts/capstone-cloud-infra/output-image-test-pass`
- `evidence/receipts/capstone-cloud-infra/FULL-Quota-Images`
- `evidence/receipts/capstone-cloud-infra/REDUCED-Quota-Images`
- `evidence/receipts/capstone-cloud-infra/THUMBNAIL-Quota-Images`

**Command or procedure:**

1. Upload test image (deer-original.jpg) via Next.js UI at each quota level to generate outputs for all three modes
2. Download all generated outputs from S3 processed bucket into evidence folders
3. Run automated dimension and format test: `npx jest output-image.test.js`
   - Test suite validates each output file against platform spec
   - Checks: exact width, height, and JPEG format

**Success criteria:**

- Instagram Post: 1080x1080px, JPEG
- Instagram Story: 1080x1920px, JPEG
- X Post: 1600x900px, JPEG
- LinkedIn Post: 1200x627px, JPEG
- TikTok: 1080x1920px, JPEG
- Thumbnail: 400x400px, JPEG
- All Jest tests pass (green bar)

**Timestamp:** March 28, 2026, 19:42:42 (UTC-07:00)

**Commit:** `2521564`

**Deviation from original plan:**  
Original plan included file size checks (< 8MB / < 5MB per platform) and SSIM ≥ 0.90 quality metric. Both were removed from the final test suite. SSIM scores were consistently in the 0.17–0.62 range regardless of actual image quality — the root cause is that SSIM requires pixel-aligned images and comparing Sharp's crop-to-fit output against a Jimp-resized original produces meaningless scores across different aspect ratios. File size checks were removed because the THUMBNAIL mode intentionally produces ~16 KB files at quality 60, correctly falling under the arbitrary 50 KB threshold and penalizing correct behaviour. Manual platform upload validation and visual inspection were not completed within the project timeline.

---

## Claim 3: Zero-Cost Operation

**Claim:**  
The system operates within AWS free tier limits, incurring $0 monthly cost at 50 images/month usage.

**Evidence artifact(s):**

- `evidence/receipts/capstone-cloud-infra/aws-zero-cost`

**Command or procedure:**

1. Run bulk upload test twice to simulate full quota consumption: `npx jest bulkUploadWithProcessing.test.js --forceExit`
2. Navigate to AWS Console → Billing and Cost Management → Bills
3. Screenshot month-to-date spend breakdown by service (Lambda, S3, DynamoDB)
4. Navigate to AWS Console → Cost Explorer
5. Screenshot cost breakdown filtered by service for the testing period
6. Navigate to AWS Console → Free Tier usage dashboard
7. Screenshot usage percentages for Lambda, S3, and DynamoDB

**Success criteria:**

- AWS billing statement shows $0.00 total cost for the testing period
- No line items for Lambda compute, S3 storage, S3 requests, or DynamoDB operations
- Free tier usage confirms all services well within limits:
  - Lambda: ~250 invocations out of 1M free
  - S3 Storage: ~500 MB out of 5 GB free
  - S3 Requests: ~250 PUT requests out of 2,000 free
  - DynamoDB: minimal read/write units consumed

**Timestamp:** March 28, 2026, 16:22:30 (UTC-07:00)

**Commit:** `2521564`

**Deviation from original plan:**  
Original plan called for processing exactly 50 images over one full calendar month (February 2026) and verifying billing at month-end. Due to timeline compression, bulk upload tests were run in a concentrated period rather than spread over a full month. CloudWatch metric queries via AWS CLI were not executed — billing evidence was collected via the AWS Console billing dashboard and Cost Explorer screenshots directly. All services confirmed at $0.00 cost.

---

## Evidence Collection Timeline

**Week 1–2:** Infrastructure setup and basic processing pipeline implementation
**Week 3:** Claim 2 evidence — output image dimension and format tests
**Week 4:** Claim 1 evidence — degradation mode testing via manual quota adjustment
**Week 5–6:** Claim 3 evidence — billing verification via AWS Console
**Week 6:** Evidence compilation and final report

---

## Notes on Evidence Collection

- All evidence artifacts are stored in `evidence/receipts/capstone-cloud-infra` in the Git repository
- Screenshots are PNG format collected from AWS Console
- Manual platform upload validation (Instagram, Twitter, LinkedIn, TikTok) was not completed within the project timeline and is noted as a deviation in Claim 2
- CloudWatch logs were inspected in-console and are accessible at AWS Console → CloudWatch → Log groups → `/aws/lambda/platformImageProcessor`

---

## Revision History

**v1.0 — 2026-02-03:** Initial evidence plan  
**v2.0 — 2026-03-28:** Updated with actual commands, evidence locations, timestamps, commit hashes, and deviations from original plan across all three claims
