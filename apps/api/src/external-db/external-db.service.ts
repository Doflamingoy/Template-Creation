import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client/index.js';

@Injectable()
export class ExternalDbService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ExternalDbService.name);

  constructor() {
    const connectionString = process.env.EXTERNAL_DATABASE_URL;
    if (!connectionString) {
      throw new Error('EXTERNAL_DATABASE_URL is not set');
    }

    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to external database');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
