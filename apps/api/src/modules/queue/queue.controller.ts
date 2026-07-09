import { Controller, Get, Post, Body, UseGuards, Request } from "@nestjs/common";
import { QueueService } from "./queue.service";
import { CreateQueueEntryDto } from "./dto";
import { AuthGuard } from "../../shared/auth.guard";

@Controller("queue")
export class QueueController {
  constructor(private readonly queue: QueueService) {}

  @Post()
  @UseGuards(AuthGuard)
  create(@Request() req: any, @Body() dto: CreateQueueEntryDto) {
    return this.queue.create(req.user.sub, req.user.tenantId, dto);
  }
}
