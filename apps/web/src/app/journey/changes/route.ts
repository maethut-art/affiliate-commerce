import { execFile } from 'node:child_process';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { connection } from 'next/server';
import type { ChangedFile, ChangeStatus, CodeChanges, RecentCommit } from '../journeys';

/**
 * GET /journey/changes — development only. Reads uncommitted changes and recent commits from git
 * so the /journey page can mark the steps whose code is being edited. Returns 404 in production
 * (and when git is not available, e.g. in the Docker image).
 */

const run = promisify(execFile);
const git = (cwd: string, ...args: string[]) => run('git', args, { cwd, maxBuffer: 4 * 1024 * 1024 }).then((r) => r.stdout);

function statusOf(xy: string): ChangeStatus {
  if (xy === '??') return 'untracked';
  if (xy.includes('D')) return 'deleted';
  if (xy.includes('R')) return 'renamed';
  if (xy.includes('A')) return 'added';
  return 'modified';
}

export async function GET() {
  await connection(); // always run at request time, never prerendered
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });

  try {
    const root = (await git(process.cwd(), 'rev-parse', '--show-toplevel')).trim();
    const [branch, status, log] = await Promise.all([
      git(root, 'branch', '--show-current'),
      git(root, 'status', '--porcelain=v1', '--untracked-files=all'),
      git(root, 'log', '-n', '6', '--name-only', '--pretty=format:%x1e%h%x1f%s%x1f%cr'),
    ]);

    const files = await Promise.all(
      status
        .split('\n')
        .filter(Boolean)
        .map(async (line): Promise<ChangedFile> => {
          const xy = line.slice(0, 2);
          const file = line.slice(3).split(' -> ').pop()!.replace(/^"|"$/g, '');
          const modifiedAt = await stat(path.join(root, file)).then((s) => s.mtimeMs, () => null);
          return { path: file, status: statusOf(xy), modifiedAt };
        }),
    );
    files.sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0));

    const commits = log
      .split('\x1e')
      .filter((c) => c.trim())
      .map((c): RecentCommit => {
        const [head, ...rest] = c.trim().split('\n');
        const [hash, subject, when] = head.split('\x1f');
        return { hash, subject, when, files: rest.filter(Boolean) };
      });

    const body: CodeChanges = { branch: branch.trim() || '(detached)', now: Date.now(), files, commits };
    return Response.json(body, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
