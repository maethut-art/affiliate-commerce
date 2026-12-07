import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { EventsModule } from './events/events.module';
import { DomainExceptionFilter } from './filters/domain-exception.filter';

/**
 * App-wide pipes and filters, registered as providers (not in main.ts) so the
 * e2e tests get exactly the same request pipeline as production.
 */
@Module({
  imports: [EventsModule],
  providers: [
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) },
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
})
export class CommonModule {}
