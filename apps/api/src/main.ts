import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { appConfig } from './config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

  // Validation pipe and exception filter are registered in CommonModule (APP_PIPE / APP_FILTER).
  app.setGlobalPrefix('api');
  // Product photos are sent as base64 data URLs, so allow larger JSON bodies than the 100 KB default.
  app.useBodyParser('json', { limit: '3mb' });
  app.enableCors({ origin: true }); // allow any origin (auth is Bearer token, not cookies)
  app.enableShutdownHooks();

  const openApi = new DocumentBuilder()
    .setTitle('Affiliate Commerce API')
    .setDescription('Buyer / Seller / Admin e-commerce with affiliate links and commission transactions. Money is in satang; rates in basis points.')
    .setVersion('0.1.0')
    .setOpenAPIVersion('3.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, openApi));

  await app.listen(config.port);
  Logger.log(`API on http://localhost:${config.port}/api  ·  OpenAPI docs on http://localhost:${config.port}/api/docs`, 'Bootstrap');
}
void bootstrap();
