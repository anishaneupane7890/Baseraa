import { bookingReservations, ownershipTransfers, propertyBookings } from "@database/tables";
import type {
	AppointmentDetails,
	AppointmentSearchFilter,
	AppointmentSearchResult,
} from "@schemas/appointment_models";
import type {
	BookingReservationDetails,
	BookingReservationSearchFilter,
	BookingReservationSearchResult,
} from "@schemas/booking_reservation_models";
import type {
	BuyerTransferApprovalBody,
	OwnershipTransferDetails,
	OwnershipTransferSearchFilter,
	OwnershipTransferSearchResult,
} from "@schemas/ownership_transfer_models";
import type {
	BookingCancelRequestBody,
	PropertyBookingDetails,
	PropertyBookingSearchFilter,
	PropertyBookingSearchResult,
} from "@schemas/property_booking_models";
import type { WishlistSearchFilter, WishlistSearchResult } from "@schemas/wishlist_models";
import { appointments } from "@tables/appointments";
import { eq, sql } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";

import { AppointmentService } from "../appointments/service";
import { BookingReservationService } from "../booking_reservations/service";
import { OwnershipTransferService } from "../ownership_transfers/service";
import { PropertyBookingService } from "../property_bookings/service";
import { WishlistService } from "../wishlists/service";

class _BuyerService {
	async listWishlists(
		filters: WishlistSearchFilter,
		user: AppUser,
	): Promise<WishlistSearchResult> {
		user.ensureLoggedIn();
		return await WishlistService.listMine(filters, user);
	}

	async listReservations(
		filters: BookingReservationSearchFilter,
		user: AppUser,
	): Promise<BookingReservationSearchResult> {
		user.ensureLoggedIn();
		return await BookingReservationService.search(filters, user, [
			eq(bookingReservations.buyerId, user.id),
		]);
	}

	async listBookings(
		filters: PropertyBookingSearchFilter,
		user: AppUser,
	): Promise<PropertyBookingSearchResult> {
		user.ensureLoggedIn();
		return await PropertyBookingService.search(filters, user, [
			eq(propertyBookings.buyerId, user.id),
		]);
	}

	async listTransfers(
		filters: OwnershipTransferSearchFilter,
		user: AppUser,
	): Promise<OwnershipTransferSearchResult> {
		user.ensureLoggedIn();
		return await OwnershipTransferService.search(filters, user, [
			sql`${ownershipTransfers.bookingId} IN (SELECT id FROM property_bookings WHERE buyer_id = ${user.id})`,
		]);
	}

	async cancelReservation(id: string, user: AppUser): Promise<BookingReservationDetails> {
		return await BookingReservationService.cancel(id, user);
	}

	async requestCancelBooking(
		id: string,
		body: BookingCancelRequestBody,
		user: AppUser,
	): Promise<PropertyBookingDetails> {
		return await PropertyBookingService.requestCancel(id, body, user);
	}

	async approveTransfer(
		id: string,
		body: BuyerTransferApprovalBody,
		user: AppUser,
	): Promise<OwnershipTransferDetails> {
		return await OwnershipTransferService.approveByBuyer(id, body, user);
	}

	async listAppointments(
		filters: AppointmentSearchFilter,
		user: AppUser,
	): Promise<AppointmentSearchResult> {
		user.ensureLoggedIn();
		return await AppointmentService.search(filters, user, [eq(appointments.buyerId, user.id)]);
	}

	async cancelAppointment(id: string, user: AppUser): Promise<AppointmentDetails> {
		return await AppointmentService.cancel(id, user);
	}
}

export const BuyerService = new _BuyerService();
