# Social Media Image Optimizer: Capstone Report

**Student:** Michael Sam  
**Course:** CPSC 436c - Cloud Computing Capstone  
**Submission Date:** April 9, 2026  
**Code Freeze Commit:** `2521564`

---

## Executive Summary

This capstone implements a serverless image processing pipeline that generates platform-optimized social media images from a single upload, operating entirely within AWS free tier limits ($0/month at 50 images/month quota). The system demonstrates resource-constrained design through graceful degradation: when monthly quota is exceeded, the system reduces output quality and platform coverage rather than failing entirely.

The project prioritizes **operational learning over feature breadth**, focusing deeply on three areas: quota management under constraint, graceful degradation patterns, and zero-cost architecture. All three primary claims are proven through automated testing and AWS billing evidence.

---

## 1. Problem Framing and Stakeholders

### The Core Problem

Content creators waste significant time manually resizing the same image multiple times to meet platform-specific requirements. Each social media platform demands different dimensions:

- Instagram: 1080x1080 (square), 1080x1920 (story)
- Twitter/X: 1600x900
- LinkedIn: 1200x627
- TikTok: 1080x1920

Current solutions are unsatisfying:

- **Manual resizing** (Photoshop/GIMP): 15+ minutes per upload session, tedious
- **Subscription tools** (Canva Pro $12.99/mo, Buffer $15-99/mo): overkill for simple resizing
- **Platform-by-platform uploads**: inconsistent quality, time-consuming

### Why This Is a Cloud Computing Problem

This problem is inherently cloud-shaped because it forces real architectural and economic tradeoffs:

- **Elastic compute**: image processing is bursty and parallelizable
- **Serverless economics**: pay-per-use aligns cost with actual usage
- **Resource constraints**: free tier limits ($0 budget) force deliberate degradation
- **Operational complexity**: managing state, quotas, and graceful failure under hard constraints

### Stakeholders

**Primary Stakeholder: Content Creator**

- Social media managers at small businesses
- Independent creators (YouTubers, influencers, educators)
- Students building personal brands
- Anyone posting to 2+ platforms regularly

**Care about:** speed (minimize time), cost (avoid subscriptions), quality (professional output), reliability  
**Don't care about:** implementation details (Lambda, DynamoDB)

**The Empty Chair: Future Me (6 Months)**

The "empty chair" at the design table represents maintenance and operational questions future-self will ask:

- _Why these specific quota thresholds (30/45/50)?_
- _What happens when users hit degradation and complain?_
- _Why does the system queue some images instead of rejecting?_
- _What tradeoffs affect user trust?_

All decisions are documented in [DECISIONS.md](docs/DECISIONS.md) and commit messages explain "why," not just "what."

### Data Handling and Privacy

**Data collected:**

- User-uploaded images (5-20 MB originals)
- EXIF metadata (location, device, timestamps)
- Processed variants (5 platform-optimized versions per upload)
- Operational data (quota tracking, processing logs)

**Privacy posture: Minimal**

- No user authentication (single demo user)
- No social media integrations
- No long-term storage
- EXIF metadata stripped before storage
- Originals deleted after 24 hours, processed images after 7 days (S3 lifecycle policy)

**Ethical Decision:** Transparent quota enforcement (HTTP 429 hard rejection) over silent queueing — preserves user trust at the cost of UX friction. Documented in [ethics_ledger_v1.md](docs/ethics_ledger_v1.md).

---

## 2. Architecture and Trade-offs

### System Architecture

```
User (Next.js UI)
    ↓ [upload image]
S3 (originals bucket)
    ↓ [event trigger]
Lambda (platformImageProcessor)
    ↓ [check quota] → DynamoDB (qota-tracking)
    ↓ [process image] → Sharp (resize + compress)
    ↓ [upload results]
S3 (processed bucket)
    ↓ [signed URL]
User [download]
```

**User flow steps:**

1. User selects image in UI
2. Next.js uploads to S3 (originals)
3. S3 triggers Lambda automatically
4. Lambda checks quota in DynamoDB
5. Lambda processes with Sharp (5 platform sizes)
6. Lambda uploads to S3 (processed)
7. Lambda increments quota counter
8. UI displays download links with signed URLs
9. User downloads platform-specific images

### Cloud Services and Rationale

| Service             | Purpose                   | Why Chosen                                                                                             |
| ------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| **S3**              | Image storage (2 buckets) | Durable, native event triggers for Lambda, lifecycle policies for auto-cleanup, well within free tier  |
| **Lambda**          | Image processing engine   | Event-driven scaling, pay-per-invocation, 15-minute timeout suitable for image work                    |
| **DynamoDB**        | Quota tracking by month   | Serverless, low-latency key-value lookups, composite key (userID + month) auto-resets quota each month |
| **Sharp** (Node.js) | Resize/compress           | Built on libvips, fastest image library in Node.js, execution time directly affects Lambda cost        |
| **Next.js**         | Frontend + API routes     | Keeps AWS credentials server-side, sealed S3 upload signing, generates download URLs                   |

### Key Architectural Decisions (ADRs)

**ADR-1: Degradation Tiers Instead of Hard Stop at 30 Images**

Early design considered rejecting all images after quota exhaustion. Instead, implemented three degradation modes to extend usability:

| Mode          | Image Count | Platforms | Quality | Output                                           |
| ------------- | ----------- | --------- | ------- | ------------------------------------------------ |
| **FULL**      | 0-29        | All 5     | 90%     | Instagram post, story, Twitter, LinkedIn, TikTok |
| **REDUCED**   | 30-44       | 2         | 75%     | Instagram post, Twitter only                     |
| **THUMBNAIL** | 45-49       | 1         | 60%     | Single 400px-wide preview                        |
| **REJECT**    | 50+         | 0         | —       | HTTP 429 with no processing                      |

_Rationale:_ Forces elegant degradation design pattern — a key cloud learning. Hard stop would be simpler but loses learning opportunity.

**ADR-2: Two S3 Buckets (Originals + Processed)**

Separates concerns: originals stay in one bucket, processed outputs in another. Prevents accidental overwrites, enables independent IAM permissions and lifecycle policies.

**ADR-3: DynamoDB Composite Key (userID + month) for Auto-Reset**

Instead of scheduled jobs to reset quotas, the schema itself resets monthly. Each month produces a new DynamoDB row, so the counter naturally rolls over. No Lambda scheduler needed = simpler operations.

**ADR-4: Transparent Quota Enforcement (HTTP 429 vs. Silent Queue)**

When 51st image arrives, return immediate rejection instead of queuing for next month. Ethical choice: visible constraint > hidden queue (which implies false promise of processing). UX cost accepted for transparency.

### Trade-offs Accepted

**Trade-off #1: Unlimited Processing vs. Zero Cost**

- **Sacrificed:** No limit on image processing
- **Preserved:** $0 monthly cost within free tier
- **Cost:** Quota degradation, poor UX if not communicated

**Trade-off #2: Quality vs. Quota Extension**

- **Sacrificed:** Full quality after 30 images
- **Preserved:** 50 usable images/month instead of 30
- **Cost:** Multiple code paths, visible quality drops

**Trade-off #3: Platform Completeness vs. Scope**

- **Sacrificed:** Video, PNG, WebP, AVIF, user preferences, multi-tenancy
- **Preserved:** Depth on quota management and graceful degradation
- **Cost:** Limited output flexibility

**Constraint:** Lambda 15-minute timeout forces input validation (reject >10 MB uploads).

---

## 3. Clause→Control→Test Evidence

All claims use the CCT (Clause→Control→Test) framework for testability. Results as of code freeze commit `2521564` (March 28, 2026, 19:42:42 UTC-07:00).

### Claim 1: Resource-Constrained Degradation

**Clause:**  
The system gracefully degrades processing quality when monthly quota is exceeded, without failing entirely.

**Control:**  
Quota hardcoded at 50 images/month. Lambda processes images via S3 event trigger. DynamoDB quota checks select mode before processing: FULL (0–29) → REDUCED (30–44) → THUMBNAIL (45–49) → REJECT (50+). As noted in the feedback for the code freeze these thresholds were arbitrarally chosen without empirical reasoning. They were selected to demonstrate all three degradation modes within a reasonable number of uploads (50) while preserving a meaningful number of FULL-quality outputs (30).

**Test Result: ✅ PROVEN**

| Threshold | Expected Output    | Actual Result                                 |
| --------- | ------------------ | --------------------------------------------- |
| 0–29      | 5 platform files   | ✅ Instagram post, story, X, LinkedIn, TikTok |
| 30–44     | 2 platform files   | ✅ Instagram post, X only                     |
| 45–49     | 1 thumbnail        | ✅ 400x400 preview at quality 60              |
| 50+       | HTTP 429 rejection | ✅ Rejected, no processing                    |

**Evidence Location:**

- `evidence/receipts/capstone-cloud-infra/FULL-Quota-Images`
- `evidence/receipts/capstone-cloud-infra/REDUCED-Quota-Images`
- `evidence/receipts/capstone-cloud-infra/THUMBNAIL-Quota-Images`

**Verification Command:**

```bash
npx jest bulkUploadWithProcessing.test.js --forceExit
```

**Enforcement Point:** [lambda/platformImageProcessor/index.mjs](lambda/platformImageProcessor/index.mjs) — `getQuotaMode()` reads DynamoDB counter; `getImageSizes()` returns platform specs per mode.

**Commit:** `99dae5e` (March 25, 2026)

### Claim 2: Platform-Specific Optimization

**Clause:**  
Processed images meet platform requirements and maintain JPEG quality with correct dimensions per platform specification.

**Control:**  
Sharp library configured with exact target dimensions. JPEG quality set to 90% (FULL), 75% (REDUCED), or 60% (THUMBNAIL) per degradation mode. Output verified by Jest test suite.

**Test Result: ✅ PROVEN**

| Platform        | Required Dimensions | Actual Output | Status |
| --------------- | ------------------- | ------------- | ------ |
| Instagram Post  | 1080×1080px, JPEG   | 1080×1080     | ✅     |
| Instagram Story | 1080×1920px, JPEG   | 1080×1920     | ✅     |
| X (Twitter)     | 1600×900px, JPEG    | 1600×900      | ✅     |
| LinkedIn Post   | 1200×627px, JPEG    | 1200×627      | ✅     |
| TikTok          | 1080×1920px, JPEG   | 1080×1920     | ✅     |
| Thumbnail       | 400×400px, JPEG     | 400×400       | ✅     |

All outputs valid JPEG format, dimensions exact per spec.

**Evidence Location:**  
`evidence/receipts/capstone-cloud-infra/output-image-test-pass`

**Verification Command:**

```bash
npx jest output-image.test.js
```

**Enforcement Point:** [lambda/platformImageProcessor/index.mjs](lambda/platformImageProcessor/index.mjs) — Sharp resize operations in `getImageSizes()`.

**Commit:** `2521564` (March 28, 2026)

**Test Deviations:**

- **SSIM removed:** Original plan tested SSIM ≥ 0.90 quality metric, but SSIM requires pixel-aligned images. Cross-aspect-ratio resizes produced meaningless 0.17–0.62 scores regardless of quality. Removed in favor of objective dimension + format checks.
- **File size check removed:** THUMBNAIL mode intentionally produces ~16 KB at quality 60 — correct behavior penalized by arbitrary 50 KB threshold. Removed.

### Claim 3: Zero-Cost Operation

**Clause:**  
The system operates within AWS free tier limits, incurring $0 monthly cost at 50 images/month usage.

**Control:**  
Lambda processes images within 1M requests/month limit (free tier). S3 usage stays within 5 GB storage + 2k PUT requests. DynamoDB well within free tier. S3 lifecycle policies auto-delete originals (24h) and processed images (7 days).

**Test Result: ✅ PROVEN**

**AWS Free Tier Headroom:**

- Lambda: ~250 invocations used of 1M free ✅
- S3 Storage: ~500 MB used of 5 GB free ✅
- S3 Puts: ~250 requests used of 2k free ✅
- DynamoDB: minimal units consumed ✅

**AWS Billing Evidence:**

```
Month-to-date charges: $0.00
Lambda compute:        $0.00
S3 storage/requests:   $0.00
DynamoDB operations:   $0.00
```

**Evidence Location:**  
`evidence/receipts/capstone-cloud-infra/aws-zero-cost` (screenshots from AWS Console Billing and Cost Explorer)

**Verification Command:**

```bash
npx jest bulkUploadWithProcessing.test.js --forceExit  # run twice
# Then: AWS Console → Billing and Cost Management → Bills
```

**Enforcement Point:** [lambda/platformImageProcessor/index.mjs](lambda/platformImageProcessor/index.mjs) — quota hardcoded at 50 images/month; S3 lifecycle policies on both buckets.

**Commit:** `2521564` (March 28, 2026)

---

## 4. Reliability, Cost, and Operability Insights

### Reliability Analysis

**What Worked:**

- S3 event triggers reliably invoke Lambda (AWS-managed, highly available)
- DynamoDB quota counter increments consistently
- Sharp image processing is deterministic — same input always produces same output dimensions/format
- Lifecycle policies on s3 bucketsreliably clean up old data after 5 days (post code freeze implementation) Evidence Locations: `evidence/receipts/capstone-cloud-infra/original-life-cycle-policy` and `evidence/receipts/capstone-cloud-infra/processed-life-cycle-policy` commit: `cea7bf0` (April 9, 2026)

**Known Gaps:**

- **Partial failure handling:** If Lambda times out mid-processing, quota counter may not increment. No idempotency keys or transactional writes implemented in v1.
- **Retry logic:** Failed Lambda invocations don't retry transparently. Users see failures if network drops during processing.
- **Concurrent uploads:** No check for simultaneous quota increments (race condition theoretically possible if two uploads happen in same millisecond).
- **Error observability:** CloudWatch logged but not surfaced to user in UI.

### Cost Analysis

**Free Tier Economics:**

Assuming 50 images/month at average 8 MB each:

| Service    | Free Tier | Usage (50img) | Headroom | Cost      |
| ---------- | --------- | ------------- | -------- | --------- |
| Lambda     | 1M req/mo | ~250 req      | 99.97%   | $0.00     |
| S3 Storage | 5 GB/mo   | ~500 MB       | 90%      | $0.00     |
| S3 Puts    | 2k req/mo | ~250          | 87.5%    | $0.00     |
| DynamoDB   | 25 GB/mo  | <1 GB         | >97%     | $0.00     |
| **Total**  | —         | —             | —        | **$0.00** |

**Scaling Beyond Free Tier:**

If usage grows 10x (500 images/month):

- Lambda: ~2,500 invocations still within 1M free tier ✅
- S3 Storage: ~5 GB — at free tier limit ⚠️
- S3 Puts: ~2,500 — exceeds 2k limit by 500 requests → $0.50/mo
- DynamoDB: still negligible

**At 2,000 images/month (40x scale):**

- Lambda: ~10k invocations, well within free → $0.00
- S3 Storage: ~20 GB → $0.47/month
- S3 Puts: ~10k requests → $5.00/month
- DynamoDB: still negligible
- **Total: ~$5.50/month** for 2,000 images (excellent per-image cost)

### Operability Insights

**How the System Runs:**

1. S3 upload triggers Lambda automatically (no manual intervention)
2. Lambda processes image, stores results, updates DynamoDB
3. S3 lifecycle policies run nightly (no cron jobs)
4. Monthly quota naturally resets (DynamoDB schema, not job)

**Operational Simplicity:**

- No servers to scale or patch
- No scheduled jobs (schema handles quota reset)
- S3 event triggers are idempotent by design (retries tolerated)
- All state lives in managed DynamoDB (no local state)

**Monitoring:**

- CloudWatch logs: `/aws/lambda/platformImageProcessor`
- CloudWatch alarms could trigger on error rates
- Manual: inspect S3 bucket sizes weekly (should track lifecycle cleanup)

**Known Operational Gaps:**

- **Quota transparency:** DynamoDB counter not visible to users in UI (only server logs)
- **Degradation visibility:** Users don't know they're in REDUCED/THUMBNAIL mode
- **Quota reset:** Manual reset required if month-year key needs adjustment (no UI for it)
- **Billing alerts:** No CloudWatch alarm if costs exceed $0.00 (catch runaway S3 usage)

---

## 5. Learning Reflection and Next Steps

### What Worked Well

1. **Graceful degradation forced real design thinking.** Building three code paths (FULL/REDUCED/THUMBNAIL) instead of a binary pass/fail taught me how systems degrade elegantly. This is applicable far beyond this project.

2. **Schema-driven quota reset.** Using DynamoDB's composite key (userID + month) to auto-reset quotas was elegant. No scheduled jobs, no state management. Schema is the source of truth.

3. **Ethical decisions documented.** The [ethics_ledger_v1.md](docs/ethics_ledger_v1.md) forced me to make tradeoffs visible. Transparent quota enforcement adds UX friction but builds user trust.

4. **Hard constraints force learning.** The $0 budget constraint was initially frustrating but revealed real cloud architecture lessons: how do you operate under resource limits? What breaks first? This is more valuable than unlimited resources.

### What Didn't Work

1. **SSIM quality metric.** Learned the hard way that SSIM assumes pixel-aligned images. Comparing cross-aspect-ratio resizes produces meaningless results. Removed from test suite. Lesson: choose metrics grounded in physics, not theory.

2. **Silent queuing temptation.** Early designs silently queued images when quota exceeded. Only after writing the [ethics_ledger_v1.md](docs/ethics_ledger_v1.md) did I realize this hides constraint from users. Changed course to HTTP 429 hard rejection. Lesson: transparency > convenience.

3. **Partial failure handling.** No idempotency in v1. If Lambda times out, users don't know if the image was processed. Would need DynamoDB conditional writes or external idempotency keys in production.

### Next Steps Should I Return to this Project (Not Implemented)

1. **User-driven platform selection.** Let users choose which platforms they need instead of generating all. Reduce processing time and storage.

2. **Reprocessing without re-upload.** Store originals for 30 days instead of 24 hours, allowing free reprocessing. Increases storage cost vs. privacy risk tradeoff.

3. **Degradation transparency in UI.** Show users which mode they're in and why. Watermark reduced-quality outputs. Surface quota status.

4. **Multi-user support.** Add Cognito authentication, per-user quotas (50 img/user/month), per-user S3 prefixes. Composite DynamoDB key already supports this.

5. **Advanced formats.** Add PNG (for transparency), WebP (smaller files), AVIF (future-proof). Sharp supports all.

6. **Robust error handling.** Implement idempotency key tracking in DynamoDB. Retry failed uploads transparently. Surface errors to user in UI.

7. **Scheduled cleanup validation.** CloudWatch alarm if S3 bucket unexpectedly grows (lifecycle policy failure). Prevent surprise storage costs.

### Key Learnings

- **Constraints are features.** The $0 budget wasn't a limitation — it was the entire learning opportunity. Systems designed for abundance teach nothing about tradeoffs.
- **Degradation is design.** Moving away from binary (works/fails) toward graduated response (FULL/REDUCED/THUMBNAIL/REJECT) produces more resilient and trustworthy systems.
- **Schema is operational logic.** Quota reset via DynamoDB schema is simpler and more maintainable than scheduled jobs.
- **Ethics lives in visibility.** Transparent constraints (HTTP 429, EXIF stripping, 24h deletion) force users and operators to make informed decisions.
- **Empirical discovery matters.** The SSIM failure taught me more than any theory — metrics must be grounded in the data domain.

### Alignment to Capstone Goals

This project prioritized **operational learning over feature breadth**:

- ✅ Demonstrates graceful degradation under resource constraint (hard problem, well-solved)
- ✅ Implements serverless architecture in production-like context
- ✅ Force real tradeoffs: quality vs. quota, transparency vs. convenience, retention vs. privacy
- ✅ Cost-conscious design ($0/month) applicable to real startups
- ✅ Documented decisions (commit messages, [DECISIONS.md](docs/DECISIONS.md), adr structure)

Future iterations should iterate on _depth_ in underexplored areas (multi-user, failure recovery, observability) rather than breadth (more platforms, more formats).

---

## References and Tools

**Code Repository:**

- [msam05](https://github.students.cs.ubc.ca/CPSC436C-2025W-T2/msam05) (frozen at commit `2521564`)

**Key Documentation:**

- [proposal.md](docs/proposal.md) — Problem framing and stakeholder analysis
- [DECISIONS.md](docs/DECISIONS.md) — All architecture decision records
- [ethics_ledger_v1.md](docs/ethics_ledger_v1.md) — Ethical decision log
- [cct_v2.md](docs/cct_v2.md) — Clause→Control→Test with actual results
- [claims.md](docs/claims.md) — Summary of three primary claims
- [evidence_plan.md](docs/evidence_plan.md) — Evidence collection procedure

**AI Tools Used:**

- GitHub Copilot (Claude Haiku 4.5) — During difficult points in development for code generation, debugging, and documentation with human review and editing.

**Commit History:**

- `99dae5e` (March 25, 2026) — Claim 1 evidence (degradation modes)
- `2521564` (March 28, 2026) — Claim 2 + Claim 3 evidence (images + billing)

---
