# SocMe

Write a post once and publish it to LinkedIn and X together. Bluesky and Mastodon are supported too.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Use `localhost` rather than an IP address when connecting LinkedIn, because the address must match the redirect URL registered with your LinkedIn app.

## Connect LinkedIn

1. Open your app in the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps).
2. **Products** tab: add **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect**.
3. **Auth** tab: add the redirect URL `http://localhost:3000/api/auth/callback/linkedin`.
4. In SocMe, go to **Accounts → LinkedIn**, enter the Client ID and Client Secret, and click **Connect with LinkedIn**.

The connection lasts about 60 days. After that, click **Reconnect with LinkedIn**.

## X

**Free, no setup:** SocMe opens X with your post filled in, and you click Post. Images have to be pasted in, and these posts don't appear in SocMe's history.

### Automatic posting (paid)

X charges per post: about $0.015, or $0.20 if the post contains a link.

1. In the [X Developer Console](https://console.x.com), create an app and add credits.
2. Under **User authentication settings**, choose **Read and write**.
3. Only after that, generate the API Key and Secret, and the Access Token and Secret. Tokens made earlier are read-only.
4. In SocMe, go to **Accounts → X**, enter all four, and click **Save and test**.

## Security

- Keys are stored unencrypted in `data/store.json`, which git ignores.
- SocMe has no login, and `npm run dev` is reachable from your local network. Anyone on that network can post as you while it is running. To limit it to this computer, change `-H 0.0.0.0` to `-H 127.0.0.1` in the `dev` script in `package.json`.
