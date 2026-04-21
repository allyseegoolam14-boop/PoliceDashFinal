'use strict';

/**
 * Stale Stream Reaper
 *
 * Background job that periodically finds `initializing`, `active`, or
 * `finalizing` streams whose last heartbeat is older than
 * STREAM_FAIL_TIMEOUT_SECONDS and transitions them to `failed`.
 *
 * Config (environment variables):
 *   STREAM_FAIL_TIMEOUT_SECONDS  – seconds without a heartbeat before a
 *                                   stream is auto-failed (default: 90)
 *   STREAM_REAPER_INTERVAL_MS    – how often the job runs in ms (default: 30 000)
 */

const FAIL_TIMEOUT_SECONDS = Number(process.env.STREAM_FAIL_TIMEOUT_SECONDS || 90);
const REAPER_INTERVAL_MS = Number(process.env.STREAM_REAPER_INTERVAL_MS || 30_000);

const ACTIVE_STATUSES = ['initializing', 'active', 'finalizing'];

async function reapStaleStreams(supabase) {
  try {
    const failThresholdTs = new Date(
      Date.now() - FAIL_TIMEOUT_SECONDS * 1000
    ).toISOString();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('live_streams')
      .update({ status: 'failed', ended_at: now, updated_at: now })
      .in('status', ACTIVE_STATUSES)
      .lt('last_heartbeat_at', failThresholdTs)
      .select('id, device_id, officer_id, last_heartbeat_at');

    if (error) {
      console.error('[StaleStreamReaper] DB error while reaping:', error.message);
      return;
    }

    if (data && data.length > 0) {
      console.log(
        `[StaleStreamReaper] Auto-failed ${data.length} stale stream(s): ` +
          data.map((s) => `${s.id} (device: ${s.device_id || 'unknown'})`).join(', ')
      );
    }
  } catch (err) {
    console.error('[StaleStreamReaper] Unexpected error:', err.message);
  }
}

/**
 * Start the reaper background job.
 * Returns a cleanup function that stops it (call on graceful shutdown).
 *
 * @param {import('@supabase/supabase-js').SupabaseClient} supabase
 * @returns {() => void}
 */
function startStaleStreamReaper(supabase) {
  if (!supabase) {
    console.warn('[StaleStreamReaper] No supabase client provided — reaper disabled.');
    return () => {};
  }

  console.log(
    `[StaleStreamReaper] Started — fail timeout: ${FAIL_TIMEOUT_SECONDS}s, ` +
      `interval: ${REAPER_INTERVAL_MS / 1000}s`
  );

  // Run immediately on startup, then on a fixed interval
  reapStaleStreams(supabase);
  const intervalId = setInterval(() => reapStaleStreams(supabase), REAPER_INTERVAL_MS);

  return () => {
    clearInterval(intervalId);
    console.log('[StaleStreamReaper] Stopped.');
  };
}

module.exports = { startStaleStreamReaper, FAIL_TIMEOUT_SECONDS };
