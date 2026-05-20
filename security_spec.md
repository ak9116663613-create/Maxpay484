# Security Specification

## 1. Data Invariants
- A chat session (`Chat`) must have a valid `userId`.
- Messages (`Message`) must be linked to a valid `chatId`.
- Only `owner` of the chat or `admin` can read/write to messages.

## 2. The "Dirty Dozen" Payloads (Examples)
1. User trying to write to someone else's chat.
2. User trying to modify a chat status (should be restricted).
3. Payload with invalid timestamp format.
4. Payload with invalid `role`.
5. Empty message text.
6. Payload with too large ID.
7. Attempting to list all chats as a non-admin.
8. Updating a finalized chat status.
9. Ghost fields in message.
10. Spoofing ownerId in chat creation.
11. Admin trying to update a message maliciously (admin should only bridge).
12. Attempting PII access on non-owned chat.

## 3. The Test Runner
[To be implemented in firestore.rules.test.ts]
