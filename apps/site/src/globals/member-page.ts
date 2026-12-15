import type { GlobalConfig } from "payload";

const text = (name: string, label?: string) =>
  ({ name, label, type: "text", required: true }) as const;

// Wording only: a Member's Points, Tier spend and activity come from the POS.
export const MemberPage: GlobalConfig = {
  slug: "member-page",
  access: { read: () => true },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          name: "join",
          fields: [
            text("title"),
            { name: "intro", type: "textarea", required: true },
            text("formTitle"),
            { name: "formIntro", type: "textarea", required: true },
            text("phoneLabel"),
            text("nameLabel"),
            text("birthDateLabel"),
            text("buttonLabel"),
            text("whatsappNote"),
            text("signInNote"),
          ],
        },
        {
          name: "rules",
          label: "How Membership works",
          fields: [
            text("title"),
            {
              name: "rows",
              type: "array",
              fields: [
                text("label"),
                { name: "text", type: "textarea", required: true },
              ],
            },
          ],
        },
        {
          name: "signIn",
          label: "Sign In",
          fields: [
            text("title"),
            { name: "intro", type: "textarea", required: true },
            text("phoneLabel"),
            text("buttonLabel"),
            text("stayNote"),
            text("joinNote"),
          ],
        },
        {
          name: "phoneCode",
          label: "Phone code",
          fields: [
            text("title"),
            text("intro", "Intro, before the phone number"),
            text("expiryNote"),
            text("codeLabel"),
            text("triesNote"),
            text("confirmLabel"),
            text("resendLabel"),
            text("otherNumberLabel"),
            text("wrongCodeMessage"),
          ],
        },
        {
          name: "signedIn",
          label: "Signed in",
          fields: [
            text("signedInAsLabel"),
            text("signOutLabel"),
            text("pointsLabel"),
            text("pointsExpireLabel"),
            text("tierSpendLabel"),
            text("birthdayRewardLabel"),
            text("birthdayNotYetLabel"),
            text("birthdayReadyLabel"),
            text("birthdayUsedLabel"),
            text("birthdayNeedsOrderLabel"),
            text("activityTitle"),
            text("emptyActivity"),
          ],
        },
      ],
    },
  ],
};
