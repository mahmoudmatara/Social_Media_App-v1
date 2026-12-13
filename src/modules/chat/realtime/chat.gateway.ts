import { Server } from "socket.io";
import { IAuth, IAuthSocket } from "../../../common/interface";
import { ChatService, chatService } from "../chat.service";
import { realtimeService, RealtimeService } from "./../../../common/service/realtime.service";
import { notificationService, NotificationService } from "./../../../common/service/notification.service";
import { SocketAuthorization, SocketValidationMiddleware } from "../../../middleware";
import { sendMessageValidation } from "../chat.validation";
import { RoleEnum } from "../../../common/enum";

export class ChatGateWay {
  private chatService: ChatService;
  private readonly realtimeService: RealtimeService;
  private notificationService: NotificationService;

  constructor() {
    this.chatService = chatService;
    this.realtimeService = realtimeService;
    this.notificationService = notificationService;
  }

  registerEvent = (socket: IAuthSocket, io: Server) => {
    socket.on("sendMessage", async (data: { content: string; sendTo: string }) => {
      try {
        // await SocketAuthorization(RoleEnum.USER, socket.data.user);
        console.log({ data });
        const { content, sendTo } = data;
        const validationResult = await SocketValidationMiddleware(sendMessageValidation, data, socket);
        await this.chatService.sendMessage(validationResult, socket.data.user);
        const senderIds = await this.realtimeService.getSockets({ userId: socket.data.user._id });
        const receiverIds = await this.realtimeService.getSockets({ userId: sendTo });
        if (senderIds?.length) {
          io.to(senderIds).emit("successMessage", { content, sendTo });
        }
        if (receiverIds?.length) {
          socket.to(receiverIds).emit("newMessage", { content, from: socket.data.user });
        } else {
          //notification

          await this.notificationService.sendNotifications({
            userId: sendTo,
            notification: {
              title: "New Message",
              body: `${socket.data.user.username} sent you a message`,
            },
            tokens: await this.notificationService.getFCMs({
              userId: sendTo,
            }),
          });
        }
      } catch (error) {
        socket.emit("custom_error", error);
      }
    });

    socket.on("joinRoom", async ({ roomId }: { roomId: string }) => {
      try {
        await this.chatService.joinGroup(roomId, socket.data.user);
        socket.join(roomId);
        console.log("join room 🎉");
      } catch (error) {
        socket.emit("custom_error", error);
      }
    });

    socket.on("leaveGroup", async ({ groupId }: { groupId: string }) => {
      try {
        await this.chatService.leaveGroup(groupId, socket.data.user);
        socket.leave(groupId);

        socket.to(groupId).emit("userLeftGroup", {
          userId: socket.data.user._id,
          groupId,
        });

        console.log("leave group");
      } catch (error) {
        socket.emit("custom_error", error);
      }
    });

    socket.on("sendGroupMessage", async ({ content, groupId }: { content: string; groupId: string }) => {
      try {
        console.log({ content, groupId });
        await this.chatService.sendGroupMessage({ content, groupId }, socket.data.user);
        io.to(groupId).emit("newMessage", { content, from: socket.data.user, groupId });

        //notification
        await this.notificationService.sendNotifications({
          userId: groupId,
          notification: {
            title: "New Message",
            body: `${socket.data.user.username} sent you a message`,
          },
          tokens: await this.notificationService.getFCMs({
            userId: groupId,
          }),
        });
      } catch (error) {
        socket.emit("custom_error", error);
      }
    });
  };
}

export const chatGateWay = new ChatGateWay();
