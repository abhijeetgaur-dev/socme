import fs from 'fs';
import path from 'path';
import { SocialAccount, HistoricalPost, PlatformId } from '@/types';

interface StoreData {
  accounts: Record<PlatformId, SocialAccount>;
  posts: HistoricalPost[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

function ensureDataFile(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    const initialData: StoreData = {
      accounts: {} as Record<PlatformId, SocialAccount>,
      posts: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }

  try {
    const content = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(content) as StoreData;
  } catch {
    const fallback: StoreData = {
      accounts: {} as Record<PlatformId, SocialAccount>,
      posts: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function writeDataFile(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, DATA_FILE);
}

export function getAllAccounts(): SocialAccount[] {
  const data = ensureDataFile();
  return Object.values(data.accounts);
}

export function getAccount(platform: PlatformId): SocialAccount | null {
  const data = ensureDataFile();
  return data.accounts[platform] || null;
}

export function saveAccount(account: SocialAccount): void {
  const data = ensureDataFile();
  data.accounts[account.platform] = account;
  writeDataFile(data);
}

export function deleteAccount(platform: PlatformId): void {
  const data = ensureDataFile();
  if (data.accounts[platform]) {
    delete data.accounts[platform];
    writeDataFile(data);
  }
}

export function getPosts(): HistoricalPost[] {
  const data = ensureDataFile();
  return data.posts.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function savePost(post: HistoricalPost): void {
  const data = ensureDataFile();
  data.posts.unshift(post);
  // Keep last 100 posts to avoid unbounded growth
  if (data.posts.length > 100) {
    data.posts = data.posts.slice(0, 100);
  }
  writeDataFile(data);
}

export function maskAccountCredentials(account: SocialAccount): SocialAccount {
  const maskedCreds: Record<string, string> = {};
  for (const [key, value] of Object.entries(account.credentials)) {
    if (!value) {
      maskedCreds[key] = '';
    } else if (value.length <= 6) {
      maskedCreds[key] = '••••••';
    } else {
      maskedCreds[key] = `••••••••${value.slice(-4)}`;
    }
  }
  return {
    ...account,
    credentials: maskedCreds,
  };
}

