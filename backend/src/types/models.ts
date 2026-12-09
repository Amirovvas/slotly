import { columns } from "../utils/sql.js";

export type Role = "CUSTOMER" | "BUSINESS_OWNER" | "SPECIALIST";
export type MembershipRole = "OWNER" | "MANAGER" | "SPECIALIST";
export type BusinessStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type BranchStatus = "ACTIVE" | "INACTIVE";
export type EmploymentStatus = "ACTIVE" | "INACTIVE";
export type ScheduleExceptionType = "DAY_OFF" | "BREAK" | "HOLIDAY" | "SPECIAL_HOURS";
export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type AppointmentEventType = "CREATED" | "STATUS_CHANGED" | "RESCHEDULED" | "CANCELLED";
export type WaitlistStatus = "WAITING" | "OFFERED" | "BOOKED" | "EXPIRED" | "CANCELLED";
export type LoyaltyTransactionType = "EARN" | "REDEEM" | "ADJUST";
export type NotificationType =
  | "APPOINTMENT_CREATED"
  | "APPOINTMENT_CONFIRMED"
  | "APPOINTMENT_CANCELLED"
  | "APPOINTMENT_RESCHEDULED"
  | "APPOINTMENT_REMINDER"
  | "WAITLIST_SLOT_AVAILABLE"
  | "NEW_REVIEW";

export type Decimal = string;

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BusinessCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
}

export interface Business {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  categoryId: string | null;
  ownerId: string;
  status: BusinessStatus;
  averageRating: Decimal;
  reviewsCount: number;
  currency: string;
  cancellationWindowHours: number;
  bufferMinutes: number;
  minLeadMinutes: number;
  bookingHorizonDays: number;
  slotStepMinutes: number;
  autoConfirm: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Branch {
  id: string;
  businessId: string;
  name: string;
  address: string;
  city: string;
  latitude: Decimal | null;
  longitude: Decimal | null;
  phone: string | null;
  timezone: string;
  status: BranchStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Employee {
  id: string;
  userId: string;
  businessId: string;
  branchId: string;
  position: string;
  bio: string | null;
  photoUrl: string | null;
  employmentStatus: EmploymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Service {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  category: string | null;
  durationMinutes: number;
  price: Decimal;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkingHours {
  id: string;
  branchId: string;
  specialistId: string | null;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  isWorking: boolean;
}

export interface ScheduleException {
  id: string;
  branchId: string | null;
  specialistId: string | null;
  date: Date;
  startMinute: number | null;
  endMinute: number | null;
  type: ScheduleExceptionType;
  reason: string | null;
  createdAt: Date;
}

export interface Appointment {
  id: string;
  customerId: string;
  businessId: string;
  branchId: string;
  specialistId: string;
  serviceId: string;
  startAt: Date;
  endAt: Date;
  status: AppointmentStatus;
  priceAtBooking: Decimal;
  currency: string;
  notes: string | null;
  cancellationReason: string | null;
  cancelledAt: Date | null;
  reminderSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AppointmentEvent {
  id: string;
  appointmentId: string;
  type: AppointmentEventType;
  fromStatus: AppointmentStatus | null;
  toStatus: AppointmentStatus | null;
  previousStartAt: Date | null;
  previousEndAt: Date | null;
  actorUserId: string | null;
  note: string | null;
  createdAt: Date;
}

export interface Review {
  id: string;
  customerId: string;
  businessId: string;
  appointmentId: string;
  rating: number;
  comment: string | null;
  reply: string | null;
  repliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Favorite {
  id: string;
  customerId: string;
  businessId: string;
  createdAt: Date;
}

export interface Waitlist {
  id: string;
  customerId: string;
  businessId: string;
  branchId: string;
  serviceId: string;
  specialistId: string | null;
  preferredDate: Date;
  preferredTimeStart: number;
  preferredTimeEnd: number;
  status: WaitlistStatus;
  offeredStartAt: Date | null;
  offeredSpecialistId: string | null;
  offerExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoyaltyProgram {
  id: string;
  businessId: string;
  name: string;
  pointsPerUnit: Decimal;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  businessId: string;
  appointmentId: string | null;
  points: number;
  type: LoyaltyTransactionType;
  description: string;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  relatedEntityId: string | null;
  createdAt: Date;
}

const keys = <T>(...names: (keyof T & string)[]) => names;

const USER_KEYS = keys<User>("id", "email", "fullName", "phone", "avatarUrl", "createdAt", "updatedAt");
const CATEGORY_KEYS = keys<BusinessCategory>("id", "name", "slug", "description", "icon");
const BUSINESS_KEYS = keys<Business>(
  "id", "name", "slug", "description", "logoUrl", "coverUrl", "categoryId", "ownerId", "status", "averageRating",
  "reviewsCount", "currency", "cancellationWindowHours", "bufferMinutes", "minLeadMinutes", "bookingHorizonDays",
  "slotStepMinutes", "autoConfirm", "createdAt", "updatedAt",
);
const BRANCH_KEYS = keys<Branch>(
  "id", "businessId", "name", "address", "city", "latitude", "longitude", "phone", "timezone", "status", "createdAt", "updatedAt",
);
const EMPLOYEE_KEYS = keys<Employee>(
  "id", "userId", "businessId", "branchId", "position", "bio", "photoUrl", "employmentStatus", "createdAt", "updatedAt",
);
const SERVICE_KEYS = keys<Service>(
  "id", "businessId", "name", "description", "category", "durationMinutes", "price", "imageUrl", "isActive", "createdAt", "updatedAt",
);
const WORKING_HOURS_KEYS = keys<WorkingHours>("id", "branchId", "specialistId", "dayOfWeek", "startMinute", "endMinute", "isWorking");
const EXCEPTION_KEYS = keys<ScheduleException>(
  "id", "branchId", "specialistId", "date", "startMinute", "endMinute", "type", "reason", "createdAt",
);
const APPOINTMENT_KEYS = keys<Appointment>(
  "id", "customerId", "businessId", "branchId", "specialistId", "serviceId", "startAt", "endAt", "status", "priceAtBooking",
  "currency", "notes", "cancellationReason", "cancelledAt", "reminderSentAt", "createdAt", "updatedAt",
);
const EVENT_KEYS = keys<AppointmentEvent>(
  "id", "appointmentId", "type", "fromStatus", "toStatus", "previousStartAt", "previousEndAt", "actorUserId", "note", "createdAt",
);
const REVIEW_KEYS = keys<Review>(
  "id", "customerId", "businessId", "appointmentId", "rating", "comment", "reply", "repliedAt", "createdAt", "updatedAt",
);
const FAVORITE_KEYS = keys<Favorite>("id", "customerId", "businessId", "createdAt");
const WAITLIST_KEYS = keys<Waitlist>(
  "id", "customerId", "businessId", "branchId", "serviceId", "specialistId", "preferredDate", "preferredTimeStart",
  "preferredTimeEnd", "status", "offeredStartAt", "offeredSpecialistId", "offerExpiresAt", "createdAt", "updatedAt",
);
const LOYALTY_PROGRAM_KEYS = keys<LoyaltyProgram>("id", "businessId", "name", "pointsPerUnit", "isActive", "createdAt", "updatedAt");
const LOYALTY_TX_KEYS = keys<LoyaltyTransaction>(
  "id", "customerId", "businessId", "appointmentId", "points", "type", "description", "createdAt",
);
const NOTIFICATION_KEYS = keys<Notification>(
  "id", "userId", "type", "title", "message", "isRead", "relatedEntityId", "createdAt",
);

export const cols = {
  user: (alias: string | null = null) => columns(alias, USER_KEYS),
  category: (alias: string | null = null) => columns(alias, CATEGORY_KEYS),
  business: (alias: string | null = null) => columns(alias, BUSINESS_KEYS),
  branch: (alias: string | null = null) => columns(alias, BRANCH_KEYS),
  employee: (alias: string | null = null) => columns(alias, EMPLOYEE_KEYS),
  service: (alias: string | null = null) => columns(alias, SERVICE_KEYS),
  workingHours: (alias: string | null = null) => columns(alias, WORKING_HOURS_KEYS),
  exception: (alias: string | null = null) => columns(alias, EXCEPTION_KEYS),
  appointment: (alias: string | null = null) => columns(alias, APPOINTMENT_KEYS),
  event: (alias: string | null = null) => columns(alias, EVENT_KEYS),
  review: (alias: string | null = null) => columns(alias, REVIEW_KEYS),
  favorite: (alias: string | null = null) => columns(alias, FAVORITE_KEYS),
  waitlist: (alias: string | null = null) => columns(alias, WAITLIST_KEYS),
  loyaltyProgram: (alias: string | null = null) => columns(alias, LOYALTY_PROGRAM_KEYS),
  loyaltyTransaction: (alias: string | null = null) => columns(alias, LOYALTY_TX_KEYS),
  notification: (alias: string | null = null) => columns(alias, NOTIFICATION_KEYS),
};
