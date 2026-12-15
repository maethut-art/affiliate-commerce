import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ShopsService } from './shops.service';

@ApiTags('catalog')
@Controller('shops')
export class ShopsController {
  constructor(private readonly shops: ShopsService) {}

  /** A shop's public page: name, join date, products on sale and units sold. */
  @Public()
  @Get(':id')
  profile(@Param('id', ParseUUIDPipe) id: string) {
    return this.shops.publicProfile(id);
  }
}

@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/shops')
export class AdminShopsController {
  constructor(private readonly shops: ShopsService) {}

  @Get()
  list() {
    return this.shops.list();
  }

  /** The shop page plus email, hidden products, orders and money. */
  @Get(':id')
  profile(@Param('id', ParseUUIDPipe) id: string) {
    return this.shops.adminProfile(id);
  }
}
