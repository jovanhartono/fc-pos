import dayjs from "dayjs";

import { formatMoneyParts } from "@/shared/money";

const BANK_ACCOUNT = "BCA 7570751471 (Jovanus)";
const SALES_PHONE = "+62 857-2322-0022";

interface NoticeItem {
  brand: string | null;
  color: string | null;
  model: string | null;
  services: string[];
}

// Brand, model and colour, as the Customer would describe the pair. The tag
// code means nothing to them.
export const noticeItemName = (
  item: Pick<NoticeItem, "brand" | "color" | "model">
): string =>
  [item.brand, item.model, item.color]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");

const noticeItemLine = (item: NoticeItem, index: number): string => {
  const name = noticeItemName(item);
  const services = item.services.join(", ");
  if (!name) {
    return `${index + 1}. ${services}`;
  }
  return services
    ? `${index + 1}. ${name} (${services})`
    : `${index + 1}. ${name}`;
};

interface PickupNoticeMessageInput {
  customerName: string;
  items: NoticeItem[];
  itemsInWorkshop: number;
  orderCode: string;
  pickupCode: string;
  total: number;
  isPaid: boolean;
  trackingUrl: string;
  // With a gateway set up, the Customer pays on the Track page instead of
  // transferring to the shop's account.
  canPayOnline: boolean;
}

export const buildPickupNoticeMessage = ({
  customerName,
  items,
  itemsInWorkshop,
  orderCode,
  pickupCode,
  total,
  isPaid,
  trackingUrl,
  canPayOnline,
}: PickupNoticeMessageInput): string => {
  // The Track page is also where they pay, so one link does both jobs.
  const isPayOnTrack = !isPaid && canPayOnline;
  const trackLabel = isPayOnTrack ? "Lacak & bayar pesanan" : "Lacak pesanan";
  const bankLines = canPayOnline
    ? []
    : [
        "",
        `Untuk pelunasan pembayaran bisa dilakukan dengan transfer ke rekening *${BANK_ACCOUNT}*`,
      ];
  const paymentLines = isPaid
    ? ["Status Pembayaran: *LUNAS*"]
    : ["Status Pembayaran: *BELUM LUNAS*", ...bankLines];

  const isPartial = itemsInWorkshop > 0;
  const workshopLines = isPartial
    ? [`${itemsInWorkshop} barang lainnya masih dalam proses.`]
    : [];

  return [
    `Halo, ${customerName}!`,
    `Kami ingin menginformasikan bahwa ${isPartial ? "sebagian " : ""}barang anda sudah siap untuk diambil dengan rincian sebagai berikut:`,
    "",
    `Nomor Invoice: ${orderCode}`,
    `Kode Pengambilan: *${pickupCode}*`,
    `${trackLabel}: ${trackingUrl}`,
    "",
    "Barang yang siap diambil:",
    ...items.map(noticeItemLine),
    ...workshopLines,
    "",
    `Total Transaksi: Rp ${formatMoneyParts(total).amount},00`,
    ...paymentLines,
    "",
    "*PENTING*: Batas waktu pengambilan barang adalah *1 Bulan* semenjak pesan ini diterima. Kami tidak bertanggung jawab atas segala kerusakan atau kehilangan terhadap barang anda diluar dari periode tersebut.",
    "Kami hanya menerima keluhan terhadap jasa kami maksimal *1x24 Jam* setelah pengambilan barang.",
    "",
    `Jika anda memiliki saran atau kritik tentang kami, silahkan hubungi sales representatif kami: ${SALES_PHONE}`,
    "",
    "Best Regards, Fresclean Indonesia.",
  ].join("\n");
};

// Customers' numbers are stored as +62812…; wa.me wants the digits only.
export const whatsappUrl = (phone: string, text: string): string =>
  `https://wa.me/${phone.replaceAll(/\D/gu, "")}?text=${encodeURIComponent(text)}`;

export const formatNoticeTime = (value: string): string =>
  dayjs(value).format("D MMM, HH:mm");
