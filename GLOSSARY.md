# Barber Queue Management

A walk-in queue system where customers scan a QR code to claim a place in line and barbers manage their daily service order.

## Language

**Shop**:
A physical barber shop that groups one or more barbers under a shared public storefront.
_Avoid_: Store, salon, location, business

**Barber**:
A person who serves customers in their own queue and controls when each service starts and finishes.
_Avoid_: Staff, provider, technician

**Queue**:
An ordered waiting line belonging to a single barber, where at most one customer is being served at a time.
_Avoid_: Lineup, waitlist

**Ticket**:
A customer's active or past entry in a queue, identified by a private code that tracks their position and wait time.
_Avoid_: QueueEntry, reservation, booking, appointment
