import { LogoutEnum } from "../../common/enum";
import { ConflictException, NotFoundException } from "../../common/exception";
import { UserRepository } from "../../common/repository";
import { cloudService, CloudService, JwtPayloadType, notificationService, NotificationService } from "../../common/service";
import { ACCESS_TOKEN_EXPIRES_IN } from "../../config";
import { HydratedUser } from "../../model";
import { tokenService, TokenService } from "./../../common/service/token.service";
import { cacheService, CacheService } from "../../common/service/cache.service";
import { decryptionSecurity, encryptionSecurity } from "../../common/security";
import { toObjectId } from "../../common/utils";
import { LogoutDto, SearchDto, UpdateProfileDto } from "./dto/user.dto";
import { IFile } from "../../common/types/express.types";
import { IUser } from "../../common/interface";

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class UserService {
  private readonly tokenService: TokenService;
  private readonly userRepository: UserRepository;
  private readonly cacheService: CacheService;
  private readonly cloudService: CloudService;
  private readonly notificationService: NotificationService;

  constructor() {
    this.tokenService = tokenService;
    this.userRepository = new UserRepository();
    this.cacheService = cacheService;
    this.cloudService = cloudService;
    this.notificationService = notificationService;
  }

  async rotateTokenService(payload: JwtPayloadType, user: HydratedUser, issuer: string) {
    const expireAccessAt = (payload.iat + ACCESS_TOKEN_EXPIRES_IN) * 1000;
    const currentTime = Date.now() + 5 * 60000;
    if (currentTime < expireAccessAt) {
      const remaining = Math.ceil((expireAccessAt - Date.now()) / 1000);
      throw new ConflictException(`Sorry we cannot create new login credentials while current credentials still within valid time range ${remaining}s`);
    }
    const data = this.tokenService.createLoginCredentials({ user, issuer });
    await this.tokenService.createRevokeToken({ payload });
    return data;
  }

  async logoutService(payload: JwtPayloadType, user: HydratedUser, { action = LogoutEnum.DEVICE, FCM }: LogoutDto) {
    switch (action) {
      case LogoutEnum.ALL:
        user.changeCredentialsTime = new Date();
        await user.save();
        await this.cacheService.del({
          key: await this.cacheService.keys({
            prefix: this.tokenService.userBaseRevokeTokenKey({ userId: payload.sub }),
          }),
        });
        await this.notificationService.removeFCMUser({ userId: user._id });
        break;

      default:
        await this.tokenService.createRevokeToken({ payload });
        if (FCM) {
          await this.notificationService.removeFCM({ userId: user._id, FCM });
        }
        break;
    }
    return;
  }

  async getProfile(user: HydratedUser) {
    return {
      _id: user._id,
      username: user.username,
      email: user.email,
      phone: user.phone ? await decryptionSecurity(user.phone) : undefined,
      gender: user.gender,
      DOB: user.DOB,
      image: user.image,
      coverImage: user.coverImage,
      provider: user.provider,
      createdAt: user.createdAt,
      isPrivate: user.isPrivate,
    };
  }

  async updateProfile(user: HydratedUser, { username, phone, gender, DOB }: UpdateProfileDto) {
    if (username !== undefined) user.username = username;
    if (phone !== undefined) user.phone = await encryptionSecurity(phone);
    if (gender !== undefined) user.gender = gender;
    if (DOB !== undefined) user.DOB = DOB.toISOString();

    await user.save();
    return this.getProfile(user);
  }

  async getUserProfile(userId: string) {
    const user = await this.userRepository.findById({ id: toObjectId(userId) });
    if (!user) throw new NotFoundException("User not found");

    return {
      _id: user._id,
      username: user.username,
      image: user.image,
      coverImage: user.coverImage,
      gender: user.gender,
      createdAt: user.createdAt?.toString(),
    };
  }

  async searchUsersService(user: HydratedUser, { q, page, limit }: SearchDto) {
    const regex = new RegExp(`^${escapeRegex(q)}`, "i");

    const filter = {
      _id: { $ne: user._id },
      confirmEmail: { $exists: true },
      $or: [{ firstName: regex }, { lastName: regex }],
    };

    const count = await this.userRepository.countDocuments({ filter });

    const users = await this.userRepository.find({
      filter,
      options: {
        select: "firstName lastName image",
        skip: (page - 1) * limit,
        limit,
      },
    });
    return { count, page, limit, users };
  }

  async privacyStatus(user: HydratedUser, { isPrivate }: { isPrivate: boolean }) {
    user.isPrivate = isPrivate;
    await user.save();
    return { isPrivate };
  }

  async profileImage({ ContentType, Originalname }: { ContentType: string; Originalname: string }, user: HydratedUser): Promise<string> {
    const { Key, url } = await this.cloudService.createPreSignedUploadAssetLink({ ContentType, Originalname, path: `User/${user._id.toString()}/profile` });
    // user.image = Key as string;
    // await user.save();
    return url;
  }

  // async profileImage(file: IFile, user: HydratedUser): Promise<IUser> {
  //   const oldImage = user.image;
  //   const { Key } = await this.cloudService.uploadLargeAsset({ file, path: `User/${user._id.toString()}/profile` });
  //   user.image = Key as string;
  //   await user.save();
  //   if (oldImage?.length) {
  //     await this.cloudService.deleteAsset({ Key: oldImage });
  //   }
  //   await this.cloudService.deleteFolderByPrefix({ Prefix: `User/${user._id.toString()}` });
  //   return user.toJSON();
  // }

  async profileCoverImage(files: IFile[], user: HydratedUser): Promise<IUser> {
    const oldCoverImage = user.coverImage;
    user.coverImage = await this.cloudService.uploadAssets({ files, path: `User/${user._id.toString()}/profile/cover` });
    await user.save();
    if (oldCoverImage?.length) {
      await this.cloudService.deleteAssets({ Keys: oldCoverImage });
    }
    return user.toJSON();
  }
}

export const userService = new UserService();
