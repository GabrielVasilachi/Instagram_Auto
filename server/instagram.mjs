import { getInstagramCredential } from './instagram-credential.mjs';

export function instagramConfigured() {
  return Boolean((process.env.INSTAGRAM_ACCESS_TOKEN || process.env.VERCEL) && process.env.INSTAGRAM_ACCOUNT_ID);
}

export async function instagramRequest(pathname, options = {}) {
  const token = await getInstagramCredential();
  return instagramRequestWithToken(token, pathname, options);
}

export async function instagramRequestWithToken(token, pathname, options = {}) {
  if (!token) throw new Error('Tokenul Instagram lipsește.');
  const url = new URL(`https://graph.instagram.com/${pathname.replace(/^\//, '')}`);
  for (const [key, value] of Object.entries(options.parameters ?? {}))
    url.searchParams.set(key, String(value));
  const response = await fetch(url, {
    method: options.method || 'GET',
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  const result = await response.json();
  if (!response.ok || result.error) {
    const error = new Error(result.error?.message || 'Instagram API a returnat o eroare.');
    error.code = result.error?.code;
    error.httpStatus = response.status;
    throw error;
  }
  return result;
}

export async function waitForContainer(containerId) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const status = await instagramRequest(containerId, {
      parameters: { fields: 'status_code,status' },
    });
    if (status.status_code === 'FINISHED') return;
    if (status.status_code === 'ERROR' || status.status_code === 'EXPIRED')
      throw new Error(`Instagram container ${status.status_code}: ${status.status || 'procesarea media a eșuat.'}`);
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error('Instagram procesează videoclipul prea mult timp.');
}

export async function publishToInstagram(post, publicUrl) {
  const accountId = process.env.INSTAGRAM_ACCOUNT_ID;
  if (!accountId) throw new Error('Instagram Account ID lipsește.');
  const parameters =
    post.format === 'reel'
      ? { media_type: 'REELS', video_url: publicUrl, caption: post.caption, share_to_feed: 'true' }
      : { image_url: publicUrl, caption: post.caption };
  const container = await instagramRequest(`${accountId}/media`, { method: 'POST', parameters });
  // Images can also remain IN_PROGRESS briefly after Meta accepts their URL.
  // Publishing before FINISHED produces the misleading "Media ID is not available" error.
  await waitForContainer(container.id);
  return finalizeContainer(accountId, container.id);
}

export async function publishStoryToInstagram(publicUrl) {
  const accountId = process.env.INSTAGRAM_ACCOUNT_ID;
  if (!accountId) throw new Error('Instagram Account ID lipsește.');
  const container = await instagramRequest(`${accountId}/media`, {
    method: 'POST',
    parameters: { media_type: 'STORIES', video_url: publicUrl },
  });
  await waitForContainer(container.id);
  return finalizeContainer(accountId, container.id);
}

async function finalizeContainer(accountId, containerId) {
  try {
    return await instagramRequest(`${accountId}/media_publish`, {
      method: 'POST',
      parameters: { creation_id: containerId },
    });
  } catch (error) {
    if (error.httpStatus && error.httpStatus < 500) throw error;
    throw new Error('Confirmarea publicării lipsește. Verifică Instagram înainte de reîncercare.', { cause: error });
  }
}

export async function fetchMediaInsights(post) {
  if (!post?.instagramMediaId) throw new Error('Media ID lipsește pentru Insights.');
  const metricNames =
    post.format === 'reel'
      ? ['views', 'reach', 'likes', 'comments', 'shares', 'saved', 'ig_reels_avg_watch_time']
      : ['views', 'reach', 'likes', 'comments', 'shares', 'saved'];
  const request = (metrics) => instagramRequest(`${post.instagramMediaId}/insights`, {
    parameters: { metric: metrics.join(',') },
  });
  let result;
  try {
    result = await request([...metricNames, 'follows']);
  } catch (error) {
    if (error.code !== 100) throw error;
    result = await request(metricNames);
  }
  const values = Object.fromEntries(
    (result.data ?? []).map((item) => [
      item.name,
      Number(item.values?.[0]?.value ?? item.total_value?.value ?? 0) || 0,
    ]),
  );
  return {
    views: values.views ?? 0,
    follows: values.follows ?? null,
    reach: values.reach ?? 0,
    likes: values.likes ?? 0,
    comments: values.comments ?? 0,
    shares: values.shares ?? 0,
    saved: values.saved ?? 0,
    averageWatchTimeMs: values.ig_reels_avg_watch_time ?? 0,
  };
}

// Only dashboard reads back off. The publishing worker has its own retry policy.
let analyticsRetryAt = 0;

function analyticsReader(token) {
  return async (path, parameters) => {
    if (Date.now() < analyticsRetryAt) {
      throw Object.assign(new Error('Meta limitează cererile Analytics.'), { httpStatus: 429 });
    }
    try {
      return await instagramRequestWithToken(token, path, { parameters });
    } catch (error) {
      if (error.httpStatus === 429 || [4, 17, 32, 613, 80002].includes(error.code)) {
        analyticsRetryAt = Date.now() + 300_000;
        error.httpStatus = 429;
      }
      throw error;
    }
  };
}

export async function fetchMonthlyAnalytics(now = new Date()) {
  const account = process.env.INSTAGRAM_ACCOUNT_ID;
  if (!account) throw new Error('Contul Instagram nu este configurat.');
  const token = await getInstagramCredential();
  const read = analyticsReader(token);
  const profile = read(account, { fields: 'followers_count' }).catch(() => ({}));
  // Instagram returns media newest first. The first available post sets the archive boundary.
  let after;
  let oldest;
  do {
    const page = await read(account + '/media', {
      fields: 'timestamp',
      limit: 100,
      ...(after && { after }),
    }).catch(() => null);
    if (!page) break;
    oldest = page.data?.at(-1)?.timestamp ?? oldest;
    after = page.paging?.next && page.paging.cursors?.after;
  } while (after);
  const first = oldest
    ? new Date(oldest)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
  const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1);
  const months = [];
  const totals = await intervalInsights(read, account, start, now.getTime());
  for (let cursor = start; cursor < now.getTime(); ) {
    const next = new Date(cursor);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const end = Math.min(now.getTime(), next.getTime());
    const values = await intervalInsights(read, account, cursor, end);
    months.push({ month: new Date(cursor).toISOString().slice(0, 7), values });
    cursor = end;
  }
  const followers = (await profile).followers_count ?? null;
  if (followers === null && months.every((month) => !Object.keys(month.values).length))
    throw new Error('Meta nu a furnizat date pentru acest cont.');
  return { months, followers, totals, until: now.toISOString().slice(0, 10) };
}

async function intervalInsights(read, account, start, end, includeFollows = true, metrics) {
  const values = {};
  async function collect(metrics, breakdown) {
    let result;
    try {
      result = await read(account + '/insights', {
        since: Math.floor(start / 1000),
        until: Math.floor(end / 1000),
        period: 'day',
        metric_type: 'total_value',
        metric: metrics.join(','),
        ...(breakdown && { breakdown }),
      });
    } catch (error) {
      if (error.httpStatus === 429 || error.code === 190) throw error;
      if (metrics.length > 1 && [100, 3006].includes(error.code)) {
        const middle = Math.ceil(metrics.length / 2);
        await Promise.all([collect(metrics.slice(0, middle)), collect(metrics.slice(middle))]);
      }
      return;
    }
    for (const item of result.data ?? []) {
      const value = item.total_value?.value;
      if (Number.isFinite(value)) {
        values[item.name] = item.name === 'saves' ? Math.max(0, value) : value;
      }
      for (const row of item.total_value?.breakdowns?.[0]?.results ?? []) {
        if (Number.isFinite(row.value)) values[row.dimension_values[0]] = row.value;
      }
    }
  }
  await Promise.all([
    metrics?.length ? collect(metrics) : !metrics && collect(['views', 'reach']),
    !metrics &&
      collect([
        'total_interactions',
        'accounts_engaged',
        'likes',
        'comments',
        'saves',
        'shares',
        'replies',
      ]),
    !metrics && collect(['profile_views', 'profile_links_taps']),
    includeFollows && collect(['follows_and_unfollows'], 'follow_type'),
  ]);
  return values;
}

export async function fetchDailyAnalytics(month, monthlyValues, now = Date.now()) {
  const account = process.env.INSTAGRAM_ACCOUNT_ID;
  const token = await getInstagramCredential();
  const read = analyticsReader(token);
  const start = Date.parse(month + '-01T00:00:00Z');
  const nextMonth = new Date(start);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const end = Math.min(now, nextMonth.getTime());
  const day = 86_400_000;
  const days = [];
  const includeFollows = monthlyValues.FOLLOWER != null || monthlyValues.NON_FOLLOWER != null;
  const metrics = Object.keys(monthlyValues).filter(
    (key) => !['FOLLOWER', 'NON_FOLLOWER', 'UNKNOWN', 'follows_and_unfollows'].includes(key),
  );
  for (let cursor = start; cursor < end; cursor += 3 * day) {
    const batch = [];
    for (let date = cursor; date < Math.min(cursor + 3 * day, end); date += day) {
      batch.push(
        intervalInsights(
          read,
          account,
          date,
          Math.min(date + day, end),
          includeFollows,
          metrics,
        ).then((values) => ({ date: new Date(date).toISOString().slice(0, 10), values })),
      );
    }
    days.push(...(await Promise.all(batch)));
  }
  if (!days.some((day) => Object.keys(day.values).length))
    throw new Error('Date zilnice indisponibile.');
  return days;
}
