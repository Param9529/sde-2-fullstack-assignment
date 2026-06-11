import test from 'node:test';
import assert from 'node:assert';
import { checkAndIncrement, getMailbox } from './rateLimiter';
import { redis } from '../config/redis';
import { pool } from '../config/db';

test('rateLimiter concurrency', async (t) => {
  await t.test('handles concurrent requests safely without exceeding limit', async () => {
    // 1. Setup a test mailbox with limit of 5
    const [{ insertId }] = await pool.execute<any>(
      'INSERT INTO mailboxes (user_id, email, daily_limit, hourly_limit) VALUES (?, ?, ?, ?)',
      [1, 'test_concurrency@test.com', 5, 5]
    );

    const mailboxId = insertId;
    
    // Clear redis keys
    const keys = await redis.keys(`rl:*:${mailboxId}:*`);
    if (keys.length > 0) {
      await redis.del(...keys);
    }

    // 2. Fire 10 concurrent requests
    const promises = Array.from({ length: 10 }).map(() => checkAndIncrement(mailboxId));
    const results = await Promise.all(promises);

    // 3. Exactly 5 should be allowed, 5 should be rejected
    const allowed = results.filter(r => r.allowed).length;
    const rejected = results.filter(r => !r.allowed).length;

    assert.strictEqual(allowed, 5, 'Exactly 5 requests should be allowed');
    assert.strictEqual(rejected, 5, 'Exactly 5 requests should be rejected');
  });

  // Cleanup pool and redis so test exits cleanly
  t.after(async () => {
    await redis.quit();
    await pool.end();
  });
});
