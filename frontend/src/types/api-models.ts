// Response models of the Slotly API (backend/src/services/**). Decimal values
// arrive as strings — convert with Number() before arithmetic/formatting.

export type Role = "CUSTOMER" | "BUSINESS_OWNER" | "SPECIALIST";
export type MembershipRole = "OWNER" | "MANAGER" | "SPECIALIST";
export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type ScheduleExceptionType = "DAY_OFF" | "BREAK" | "HOLIDAY" | "SPECIAL_HOURS";
export type Decimal = string;

export interface Me {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  roles: Role[];
  memberships: { businessId: string; role: MembershipRole; businessName: string }[];
  employees: { id: string; businessId: string; branchId: string; position: string }[];
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
}

export interface BranchSummary {
  id: string;
  name: string;
  address: string;
  city: string;
  timezone: string;
  latitude: Decimal | null;
  longitude: Decimal | null;
}

export interface Branch extends BranchSummary {
  businessId: string;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE";
}

export interface BusinessListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  averageRating: Decimal;
  reviewsCount: number;
  currency: string;
  category: { id: string; name: string; slug: string } | null;
  branches: BranchSummary[];
  services: { id: string; name: string; price: Decimal; durationMinutes: number }[];
}

export interface BookingRules {
  cancellationWindowHours: number;
  bufferMinutes: number;
  minLeadMinutes: number;
  bookingHorizonDays: number;
  slotStepMinutes: number;
  autoConfirm: boolean;
}

export interface BusinessDetail extends BookingRules {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  categoryId: string | null;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  averageRating: Decimal;
  reviewsCount: number;
  currency: string;
  category: { id: string; name: string; slug: string } | null;
  branches: Branch[];
  loyaltyProgram: LoyaltyProgram | null;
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
}

export interface Specialist {
  id: string;
  businessId: string;
  branch: { id: string; name: string; timezone: string };
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  position: string;
  bio: string | null;
  employmentStatus: "ACTIVE" | "INACTIVE";
  serviceIds: string[];
}

export interface AvailabilitySlot {
  startAt: string;
  endAt: string;
  time: string;
  endTime: string;
}

export interface Availability {
  timezone: string;
  date: string;
  durationMinutes: number;
  specialists: { specialistId: string; fullName: string; avatarUrl: string | null; slots: AvailabilitySlot[] }[];
}

export interface Appointment {
  id: string;
  status: AppointmentStatus;
  startAt: string;
  endAt: string;
  local: { day: string; minute: number; timezone: string };
  priceAtBooking: Decimal;
  currency: string;
  notes: string | null;
  cancellationReason: string | null;
  cancelledAt: string | null;
  business: { id: string; name: string; slug: string; coverUrl: string | null; currency: string; cancellationWindowHours: number };
  /** Customers may cancel/reschedule themselves until this moment (start − cancellation window). */
  customerChangeDeadline: string;
  branch: { id: string; name: string; address: string; city: string; timezone: string };
  service: { id: string; name: string; durationMinutes: number };
  specialist: { id: string; position: string; fullName: string; avatarUrl: string | null };
  customer: { id: string; fullName: string; email: string; phone: string | null };
  reviewed: boolean;
  createdAt: string;
}

export interface AppointmentEvent {
  id: string;
  type: "CREATED" | "STATUS_CHANGED" | "RESCHEDULED" | "CANCELLED";
  fromStatus: AppointmentStatus | null;
  toStatus: AppointmentStatus | null;
  previousStartAt: string | null;
  note: string | null;
  createdAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  author: { fullName: string; avatarUrl: string | null };
  serviceName: string;
  specialistName: string;
  verified: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  relatedEntityId: string | null;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  status: "WAITING" | "OFFERED" | "BOOKED" | "EXPIRED" | "CANCELLED";
  preferredDate: string;
  preferredTimeStart: number;
  preferredTimeEnd: number;
  offeredStartAt: string | null;
  offerExpiresAt: string | null;
  createdAt: string;
  business: { id: string; name: string };
  branch: { id: string; name: string; timezone: string };
  service: { id: string; name: string };
  specialist: { id: string; user: { fullName: string } } | null;
  customer: { id: string; fullName: string };
}

export interface LoyaltyProgram {
  id: string;
  businessId: string;
  name: string;
  pointsPerUnit: Decimal;
  isActive: boolean;
}

export interface LoyaltyBalance {
  businessId: string;
  businessName: string;
  points: number;
}

export interface LoyaltyTransaction {
  id: string;
  points: number;
  type: "EARN" | "REDEEM" | "ADJUST";
  description: string;
  createdAt: string;
  business: { id: string; name: string };
}

export interface Favorite {
  id: string;
  createdAt: string;
  business: {
    id: string;
    name: string;
    slug: string;
    coverUrl: string | null;
    averageRating: Decimal;
    reviewsCount: number;
    category: { name: string; slug: string } | null;
  };
}

export interface Client {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  visits: number;
  bookings: number;
  lastVisitAt: string | null;
}

export interface WeekDayHours {
  dayOfWeek: number;
  isWorking: boolean;
  start: string | null;
  end: string | null;
}

export interface ScheduleException {
  id: string;
  type: ScheduleExceptionType;
  date: string;
  start: string | null;
  end: string | null;
  reason: string | null;
  branchId: string | null;
  specialistId: string | null;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
