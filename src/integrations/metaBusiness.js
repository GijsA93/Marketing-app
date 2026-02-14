const META_GRAPH_BASE_URL = 'https://graph.facebook.com/v22.0';

/**
 * Build OAuth URL for Meta Business login.
 */
export function buildMetaOAuthUrl({ appId, redirectUri, state }) {
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    state,
    response_type: 'code',
    scope: [
      'pages_show_list',
      'pages_manage_posts',
      'pages_read_engagement',
      'business_management'
    ].join(',')
  });

  return `https://www.facebook.com/v22.0/dialog/oauth?${params.toString()}`;
}

/**
 * Exchange OAuth code for a short-lived user access token.
 */
export async function exchangeCodeForUserToken({ appId, appSecret, redirectUri, code }) {
  const params = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code
  });

  const response = await fetch(`${META_GRAPH_BASE_URL}/oauth/access_token?${params.toString()}`);
  return parseMetaResponse(response, 'Could not exchange OAuth code for user token');
}

/**
 * Retrieve pages the user can manage.
 */
export async function getManagedPages(userAccessToken) {
  const params = new URLSearchParams({
    fields: 'id,name,access_token,category,verification_status',
    access_token: userAccessToken
  });

  const response = await fetch(`${META_GRAPH_BASE_URL}/me/accounts?${params.toString()}`);
  return parseMetaResponse(response, 'Could not load managed Meta pages');
}

/**
 * Schedule a post for a managed page.
 * publishAtUnix must be at least 10 minutes in the future.
 */
export async function schedulePagePost({ pageId, pageAccessToken, message, publishAtUnix }) {
  validateSchedulingTime(publishAtUnix);

  const body = new URLSearchParams({
    message,
    published: 'false',
    scheduled_publish_time: String(publishAtUnix),
    access_token: pageAccessToken
  });

  const response = await fetch(`${META_GRAPH_BASE_URL}/${pageId}/feed`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body
  });

  return parseMetaResponse(response, 'Could not schedule page post');
}

function validateSchedulingTime(publishAtUnix) {
  const nowUnix = Math.floor(Date.now() / 1000);
  if (publishAtUnix < nowUnix + 600) {
    throw new Error('Meta requires scheduled_publish_time to be at least 10 minutes in the future');
  }
}

async function parseMetaResponse(response, contextMessage) {
  const payload = await response.json();
  if (!response.ok || payload.error) {
    const message = payload?.error?.message ?? `HTTP ${response.status}`;
    throw new Error(`${contextMessage}: ${message}`);
  }

  return payload;
}
