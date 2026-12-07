import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventBus } from '../../common/events/event-bus.service';
import { CommissionsService } from './commissions.service';

/** Turns order events into commission transactions. A Kafka consumer would replace this. */
@Injectable()
export class OrderEventsListener implements OnModuleInit {
  constructor(
    private readonly bus: EventBus,
    private readonly commissions: CommissionsService,
  ) {}

  onModuleInit() {
    this.bus.subscribe('order.placed', (e) => this.commissions.onOrderPlaced(e));
    this.bus.subscribe('order.status_changed', (e) => this.commissions.onOrderStatusChanged(e));
  }
}
