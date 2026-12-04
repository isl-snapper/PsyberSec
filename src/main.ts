import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  // rawBody: true is required so Module 5's Stripe webhook signature check
  // can verify the exact bytes Stripe sent, not a re-serialized copy.
  const app = await NestFactory.create(AppModule, { rawBody: true });

  const allowedWebOrigins = (process.env.WEB_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin:
      allowedWebOrigins.length > 1
        ? allowedWebOrigins
        : allowedWebOrigins[0],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`PsyberSec backend running on port ${port}`);
}

bootstrap();
