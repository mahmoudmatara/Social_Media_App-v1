import { ChatTypeEnum } from "../../common/enum";
import { ForbiddenException, NotFoundException } from "../../common/exception";
import { IChat, IChatMessage, IPaginate, IUser } from "../../common/interface";
import { chatRepository, ChatRepository, UserRepository } from "../../common/repository";
import { cacheService, CacheService, cloudService, CloudService } from "../../common/service";
import { IFile } from "../../common/types/express.types";
import { HydratedUser } from "../../model";
import { GetAllPostsDto } from "../post/dto/post.dto";
import { chatMessageRepository, ChatMessageRepository } from "./../../common/repository/chatMessage.repository";

export class ChatService {
  private readonly userRepository: UserRepository;
  private readonly cacheService: CacheService;
  private readonly cloudService: CloudService;
  private readonly chatRepository: ChatRepository;
  private readonly chatMessageRepository: ChatMessageRepository;

  constructor() {
    this.userRepository = new UserRepository();
    this.cacheService = cacheService;
    this.cloudService = cloudService;
    this.chatRepository = chatRepository;
    this.chatMessageRepository = chatMessageRepository;
  }

  async sendMessage({ content, sendTo }: { content: string; sendTo: string }, user: HydratedUser): Promise<IChatMessage> {
    console.log({ content, sendTo, senderId: user._id });

    ///////////////////////chat one to one//////////////////////////////
    //1-find to friend
    const friend = await this.userRepository.findOne({
      filter: { _id: sendTo, friends: { $elemMatch: { $eq: user._id } } },
    });
    if (!friend) throw new NotFoundException("Invalid Friend");

    //2-find to chat
    let chat = await this.chatRepository.findOne({
      filter: {
        participants: { $all: [friend._id, user._id] },
        type: ChatTypeEnum.INDIVIDUAL,
      },
    });
    //if not chat => create chat between friend
    if (!chat) {
      chat = await this.chatRepository.createOne({
        data: {
          participants: [friend._id, user._id],
          type: ChatTypeEnum.INDIVIDUAL,
          createdBy: user._id,
        },
      });
    }

    //4-create Message
    const message = await this.chatMessageRepository.createOne({
      data: {
        createdBy: user._id,
        chatId: chat._id,
        content,
      },
    });

    return message.toJSON();
  }

  async sendGroupMessage({ content, groupId }: { content: string; groupId: string }, user: HydratedUser): Promise<IChatMessage> {
    console.log({ content, groupId });

    //2-find to chat
    let chat = await this.chatRepository.findOne({
      filter: {
        _id: groupId,
        participants: { $elemMatch: { $eq: user._id } },
        type: ChatTypeEnum.GROUP,
      },
    });
    //if not chat => create chat between friend
    if (!chat) {
      throw new ForbiddenException("Invalid chatting group");
    }

    //4-create Message
    const message = await this.chatMessageRepository.createOne({
      data: {
        createdBy: user._id,
        chatId: chat._id,
        content,
      },
    });

    return message.toJSON();
  }

  async getOVOChat(user: HydratedUser, { friendId, page, limit }: GetAllPostsDto & { friendId: string }): Promise<IPaginate<IChatMessage>> {
    let chat = await this.chatRepository.findOne({
      filter: {
        participants: { $all: [friendId, user._id] },
        type: ChatTypeEnum.INDIVIDUAL,
      },
    });
    if (!chat) throw new NotFoundException("Invalid chat");

    return await this.chatMessageRepository.paginate({
      filter: {
        chatId: chat._id,
      },
      options: {
        populate: [
          {
            path: "createdBy",
          },
        ],
      },
      limit,
      page,
    });
  }

  async getOVMChat(user: HydratedUser, { groupId, page, limit }: GetAllPostsDto & { groupId: string }): Promise<IPaginate<IChatMessage>> {
    let chat = await this.chatRepository.findOne({
      filter: {
        _id: groupId,
        participants: { $elemMatch: { $eq: user._id } },
        type: ChatTypeEnum.GROUP,
      },
    });
    if (!chat) throw new NotFoundException("Invalid chat");

    return await this.chatMessageRepository.paginate({
      filter: {
        chatId: chat._id,
      },
      options: {
        populate: [
          {
            path: "createdBy",
          },
        ],
      },
      limit,
      page,
    });
  }

  async getChattingGroup(user: HydratedUser, { groupName, participants }: { groupName: string; participants: string[] }, file?: IFile): Promise<IChat> {
    //1-find participant
    const group = await this.userRepository.find({
      filter: {
        _id: { $in: participants },
        friends: { $elemMatch: { $eq: user._id } },
      },
    });
    if (group.length != participants.length) {
      throw new NotFoundException("Invalid participant");
    }

    //create Group
    const chatGroup = await this.chatRepository.createOne({
      data: {
        participants: [...participants, user._id],
        createdBy: user._id,
        groupName,
        groupImage: file ? await this.cloudService.uploadAsset({ file }) : undefined,
        type: ChatTypeEnum.GROUP,
      },
    });

    return chatGroup.toJSON();
  }

  async getGroup(user: HydratedUser): Promise<{
    user: IUser;
    groups: IChat[];
  }> {
    const groups = await this.chatRepository.find({
      filter: {
        participants: user._id,
        type: ChatTypeEnum.GROUP,
      },
    });

    await user.populate([{ path: "friends" }]);
    return {
      user: user.toJSON(),
      groups,
    };
  }

  async joinGroup(roomId: string, user: HydratedUser) {
    const chat = await this.chatRepository.findOne({
      filter: {
        _id: roomId,
        participants: { $elemMatch: { $eq: user._id } },
      },
    });
    if (!chat) {
      throw new ForbiddenException();
    }
  }

  async leaveGroup(groupId: string, user: HydratedUser) {
    const group = await this.chatRepository.findOne({
      filter: {
        _id: groupId,
        participants: user._id,
        type: ChatTypeEnum.GROUP,
      },
    });
    if (!group) {
      throw new ForbiddenException("Invalid");
    }

    await this.chatRepository.updateOne({
      filter: {
        _id: group._id,
      },
      update: { $pull: { participants: user._id } },
    });
  }
}

export const chatService = new ChatService();
