import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { Prisma } from '../prisma/generated/client/index.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Same alphabet as the editor (apps/web/src/lib/savedDrafts.ts): no 0/o or 1/l/i.
const REF_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const REF_LENGTH = 8;
export const REF_PATTERN = new RegExp(`^[${REF_ALPHABET}]{${REF_LENGTH}}$`);

export interface CreatedSite {
  ref: string;
  /** Secret that lets the creator overwrite this site later. Only returned once. */
  editKey: string;
}

export interface StoredSite {
  ref: string;
  data: Prisma.JsonValue;
  updatedAt: Date;
}

function makeRef(): string {
  return Array.from({ length: REF_LENGTH }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join('');
}

function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

/** Rejects anything that isn't an editor save (`v: 1` with at least one page). */
function assertSiteData(data: Record<string, unknown>): Prisma.InputJsonObject {
  if (data.v !== 1 || !Array.isArray(data.pages) || data.pages.length === 0) {
    throw new BadRequestException('Not a saved site');
  }
  return data as Prisma.InputJsonObject;
}

@Injectable()
export class SitesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Record<string, unknown>): Promise<CreatedSite> {
    const json = assertSiteData(data);
    const editKey = randomBytes(24).toString('base64url');

    // 31^8 ≈ 850 billion codes, so a clash is very unlikely; retry a few times anyway.
    for (let attempt = 0; attempt < 5; attempt++) {
      const ref = makeRef();
      try {
        await this.prisma.savedSite.create({
          data: { id: ref, editKeyHash: hashKey(editKey), data: json },
        });
        return { ref, editKey };
      } catch (error) {
        const clash = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
        if (!clash) throw error;
      }
    }
    throw new Error('Could not allocate a site code');
  }

  async get(ref: string): Promise<StoredSite> {
    const site = REF_PATTERN.test(ref)
      ? await this.prisma.savedSite.findUnique({ where: { id: ref } })
      : null;
    if (!site) throw new NotFoundException('No saved site with that code');
    return { ref: site.id, data: site.data, updatedAt: site.updatedAt };
  }

  async update(ref: string, editKey: string | undefined, data: Record<string, unknown>) {
    const json = assertSiteData(data);
    const site = REF_PATTERN.test(ref)
      ? await this.prisma.savedSite.findUnique({ where: { id: ref } })
      : null;
    if (!site) throw new NotFoundException('No saved site with that code');

    const given = Buffer.from(hashKey(editKey ?? ''), 'hex');
    const stored = Buffer.from(site.editKeyHash, 'hex');
    if (!editKey || given.length !== stored.length || !timingSafeEqual(given, stored)) {
      throw new ForbiddenException('This site can only be changed by whoever saved it');
    }

    const updated = await this.prisma.savedSite.update({ where: { id: ref }, data: { data: json } });
    return { ref: updated.id, updatedAt: updated.updatedAt };
  }
}
