import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import express from "express";
import { globalErrorHandling } from "./middleware/error.middleware";
import { bootstrapDB } from "./DB/connection";
import { ORIGIN, PORT } from "./config";
import cors from "cors";
import userController from "./modules/user/user.controller";
import authenticationController from "./modules/authentication/authentication.controller";
import postRouter from "./modules/post/post.controller";
import friendRouter from "./modules/friend/friend.controller";
import { cloudService } from "./common/service";
import { promisify } from "node:util";
import { pipeline } from "node:stream";
import notificationRouter from "./modules/notification/notification.controller";
import commentRouter from "./modules/comment/comment.controller";
import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./modules/graphql/graphql.schema";
import { authentication } from "./middleware";
import chatRouter from "./modules/chat/chat.controller";

const s3ResponsePip = promisify(pipeline);

const app: express.Application = express();

var corsOptions = {
  origin: function (origin: string, callback: Function) {
    if (!ORIGIN.includes(origin)) {
      callback(new Error("Unauthorized origin", { cause: { status: 401 } }), ORIGIN);
    } else {
      callback(null, ORIGIN);
    }
  },
};

app.use(cors(), express.json());
app.use("/assets", express.static("./assets"));
bootstrapDB(app, PORT);

app.get("/uploads/pre-signed/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const Key = (req.params.path as string[]).join("/");
  const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false"; filename?: string };
  const url = await cloudService.createPreSignedFetchAssetLink({
    Key,
    download,
    filename,
  });
  return res.status(200).json({ message: "Done", url });
});

app.get("/uploads/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const Key = (req.params.path as string[]).join("/");
  const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false"; filename?: string };
  const { Body } = await cloudService.getAsset({
    Key,
  });
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  if (download == "true") {
    res.setHeader("Content-Disposition", `attachment;filename="${filename}"`);
  }
  return await s3ResponsePip(Body as NodeJS.ReadableStream, res);
});

app.all("/graphql", authentication(), createHandler({ schema, context: (req) => ({ req }) }));

app.all("/", async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
  return res.status(200).json({ message: "Done" });
});

app.use("/auth", authenticationController);
app.use("/user", userController);
app.use("/post", postRouter);
app.use("/friend", friendRouter);
app.use("/notification", notificationRouter);
app.use("/comment", commentRouter);
app.use("/chat", chatRouter);
app.use(globalErrorHandling);
