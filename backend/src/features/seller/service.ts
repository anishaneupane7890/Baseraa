import {
	bookingReservations,
	ownershipTransfers,
	properties,
	propertyBookings,
} from "@database/tables";
import type {
	AppointmentDecisionBody,
	AppointmentDetails,
	AppointmentSearchFilter,
	AppointmentSearchResult,
} from "@schemas/appointment_models";
import type {
	BookingReservationSearchFilter,
	BookingReservationSearchResult,
} from "@schemas/booking_reservation_models";
import type {
	OwnershipTransfer,
	OwnershipTransferInsertBody,
	OwnershipTransferSearchFilter,
	OwnershipTransferSearchResult,
} from "@schemas/ownership_transfer_models";
import type {
	PropertyBookingSearchFilter,
	PropertyBookingSearchResult,
} from "@schemas/property_booking_models";
import type {
	Property,
	PropertySearchFilter,
	PropertySearchResult,
	PropertyUpdateBody,
} from "@schemas/property_models";
import { appointments } from "@tables/appointments";
import { eq, sql } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";

import { AppointmentService } from "../appointments/service";
import { BookingReservationService } from "../booking_reservations/service";
import { OwnershipTransferService } from "../ownership_transfers/service";
import { PropertyService } from "../properties/service";
import { PropertyBookingService } from "../property_bookings/service";

class _SellerService {
	async listProperties(
		filters: PropertySearchFilter,
		user: AppUser,
	): Promise<PropertySearchResult> {
		user.ensureLoggedIn();
		return await PropertyService.search(filters, user, [eq(properties.sellerId, user.id)]);
	}

	async updateProperty(id: string, data: PropertyUpdateBody, user: AppUser): Promise<Property> {
		return await PropertyService.update(id, data, user);
	}

	async listReservations(
		filters: BookingReservationSearchFilter,
		user: AppUser,
	): Promise<BookingReservationSearchResult> {
		user.ensureLoggedIn();
		return await BookingReservationService.search(filters, user, [
			sql`${bookingReservations.propertyId} IN (SELECT id FROM properties WHERE seller_id = ${user.id})`,
		]);
	}

	async listBookings(
		filters: PropertyBookingSearchFilter,
		user: AppUser,
	): Promise<PropertyBookingSearchResult> {
		user.ensureLoggedIn();
		return await PropertyBookingService.search(filters, user, [
			sql`${propertyBookings.propertyId} IN (SELECT id FROM properties WHERE seller_id = ${user.id})`,
		]);
	}

	async listTransfers(
		filters: OwnershipTransferSearchFilter,
		user: AppUser,
	): Promise<OwnershipTransferSearchResult> {
		user.ensureLoggedIn();
		return await OwnershipTransferService.search(filters, user, [
			sql`${ownershipTransfers.bookingId} IN (SELECT pb.id FROM property_bookings pb INNER JOIN properties p ON p.id = pb.property_id WHERE p.seller_id = ${user.id})`,
		]);
	}

	async showTransfer(
		data: OwnershipTransferInsertBody,
		user: AppUser,
	): Promise<OwnershipTransfer> {
		return await OwnershipTransferService.insert(data, user);
	}

	async listAppointments(
		filters: AppointmentSearchFilter,
		user: AppUser,
	): Promise<AppointmentSearchResult> {
		user.ensureLoggedIn();
		return await AppointmentService.search(filters, user, [
			sql`${appointments.propertyId} IN (SELECT id FROM properties WHERE seller_id = ${user.id})`,
		]);
	}

	async decideAppointment(
		id: string,
		body: AppointmentDecisionBody,
		user: AppUser,
	): Promise<AppointmentDetails> {
		return await AppointmentService.decide(id, body, user);
	}
}

export const SellerService = new _SellerService();
