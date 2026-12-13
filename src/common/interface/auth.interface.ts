import { Socket } from "socket.io";
import { HydratedUser } from "../../model";
import { JwtPayloadType } from "../service";

export interface IAuth {
  user: HydratedUser;
  payload: JwtPayloadType;
}

export interface IAuthSocket extends Socket {
  data: IAuth;
}
