import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ExternalDbModule } from './external-db/external-db.module.js';
import { FigmaModule } from './figma/figma.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SitesModule } from './sites/sites.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), ExternalDbModule, PrismaModule, AuthModule, SitesModule, FigmaModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
