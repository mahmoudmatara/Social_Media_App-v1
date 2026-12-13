import { ChatMessageModel } from "../../model";
import { IChatMessage } from "../interface";
import { DatabaseRepository } from "./base.repository";

export class ChatMessageRepository extends DatabaseRepository<IChatMessage> {
  constructor() {
    super(ChatMessageModel);
  }
}

export const chatMessageRepository = new ChatMessageRepository();
