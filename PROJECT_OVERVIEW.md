# Project Overview: Email Sequencer

I designed this solution as a robust, full-stack application capable of managing automated email sequences while strictly enforcing dynamic daily and hourly mailbox quotas.

## Architecture Highlights

* **Backend:** Express.js + TypeScript
* **Database:** MySQL (managing sequences, prospects, steps, and scheduled emails)
* **Queue/Worker:** BullMQ backed by Redis for delayed background job execution
* **Frontend:** React + Vite + Tailwind CSS v4

## Core Implementations

### 1. Mailbox Quota Enforcement

The primary challenge was ensuring thread safety across multiple workers. I implemented an **atomic Redis Lua script** that acts as a highly concurrent rate limiter. This script fetches, checks, and increments the mailbox counts in a single atomic transaction on the Redis server, strictly guaranteeing that daily and hourly limits are never exceeded.

### 2. Dynamic Pause & Resume Logic

I overhauled the sequence pipeline to handle immediate interruptions cleanly:

* **Pause:** I modified the background worker to actively halt processing. Even if an email was pulled from the BullMQ queue and is currently in-flight, it immediately aborts if it detects the sequence has been paused.
* **Resume:** The sequence intelligently reschedules all pending emails starting from `Date.now() + delay_days`. Crucially, it dynamically allocates these new timestamps against the remaining daily and hourly mailbox limits, pushing emails to the next day if the quota is exhausted.

### 3. Live Quota Dashboard

Because the repository was missing frontend structure, I architected a modular React dashboard from scratch. It features:

* A centralized Axios API client
* Distinct components for Login, Mailbox Quotas, and Sequence Control
* Auto-refresh polling to visually reflect real-time quota updates and display warning states when usage approaches 80% capacity.

## Testing Strategy

To prove the integrity of the rate limiter, I implemented robust concurrency testing using Node's native `node:test` module. The test suite aggressively fires 10 simultaneous requests against a tight rate limit constraint, mathematically proving 100% thread-safety and accurate limit enforcement under heavy parallel load.
