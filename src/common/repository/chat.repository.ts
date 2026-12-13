import { ChatModel } from "../../model";
import { IChat } from "../interface";
import { DatabaseRepository } from "./base.repository";

export class ChatRepository extends DatabaseRepository<IChat> {
  constructor() {
    super(ChatModel);
  }
}

export const chatRepository = new ChatRepository();
