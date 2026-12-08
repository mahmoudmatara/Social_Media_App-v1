import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleware, validationMiddleware } from "../../middleware";
import { TokenTypeEnum } from "../../common/enum";
import { commentService } from "./comment.service";
import { fileValidation, localFileUpload } from "../../common/utils/multer";
import * as validators from "./comment.validation";
import { IComment, IPaginate, IResponse } from "../../common/interface";
import { DeleteCommentDto, ReactDto, UpdateCommentDto } from "./dto/comment.dto";
const commentRouter = Router({ caseSensitive: true, strict: true });

commentRouter.post(
  "/create-comment",
  authentication(TokenTypeEnum.ACCESS),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 5),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validationMiddleware(validators.createCommentValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
    const data = await commentService.createComment(req.validate.body, req.user, req.validate.files);
    return { res, status: 201, data };
  }),
);

commentRouter.post(
  "/create-reply-comment",
  authentication(TokenTypeEnum.ACCESS),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 5),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validationMiddleware(validators.createReplyCommentValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
    const data = await commentService.createReplyComment(req.validate.body, req.user, req.validate.files);
    return { res, status: 201, data };
  }),
);

commentRouter.get(
  "/replies",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.listRepliesValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IComment>>> => {
    const data = await commentService.getReplies(req.user, req.validate.query);
    return { data, res, status: 200 };
  }),
);

// commentRouter.patch(
//   "/update-comment/:commentId",
//   authentication(TokenTypeEnum.ACCESS),
//   uploadMiddleware({
//     multerMiddleware: localFileUpload({}).array("attachments", 5),
//     validation: fileValidation.image,
//     isRequired: false,
//   }),
//   validationMiddleware(validators.updateCommentValidation),
//   responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
//     const data = await commentService.updateComment(req.validate.params as UpdateCommentDto["params"], req.validate.body, req.user, req.validate.files);
//     return { data };
//   }),
// );

commentRouter.get(
  "/",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.listAllCommentValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IComment>>> => {
    const data = await commentService.getAllComments(req.user, req.validate.query);
    return { data, res, status: 200 };
  }),
);

commentRouter.get(
  "/my-comment",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.listMyCommentValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IComment>>> => {
    const data = await commentService.getMyComments(req.user, req.validate.query);
    return { data, res, status: 200 };
  }),
);

commentRouter.patch(
  "/:commentId/react",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.reactValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
    const data = await commentService.reactComment(req.user, req.params as ReactDto["params"], req.validate.body);
    return { data, res };
  }),
);

commentRouter.patch(
  "/update-comment/:commentId",
  authentication(TokenTypeEnum.ACCESS),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 5),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validationMiddleware(validators.updateCommentValidation),
  responseFormatter(async (req: Request, res: Response) => {
    const data = await commentService.updateComment(req.validate.params as UpdateCommentDto["params"], req.validate.body, req.user, req.validate.files);
    return { data, res, status: 200 };
  }),
);

commentRouter.delete(
  "/:commentId",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.deleteCommentValidation),
  responseFormatter(async (req: Request, res: Response) => {
    await commentService.deleteComment(req.user, req.validate.params as DeleteCommentDto);
    return { res, status: 200, message: "Comment deleted" };
  }),
);
export default commentRouter;
