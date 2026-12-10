import { NestFactory } from '@nestjs/core';
import * as express from 'express';
import { join } from 'path';
import { AppModule } from './app.module';
import { MongoExceptionFilter } from './core/exceptions/mongo-exception.filter';
import { setServers } from 'node:dns/promises';

async function bootstrap() {
  setServers(['1.1.1.1']);
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new MongoExceptionFilter());
  app.use('/api/uploads', express.static(join(process.cwd(), 'uploads')));
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
