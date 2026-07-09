import { Controller, Post, Param, Body, Headers, Ip } from "@nestjs/common";
import { PaymentsService } from "./payments.service";
import { WebhookBodyDto } from "./dto";

@Controller("payments/webhooks")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post(":provider")
  async webhook(
    @Param("provider") provider: string,
    @Body() body: WebhookBodyDto,
    @Headers("x-signature") signature: string | undefined,
    @Ip() ip: string
  ) {
    return this.payments.handleWebhook(provider.toUpperCase(), body, signature, ip);
  }
}
