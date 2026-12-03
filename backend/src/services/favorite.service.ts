import { favoriteRepository } from "../repositories/engagement.repository.js";
import type { CurrentUser } from "../types/auth.js";
import { businessService } from "./business.service.js";

export const favoriteService = {
  list: (user: CurrentUser) => favoriteRepository.list(user.id),

  async add(user: CurrentUser, businessId: string) {
    const business = await businessService.requireExisting(businessId);
    await favoriteRepository.add(user.id, business.id);
  },

  async remove(user: CurrentUser, businessId: string) {
    await favoriteRepository.remove(user.id, businessId);
  },
};
