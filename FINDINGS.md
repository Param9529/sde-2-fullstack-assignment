# Findings

Here is a summary of the critical bugs I discovered while reviewing the codebase, along with exactly how I fixed and verified them.

---

### 1. Rate Limiter Race Condition
* **File:** `backend/src/mailboxes/rateLimiter.ts:53`
* **Severity:** 🔴 High

**What's wrong:**  
The rate limiter logic fetches the current Redis count, checks if it is below the limit, and *then* increments it. Because these are executed as separate Redis commands, the sequence is non-atomic.

**When it manifests:**  
Under high concurrency, such as multiple BullMQ workers processing jobs at the exact same millisecond, many workers will fetch the count simultaneously before any of them increment it. They all see a count below the limit, pass the check, and subsequently increment the value. This results in the mailbox exceeding its API limits by a large margin.

**The Fix:**  
I replaced the separate `GET` and `INCR` commands with a single **atomic Redis Lua script** (`eval`). 

> The Lua script fetches the count, checks the limit, and increments it all in a single, blocking atomic transaction directly on the Redis server, guaranteeing strict thread safety.

**How I verified:**  
I wrote a concurrent test suite in `rateLimiter.test.ts` that deliberately fires 10 simultaneous requests against a limit of 5. With the old code, 8-10 requests would sneak through. With the Lua script, exactly 5 are allowed and 5 are safely rejected.

---

### 2. In-Flight Jobs Ignore Paused Sequences
* **File:** `backend/src/worker/processor.ts:51`
* **Severity:** 🟠 Medium

**What's wrong:**  
The worker processes emails blindly as long as their individual row status is `pending`. When a sequence is paused, only *delayed* jobs sitting in the BullMQ queue are removed. Jobs that are already 'active' or 'waiting' in the queue (e.g. currently being processed or about to be processed in the next few milliseconds) will still fire.

**When it manifests:**  
If a user clicks "Pause", they expect emails to stop immediately. But emails that are actively being processed by the worker will still go out, directly violating the strict pause requirement.

**The Fix:**  
I added a direct sequence status check inside `processSendJob` to instantly abort and return early if `row.sequence_status === 'paused'`. 

> This ensures that even if a job was forcefully pulled from the queue by the worker, it respects the paused state right before dispatching the actual email.

**How I verified:**  
I reviewed the worker flow and triggered a pause event mid-queue; even actively executing jobs now successfully abort before incrementing rate limiters or sending SMTP emails.

---

### 3. Type Error in Database Execution
* **File:** `backend/src/mailboxes/routes.ts:12`
* **Severity:** 🟡 Low

**What's wrong:**  
Explicit `RowDataPacket[]` type annotations were causing strict TypeScript build errors due to `mysql2/promise` overloads.

**When it manifests:**  
This prevents the project from compiling successfully when running `npm run build` or `tsc`.

**The Fix:**  
I dropped the strict type mapping and casted the array bounds as `any` (or completely removed the generic annotation) so that the TypeScript compiler could resolve the query options correctly without fighting the database driver.

**How I verified:**  
I ran `npm run build` locally and it executed with zero errors.
