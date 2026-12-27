import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, beforeEach } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { REF_PATTERN, SitesService } from './sites.service.js';

interface Row {
  id: string;
  editKeyHash: string;
  data: unknown;
  createdAt: Date;
  updatedAt: Date;
}

/** Just enough of Prisma's savedSite API, backed by a Map. */
function fakePrisma() {
  const rows = new Map<string, Row>();
  const savedSite = {
    create: async ({ data }: { data: Omit<Row, 'createdAt' | 'updatedAt'> }) => {
      const row = { ...data, createdAt: new Date(), updatedAt: new Date() };
      rows.set(row.id, row);
      return row;
    },
    findUnique: async ({ where }: { where: { id: string } }) => rows.get(where.id) ?? null,
    update: async ({ where, data }: { where: { id: string }; data: { data: unknown } }) => {
      const row = { ...rows.get(where.id)!, ...data, updatedAt: new Date() };
      rows.set(where.id, row);
      return row;
    },
  };
  return { rows, prisma: { savedSite } as unknown as PrismaService };
}

const site = (title = 'Hello') => ({ v: 1, site: 'Lucky Star', pages: [{ name: title }] });

describe('SitesService', () => {
  let rows: Map<string, Row>;
  let service: SitesService;

  beforeEach(() => {
    const fake = fakePrisma();
    rows = fake.rows;
    service = new SitesService(fake.prisma);
  });

  it('creates a site with a short code and a separate edit key', async () => {
    const { ref, editKey } = await service.create(site());
    expect(ref).toMatch(REF_PATTERN);
    expect(editKey.length).toBeGreaterThanOrEqual(30);
    // Only a hash of the key is stored.
    expect(rows.get(ref)!.editKeyHash).not.toContain(editKey);
  });

  it('lets anyone read a saved site by its code', async () => {
    const { ref } = await service.create(site('Shared'));
    const found = await service.get(ref);
    expect(found.data).toEqual(site('Shared'));
  });

  it('overwrites only with the right edit key', async () => {
    const { ref, editKey } = await service.create(site('v1'));
    await expect(service.update(ref, undefined, site('x'))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.update(ref, 'wrong-key', site('x'))).rejects.toBeInstanceOf(ForbiddenException);
    await service.update(ref, editKey, site('v2'));
    expect((await service.get(ref)).data).toEqual(site('v2'));
  });

  it('404s on unknown or malformed codes', async () => {
    await expect(service.get('abcdefgh')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.get('../etc')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.update('zzzzzzzz', 'k', site())).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects data that is not an editor save', async () => {
    await expect(service.create({ hello: 'world' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create({ v: 1, pages: [] })).rejects.toBeInstanceOf(BadRequestException);
  });
});
