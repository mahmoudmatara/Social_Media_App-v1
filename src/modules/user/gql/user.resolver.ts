import { GqlAuthentication } from "../../../common/utils";
import { userService, UserService } from "./../user.service";

//the same Gql controller
export class UserResolver {
  private userService: UserService;
  constructor() {
    this.userService = userService;
  }

  welcome = async (parent: unknown, args: { name: string }, ctx: any) => {
    //authentication
    //authorization
    //validation
    //access to userService
    return { name: args.name };
  };
  profile = async (parent: unknown, args: { name: string }, ctx: any) => {
    //authentication
    //authorization
    //validation
    //access to userService
    const { user } = await GqlAuthentication(ctx);
    await user.populate({ path: "friends" });
    return user;
  };
}

export const userResolver = new UserResolver();
