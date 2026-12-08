import { PRE_SCAN } from '../consts/agent';
import type { PreScan } from '../types/agent';

const formatExtensions = (counts: Record<string, number>): string =>
  Object.entries(counts)
    .map(([ext, count]) => `${ext} (${count})`)
    .join(', ');

export function openingPrompt(preScan: PreScan, maxSteps: number): string {
  const listed = preScan.files.slice(0, PRE_SCAN.maxListedInPrompt);
  const hiddenCount = preScan.fileCount - listed.length;
  const more = hiddenCount > 0 ? `\n… and ${hiddenCount} more files (use list_dir).` : '';
  const manifests = preScan.manifests.length > 0 ? preScan.manifests.join(', ') : 'none found';

  return `Workspace pre-scan. This is a file listing only: you have not read any of these files yet, so none of it is evidence.

Files: ${preScan.fileCount}${preScan.truncated ? '+ (scan stopped early)' : ''}
Extensions: ${formatExtensions(preScan.extensionCounts)}
Manifests: ${manifests}
Skipped directories: ${preScan.skippedDirs.join(', ') || 'none'}

${listed.join('\n')}${more}

You have at most ${maxSteps} turns. Begin the review.`;
}
