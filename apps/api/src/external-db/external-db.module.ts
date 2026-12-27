import { Module } from '@nestjs/common';
import { ExternalDbService } from './external-db.service.js';

@Module({
  providers: [ExternalDbService],
  exports: [ExternalDbService],
})
export class ExternalDbModule {}
