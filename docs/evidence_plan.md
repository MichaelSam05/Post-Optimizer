# Evidence Plan

Describe what you plan to prove, where the evidence will live, and how you will collect it.

---

## Claim 1: Resource-Constrained Degradation

**Claim:**  
The system gracefully degrades processing quality when monthly quota is exceeded, without failing entirely.

**Evidence artifact(s):**  
To be added during implementation

**Command or procedure:**

1. Reset DynamoDB `QuotaTracking` table to 0 processed images for current month
2. Run automated test script: `npm run test:degradation`
   - Script uploads 50 test images sequentially
   - Script records response for each upload (processing mode selected)
3. Attempt 51st upload manually via UI
4. Query CloudWatch Logs: `aws logs filter-log-events --log-group-name /aws/lambda/platformImageProcessor --filter-pattern "processing_mode"`
5. Export DynamoDB table state: `aws dynamodb scan --table-name QuotaTracking`
6. Screenshot UI showing error message for 51st upload

**Success criteria:**

- Images 1-30: Response contains 5 output URLs (instagram-post, instagram-story, twitter-post, linkedin-post, tiktok)
- Images 31-45: Response contains 2 output URLs (instagram-post, twitter-post only)
- Images 46-50: Response contains 1 output URL (thumbnail only)
- Image 51: Response is HTTP 429 or 403 with error message "Monthly quota exceeded. Resets on [date]."
- CloudWatch logs show mode transitions at images 31, 46, and 51
- DynamoDB `processedCount` field equals 50 after test completion

---

## Claim 2: Platform-Specific Optimization

**Claim:**  
Processed images meet platform requirements and are optimized for file size without visible quality loss.

**Evidence artifact(s):**  
To be added during implementation

**Command or procedure:**

1. Upload test image (high-resolution, 5000x3000px JPEG) via UI
2. Download all generated outputs
3. Run automated dimension tests: `npm run test:dimensions`
   - Jest test suite validates each output file
   - Checks: width, height, format, file size, quality metrics
4. Manual platform validation:
   - Upload `instagram-post.jpg` to Instagram web interface
   - Upload `twitter-post.jpg` to Twitter web interface
   - Upload `linkedin-post.jpg` to LinkedIn web interface
   - Upload `tiktok.jpg` to TikTok web interface
   - Screenshot successful upload confirmation for each
5. Visual inspection: Open each processed image on mobile device, zoom to check for compression artifacts

**Success criteria:**

- **Automated tests pass:**
  - Instagram Post: 1080x1080px, JPEG, < 8MB
  - Instagram Story: 1080x1920px, JPEG, < 8MB
  - Twitter Post: 1600x900px, JPEG, < 5MB
  - LinkedIn Post: 1200x627px, JPEG, < 5MB
  - TikTok: 1080x1920px, JPEG, < 8MB
- **Manual validation:**
  - All platforms accept uploads without cropping or error messages
  - No platform displays "unsupported format" or "resolution too low" warnings
- **Visual quality:**
  - No visible banding, blockiness, or compression artifacts when zoomed to 200% on mobile
  - Images appear sharp and professionally formatted

---

## Claim 3: Zero-Cost Operation

**Claim:**  
The system operates within AWS free tier limits, incurring $0 monthly cost at 50 images/month usage.

**Evidence artifact(s):**  
To be added during implementation

**Command or procedure:**

1. Process exactly 50 images over one calendar month (February 2026)
2. At month-end (March 1-2, 2026), check AWS billing:
   - Navigate to AWS Billing Dashboard
   - Screenshot "Month-to-Date Spend" for February
   - Download detailed billing report as CSV
3. Check AWS Cost Explorer:
   - Filter by service (Lambda, S3, DynamoDB)
   - Screenshot cost breakdown by service
   - Export cost data as JSON
4. Check Free Tier usage:
   - Navigate to AWS Free Tier dashboard
   - Screenshot usage percentages for Lambda, S3, DynamoDB
   - Verify all services under 15% of free tier limit
5. Query CloudWatch for actual usage metrics:
   - Lambda invocations: `aws cloudwatch get-metric-statistics --namespace AWS/Lambda --metric-name Invocations --dimensions Name=FunctionName,Value=platformImageProcessor`
   - S3 requests: Check S3 bucket metrics in console
   - DynamoDB operations: Check table metrics in console

**Success criteria:**

- AWS billing statement shows $0.00 total cost for February 2026
- No line items for Lambda compute, S3 storage, S3 requests, or DynamoDB operations (all covered by free tier)
- Acceptable variance: Up to $0.50 if testing exceeded 50 images or incurred data transfer costs
- Free tier usage dashboard shows:
  - Lambda: < 1% of 1M requests used
  - S3 Storage: < 10% of 5GB used
  - S3 Requests: < 15% of 2,000 PUT requests used
  - DynamoDB: < 1% of 25GB storage used
- CloudWatch metrics confirm expected usage (approximately 250 Lambda invocations, 500MB S3 storage)

---

## Evidence Collection Timeline

**Week 1-2:** Setup infrastructure, implement basic processing  
**Week 3:** Collect Claim 2 evidence (platform validation)  
**Week 4:** Collect Claim 1 evidence (degradation testing)  
**Week 5-6:** Collect Claim 3 evidence (billing verification)  
**Week 6:** Compile all evidence, create final evidence summary document

---

## Notes on Evidence Collection

- All evidence artifacts will be stored in `evidence/receipts` directories in the Git repository
- Screenshots will be PNG format with timestamps in filename
- JSON/CSV exports will include collection timestamp in metadata
- CloudWatch logs will be exported and committed to repo (sanitized of any sensitive data)
- Manual platform uploads will be performed on a single test day (Week 3) to minimize ongoing maintenance
- If any claim fails verification, will document the failure and either fix the implementation or revise the claim

---

## Revision History

**v1.0 - 2026-02-03:** Initial evidence plan  
(Future revisions will be documented here as procedures are refined during implementation)
