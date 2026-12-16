/** Another pending checkout exists for this trip (DB index orders_one_pending_per_trip, or the same rule in the file store). */
export class OrderConflict extends Error { constructor() { super("another pending order for this trip"); } }
