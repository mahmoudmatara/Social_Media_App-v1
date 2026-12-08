import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleware, validationMiddleware } from "../../middleware";
import { TokenTypeEnum } from "../../common/enum";
import { postService } from "./post.service";
import { fileValidation, localFileUpload } from "../../common/utils/multer";
import * as validators from "./post.validation";
import { IPaginate, IPost, IResponse } from "../../common/interface";
import { DeletePostDto, ReactDto, UpdatePostDto } from "./dto/post.dto";
const postRouter = Router({ caseSensitive: true, strict: true });

postRouter.post(
  "/create-post",
  authentication(TokenTypeEnum.ACCESS),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 5),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validationMiddleware(validators.createPostValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.createPost(req.validate.body, req.user, req.validate.files);
    return { res, status: 201, data };
  }),
);

postRouter.patch(
  "/update-post/:postId",
  authentication(TokenTypeEnum.ACCESS),
  uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 5),
    validation: fileValidation.image,
    isRequired: false,
  }),
  validationMiddleware(validators.updatePostValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await postService.updatePost(req.validate.params as UpdatePostDto["params"], req.validate.body, req.user, req.validate.files);
    return { data };
  }),
);

postRouter.get(
  "/",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.listAllPostsValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IPost>>> => {
    const data = await postService.getAllPosts(req.user, req.validate.query);
    return { data, res, status: 200 };
  }),
);
postRouter.get(
  "/my-post",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.listAllPostsValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<IPost>>> => {
    const data = await postService.getMyPosts(req.user, req.validate.query);
    return { data, res, status: 200 };
  }),
);

postRouter.get(
  "/one-post",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.getPostValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const { postId } = req.validate.query;
    const data = await postService.getPost(postId, req.user);
    return { data, res, status: 200 };
  }),
);

postRouter.patch(
  "/:postId/react",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.reactValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
    const data = await postService.reactPost(req.user, req.params as ReactDto["params"], req.validate.body);
    return { data, res };
  }),
);

postRouter.delete(
  "/:postId",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.deletePostValidation),
  responseFormatter(async (req: Request, res: Response) => {
    await postService.deletePost(req.user, req.validate.params as DeletePostDto);
    return { res, status: 200, message: "Post deleted" };
  }),
);

export default postRouter;
