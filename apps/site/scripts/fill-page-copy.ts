// Fills the Site and page globals with the copy and photos of the approved
// mockups (docs/mockups/website). A global someone has already saved is left alone.
//   bun scripts/fill-page-copy.ts
import { readFile } from "node:fs/promises";
import path from "node:path";

import { getPayload } from "payload";

import config from "../src/payload.config";
import { uploadMedia } from "./upload-media";

const MOCKUPS = path.resolve(
  import.meta.dirname,
  "../../../docs/mockups/website/photos"
);

const payload = await getPayload({ config });

const photo = (file: string, alt: string) =>
  uploadMedia(payload, {
    alt,
    filename: path.basename(file),
    mimetype: "image/webp",
    read: () => readFile(path.join(MOCKUPS, file)),
  });

const SEND_CODE = "Send Code";
const PHONE_NUMBER = "Phone number";

const fill = async (
  slug: Parameters<typeof payload.updateGlobal>[0]["slug"],
  build: () => Record<string, unknown> | Promise<Record<string, unknown>>
) => {
  const current = await payload.findGlobal({ depth: 0, slug });
  if (current.updatedAt) {
    console.log(`${slug}: already saved, left alone`);
    return;
  }
  await payload.updateGlobal({
    data: await build(),
    overrideAccess: true,
    slug,
  });
  console.log(`${slug}: filled`);
};

await fill("site", () => ({
  boothSentence:
    "Items left at a drop-off booth are treated at a Store and returned to that booth.",
  copyright: "© 2026 Fresclean",
  findStoreLabel: "Find a Store",
  instagramUrl: "https://www.instagram.com/fresclean_id/",
  menu: [
    { href: "/before-and-after", label: "Before and after" },
    { href: "/member", label: "Membership" },
    { href: "/#track", label: "Track your Order" },
    { href: "/stores", label: "Stores" },
  ],
  notOpenYetLabel: "Not open yet",
  tiers: [
    {
      birthdayReward: "Rp 25.000",
      name: "Silver",
      pointsPercent: 5,
      reachedAt: "On joining",
    },
    {
      birthdayReward: "Rp 50.000",
      name: "Gold",
      pointsPercent: 10,
      reachedAt: "Rp 1.000.000 in 12 months",
    },
    {
      birthdayReward: "Rp 100.000",
      name: "Black",
      pointsPercent: 15,
      reachedAt: "Rp 3.000.000 in 12 months",
    },
  ],
  whatsappLabel: "Chat on WhatsApp",
  whatsappUrl: "https://wa.me/6285723220022",
}));

await fill("landing", async () => ({
  beforeAndAfter: {
    comparisons: [
      {
        after: await photo(
          "pairs/lowtop-after.webp",
          "The same sneakers, cleaned"
        ),
        before: await photo(
          "pairs/lowtop-before.webp",
          "Grey and white low-top sneakers, dull with dirt"
        ),
        sentence:
          "These low-top sneakers were dull with dirt on the uppers and soles.",
        service: "Deep Clean",
      },
      {
        after: await photo(
          "pairs/loafer-after.webp",
          "The same loafers with the leather dark and even"
        ),
        before: await photo(
          "pairs/loafer-before.webp",
          "Dark leather loafers, scuffed grey across the toes"
        ),
        sentence:
          "These leather loafers were scuffed grey across the toes and sides.",
        service: "Leather Care",
      },
      {
        after: await photo(
          "pairs/reglue-after.webp",
          "The same sneakers with the sole attached"
        ),
        before: await photo(
          "pairs/reglue-before.webp",
          "White sneakers with the sole hanging away from the upper"
        ),
        sentence:
          "The sole of these white sneakers had come away from the upper along the side.",
        service: "Full Sole Reglue",
      },
      {
        after: await photo(
          "pairs/handbag-after.webp",
          "The same handbag with new burgundy trim"
        ),
        before: await photo(
          "pairs/handbag-before.webp",
          "A handbag with its burgundy trim peeling off"
        ),
        sentence: "The trim on this handbag was peeling along every edge.",
        service: "Leather Swap",
      },
      {
        after: await photo(
          "pairs/flapbag-after.webp",
          "The same flap bag with clean, even leather"
        ),
        before: await photo(
          "pairs/flapbag-before.webp",
          "A pale yellow flap bag with dull, marked leather"
        ),
        sentence:
          "The pale leather of this flap bag had darkened with marks and handling.",
        service: "Bags & Wallets",
      },
    ],
    intro:
      "Each Service is shown on a customer's Item, photographed before and after treatment. Drag across the Item to compare the two.",
    title: "Before and after",
  },
  findStore: {
    intro: "Every Store and drop-off booth opens from 09:00 to 21:00.",
    title: "Find a Store",
  },
  hero: {
    photos: [
      await photo("shelf/web/bag.webp", "A tan leather handbag"),
      await photo("shelf/web/sneaker-white.webp", "White leather sneakers"),
      await photo(
        "shelf/web/suitcase-rimowa.webp",
        "A silver aluminium suitcase"
      ),
      await photo(
        "shelf/web/helmet.webp",
        "A cream open-face helmet with tan leather trim"
      ),
      await photo("shelf/web/cap.webp", "A black cap"),
    ],
    sentence:
      "We clean, restore and repair shoes, bags, caps, helmets and luggage.",
  },
  howItWorks: {
    after: await photo(
      "pairs/sneaker-brown-after.webp",
      "The same sneakers, cleaned"
    ),
    before: await photo(
      "pairs/sneaker-brown-before.webp",
      "Brown sneakers covered in pale marks"
    ),
    message: "Your Order is ready to collect.",
    steps: [
      {
        sentence:
          "Bring your Items to any Store or drop-off booth and tell us what you would like done.",
        title: "Drop off",
      },
      {
        sentence:
          "Each Item gets its own tag and is photographed before any work begins.",
        title: "Tag and photograph",
      },
      {
        sentence:
          "After treatment, a second member of staff inspects the Item before it is marked as ready.",
        title: "Treat and inspect",
      },
      {
        sentence:
          "We send a WhatsApp message when your Order is ready. Show your pickup code at the Store to collect it.",
        title: "Collect",
      },
    ],
    tagService: "Deep Clean",
    title: "How it works",
  },
  membership: {
    // Settles the mockup's "only need a phone number" and "starts at Silver"
    // against ADR-0031: Orders from before joining count toward the Tier.
    intro:
      "Joining will be free. You will need a phone number on WhatsApp, your name and your birth date. The Tier follows the amount spent on Services in the last 12 months, Orders from before joining included.",
    title: "Membership",
  },
  services: {
    groups: [
      {
        services: [
          "Deep Clean",
          "Unyellow",
          "Whitening",
          "Suede Care",
          "Leather Care",
          "Hard Stain",
          "Bags & Wallets",
          "Helmets",
        ].map((name) => ({ name })),
        title: "Clean",
      },
      {
        services: [
          "Repaint",
          "Retouch",
          "Leather Filler",
          "Unwrinkle",
          "Cap Reshape",
          "Sole Protector",
        ].map((name) => ({ name })),
        title: "Restore",
      },
      {
        services: [
          "Sole Swap",
          "Full Sole Reglue",
          "Leather Swap",
          "Restitch",
          "Zipper Repair",
          "Heels Tip",
          "Vibram",
          "Luggage Wheels",
          "Luggage Handle",
        ].map((name) => ({ name })),
        title: "Repair",
      },
    ],
    intro: "To ask about a Service,",
    linkLabel: "chat with us on WhatsApp",
    title: "Services",
  },
  track: {
    buttonLabel: "Track Order",
    intro: "Enter your Order code and the phone number you gave at the Store.",
    orderCodeLabel: "Order code",
    phoneLabel: PHONE_NUMBER,
    title: "Track your Order",
  },
}));

await fill("before-and-after-page", () => ({
  closing: "Bring your own Item to any Store or drop-off booth.",
  intro:
    "Customers' Items, photographed before and after each Service. Choose a Service, then drag across a photo to compare.",
  title: "Before and after",
}));

await fill("stores-page", () => ({
  closing:
    "If you are not sure which Store is closest to you, ask us on WhatsApp.",
  intro:
    "Bring your Items to any Store or drop-off booth. Each one is open from 09:00 to 21:00.",
  title: "Find a Store",
}));

await fill("links-page", () => ({
  customerCareNote:
    "Customer Care, for any question about a Service or an Order.",
  headline:
    "We clean, restore and repair shoes, bags, caps, helmets and luggage.",
  hoursLine: "Every Store and drop-off booth opens from 09:00 to 21:00.",
  moreLinks: [
    { href: "/", label: "The website" },
    { href: "/stores", label: "Find a Store" },
    { href: "/before-and-after", label: "Before and after" },
    { href: "/#track", label: "Track your Order" },
    { href: "/member", label: "Membership", notOpenYet: true },
    { href: "https://www.instagram.com/fresclean_id/", label: "Instagram" },
  ],
  moreTitle: "More",
  storesTitle: "Message a Store",
}));

await fill("member-page", () => ({
  join: {
    birthDateLabel: "Birth date",
    buttonLabel: SEND_CODE,
    formIntro:
      "We send a six-digit Phone code to this number. Enter it on the next screen to become a Member.",
    formTitle: "Join",
    intro:
      "Joining is free. You need a phone number on WhatsApp, your name and your birth date. Orders from before you join count toward your Tier.",
    nameLabel: "Name",
    phoneLabel: PHONE_NUMBER,
    signInNote: "Members sign in with their phone number only.",
    title: "Membership",
    whatsappNote:
      "The code arrives on WhatsApp. A number without WhatsApp cannot join for now.",
  },
  phoneCode: {
    codeLabel: "Phone code",
    confirmLabel: "Confirm Code",
    expiryNote: "It works for 5 minutes.",
    intro: "We sent a six-digit code on WhatsApp to",
    otherNumberLabel: "Use Another Number",
    resendLabel: "Resend Code",
    title: "Enter the Phone code",
    triesNote:
      "After 5 wrong tries the code stops working, and you need a new one.",
    wrongCodeMessage:
      "That code is not right. Check the message and try again.",
  },
  rules: {
    rows: [
      {
        label: "Joining",
        text: "Free. Check your birth date before you join: only our staff can correct it later.",
      },
      {
        label: "Tier",
        text: "Your Tier follows what you paid for Services in the last 12 months, minus refunds. Orders from before you joined count too, so you can start at Gold or Black.",
      },
      {
        label: "Earning Points",
        text: "Each Order paid after you join earns Points on what you paid for Services, at your Tier's rate. Products and the Delivery fee earn no Points.",
      },
      {
        label: "Using Points",
        text: "One Point takes Rp 1 off the Services on a later Order. Ask the cashier at the counter and read out the Phone code we send to your phone.",
      },
      {
        label: "When Points expire",
        text: "All your Points expire 12 months after your last paid Order. Every paid Order moves that date.",
      },
      {
        label: "Birthday reward",
        text: "Taken off the Services on one Order, once a year, for 30 days from your birthday. You need a paid Order in the 12 months before your birthday. Any part left unused is lost.",
      },
      {
        label: "Messages",
        text: "We only send you Phone codes. We send no offers or other messages.",
      },
    ],
    title: "How Membership works",
  },
  signIn: {
    buttonLabel: SEND_CODE,
    intro:
      "Enter the phone number you joined with. We send a Phone code to it on WhatsApp.",
    joinNote: "New Members join with their phone number, name and birth date.",
    phoneLabel: PHONE_NUMBER,
    stayNote: "You stay signed in for 30 days on this browser.",
    title: "Sign In",
  },
  signedIn: {
    activityTitle: "Points activity",
    birthdayNeedsOrderLabel: "Needs a paid Order",
    birthdayNotYetLabel: "Not yet this year",
    birthdayReadyLabel: "Ready to use",
    birthdayRewardLabel: "Birthday reward",
    birthdayUsedLabel: "Used",
    emptyActivity: "No Points yet.",
    pointsExpireLabel: "Expire",
    pointsLabel: "Points",
    signOutLabel: "Sign Out",
    signedInAsLabel: "Signed in as",
    tierSpendLabel: "Tier spend, last 12 months",
  },
}));

process.exit(0);
