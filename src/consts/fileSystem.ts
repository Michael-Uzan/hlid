import { constants } from 'node:fs';

export const DIR_ENTRY_TYPE = {
  dir: 'dir',
  file: 'file',
  symlink: 'symlink',
  other: 'other',
} as const;

// O_NOFOLLOW: file swapped for a symlink after the path check → open fails.
// O_NONBLOCK: opening a FIFO (named pipe) would otherwise hang the run forever.
export const READ_FLAGS = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
