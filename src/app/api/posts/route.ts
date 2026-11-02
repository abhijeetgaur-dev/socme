import { NextResponse } from 'next/server';
import { getPosts } from '@/lib/storage';

export async function GET() {
  try {
    const posts = getPosts();
    return NextResponse.json({ posts });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

