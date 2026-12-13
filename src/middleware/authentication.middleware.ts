import { NextFunction, Request, Response } from "express";
import { RoleEnum, TokenTypeEnum } from "../common/enum";
import { tokenService } from "../common/service/token.service";
import { BadRequestException, ForbiddenException, ToGqlError, UnauthorizedException } from "../common/exception";
import { HydratedUser } from "../model";

export const bearerAuth = async ({ req, tokenType = TokenTypeEnum.ACCESS }: { req: Request; tokenType?: TokenTypeEnum }) => {
  const [key, credential] = (req.headers["authorization"]?.split(" ") || []) as [string, string];
  if (key != "Bearer" || !credential) {
    throw new UnauthorizedException();
  }
  const { user, payload } = await tokenService.decodeToken({ authorization: credential, tokenType: tokenType });
  req.user = user;
  req.payload = payload;
};

export const authentication = (tokenType = TokenTypeEnum.ACCESS) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { authorization } = req.headers;
      if (!authorization) throw new UnauthorizedException("Unauthorized Account");

      const [key, credential] = (authorization.split(" ") || []) as [string, string];

      switch (key) {
        case "Bearer":
          await bearerAuth({ req, tokenType });
          break;
        case "Basic":
          const [email, password] = Buffer.from(credential, "base64").toString()?.split(":") as [string, string];
          req.user = await tokenService.basicAuth({ email, password });
          break;

        default:
          throw new BadRequestException("Invalid authentication");
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

export const authorization = (accessRole: RoleEnum) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.user.role < accessRole) throw new ForbiddenException("Not allowed");
      next();
    } catch (error) {
      next(error);
    }
  };
};

export const GqlAuthorization = async (accessRole: RoleEnum, user: HydratedUser) => {
  if (user.role < accessRole) {
    throw ToGqlError(new ForbiddenException("Not allowed"));
  }
};

export const SocketAuthorization = async (accessRole: RoleEnum, user: HydratedUser) => {
  if (user.role < accessRole) {
    throw new ForbiddenException("Not allowed");
  }
};
