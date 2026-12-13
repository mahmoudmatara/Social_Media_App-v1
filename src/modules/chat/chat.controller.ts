import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleware } from "../../middleware";
import { chatService } from "./chat.service";
import { IChat, IChatMessage, IPaginate, IResponse } from "../../common/interface";
import { GetAllPostsDto } from "../post/dto/post.dto";
import { fileValidation, localFileUpload } from "../../common/utils/multer";
import { file } from "zod";
import { IFile } from "../../common/types/express.types";

const chatRouter = Router({ strict: true, caseSensitive: true });

chatRouter.get(
  "/",
  authentication(),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IChatMessage>>> => {
    const result = await chatService.getOVOChat(req.user, req.query as unknown as GetAllPostsDto & { friendId: string });
    return { res, data: result };
  }),
);

chatRouter.get(
  "/group",
  authentication(),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const { user, groups } = await chatService.getGroup(req.user);
    return { data: { user, groups } };
  }),
);

chatRouter.get(
  "/group",
  authentication(),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const result = await chatService.getOVMChat(req.user, req.query as unknown as GetAllPostsDto & { groupId: string });
    return { data: result };
  }),
);

chatRouter.post(
  "/group",
  authentication(),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).single("attachment"),
    validation: fileValidation.image,
    isRequired: false,
  }),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IChat>> => {
    const result = await chatService.getChattingGroup(req.user, req.body, req.file as IFile);
    return { res, data: result };
  }),
);

export default chatRouter;
