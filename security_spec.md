# Security Specification: Dhiman Garments Firebase Integration

This specification documents the Attribute-Based Access Control (ABAC) and Zero-Trust model for the Dhiman Garments application, covering the User Profile, Cart, and Wishlist collections.

## 1. Data Invariants
- **Identity Lock**: A user's profile, cart, and wishlist can only be read, created, or modified by the authenticated user whose `request.auth.uid` exactly matches the document ID (which is the user's ID).
- **Format Integrity**: All field data types, array sizes, and formats must be strictly validated during creation and modification.
- **Verification Gate**: Actions like checkout require verified emails.

## 2. The "Dirty Dozen" Payloads (Threat Vectors)
We define 12 malicious payloads designed to test and break our rules:

1. **Identity Spoofing in Profiles**: Creating a profile where the document ID is `user_A` but the `uid` inside the data is `user_B`. (Should be denied: `request.auth.uid` must match both).
2. **Privilege Escalation**: Attempting to insert administrative or custom role flags (e.g. `role: "admin"`) into a public user profile. (Should be blocked by strict schema checking).
3. **Third-Party Profile Read**: User `B` attempting to read the profile document of User `A`. (Should be denied: only `isOwner()` allowed).
4. **Unauthenticated Cart Write**: An anonymous or unauthenticated client trying to create or modify a cart document under `/carts/someUser`. (Should be denied: `request.auth != null`).
5. **Cart Theft**: User `B` attempting to overwrite User `A`'s cart items. (Should be denied: only `isOwner()` allowed).
6. **Cart Schema Poisoning (Invalid Fields)**: Adding a ghost field like `couponBypass: true` or a huge description field to a cart document. (Should be denied by strict key size matching).
7. **Cart Value Poisoning (Types)**: Updating `quantity` to a string or a negative integer like `"ten"` or `-5`. (Should be denied by type and value limits).
8. **Wishlist Theft**: User `B` trying to read or empty User `A`'s wishlist. (Should be denied: only `isOwner()` allowed).
9. **Wishlist Poisoning**: Adding non-string or ultra-long product IDs to a wishlist, causing resource exhaustion. (Should be denied by type validation and array size limits).
10. **Created-At Modification**: Attempting to change the immutable `createdAt` timestamp on an existing user profile during an update. (Should be denied: `incoming().createdAt == existing().createdAt`).
11. **Email Spoofing (Verification Bypass)**: Trying to update `emailVerified` to `true` on a profile without authenticating through verified provider channels. (Should be blocked: updates to this field must be restricted or verified).
12. **Malicious ID injection**: Attempting to create a document with an ID containing characters that could cause injection or path traversal (e.g. `../etc/passwd` or extremely long strings). (Blocked by `isValidId()` regex check).

## 3. Test Runner Concept (`firestore.rules.test.ts`)
Below is the test spec outline verifying these threat vectors:

```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";

describe("Dhiman Garments Firestore Rules", () => {
  it("denies third-party reads on user profiles", async () => {
    const testEnv = await initializeTestEnvironment({ projectId: "dhiman-garments-1" });
    const aliceDb = testEnv.authenticatedContext("alice").firestore();
    const bobDb = testEnv.authenticatedContext("bob").firestore();
    
    await assertSucceeds(aliceDb.doc("users/alice").set({
      uid: "alice",
      name: "Alice",
      email: "alice@example.com",
      emailVerified: true,
      authProvider: "google",
      createdAt: new Date().toISOString()
    }));
    
    await assertFails(bobDb.doc("users/alice").get());
  });
});
```
