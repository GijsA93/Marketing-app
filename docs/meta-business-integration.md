# Meta Business directe integratie (planning na approval)

Deze integratie maakt het mogelijk om na een interne content-check direct een post in te plannen voor Meta (Facebook Page).

## Flow

1. **OAuth koppeling**
   - Gebruik `buildMetaOAuthUrl(...)` om een authorisatie-link te bouwen.
   - Wissel de `code` uit met `exchangeCodeForUserToken(...)`.
2. **Pagina kiezen**
   - Haal beheerde pagina's op met `getManagedPages(userAccessToken)`.
3. **Direct plannen na check**
   - Roep `schedulePagePost(...)` aan zodra content is goedgekeurd.

## Benodigde app-permissies

- `pages_show_list`
- `pages_manage_posts`
- `pages_read_engagement`
- `business_management`

## Voorbeeld

```js
import {
  buildMetaOAuthUrl,
  exchangeCodeForUserToken,
  getManagedPages,
  schedulePagePost
} from '../src/integrations/metaBusiness.js';

const oauthUrl = buildMetaOAuthUrl({
  appId: process.env.META_APP_ID,
  redirectUri: 'https://jouwdomein.nl/auth/meta/callback',
  state: 'secure-csrf-token'
});

// 1) Redirect gebruiker naar oauthUrl
// 2) Ontvang code in callback en wissel deze om:
const tokenResponse = await exchangeCodeForUserToken({
  appId: process.env.META_APP_ID,
  appSecret: process.env.META_APP_SECRET,
  redirectUri: 'https://jouwdomein.nl/auth/meta/callback',
  code: '<oauth-code>'
});

const pages = await getManagedPages(tokenResponse.access_token);
const selectedPage = pages.data[0];

// Plan over 30 minuten
const publishAtUnix = Math.floor(Date.now() / 1000) + 1800;

const scheduled = await schedulePagePost({
  pageId: selectedPage.id,
  pageAccessToken: selectedPage.access_token,
  message: 'Deze post is direct na check gepland 🚀',
  publishAtUnix
});

console.log('Scheduled post id:', scheduled.id);
```

## Security en productie-notes

- Sla app secret en tokens alleen versleuteld op.
- Gebruik een korte TTL op user tokens en rotate waar mogelijk.
- Log geen access tokens in plaintext.
- Voeg retry + rate limit handling toe bij Graph API errors.
