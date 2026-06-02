# CPSC 436C - Student work repo

This repository is the single locus of truth for your course work artifacts: designs, evidence, reflections, and capstone contributions.

## Required: signed commits

All commits that you push must be signed (git commit -S). GPG or SSH signing is acceptable.

This repo ships with git hooks that reject unsigned pushes and maintain the capstone team pointer.

## Evidence first

Evidence is required for claims. Use:
- evidence/index.json as the manifest of evidence blocks (command, output, timestamp, commit).
- evidence/ for receipts, logs, screenshots, and outputs.

## Proposal

# Capstone Proposal: Social Media Image Optimizer

**Student:** Michael Sam  
**Course:** CPSC 436c - Cloud Computing Capstone  
**Date:** February 3, 2026  
**Revised:** February 24, 2026 (addressing peer feedback)

---

## Problem Framing

### The Core Problem

Content creators waste significant time manually resizing the same image multiple times to meet platform-specific requirements. Each social media platform demands different dimensions and aspect ratios:

- Instagram posts require 1080x1080 (square)
- Instagram stories need 1080x1920 (vertical)
- Twitter optimizes for 1600x900 (landscape)
- LinkedIn prefers 1200x627 (horizontal)
- TikTok uses 1080x1920 (vertical)

### Current State

Users face three equally unsatisfying options:

1. **Manual resizing** using Photoshop/GIMP (free but tedious, 15+ minutes per upload session)
2. **Subscription tools** like Canva Pro ($12.99/month) or Buffer ($15-99/month) that are overkill for simple resizing
3. **Platform-by-platform uploads** using native apps (time-consuming, inconsistent quality)

### The Opportunity

A serverless image processing pipeline that generates all platform-optimized versions from a single upload, operating at zero cost within AWS free tier limits.

### Why This is a Cloud Computing Problem

This problem is inherently cloud-shaped:

- **Elastic compute:** Image processing is bursty and parallelizable
- **Serverless economics:** Pay-per-use makes sense for sporadic uploads
- **Resource constraints:** Free tier limits force real tradeoff decisions
- **Operational complexity:** Managing state, quotas, and graceful degradation under constraint

The learning comes not from the image processing itself, but from **operating a useful service under hard resource limits**.

---

## Stakeholders and Empty Chair

### Primary Stakeholder: The Content Creator

**Who they are:**

- Social media managers at small businesses
- Independent content creators (YouTubers, influencers, educators)
- Students building personal brands
- Anyone posting to 2+ platforms regularly

**What they care about:**

- Speed (minimize time spent on image prep)
- Cost (avoid yet another subscription)
- Quality (platform-optimized outputs look professional)
- Reliability (it works when they need it)

**What they don't care about:**

- How Lambda works
- Whether DynamoDB is eventually consistent

### The Empty Chair: Future Me (6 Months from Now)

**Why this matters:**
The "empty chair" at the design table represents the version of me who will encounter this system in the wild, after I've forgotten the implementation details.

**What future-me needs to know:**

- Why did I choose these specific quota thresholds (30/45/50)?
- What happens when a user hits degradation and complains?
- Why does the system sometimes queue images instead of rejecting them?
- What tradeoffs did I make that affect user trust?

**The test:**
If I can't explain these decisions to someone six months from now without looking at my code, I haven't understood the system deeply enough.

**How I'll address this:**

- Document every major decision in `DECISIONS.md` with date and rationale
- Write commit messages that explain "why," not just "what"
- Include failure scenarios in my final video: "Here's what happens when..."

---

## Data and Privacy

### What Data the System Handles

**User-uploaded images:**

- Original high-resolution files (potentially 5-20 MB each)
- EXIF metadata (location, device info, timestamps)
- Processed variants (5 platform-optimized versions per upload)

**Operational data:**

- User ID (for quota tracking)
- Upload timestamps
- Processing logs (which sizes generated, processing time)
- Quota consumption metrics

### Privacy Posture: Minimal

**What I'm NOT building:**

- No user authentication system (single demo user for capstone)
- No social media integrations (no posting on behalf of users)
- No long-term storage of originals (delete after processing)
- No analytics on image content (no ML/AI analysis)
- No sharing features (no multi-user access)

**What I AM protecting:**

- EXIF metadata stripping (remove location data before storage)
- Temporary storage only (originals deleted within 24 hours)
- No third-party services (all processing happens in my AWS account)

### Key Privacy Decision: Retention Policy

**The tradeoff:**

- **Option A:** Keep originals forever → allows reprocessing if I add new platforms, but increases storage costs and privacy risk
- **Option B:** Delete originals after 24 hours → reduces privacy risk and storage costs, but users must re-upload for new platforms

**My commitment:** Delete originals after 24 hours. Processed variants kept for 7 days.

**Why:** This is a capstone project with a single user (me). Long-term storage adds complexity without pedagogical value. The interesting learning is in the processing pipeline, not the archival system.

**How I'll verify this works:**

- S3 lifecycle policy auto-deletes originals (declarative, testable)
- CloudWatch alarm if originals folder size grows unexpectedly
- Manual audit: check S3 bucket weekly during development

### Data Handling Under Degradation

**Open question:** When quota is exceeded and images are queued for next month, where do they live?

**Option A:** Store in S3 with "pending" tag → costs storage, preserves user intent  
**Option B:** Reject immediately, user must re-upload → zero storage cost, worse UX

**Leaning toward:** Option A for now, may revise if storage becomes constraint.

---

## Scope & Constraints

### Project Scope (Single-User MVP)

This is a **single-user MVP** with the demo user being me (the developer) for capstone evaluation purposes.

**What this means:**

- Total quota is 50 images/month system-wide (not per-user)
- No authentication or user management
- No multi-tenancy considerations in v1

**Multi-user extension path:**

- DynamoDB schema already supports per-user quota (partition key = `userId`)
- If scaled to multiple users: quota would be 50 images/user/month, not 50 total
- Would require adding authentication (Cognito) and user-specific S3 prefixes
- **Not implementing in v1** to maintain focus on core learning (quota management and degradation)

---

## Constraints and Trade-offs

### Primary Constraint: AWS Free Tier Economics

**The hard limits:**

- Lambda: 1M requests/month, 400k GB-seconds compute
- S3: 5 GB storage, 2k PUT requests, 20k GET requests
- DynamoDB: 25 GB storage, 25 read/write capacity units

**My artificial limit:** 50 images/month

**Why this constraint matters:**
This isn't arbitrary. Real production systems face cost constraints, and cloud architects must design for graceful degradation. By imposing a quota, I force myself to answer: "What happens when resources run out?"

### Trade-off #1: Unlimited Processing vs. Zero Cost

**The decision:**

> "We deliberately sacrificed **unlimited image processing** to preserve **zero-cost operation within AWS free tier**, which forced users to accept **degraded quality after 30 images/month** or wait for monthly quota reset."

**What this costs:**

- Users hitting quota see reduced functionality
- Bad UX if degradation isn't communicated clearly
- Potential "surprise" when users don't expect limits

**What this preserves:**

- Guaranteed $0 monthly cost
- System stability (no runaway spending)
- Learning opportunity (designing degradation logic)

**How I'll measure the cost:**

- Track how often degradation mode activates
- Log user behavior: do they stop uploading? Do they queue images?
- Document in final reflection: "X% of test uploads hit degradation"

### Trade-off #2: Quality vs. Quota Extension

**The decision (degradation tiers):**

| Mode          | Image Count | Platforms Generated | JPEG Quality | Specific Outputs                                                                                                     |
| ------------- | ----------- | ------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Full**      | 0-30        | All 5 platforms     | 90%          | Instagram Post (1080x1080), Instagram Story (1080x1920), Twitter (1600x900), LinkedIn (1200x627), TikTok (1080x1920) |
| **Reduced**   | 30-45       | 2 platforms only    | 75%          | Instagram Post (1080x1080), Twitter (1600x900)                                                                       |
| **Thumbnail** | 45-50       | 1 preview           | 60%          | Single 400px-wide thumbnail                                                                                          |

**What this costs:**

- Users in "reduced mode" don't get all platforms they might need
- Quality reduction is visible (larger file sizes, compression artifacts)
- Complexity: three different code paths instead of one

**What this preserves:**

- Extended usability (50 images vs. 30 images per month)
- Explicit tradeoff visibility (users see quality reduction)
- Learning: implementing conditional processing based on state

**Alternative I considered:**
"Hard stop at 30 images, reject everything after" → simpler code, worse UX

**Why I rejected it:**
Doesn't teach graceful degradation. The interesting question is "how do you serve _some_ functionality when resources are limited?"

### Trade-off #3: Platform Completeness vs. Scope

**What I'm NOT implementing:**

- Video processing (images only)
- Advanced formats (no PNG, WebP, AVIF)
- Editing features (no filters, text, cropping)
- Multi-user authentication

**Why:**
Depth over breadth. The capstone rubric explicitly values "going deep on one thing" over "surface-level everything."

**What I'm going deep on:**

- Image processing optimization (Sharp library, compression algorithms)
- Quota management under constraint
- Graceful degradation design patterns
- Cost modeling and estimation

**The conscious sacrifice:**
"We prioritized robust quota management over format flexibility, which means users can't get PNG outputs even when they need transparency."

### Constraint: Lambda Timeout (15 minutes max)

**What this forces:**

- Large images (20+ MB) might timeout
- Need input validation: reject uploads >10 MB before processing
- Alternative: split processing into multiple Lambda invocations (more complex)

**Expected learning:**
I'll discover the timeout limit empirically (upload progressively larger images until one fails). This is "real resistance" — the system pushes back.

---

## Intended Claims (Summary)

These are the testable claims I commit to demonstrating by the end of the capstone. Each follows the **Clause-Control-Test (CCT)** pattern.

### Claim 1: Resource-Constrained Degradation

**Clause:**  
"The system gracefully degrades processing quality when monthly quota is exceeded, without failing entirely."

**Control:**  
DynamoDB quota counter increments on each upload. Lambda checks counter before processing and selects mode: full (0-30), reduced (30-45), thumbnail (45-50), or reject (50+).

**Test:**  
Edit: Selectively uploaded images with tweaked quota counts each upload to showcase the different modes. Attempt 51st upload; verify rejection with clear error message

---

### Claim 2: Platform-Specific Optimization

**Clause (Revised):**  
"Processed images meet platform requirements and maintain JPEG quality ≥80% with SSIM score ≥0.90 compared to original."

**Control:**  
Sharp library configured per platform with exact dimensions. JPEG quality set to 80-90% depending on degradation mode. Automated tests verify output dimensions, format, file size, and SSIM score.

**Test:**

- **Automated:** Jest tests verify each output matches specifications (1080x1080 for Instagram, 1600x900 for Twitter, etc.), verify file type is jpeg and the file size is below a specific amount (see test)
- **Manual validation:** Upload generated images to each actual platform to verify acceptance

---

### Claim 3: Zero-Cost Operation

**Clause:**  
"The system operates within AWS free tier limits, incurring $0 monthly cost at 50 images/month usage."

**Control:**  
Quota hardcoded at 50 images/month. AWS free tier provides: 1M Lambda requests, 5 GB S3, 2k PUT requests. Processing 50 images requires ~250 Lambda invocations, ~500 MB S3, ~250 PUT requests (well under limits).

**Test:**  
Process 50 images over one month. Check AWS billing dashboard at month-end. Verify total cost = $0.00. Verify no usage-based charges for Lambda, S3, or DynamoDB.

---

## Technology Stack

**Frontend:** Next.js 15.x (latest stable, App Router), Tailwind CSS  
**Backend:** AWS Lambda (Node.js 18.x), S3, DynamoDB, IAM  
**Image Processing:** Sharp library (high-performance, native Node.js)  
**Infrastructure as Code:** AWS CLI + manual console

### Technology Justifications

**Why DynamoDB over RDS:**

1. **Simple key-value use case:** Only tracking `userId` + `month` → `processCount`, no relationships needed
2. **Better free tier:** 25GB storage vs 20GB for RDS
3. **Faster single-record lookups:** No query planning overhead for simple gets
4. **No server management:** Fully serverless, no capacity planning

If this project required analytics across users or complex queries (e.g., "which users uploaded the most in Q1?"), RDS might be reconsidered. For quota tracking, DynamoDB is simpler and cheaper.

**Why Next.js 15.x:**

- Latest stable version with security patches (avoiding known vulnerabilities in v14)
- App Router for file-based routing
- Built-in API routes for upload/download endpoints
- React Server Components for performance

---

## Open Questions (To Be Explored)

1. **Quota reset behavior:** Do queued images auto-process on the 1st, or require user action?
2. **Platform selection:** Should users choose which platforms they need, or always generate all 5?
3. **Degradation transparency:** Should reduced-quality images have visible watermarks/badges?
4. **Failure handling:** If Lambda times out mid-processing, does quota counter increment?
5. **SSIM threshold:** Is 0.90 achievable at 80% JPEG quality, or do I need to adjust?

These questions will be answered through implementation and documented in `DECISIONS.md`.

---

## Revision History

**v1.0 - 2026-02-03:** Initial proposal  
**v1.1 - 2026-02-24:** Addressed peer feedback

- Added concrete processing mode specifications table
- Revised Claim 2 to use measurable SSIM metric (≥0.90)
- Added DynamoDB vs RDS justification
- Added explicit single-user MVP scope section
- Updated to Next.js 15.x for security


## Directory map

- ai/ - GenAI interaction log(s)
- docs/ - claims, CCT, ethics ledger, proposal, evidence plan, reflections (see docs/README.md)
- capstone/ - individual capstone work + team pointer
- evidence/ - receipts and evidence index
- tools/ - repo self-check tools
- tests/redbar/ - red-bar tests tied to enforcement points
- githooks/ - hooks enforcing signed-push + team pointer update
