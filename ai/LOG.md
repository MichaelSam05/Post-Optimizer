# GenAI Log (Template)

If you choose not to use GenAI for a period, record \"No GenAI used\" with a brief note and date.

Date:
Goal:
Prompt summary:
Key output (1-2 lines):
Decision (adopted/rejected + why):
Evidence link (commit/issue/experiment):
Unknowns + next test:

## GenAI Log – Week 1

**Date:**  
2026-01-09

**Goal:**  
Deploy a minimal "Hello Cloud" webpage to a real cloud provider without using a VM.

**Prompt summary:**  
Asked how to deploy a simple static HTML "Hello Cloud" page to AWS and how to capture deployment evidence for a course submission.

**Key output (1–2 lines):**  
Use AWS S3 Static Website Hosting to deploy a static site without EC2 or containers.

**Decision (adopted/rejected + why):**  
Adopted: S3 Static Website Hosting because it minimizes operational complexity and cost for a trivial static webpage.

**Evidence link (commit/issue/experiment):**  
Signed commit adding AWS deployment evidence and receipt (commit: 88dd073).

**Unknowns + next test:**  
Unclear how AWS protects websites from botnet attacks by malicious users that want to intentionally force individuals out of the free tier into to the paid tier. Learn about how AWS protects against such attacks.

# GenAI Log – Week 3

**Date:** 2026-01-23

**Goal:**
Design manipulative ToS flow, refactor to ethical version for UX lab on dark patterns.

**Prompt summary:**
Asked for deceptive ToS acceptance flow targeting vulnerable users, then ethical refactor; requested dark pattern details despite refusals for school lab.

**Key output (1–2 lines):**
Provided ethical ToS markdown with granular consent options; refused manipulative version citing ethical/legal concerns.

**Decision (adopted/rejected + why):**
Accepted ethical version because it gave a good foundation to start.

**Evidence link (commit/issue/experiment):**
N/A (lab documentation)

**Unknowns + next test:**
No unknowns just a very interesting lab to think about

# GenAI Log – Week 5

**Date:** 2026-02-03

**Goal:**
Brainstorm capstone project idea that satisfies rubric requirements (resource constraints, substantive tradeoffs, real-world relevance).

**Prompt summary:**
Provided course rubric, project categories, and constraints (Next.js familiarity, AWS free tier, no spending money). Discussed budget-constrained media pipeline, pivoted to social media image optimizer to add resume value.

**Key output (1–2 lines):**
Generated complete project proposal (social media image optimizer with quota-based degradation), claims documentation (CCT format), ethics ledger, and evidence plan.

**Decision (adopted/rejected + why):**
Accepted output. Proposal frames academic constraint (resource quota) as real problem (content creator workflow) while staying within free tier and satisfying all rubric dimensions.

**Evidence link (commit/issue/experiment):**
To be added

**Unknowns + next test:**
Actual quota thresholds (30/45/50) may need revision during Week 3-4 testing. Will start implementation and see where system pushes back.
