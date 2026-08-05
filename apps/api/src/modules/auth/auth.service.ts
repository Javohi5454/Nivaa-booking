import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../../shared/prisma.service";
import { publicToken, sha256, verifyPassword } from "../../shared/hash";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.asPlatform((tx) =>
      tx.user.findFirst({ where: { email, status: "ACTIVE" } })
    );
    if (!user?.passwordHash) throw new UnauthorizedException("Invalid credentials");
    const ok = await verifyPassword(user.passwordHash, password);
    if (!ok) throw new UnauthorizedException("Invalid credentials");
    return this.issueTokens(user.id, user.tenantId);
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; sid: string; familyId: string; tenantId: string | null };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET ?? "dev_refresh_secret"
      });
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const tokenHash = sha256(refreshToken);
    const session = await this.prisma.asPlatform((tx) =>
      tx.refreshSession.findFirst({
        where: {
          id: payload.sid,
          userId: payload.sub,
          tokenHash,
          revokedAt: null,
          expiresAt: { gt: new Date() }
        }
      })
    );
    if (!session) {
      await this.prisma.asPlatform((tx) =>
        tx.refreshSession.updateMany({
          where: { familyId: payload.familyId },
          data: { revokedAt: new Date() }
        })
      );
      throw new UnauthorizedException("Refresh token reuse detected");
    }

    const issued = await this.issueTokens(payload.sub, payload.tenantId, payload.familyId);
    await this.prisma.asPlatform((tx) =>
      tx.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date(), replacedById: issued.sessionId }
      })
    );
    return issued.response;
  }

  private async issueTokens(userId: string, tenantId: string | null, familyId: string = randomUUID()) {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, tenantId, platformAdmin: tenantId === null },
      {
        secret: process.env.JWT_ACCESS_SECRET ?? "dev_access_secret",
        expiresIn: "15m"
      }
    );
    const sessionId = randomUUID();
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, tenantId, sid: sessionId, familyId },
      {
        secret: process.env.JWT_REFRESH_SECRET ?? "dev_refresh_secret",
        expiresIn: "30d"
      }
    );
    await this.prisma.asPlatform((tx) =>
      tx.refreshSession.create({
        data: {
          id: sessionId,
          userId,
          familyId,
          tokenHash: sha256(refreshToken),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      })
    );
    return {
      sessionId,
      response: {
        accessToken,
        refreshToken,
        expiresIn: 900,
        requestId: publicToken("req")
      }
    };
  }
}
