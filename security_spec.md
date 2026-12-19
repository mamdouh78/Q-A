# Security Specification — مِشْكاة (Egyptian Curriculum Study Q&A)

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}` and is accessible only when `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
2. Parent profile existence (`Master Gate`) is verified via `exists()` on `/users/{userId}` for subcollection writes (`customGrades`, `questions`, `progress`, `quizAttempts`) so orphaned sub-records cannot be created.
3. No PII email, phone, or address fields are persisted in Firestore profiles.
4. `ownerId` / `uid` must always equal `request.auth.uid` on create and remain immutable on update.
5. `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
6. All document IDs are validated by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
7. All strings, arrays (`options` max 4 items), and numeric bounds (`totalQuestions` 1..200, `scorePercent` 0..100, `correctAnswers <= totalQuestions`, `correctCount <= attemptsCount`) are enforced inside standalone `isValid[Entity]` helpers.
8. `quizAttempts` are immutable audit records: updates and deletes are denied from clients.
9. Shadow/ghost fields are blocked on create via `hasAll` + `hasOnly` and on update via `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated read** of `/users/userA/questions/q1` → `PERMISSION_DENIED`.
2. **Cross-user access**: `userB` attempting to list `/users/userA/progress` → `PERMISSION_DENIED`.
3. **Unverified email spoofing**: `email_verified: false` writing `/users/userA` → `PERMISSION_DENIED`.
4. **ID poisoning**: creating `/users/userA/questions/<150-char-junk-id>` → `PERMISSION_DENIED`.
5. **Owner spoofing**: `userA` creating question with `ownerId: "userB"` → `PERMISSION_DENIED`.
6. **Shadow field injection on create**: profile with extra `isAdmin: true` → `PERMISSION_DENIED`.
7. **Shadow field injection on update**: question update adding `verified: true` → `PERMISSION_DENIED`.
8. **Value poisoning on update**: updating `answer` with a 5000-character string → `PERMISSION_DENIED`.
9. **Array overflow**: question with `options` containing 10 elements → `PERMISSION_DENIED`.
10. **Forged timestamp**: creating `quizAttempt` with client-picked `createdAt` instead of `request.time` → `PERMISSION_DENIED`.
11. **Tampering with immutable quiz history**: updating `scorePercent` on existing `/users/userA/quizAttempts/a1` → `PERMISSION_DENIED`.
12. **Impossible progress math**: `correctCount: 5` while `attemptsCount: 2` → `PERMISSION_DENIED`.
