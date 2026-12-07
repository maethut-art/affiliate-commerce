import { Injectable, Logger } from '@nestjs/common';
import type { IntegrationEvent } from './integration-events';

export type EventHandler<E extends IntegrationEvent> = (event: E) => Promise<void>;

/**
 * In-process event bus between modules (e.g. orders -> commissions).
 * Handlers run after the producer committed; a failing handler is logged and does not
 * fail the producer, the same semantics a message broker would give.
 */
@Injectable()
export class EventBus {
  private readonly logger = new Logger(EventBus.name);
  private readonly handlers = new Map<string, EventHandler<any>[]>();

  subscribe<T extends IntegrationEvent['type']>(type: T, handler: EventHandler<Extract<IntegrationEvent, { type: T }>>): void {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), handler]);
  }

  async publish(event: IntegrationEvent): Promise<void> {
    for (const handler of this.handlers.get(event.type) ?? []) {
      try {
        await handler(event);
      } catch (err) {
        this.logger.error(`Handler for ${event.type} failed`, err instanceof Error ? err.stack : String(err));
      }
    }
  }
}
