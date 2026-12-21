import { useEffect, useState } from "react";

interface OpenNowProps {
  closes: string;
  opens: string;
}

// Open or closed is worked out on Jakarta time, wherever the visitor is.
const jakartaClock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const statusAt = ({ closes, opens }: OpenNowProps) => {
  const now = jakartaClock.format(new Date());
  return now >= opens && now < closes
    ? `Open now · closes ${closes}`
    : `Closed · opens ${opens}`;
};

// The server can't know the visitor's minute, so the line fills in once the
// page is running; its height is held from the start so nothing below moves.
export const OpenNow = ({ closes, opens }: OpenNowProps) => {
  const [status, setStatus] = useState("");

  useEffect(() => {
    const paint = () => setStatus(statusAt({ closes, opens }));
    paint();
    const timer = setInterval(paint, 30_000);
    return () => clearInterval(timer);
  }, [closes, opens]);

  return <span className="block min-h-lh">{status}</span>;
};
