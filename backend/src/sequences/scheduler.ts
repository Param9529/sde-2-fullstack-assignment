import { pool } from '../config/db';
import { Queue } from 'bullmq';
import { bullConnection } from '../config/redis';
import { getSteps, getProspects, setSequenceStatus, type Step } from './service';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';

export const SEND_QUEUE = 'email-send';
export const sendQueue = new Queue(SEND_QUEUE, { connection: bullConnection });

interface ScheduleOpts {
  sequenceId: number;
  /** When to start scheduling from. Defaults to now. */
  from?: Date;
}

interface ScheduleResult {
  scheduled: number;
  skipped: number;
}

/**
 * Schedule a sequence: for each (prospect, step) pair, create a
 * `scheduled_emails` row and enqueue a delayed BullMQ job.
 */
export async function scheduleSequence(opts: ScheduleOpts): Promise<ScheduleResult> {
  const { sequenceId, from = new Date() } = opts;

  const steps = await getSteps(sequenceId);
  const prospects = await getProspects(sequenceId);
  const mailboxId = await pickMailboxForSequence(sequenceId);

  let scheduled = 0;
  let skipped = 0;

  for (const prospect of prospects) {
    if (prospect.status !== 'active') {
      skipped++;
      continue;
    }

    // Walk every step for this prospect.
    for (let i = 1; i <= steps.length; i++) {
      try {
        const step = steps[i];
        const delayMs = step.delay_days * 24 * 60 * 60 * 1000;
        const scheduledAt = new Date(from.getTime() + delayMs);

        const [result] = await pool.execute<ResultSetHeader>(
          `INSERT INTO scheduled_emails
             (sequence_id, step_id, prospect_id, mailbox_id, scheduled_at, status, attempts)
           VALUES (?, ?, ?, ?, ?, 'pending', 0)`,
          [sequenceId, step.id, prospect.id, mailboxId, scheduledAt],
        );

        const delay = Math.max(0, scheduledAt.getTime() - Date.now());
        await sendQueue.add(
          'send',
          { scheduledEmailId: result.insertId },
          { delay, jobId: `se-${result.insertId}` },
        );
        scheduled++;
      } catch (err) {
        console.error(
          `[scheduler] step skipped for prospect ${prospect.id} at index ${i}:`,
          (err as Error).message,
        );
        skipped++;
      }
    }
  }

  await setSequenceStatus(sequenceId, 'active');
  return { scheduled, skipped };
}

/**
 * Resume a paused sequence: pick remaining pending emails and re-enqueue
 * them spaced by the configured step delays from "now". (This is partial —
 * candidate is expected to finish.)
 */
export async function resumeSequence(sequenceId: number): Promise<ScheduleResult> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT se.id, se.prospect_id, se.mailbox_id, st.delay_days 
       FROM scheduled_emails se
       JOIN sequence_steps st ON st.id = se.step_id
      WHERE se.sequence_id = ? AND se.status = 'pending'
      ORDER BY se.prospect_id ASC, se.id ASC`,
    [sequenceId],
  );

  let scheduled = 0;
  let skipped = 0;

  if (rows.length === 0) return { scheduled, skipped };

  const { remainingBudget } = await import('../mailboxes/rateLimiter');
  
  // Track remaining budget per mailbox to avoid queuing past today's quota
  const mailboxBudgets = new Map<number, { daily: number; hourly: number }>();
  for (const row of rows) {
    if (!mailboxBudgets.has(row.mailbox_id)) {
      const budget = await remainingBudget(row.mailbox_id);
      mailboxBudgets.set(row.mailbox_id, budget || { daily: 0, hourly: 0 });
    }
  }

  const now = Date.now();
  
  // Group by prospect
  const prospects = new Map<number, typeof rows>();
  for (const row of rows) {
    if (!prospects.has(row.prospect_id)) prospects.set(row.prospect_id, []);
    prospects.get(row.prospect_id)!.push(row);
  }

  for (const [prospectId, pendingEmails] of prospects.entries()) {
    let previousTime = now;
    
    for (let i = 0; i < pendingEmails.length; i++) {
      const email = pendingEmails[i];
      const budget = mailboxBudgets.get(email.mailbox_id)!;
      
      const delayMs = email.delay_days * 24 * 60 * 60 * 1000;
      let scheduledAt = new Date(previousTime + delayMs);
      
      // If we are out of daily budget and trying to schedule for today, push it to tomorrow
      if (scheduledAt.toDateString() === new Date(now).toDateString()) {
        if (budget.daily <= 0) {
          // Push to tomorrow
          scheduledAt = new Date(now + 24 * 60 * 60 * 1000);
        } else {
          budget.daily--;
        }
      }

      await pool.execute(
        'UPDATE scheduled_emails SET scheduled_at = ? WHERE id = ?',
        [scheduledAt, email.id]
      );

      const delay = Math.max(0, scheduledAt.getTime() - now);
      await sendQueue.add(
        'send',
        { scheduledEmailId: email.id },
        { delay, jobId: `se-${email.id}` },
      );
      
      scheduled++;
      previousTime = scheduledAt.getTime();
    }
  }

  return { scheduled, skipped };
}

async function pickMailboxForSequence(sequenceId: number): Promise<number> {
  // Load Balancing Fix: Use RAND() instead of always picking the first mailbox
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT m.id
       FROM sequences s
       JOIN mailboxes m ON m.user_id = s.user_id
      WHERE s.id = ?
      ORDER BY RAND()
      LIMIT 1`,
    [sequenceId],
  );
  if (rows.length === 0) {
    throw new Error('no mailbox available for sequence');
  }
  return rows[0].id as number;
}

export async function cancelDelayedJobs(sequenceId: number): Promise<number> {
  const jobs = await sendQueue.getDelayed(0, 5000);
  
  // N+1 Query Fix: Fetch all relevant IDs in a single query instead of querying per job
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM scheduled_emails WHERE sequence_id = ?',
    [sequenceId],
  );
  const sequenceEmailIds = new Set(rows.map(r => r.id));

  let cancelled = 0;
  for (const job of jobs) {
    const seId = job.data?.scheduledEmailId as number | undefined;
    if (seId && sequenceEmailIds.has(seId)) {
      await job.remove();
      cancelled++;
    }
  }
  return cancelled;
}

export function _typeBrand(): Step | undefined {
  return undefined;
}
