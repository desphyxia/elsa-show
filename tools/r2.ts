// Cloudflare R2, where the episodes' videos live (too big for git; GitHub releases can't be written from a cloud
// session). Talks to Cloudflare's API with curl, which goes through the session's proxy.
//
// Needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_R2_TOKEN (an account API token with "Workers R2 Storage: Edit"; any
// project may share it). Which bucket, and the folder in it, is this repository's own setting: tools/site/hosting.json.
// The public address is asked of Cloudflare: the bucket's own domain if it has one, else its r2.dev address.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const HOSTING = path.join(ROOT, 'tools/site/hosting.json');

export interface R2 {
  account: string;
  token: string;
  bucket: string;
  /** Folder in the bucket for this project's files, without slashes at the ends. */
  folder: string;
}

export function r2(): R2 {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_R2_TOKEN;
  if (!account || !token) {
    throw new Error('CLOUDFLARE_ACCOUNT_ID och CLOUDFLARE_R2_TOKEN behövs (i miljöns variabler; starta om sessionen om de nyss lagts till).');
  }
  const cfg = JSON.parse(fs.readFileSync(HOSTING, 'utf8')).r2 ?? {};
  if (!cfg.bucket) {
    const names = listBuckets({ account, token, bucket: '', folder: '' });
    throw new Error(`Ingen bucket angiven i tools/site/hosting.json (r2.bucket). Kontots buckets: ${names.join(', ') || '(inga)'}`);
  }
  return { account, token, bucket: cfg.bucket, folder: String(cfg.folder ?? '').replace(/^\/+|\/+$/g, '') };
}

/** One call to Cloudflare's API; the token goes to curl on stdin, never on its command line. */
function api(c: Pick<R2, 'account' | 'token'>, method: string, route: string, opts: { file?: string; type?: string } = {}): any {
  const url = `https://api.cloudflare.com/client/v4/accounts/${c.account}/r2/${route}`;
  const args = ['-sS', '--fail-with-body', '-K', '-', '-X', method, url];
  if (opts.file) args.push('-H', `Content-Type: ${opts.type ?? 'application/octet-stream'}`, '-T', opts.file);
  let out: string;
  try {
    out = execFileSync('curl', args, { input: `header = "Authorization: Bearer ${c.token}"\n`, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (e: any) {
    const body = String(e.stdout ?? '');
    let msg = body;
    try { msg = JSON.parse(body).errors.map((x: any) => `${x.code} ${x.message}`).join('; '); } catch { /* not json */ }
    throw new Error(`Cloudflare ${method} r2/${route}: ${msg || e.message}`);
  }
  if (!out.trim()) return null;
  const d = JSON.parse(out);
  if (d.success === false) throw new Error(`Cloudflare ${method} r2/${route}: ${d.errors.map((x: any) => x.message).join('; ')}`);
  return d.result;
}

export const listBuckets = (c: R2): string[] => (api(c, 'GET', 'buckets').buckets ?? []).map((b: any) => b.name);

/** Where the bucket can be read by anyone: its own domain if one is connected and active, else its r2.dev address. */
export function publicBase(c: R2): string {
  const custom = api(c, 'GET', `buckets/${c.bucket}/domains/custom`)?.domains ?? [];
  const own = custom.find((d: any) => d.enabled && (d.status?.ssl ?? 'active') === 'active');
  if (own) return `https://${own.domain}`;
  const managed = api(c, 'GET', `buckets/${c.bucket}/domains/managed`);
  if (managed?.enabled && managed.domain) return `https://${managed.domain}`;
  throw new Error(`Bucketen ${c.bucket} är inte öppen för läsning: slå på "Public Development URL" (r2.dev) eller koppla en egen domän i dess inställningar.`);
}

export const keyFor = (c: R2, name: string) => (c.folder ? `${c.folder}/${name}` : name);
const enc = (key: string) => key.split('/').map(encodeURIComponent).join('/');

export function put(c: R2, key: string, file: string, type: string): void {
  api(c, 'PUT', `buckets/${c.bucket}/objects/${enc(key)}`, { file, type });
}

export function remove(c: R2, key: string): void {
  api(c, 'DELETE', `buckets/${c.bucket}/objects/${enc(key)}`);
}

export const publicUrl = (base: string, key: string) => `${base.replace(/\/+$/, '')}/${enc(key)}`;
