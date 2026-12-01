import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, validationMiddleware } from "../../middleware";
import { TokenTypeEnum } from "../../common/enum";
import * as validators from "./notification.validation";
import { userNotificationService } from "./notification.service";
const notificationRouter = Router({ caseSensitive: true, strict: true });

//1- My notifications
notificationRouter.get(
  "/all",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.listNotificationValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    return await userNotificationService.getNotifications(req.user, req.validate.query);
  }),
);

//2- Mark ALL as seen
notificationRouter.patch(
  "/seen",
  authentication(TokenTypeEnum.ACCESS),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    await userNotificationService.markAllSeen(req.user);
  }),
);

//3- Mark ONE as seen
notificationRouter.patch(
  "/:notificationId/seen",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.notificationValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    await userNotificationService.markAsSeen(req.user, req.validate.params.notificationId);
  }),
);

//4- Delete one
notificationRouter.delete(
  "/:notificationId",
  authentication(TokenTypeEnum.ACCESS),
  validationMiddleware(validators.notificationValidation),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    await userNotificationService.deleteNotification(req.user, req.validate.params.notificationId);
  }),
);

export default notificationRouter;
