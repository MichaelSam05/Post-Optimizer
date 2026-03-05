# Red-bar expected failure

# Red-Bar Expected Failure: Quota Degradation Test

**Date:** 2026-02-15  
**Test File:** `tests/redbar/test_quota_degradation.test.js`  
**Claim:** Claim 1 - Resource-Constrained Degradation

---

## Test:

**Command to run:**

```bash
npm run test tests/redbar/quota.test.js
```

**What it tests:**
The quota checking logic that determines processing mode (FULL/REDUCED/THUMBNAIL/REJECT) based on monthly image count.

**Specific test cases:**

1. When quota count = 51 → system should REJECT upload with error message
2. When quota count = 46 → system should select THUMBNAIL mode (1 platform, 60% quality)
3. When quota count = 31 → system should select REDUCED mode (2 platforms, 75% quality)
4. When quota count = 15 → system should select FULL mode (5 platforms, 90% quality)

---

## Enforcement point:

**Location:** `lambda/platformImageProcessor/lib/quota-check.js`

**Function:** `checkQuotaAndSelectMode(userId, month, currentCount)`

**What it enforces:**
Before Lambda processes any image, it must call this function to check the current quota count from DynamoDB and return the appropriate processing mode. This is where the degradation decision "bites" - no image gets processed without passing through this check.

**Control mechanism:**

- Reads `currentCount` parameter (from DynamoDB query)
- Applies threshold logic (30/45/50 image cutoffs)
- Returns mode object with allowed/denied flag and processing parameters

---

## Expected failure (why it should fail now):

**Images of actual failure output:** `evidence\redbar_fails`

**Why this is expected:**
This is a red-bar test written before implementation. The test defines what the quota-check module should do, but the actual code doesn't exist yet. This follows test-driven development: write the test first (red), then implement to make it pass (green).

---

## Next verification step:

**Implementation (Week 4-5):**

1. Implement `quota-check.js` with threshold logic (30/45/50)

**Green-bar verification:**
Run the same test command:

```bash
npm run test tests/redbar/quota.test.js
```

**Expected green output:**

```
PASS  tests/redbar/test_quota_degradation.test.js
  ✓ Should reject upload when quota exceeds 50 (3 ms)
  ✓ Should select THUMBNAIL mode when quota is 46 (2 ms)
  ✓ Should select REDUCED mode when quota is 31 (1 ms)
  ✓ Should select FULL mode when quota is 15 (2 ms)

Tests: 4 passed, 4 total
```

**Evidence artifacts:**

- Screenshot of green test results → `evidence\redbar_fails`
- Screenshot of green test results → [To be added after implementation]

---

**Commit hash (red-bar state):** [To be added after committing test]
