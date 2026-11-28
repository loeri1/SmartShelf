import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  SetMetadata,
  Inject,
  Catch,
  ExceptionFilter,
  ArgumentsHost,
  HttpException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { DataSource } from "typeorm";
import { User, Role } from "./entities";
export const Roles = (...roles: Role[]) => SetMetadata("roles", roles);
export const Public = () => SetMetadata("public", true);
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private reflector: Reflector,
    @Inject(JwtService) private jwt: JwtService,
    @Inject(DataSource) private db: DataSource,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    if (
      this.reflector.getAllAndOverride("public", [
        ctx.getHandler(),
        ctx.getClass(),
      ])
    )
      return true;
    const req = ctx.switchToHttp().getRequest();
    const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!bearer) throw new UnauthorizedException("A bearer token is required");
    let claims: any;
    try {
      claims = this.jwt.verify(bearer, {
        algorithms: ["HS256"],
        issuer: "smartshelf",
        audience: "smartshelf-web",
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
    const user = await this.db
      .getRepository(User)
      .findOneBy({ id: Number(claims.sub), active: true });
    if (!user) throw new UnauthorizedException("Account unavailable");
    req.user = user;
    const roles = this.reflector.getAllAndOverride<Role[]>("roles", [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (roles?.length && !roles.includes(user.role))
      throw new ForbiddenException("Your role cannot perform this action");
    return true;
  }
}
@Catch()
export class ApiErrors implements ExceptionFilter {
  catch(error: any, host: ArgumentsHost) {
    let status = 500,
      message: any = "Unexpected server error";
    if (error instanceof HttpException) {
      status = error.getStatus();
      const body = error.getResponse() as any;
      message = body.message || body;
    } else if (error?.code === "ER_DUP_ENTRY") {
      status = 409;
      message = "A record with this unique value already exists";
    } else if (
      ["ER_ROW_IS_REFERENCED_2", "ER_NO_REFERENCED_ROW_2"].includes(error?.code)
    ) {
      status = 409;
      message = "Referenced records prevent this operation";
    } else if (
      ["ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"].includes(error?.code)
    ) {
      status = 409;
      message = "Concurrent change detected; retry the request";
    }
    if (status === 500) console.error(error);
    host
      .switchToHttp()
      .getResponse()
      .status(status)
      .json({
        success: false,
        statusCode: status,
        message,
        errors: Array.isArray(message) ? message : [message],
        timestamp: new Date().toISOString(),
      });
  }
}
