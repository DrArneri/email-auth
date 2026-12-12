import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { logger } from './common/middleware/logging.middleware.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe())
  app.use(cookieParser())
  app.use(logger)
  app.enableCors({
    origin: 'http://localhost:5173',
    credentials: true,
  }
  )
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
