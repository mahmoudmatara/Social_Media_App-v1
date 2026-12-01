import { NotificationModel } from "../../model";
import { INotification } from "../interface";
import { DatabaseRepository } from "./base.repository";

export class NotificationRepository extends DatabaseRepository<INotification> {
  constructor() {
    super(NotificationModel);
  }
}

export const notificationRepository = new NotificationRepository();
