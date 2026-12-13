import { Server, Socket } from "socket.io";
import { Server as httpServerType } from "node:http";
import { UnauthorizedException } from "../../common/exception";
import { realtimeService, RealtimeService, tokenService, TokenService } from "../../common/service";
import { IAuthSocket } from "../../common/interface";
import { UserGateWay, userGateWay } from "../user";
import { ChatGateWay, chatGateWay } from "../chat";

export class RealtimeGetWay {
  private io!: Server;
  private tokenservice: TokenService;
  public realtimeService: RealtimeService;
  constructor() {
    this.tokenservice = tokenService;
    this.realtimeService = realtimeService;
  }

  getIo() {
    return this.io;
  }

  authentication = async (socket: Socket, next: Function) => {
    try {
      console.log(socket.handshake);
      const authorization = socket.handshake?.auth?.authorization;
      // ?? socket.handshake?.headers?.authorization; //use this if postMan testing
      if (!authorization) {
        throw new UnauthorizedException();
      }
      console.log({ authorization }); //data of user
      socket.data = await this.tokenservice.decodeToken({ authorization });
      console.log({ userId: socket.data.user._id, SID: socket.id });
      await this.realtimeService.addSocket({ userId: socket.data.user._id, socket: socket.id });
      next();
    } catch (error) {
      next(error);
    }
  };

  disconnectSockets = async (socket: IAuthSocket) => {
    await this.realtimeService.removeSocket({ userId: socket.data.user._id, socket: socket.id });
    const connectedSocket = await this.realtimeService.getSockets({ userId: socket.data.user._id });
    if (!connectedSocket?.length) {
      this.io.emit("offline", { userId: socket.data.user._id });
    }
  };

  initializeIo(httpServer: httpServerType) {
    this.io = new Server(httpServer, { cors: { origin: "*" } });

    //Authentication Middleware
    this.io.use(this.authentication);

    //user acceptable on connection ✅
    this.io.on("connection", async (socket: IAuthSocket) => {
      userGateWay.registerEvent(socket, this.io);
      chatGateWay.registerEvent(socket, this.io);

      socket.on("disconnect", async () => {
        await this.disconnectSockets(socket);
      });
    });
  }
}

export const realtimeGetWay = new RealtimeGetWay();
