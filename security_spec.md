# INTERVIEWIQ Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId` (`ownerId == request.auth.uid && userId == request.auth.uid`).
2. Write operations require verified identity (`request.auth != null && request.auth.token.email_verified == true`).
3. Every document ID matches `^[a-zA-Z0-9_\-]+$` and is `<= 128` characters.
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Once an `InterviewSession` reaches `status == 'completed'`, it is terminal and cannot be modified via client updates (only deleted by the owner).
6. Every array is bounded by an explicit max size and checks element type on index 0 when non-empty.
7. Every string field is bounded by an explicit `maxLength` synchronized with `firebase-blueprint.json`.

## Dirty Dozen Adversarial Payloads
1. Cross-user profile read by another signed-in user -> DENIED
2. Unverified email attempting to create `/users/{uid}` -> DENIED
3. Creating profile with mismatched `ownerId != request.auth.uid` -> DENIED
4. Shadow field injection (`isAdmin: true`) on profile create -> DENIED
5. Oversized `name` (500 chars) on profile update -> DENIED
6. Client-spoofed `createdAt` timestamp (not `request.time`) -> DENIED
7. Invalid `experienceLevel: "Guru"` enum value -> DENIED
8. Creating `InterviewTurn` under a non-existent or foreign `interviewId` -> DENIED
9. Updating a completed `InterviewSession` to change `overallScore` -> DENIED
10. Injecting 30 items into `technologies` array (max 25) -> DENIED
11. Malicious 200-char document ID containing special characters -> DENIED
12. Unscoped `list` query against another user's `/interviews` -> DENIED
