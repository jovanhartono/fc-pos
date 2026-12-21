# Fresclean

A multi-store shop that cleans, restores and repairs footwear, bags, hats and luggage. A Customer drops Items off at a Store, the shop treats each one, and the Customer collects them.

## Language

### Catalog

**Service**: A cleaning, restoration or repair treatment offered in the catalog, such as a deep clean or midsole whitening. Shared by every Store. _Avoid_: Treatment, package

**Repair**: The one Service with no list price, because what it costs depends on how much of the Item has to be replaced. Its price is agreed per Item after inspection. _Avoid_: Restoration (the whole kind of work, not this Service), fix, overhaul, Estimate

**Product**: A physical good sold alongside Services, such as laces or a brush. _Avoid_: Merchandise, add-on

**Category**: A grouping of Services and Products that reports break figures down by. Each Service Category is also a lane of work: cleaners and artisans take the Categories they do, so Items are not worked first-in-first-out across the whole Store.

**After-clean Category**: A Category whose work starts only once the Item's cleaning is done, such as Repaint, Repair, Sole Protector and Add-Ons. An Item with no cleaning Service starts on it straight away. _Avoid_: Artisan category (Add-Ons are done by cleaners)

**Active**: Whether a Service, Product, Category, PaymentMethod, Store, User or Campaign may be used in day-to-day work. _Avoid_: Enabled, published, visible

### Discounts

**Campaign**: A discount rule with a date window, a minimum order total, eligible Services and the Stores it runs at. Either listed in the POS or redeemed by code as a Voucher. _Avoid_: Promo, coupon

**Usable**: Said of a Campaign whose every rule passes for a given Store, order total and moment, so it may be applied to an Order. _Avoid_: Available

**Usage limit**: An optional cap on how many Orders, across every Store, may redeem a listed Campaign. _Avoid_: Quota, max uses

**Voucher**: A Campaign redeemed by code rather than picked from a list, issued as a batch of codes handed to specific people. _Avoid_: Coupon, gift card, promo code

**Voucher code**: One single-use code belonging to a Voucher, good for whoever presents it. _Avoid_: Coupon code, redemption key

**Settling**: The moment an Order's discounts are worked out and its Campaigns claimed: once every Line not cancelled has a price.

### People and places

**Store**: A physical shop location. Every Order and every Shift belongs to one. _Avoid_: Branch, outlet

**Pop-up booth**: A Store staffed only by cashiers. Its Items are cleaned at a main Store by that Store's workers: BSD at GRH, PIK at FMK, KMG at CR6. An admin marks one with the Store's Pop-up booth switch, and the public website calls it a drop-off booth. _Avoid_: Kiosk, satellite store

**Opening hours**: The one time a Store opens and the one time it closes, the same every day, entered by an admin on the Store and shown on the website. A Store without them shows no hours. _Avoid_: Business hours, schedule, open hours

**Customer**: The person who drops Items off and collects them, identified by their phone number.

**User**: A staff member who signs in to the console, holding one role: admin, cashier, worker or courier.

**Courier**: A User who collects Items from Customers and delivers them back, and signs in only to clock in. _Avoid_: Delivery guy, driver, rider

**Shift**: A User's attendance at a Store, from clock-in to clock-out. It permits nothing and blocks nothing.

**On shift**: A User who has clocked in and not yet clocked out, on the same day. _Avoid_: Open shift, running shift, active shift

**Auto-closed Shift**: A Shift still open after midnight, which nobody works to; it is closed for the User ten hours after clock-in, or at that midnight if sooner, until an admin enters the real time. _Avoid_: Forgotten clock-out, stale shift, open shift

**Day worked**: One person doing bench work at one Store on one day: they clocked in there, or started, finished or checked an Item there. Two Shifts, or a Shift and a move, on the same day at the same Store are one Day worked. The Workers report's By Worker view counts a person's days across Stores, so a day at GRH spent also cleaning BSD Items is one day. _Avoid_: Shift-day, man-day, workday, attendance day

**Per day worked**: Services processed ÷ Days worked. For one person (the Workers report's By Worker view, their Profile) it is all their Services over their days at any Store. For a Store (By Store rows, the KPI cards) it counts only Services by people who had a Day worked at that Store, over those days. _Avoid_: Pace, productivity rate, daily rate

**Password reset**: An admin setting a new password for another User in person, the only way back for someone who forgot theirs. A User who still knows theirs can change it on the Profile page (ADR-0022). _Avoid_: Forgot password, recovery, reset link

### Orders

**Order**: One sale to a Customer at a Store, usually a drop-off of Items, from intake to the last pickup. The unit of payment, cancellation and refund. _Avoid_: Transaction, sale, ticket

**Item**: One physical object handed over for service, such as a pair of shoes, a bag, a hat or a suitcase. The thing a tag is stuck to and the Customer collects. _Avoid_: Pair (unless the Item really is one), unit, article, piece

**Item code**: The code on an Item's tag, naming that one object.

**OrderService**: One Item receiving one Service, with its own status, handler and price. _Avoid_: Order item, line item, job (workers' shorthand only)

**OrderProduct**: One Product line on an Order.

**Line**: An OrderService or an OrderProduct on an Order.

**Handler**: The one User currently responsible for an OrderService.

**Priority**: A mark on an OrderService that moves it up the Queue and changes nothing else.

**Unpriced line**: An OrderService whose price is not known yet, usually a Repair waiting for inspection. Distinct from a line priced at 0, which is free on purpose.

**Order total**: The amount due on one Order.

**Delivery fee**: An optional charge on an Order for fetching a far-away Customer's Items and bringing them back, whether a Courier or a third-party service such as GoSend, GrabExpress or Lalamove makes the trips. Campaigns never discount it, it never counts toward a minimum order total, and a Refund never returns it. _Avoid_: Delivery cost, pickup fee, ongkir, shipping, surcharge

**Payment status**: Whether an Order is paid in full or unpaid. There is no part payment.

**PaymentMethod**: How the money for a paid Order arrived, such as cash, transfer or QRIS. An unpaid Order has none.

**Gateway charge**: One try at collecting an Order's money through the payment gateway (Midtrans or DOKU): a QRIS the cashier shows at the counter, or the checkout page a Customer opens from the Track page. The Order becomes paid when the gateway confirms the money arrived, not when the charge is made. _Avoid_: Invoice, payment link (the WhatsApp message carries the Track page, not a gateway URL)

**Cancellation**: Taking Lines off an Order before it is paid, chosen Line by Line. No money moves. _Avoid_: Void (a Line), cancelling the whole Order

**Refund**: Returning the money for Lines on a paid Order, chosen Line by Line.

**Refund status**: How much of a paid Order's money has gone back: none, part or all.

**Order status**: The stage an Order is at: created, processing, ready for pickup, completed or cancelled. Worked out from its lines, never set by hand.

**OrderService status**: The stage an OrderService is at: queued, processing, Waiting QC, QC reject, ready for pickup or picked up. Or how it ended without being done: cancelled before payment, refunded after.

**Waiting QC**: The status of an OrderService whose work is done and whose Item is on the shelf waiting for its quality check. The worker sets it by tapping Done when the Item goes on the shelf. _Avoid_: Quality check (the check itself), in QC, being inspected

**Quality check**: Passing or rejecting an Item that is Waiting QC: it goes to ready for pickup or to QC reject. Done in shop practice by someone other than the person who cleaned it.

**QC reject**: Sending an Item back from quality check because the work is not good enough, with a note saying what is wrong. Every one counts, even when the Item passes on the next try. _Avoid_: Rework (that belongs to a Complaint), kickback, redo

**Collectable**: Said of an Item still in the shop with no work left on it: every OrderService is ready for pickup, cancelled or refunded, and not all of them are cancelled.

**Pickup notice**: A WhatsApp message from the Store's phone telling the Customer that some or all of their Items are ready to collect, such as an express pair while the rest of the Order is still being worked on. It names every Item waiting in the shop ready for pickup, and counts as sent the moment staff open it in WhatsApp. An Order can have several, such as one for an express Item and one for the rest, or a resend after a Rework. An Item stays notified once a notice has named it, even through a Rework; an Order counts as notified once a notice is sent and no Item ready for pickup is left unnamed. _Avoid_: Notification, reminder, WA blast

**OrderPickupEvent**: One handover of Items back to the Customer. An Order can have several.

**Pickup code**: The six-digit code, printed on the Receipt and shown on the tracking page, that the person collecting gives to prove the Order is theirs.

**Receipt**: The printed claim ticket handed to the Customer at drop-off, carrying the Order code, the Pickup code and a link to follow the Order. _Avoid_: Invoice, nota, bill

**Collection limit**: The shop's verbal rule that Items left uncollected for about 30 days are no longer its responsibility. Printed on the Receipt; never tracked.

### Complaints

**Complaint**: A Customer's accepted grievance about a finished OrderService, covering every attempt to put it right. _Avoid_: Ticket, case, dispute

**Rework line**: A free OrderService added to the same Order to re-clean a complained Item. _Avoid_: Redo, rework order, re-clean ticket

**Complaint outcome**: Where a Complaint ended up: pending, reworked, refunded or cancelled.

**Complaint rate**: The share of OrderServices that drew a Complaint, Rework lines left out.

**Goodwill voucher**: A favour staff give an unhappy Customer outside the system. Not a Voucher.

### Membership

**Member**: A Customer who has proven their phone number is theirs with a Phone code. Joining is free and anyone may join, even before a first Order. _Avoid_: Account, subscriber, loyalty customer

**Tier**: A Member's level, Silver, Gold or Black, which follows their Tier spend and sets how many Points they earn. _Avoid_: Level, rank, status, grade

**Tier spend**: What a Member paid for Services in the last 12 months, minus refunds. Unlike Lifetime spend it leaves out Products, Delivery fees and anything covered by Points or a Birthday reward. _Avoid_: Qualifying spend, annual spend, Lifetime spend

**Points**: A Member's balance, earned as a share of the money they pay for Services. One Point takes one Rupiah off the Services on a later Order. _Avoid_: Credit, wallet, coins, balance (on its own), cashback (customer copy only)

**Birthday reward**: A fixed amount off the Services on one Order, given to a Member once a year and usable for 30 days from their birthday. Not a Voucher: it has no code and belongs to that one Member. _Avoid_: Birthday voucher, birthday gift, birthday points

**Phone code**: A six-digit code sent to a phone number over WhatsApp, which the holder types or reads out to prove the number is theirs. Not the Pickup code, which proves an Order is theirs. _Avoid_: PIN, password, verification link

### Photos

**Drop-off photo**: The one photo per Order taken at the counter at intake, proving who handed over what.

**Item photo**: A photo of an Item's condition before the shop works on it. An Item can have many, shared by all of its Services. _Avoid_: Service detail photo, service photo, before/after photo

**Pickup photo**: The photo taken at each OrderPickupEvent, proving the Items left with the Customer.

### Reports

**Revenue**: What the shop kept: money collected on paid Orders, minus refunds. _Avoid_: Net revenue, turnover, total

**Gross sales**: The value of what was sold at the prices on its Lines, before discounts and refunds. _Avoid_: Gross revenue, sales, total

**Collected**: Money taken on paid Orders after discounts, before refunds. _Avoid_: Revenue, total

**Lifetime spend**: What one Customer has paid across all of their Orders, minus refunds. _Avoid_: Total spend, customer revenue, lifetime value, LTV, total

**Day close**: The recap of one Store's day: its money by PaymentMethod, which a cashier checks against each card terminal's settlement slip before going home, then what was dropped off, picked up and left unpaid that day. Money counts on the day it is paid, so it does not follow the day's Orders: some of it pays for Orders dropped off earlier. _Avoid_: Closing shift (a Shift is one User's attendance), end of day, cash-up

**First-pass rate**: The share of OrderServices that passed quality check on the first try, with no QC reject. Rework lines left out.

**Self-pass**: A quality check passed by the same person who did the work on that Item, against shop practice. Reports label the count "Self-passed". _Avoid_: Self-check, own work, own QC, self-QC

**Services processed**: The number of OrderServices that reached Waiting QC for the first time. _Avoid_: Items processed, items completed

**Ready estimate**: How long a new Item in one Category will take to be ready, shown on the Counter as "est. N days": the p90 Turnaround, in days rounded up, of the Store's Items in that Category that became ready in the last 14 days, or the last 28 when 14 days have fewer than 10. With still fewer there is no quote. An Order with Services in several Categories gets one estimate per Category. _Avoid_: ETA, queue estimate, turnaround (that is one Item's time, measured afterwards)

**Turnaround**: The time from an Item's drop-off until it is ready for pickup, measured afterwards. An Item counts once it is ready, on the day its last OrderService became ready; Reworks, cancelled and refunded lines are left out. Shown as p75, p90 and p99 per Category, split into the wait before work starts (Queued), the work itself (In progress), and every stretch on the shelf waiting for a quality check (Waiting QC); that split uses only the lines of the Items counted, so an Item with a line still in the workshop feeds neither. _Avoid_: Lead time, cycle time, ETA (the Ready estimate is quoted beforehand)

### Screens

**POS**: The screen on the store tablet where staff create Orders. _Avoid_: Transactions (the screen's legacy route and folder name only), till

**Cart**: The draft a staff member builds in the POS. It becomes an Order only at checkout.

**Queue**: The list of Items waiting for work at a Store, priority first and then oldest first. Filtered by Category, an Item with Services in two Categories shows on both.

**Counter**: The screen showing one Store's state right now, for everyone who works there: waiting work and the ready estimate per Category, Orders with Items ready for pickup waiting for their Customer, fully ready or not, and the Complaints and QC rejects still pending. The Day close sits beside it. _Avoid_: Dashboard (Home only launches pages), Today page

**Website**: The public site at fresclean.id, its words and photos edited in Payload: the landing page, Before and after with a page per Service at `/services/<slug>` (the old site's addresses), Find a Store (Active Stores only, read from the POS), the Links page at `/links` (replacing link.fresclean.id), and later the Member page and the Track page. _Avoid_: CMS (Payload is the tool, not the site), landing (only its home page)

**Member page**: The public page where a Customer joins and a Member sees their Tier, Points and Birthday reward, signed in with a Phone code. _Avoid_: Customer portal, account page, profile (that is a User's page)

**Aging queue**: A report listing every OrderService not yet picked up, cancelled or refunded, oldest first.
