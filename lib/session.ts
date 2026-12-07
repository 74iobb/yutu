import 'server-only';

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { config } from './config';
import type { SessionData } from './types';

const SESSION_COOKIE = 'zhihu_session';
const STATE_COOKIE = 'zhihu_oauth_state';
const SESSION_MAX_AGE = 60 * 60 * 8; // 8h；OAuth token 通常 1h 过期，读 session 时会再判

function key(): Buffer {
  return createHash('sha256').update(config.sessionSecret).digest();
}

function b64url(buf: Buffer): string {
  return buf.toString('base64url');
}

/** AES-256-GCM：cookie 里不放明文 token。 */
export function encryptSession(session: SessionData): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const plain = Buffer.from(JSON.stringify(session), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${b64url(iv)}.${b64url(tag)}.${b64url(encrypted)}`;
}

export function decryptSession(value: string | undefined | null): SessionData | null {
  if (!value) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const encrypted = Buffer.from(parts[2], 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key(), iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const session = JSON.parse(plain) as SessionData;
    if (!session || typeof session.token !== 'string' || !session.token) return null;
    if (session.expiresAt && session.expiresAt <= Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

export function readSession(): SessionData | null {
  return decryptSession(cookies().get(SESSION_COOKIE)?.value);
}

function cookieBase() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  };
}

export function setSessionCookie(response: NextResponse, session: SessionData): void {
  response.cookies.set(SESSION_COOKIE, encryptSession(session), {
    ...cookieBase(),
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, '', { ...cookieBase(), maxAge: 0 });
}

export function setStateCookie(response: NextResponse, state: string): void {
  response.cookies.set(STATE_COOKIE, state, {
    ...cookieBase(),
    maxAge: 10 * 60,
  });
}

export function readStateCookie(): string | null {
  return cookies().get(STATE_COOKIE)?.value ?? null;
}

export function clearStateCookie(response: NextResponse): void {
  response.cookies.set(STATE_COOKIE, '', { ...cookieBase(), maxAge: 0 });
}
