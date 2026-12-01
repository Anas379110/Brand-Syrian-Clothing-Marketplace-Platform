import {Module} from '@nestjs/common';
import {AdminOrdersController, OrdersController, VendorOrdersController} from './orders.controller';
import {OrdersService} from './orders.service';

@Module({
  controllers: [OrdersController, VendorOrdersController, AdminOrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
