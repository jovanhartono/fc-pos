import { CopyValue } from "@/components/copy-value";

interface PhoneLinkProps {
  phoneNumber: string;
}

// The copy button is taller than the number, so it hangs over the line instead
// of pushing the rows around it apart.
export const PhoneLink = ({ phoneNumber }: PhoneLinkProps) => (
  <CopyValue
    className="-my-0.75 text-subhead pointer-coarse:-my-1.25"
    label="phone number"
    value={phoneNumber}
  >
    <a className="text-link tabular-nums" href={`tel:${phoneNumber}`}>
      {phoneNumber}
    </a>
  </CopyValue>
);
