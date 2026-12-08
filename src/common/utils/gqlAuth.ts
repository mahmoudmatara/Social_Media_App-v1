import { bearerAuth } from "../../middleware";
import { HydratedUser } from "../../model";
import { JwtPayloadType } from "../service";

export const GqlAuthentication = async (ctx: any): Promise<{ user: HydratedUser; payload: JwtPayloadType }> => {
  // console.log(ctx.req.headers.authorization);
  await bearerAuth({ req: ctx.req });
  const { user, payload } = ctx.req;
  console.log({ user, payload });
  return { user, payload };
};
