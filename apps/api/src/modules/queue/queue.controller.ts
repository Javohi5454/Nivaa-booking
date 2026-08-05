import { Controller, Post, Body, UseGuards, Request } from "@nestjs/common";
import { QueueService } from "./queue.service";
import { CreateQueueEntryDto } from "./dto";
import { AuthGuard, AuthUser } from "../../shared/auth.guard";
import type { Request as ExpressRequest } from "express";

@Controller("queue")
export class QueueController {
  constructor(private readonly queue: QueueService) {}

  @Post()
  @UseGuards(AuthGuard)
  create(@Request() req: ExpressRequest & { user: AuthUser }, @Body() dto: CreateQueueEntryDto) {
    return this.queue.create(req.user.sub, req.user.tenantId, dto);
  }
}
