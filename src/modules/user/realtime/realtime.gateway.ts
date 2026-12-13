import { Server } from "socket.io";
import { IAuthSocket } from "../../../common/interface";
import { userService, UserService } from "../user.service";

export class UserGateWay {
  private userService: UserService;
  constructor() {
    this.userService = userService;
  }

  registerEvent = (socket: IAuthSocket, io: Server) => {
    socket.on("profile", async (data) => {
      try {
        console.log({ data });
        console.log(socket.data.user);
        const profileData = await this.userService.getProfile(socket.data.user);
        console.log({ profileData });

        socket.emit("profile", profileData);
      } catch (error) {
        socket.emit("custom_error", error);
      }
    });
  };
}

export const userGateWay = new UserGateWay();
