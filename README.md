# SocMe - Multi-Platform Social Media Cross-Poster 🚀

**SocMe** is a full-stack cross-posting application that lets you write a single post and broadcast it simultaneously to all your social networks with a single click.

---

## 🌟 Key Features

- **One-Click Simultaneous Broadcasting**: Send updates to **Bluesky**, **Twitter / X**, **LinkedIn**, and **Mastodon** concurrently using `Promise.allSettled`.
- **Live Character Limits & Over-Limit Protection**: Real-time counter indicators for each selected network (Twitter: 280, Bluesky: 300, LinkedIn: 3,000, Mastodon: 500) preventing accidental failed posts.
- **Per-Platform Customization ("Split View")**: Want to add hashtags for LinkedIn or make a punchier version for Twitter? Toggle platform overrides while keeping your master text synced.
- **Media & Image Attachments**: Drag-and-drop or select images with automatic preview, format conversion, and multi-network image uploading.
- **Live Simulated Preview**: Authentic post preview cards for Bluesky, Twitter/X, and LinkedIn so you can see exactly how your post looks before publishing.
- **Account Connection Hub**: Secure local credential vault with one-click "Test Health" verification for each network.
- **Broadcast History & Audit Log**: Chronological log of past broadcasts with direct clickable links to the live published posts.
- **Local-First & Private**: Your API keys and tokens never leave your computer. Stored securely in a local data file (`data/store.json`).

---

## 🚀 Getting Started

### 1. Start the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Platform Setup Guide

### 1. Bluesky (`bsky.app`)
> **No developer account required — works in 30 seconds!**
1. Log in to [bsky.app](https://bsky.app).
2. Go to **Settings** > **App Passwords**.
3. Click **Add App Password**, name it `SocMe`, and copy the 16-character generated key.
4. In the SocMe app, go to **Accounts** > **Bluesky**, paste your handle (e.g. `yourname.bsky.social`) and the App Password, then click **Save & Test Connection**.

---

### 2. Twitter / X
1. Visit the [X Developer Portal](https://developer.x.com/portal/dashboard).
2. Open your project/app and go to **User authentication settings**.
3. Set App permissions to **Read and Write**.
4. Navigate to **Keys and Tokens** and generate:
   - **API Key & API Secret** (Consumer Keys)
   - **Access Token & Access Token Secret**
5. Enter these 4 keys into SocMe under **Accounts** > **X (Twitter)** and click **Save & Test Connection**.

---

### 3. LinkedIn
1. Go to the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps) and create an app.
2. Under the **Products** tab, request access to:
   - **Share on LinkedIn**
   - **Sign In with LinkedIn using OpenID Connect**
3. Generate a user OAuth Access Token with `w_member_social`, `openid`, `profile`, and `email` permissions.
4. Enter your Access Token into SocMe under **Accounts** > **LinkedIn** and click **Save & Test Connection**.

---

### 4. Mastodon
1. Open your Mastodon instance (e.g., `https://mastodon.social`).
2. Go to **Preferences** > **Development** > **New application**.
3. Check `read` and `write:statuses` permissions, save, and copy the **Access Token**.
4. Enter the instance URL and token in SocMe under **Accounts** > **Mastodon** and click **Save & Test Connection**.

---

## 🛠️ Architecture

- **Frontend**: Next.js 16 (React 19, TypeScript), Tailwind CSS, Lucide icons.
- **Backend**: Next.js App Router API endpoints (`/api/publish`, `/api/accounts`, `/api/posts`).
- **Platform SDKs**:
  - Bluesky: `@atproto/api` (`BskyAgent`, `RichText`, blob uploads)
  - Twitter/X: `twitter-api-v2` (`TwitterApi`, v1 media upload, v2 tweets)
  - LinkedIn: UGC Posts API & Digital Media Asset API
  - Mastodon: Mastodon REST v1/v2 API
- **Storage**: Local file store (`data/store.json`) with safe credential masking.
