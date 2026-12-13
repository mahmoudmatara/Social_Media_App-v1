import { NextFunction, Request, Response } from "express";
import { LanguageEnum } from "../common/enum";
import { ZodType } from "zod";
import { BadRequestException, ToGqlError } from "../common/exception";
import { IAuthSocket } from "../common/interface";

type validationSchemaType = (lang: LanguageEnum) => ZodType;

export const validationMiddleware = (schema: validationSchemaType) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const lang = Number(req.headers["lang"]) || LanguageEnum.EN;

    const validationResult = schema(lang).safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
      files: req.files,
      file: req.file,
    });
    if (!validationResult.success) {
      throw new BadRequestException("Validation Error", validationResult.error.issues);
    }
    req.validate = validationResult.data;
    next();
  };
};

export const GQLValidationMiddleware = async <T>(schema: validationSchemaType, args: T, ctx: any): Promise<T> => {
  const lang = Number(ctx.req.headers["accept-language"]) || LanguageEnum.EN;

  const validationResult = schema(lang).safeParse(args);
  if (!validationResult.success) {
    throw ToGqlError(new BadRequestException("Validation Error", validationResult.error.issues));
  }
  return validationResult.data as T;
};

export const SocketValidationMiddleware = async <T>(schema: validationSchemaType, args: T, socket: IAuthSocket): Promise<T> => {
  const lang = Number(socket.handshake.headers["accept-language"]) || LanguageEnum.EN;

  const validationResult = schema(lang).safeParse(args);
  if (!validationResult.success) {
    throw new BadRequestException("Validation Error", validationResult.error.issues);
  }
  return validationResult.data as T;
};
