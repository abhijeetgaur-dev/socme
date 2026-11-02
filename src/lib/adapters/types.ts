import { PlatformId } from '@/types';

export interface PostContent {
  text: string;
  media?: {
    buffer: Buffer;
    mimeType: string;
    fileName: string;
  }[];
}

export interface VerificationResult {
  valid: boolean;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  error?: string;
}

export interface PublishResult {
  postId: string;
  postUrl: string;
}

export interface PlatformAdapter {
  platform: PlatformId;
  verify(credentials: Record<string, string>): Promise<VerificationResult>;
  publish(content: PostContent, credentials: Record<string, string>): Promise<PublishResult>;
}

