# Peer Feedback Reflection

**Truth (what you think is correct + why):**
The feedback about being more specific with processing modes is spot-on. Saying "full, reduced, thumbnail" without defining what those mean makes my claims untestable. I need concrete specs like "full = 5 platforms at 90% quality, reduced = 2 platforms at 75%, thumbnail = 400px at 60%." My peer reviewer is right that vague labels don't help anyone verify my work.

**Indeterminacy (what you are unsure about + what evidence would reduce uncertainty):**
I'm genuinely unsure about the "no visible quality loss" claim. The reviewer said it as subjective, and they are right that I don't actually know if 85% JPEG quality avoids artifacts. I proposed SSIM >0.95 as a metric, but I have no idea if that's realistic. Evidence I need: process 10 test images at different quality levels (95%, 90%, 85%, 80%) and view them on mobile at 100% zoom to see where compression artifacts appear. Without empirical testing, I'm just guessing.

**Falsity (what I realized was wrong + how I changed):**
I was wrong about DynamoDB vs RDS justification. I chose DynamoDB because it felt simpler, but I never documented why. I also assumed single-user scope was obvious, but the multi-user quota question showed I need to be explicit about MVP limitations. Will add a "Scope & Constraints" section clarifying this is a single-user demo and explaining the DynamoDB choice.
