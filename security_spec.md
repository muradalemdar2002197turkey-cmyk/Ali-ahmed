# Security Specification & "Dirty Dozen" Payload-First TDD Spec

## Data Invariants
1. **User Identity Isolation**: A user profile at `/users/{userId}` can only be created or modified by the user with matching authenticated UID (`request.auth.uid == userId`).
2. **Channel Authenticity**: Messages in public rooms (`/channels/{channelId}/messages/{messageId}`) must have a valid `userId` exactly matching the authenticated UID, and fields like `userId` and `createdAt` must be immutable.
3. **Direct DM Isolation**: Direct chat rooms at `/direct_chats/{chatId}` and their message sub-collections can only be accessed or modified by authenticated users whose UIDs are inside the `participants` array.
4. **Temporal Consistency**: Message `createdAt` and profile `lastSeen` timestamps must be bound exactly to the secure server time `request.time`.
5. **No Spoofing or Hijacking**: No user can set or modify fields on behalf of another user. Keys must be strictly validated during updates using `affectedKeys().hasOnly()`.

---

## The "Dirty Dozen" Rogue Payloads
These payloads represent malicious queries or write attempts that must return `PERMISSION_DENIED` under all conditions.

### Payload 1: Profile Shadow Field Injection (Self-Privilege Escalation)
*   **Path**: `/users/attacker_uid`
*   **Operation**: `create`
*   **Malicious Payload**:
    ```json
    {
      "uid": "attacker_uid",
      "displayName": "Attacker",
      "photoURL": "https://attacker.img",
      "email": "attacker@spam.com",
      "status": "online",
      "lastSeen": "2026-06-12T12:50:00Z",
      "role": "admin",
      "isVerified": true
    }
    ```
*   **Expected Behavior**: Rejected due to strict key verification and field schema constraints.

### Payload 2: Profile Identity Theft
*   **Path**: `/users/victim_uid`
*   **Operation**: `create` / `update`
*   **Malicious Payload**:
    ```json
    {
      "uid": "victim_uid",
      "displayName": "Impersonator",
      "photoURL": "https://spoofed.img",
      "email": "victim@gmail.com",
      "status": "online",
      "lastSeen": "2026-06-12T12:50:00Z"
    }
    ```
*   **Attempt by**: Authenticated user with uid `attacker_uid`.
*   **Expected Behavior**: Rejected because `request.auth.uid != userId`.

### Payload 3: Channel Message Sender Spoofing
*   **Path**: `/channels/lobby/messages/msg123`
*   **Operation**: `create`
*   **Malicious Payload**:
    ```json
    {
      "id": "msg123",
      "userId": "victim_uid",
      "userName": "Victim Name",
      "userPhoto": "https://victim.img/photo.png",
      "content": "I am sending this malicious message on behalf of the victim.",
      "createdAt": "2026-06-12T12:50:00Z"
    }
    ```
*   **Attempt by**: Authenticated user with uid `attacker_uid`.
*   **Expected Behavior**: Rejected because payload `userId` in the message does not match `request.auth.uid`.

### Payload 4: Channel Message Client Timestamp Spoofing
*   **Path**: `/channels/lobby/messages/msg456`
*   **Operation**: `create`
*   **Malicious Payload**:
    ```json
    {
      "id": "msg456",
      "userId": "attacker_uid",
      "userName": "Attacker Name",
      "userPhoto": "https://attacker.img/photo.png",
      "content": "Message with fake historic date.",
      "createdAt": "2000-01-01T00:00:00Z"
    }
    ```
*   **Attempt by**: Authenticated user with uid `attacker_uid`.
*   **Expected Behavior**: Rejected because `createdAt` does not equal secure server timestamp `request.time`.

### Payload 5: Eavesdropping on Remote Inbox
*   **Path**: `/direct_chats/victimA_victimB/messages`
*   **Operation**: `list`
*   **Attempt by**: Authenticated user with uid `attacker_uid` (where `attacker_uid` is NOT in `['victimA', 'victimB']`).
*   **Expected Behavior**: Rejected because the user is not a participant.

### Payload 6: Direct Message Identity Impersonation
*   **Path**: `/direct_chats/victimA_victimB/messages/msg789`
*   **Operation**: `create`
*   **Malicious Payload**:
    ```json
    {
      "id": "msg789",
      "senderId": "victimA",
      "recipientId": "victimB",
      "content": "This seems to be from victimA but was created by attacker.",
      "createdAt": "2026-06-12T12:50:00Z"
    }
    ```
*   **Attempt by**: Authenticated user with uid `attacker_uid`.
*   **Expected Behavior**: Rejected because `senderId` is not the authenticated user or authenticated user is not in the parent participants list.

### Payload 7: Direct Chat Hijack (Uninvited Participant)
*   **Path**: `/direct_chats/victimA_attacker`
*   **Operation**: `create`
*   **Malicious Payload**:
    ```json
    {
      "id": "victimA_victimB",
      "participants": ["victimA", "victimB"],
      "updatedAt": "2026-06-12T12:50:00Z"
    }
    ```
*   **Attempt by**: Authenticated user with uid `attacker_uid`.
*   **Expected Behavior**: Rejected because `participants` must strictly contain `request.auth.uid` during creation.

### Payload 8: Message Size Flood (Value Poisoning)
*   **Path**: `/channels/lobby/messages/msg111`
*   **Operation**: `create`
*   **Malicious Payload**:
    ```json
    {
      "id": "msg111",
      "userId": "attacker_uid",
      "userName": "Attacker",
      "userPhoto": "https://attacker.img/photo.png",
      "content": "[STRETCHED_TO_1MB_CHARACTERS...]",
      "createdAt": "2026-06-12T12:50:00Z"
    }
    ```
*   **Attempt by**: Authenticated user `attacker_uid`.
*   **Expected Behavior**: Rejected because `content.size() <= 2000` is enforced in the validation block.

### Payload 9: Invalid String Path ID Injection (ID Poisoning Guard)
*   **Path**: `/channels/<script>alert('xss')</script>/messages/msg112`
*   **Operation**: `create`
*   **Expected Behavior**: Rejected because the path variable `channelId` fails regex validation `^[a-zA-Z0-9_\-]+$`.

### Payload 10: Message Sender Immortality Mutation
*   **Path**: `/channels/lobby/messages/msg113`
*   **Operation**: `update`
*   **Malicious Payload Diff**: Changing `userId` and `content` of an existing message.
*   **Attempt by**: Author `attacker_uid` trying to claim high status from a victim.
*   **Expected Behavior**: Blocked because updates are only allowed for specific fields or edits to messages are strictly validated to prevent field-swape.

### Payload 11: Direct Chat State Skip (Unlocking States)
*   **Path**: `/direct_chats/victimA_victimB`
*   **Operation**: `update`
*   **Attempt by**: Attacker wishing to add unapproved field tags.
*   **Expected Behavior**: Rejected because updates must explicitly list affected fields.

### Payload 12: Profile Email Spoofing (Unverified Google Mail)
*   **Path**: `/users/unverified_user`
*   **Operation**: `create`
*   **Attempt with**: `request.auth.token.email_verified == false`
*   **Expected Behavior**: Rejected because our zero-trust system mandates verified email fields for core interactions if requested by Google Auth.

---

## Test Spec Blueprint
The rules will be evaluated using standard security rules tests ensuring that all of the above fail permissions checks.
