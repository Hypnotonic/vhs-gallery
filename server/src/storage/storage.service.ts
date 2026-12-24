import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

/**
 * Photos and songs live outside the database. This is a folder on the disk;
 * another storage only needs the same three methods. Keys are made of ids by
 * our own code and never come from a request.
 */
@Injectable()
export class StorageService {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.get<string>('STORAGE_DIR') ?? 'storage');
  }

  async save(key: string, data: Buffer): Promise<void> {
    const path = resolve(this.root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }

  /** Answers with the file; the player asks for parts of a song by range. */
  send(res: Response, key: string, type: string): Promise<void> {
    return new Promise((done, fail) =>
      res.sendFile(
        key,
        {
          root: this.root,
          dotfiles: 'allow',
          cacheControl: false,
          headers: {
            'Content-Type': type,
            'X-Content-Type-Options': 'nosniff',
            // Files never change under the same address.
            'Cache-Control': 'private, max-age=86400',
          },
        },
        (error?: NodeJS.ErrnoException) => {
          // A closed tab or a skipped song is not an error of ours.
          if (!error || res.headersSent || error.code === 'ECONNABORTED') {
            return done();
          }
          fail(new NotFoundException('The file is missing'));
        },
      ),
    );
  }

  /** Removes a file, or a folder with everything in it. */
  async remove(key: string): Promise<void> {
    await rm(resolve(this.root, key), { recursive: true, force: true });
  }
}
