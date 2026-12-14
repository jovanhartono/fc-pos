import { describe, expect, test } from "bun:test";

import { buildPickupNoticeMessage, whatsappUrl } from "./pickup-notice";

const nike = {
  brand: "Nike",
  color: "White",
  model: "Air Force 1",
  services: ["Deep Clean Express"],
};

const base = {
  customerName: "Rina Kartika",
  items: [nike],
  itemsInWorkshop: 0,
  orderCode: "#BSD/14102026/7",
  pickupCode: "482913",
  total: 385_000,
  trackingUrl: "https://pos.fresclean.id/track?code=x&phone=y",
  canPayOnline: false,
};

describe("buildPickupNoticeMessage", () => {
  test("a paid Order says LUNAS and leaves out the bank line", () => {
    const message = buildPickupNoticeMessage({ ...base, isPaid: true });

    expect(message).toContain("Halo, Rina Kartika!");
    expect(message).toContain("Nomor Invoice: #BSD/14102026/7");
    expect(message).toContain("Kode Pengambilan: *482913*");
    expect(message).toContain(
      "Lacak pesanan: https://pos.fresclean.id/track?code=x&phone=y"
    );
    expect(message).toContain(
      "Total Transaksi: Rp 385.000,00\nStatus Pembayaran: *LUNAS*\n\n*PENTING*"
    );
    expect(message).not.toContain("BCA");
    expect(message.endsWith("Best Regards, Fresclean Indonesia.")).toBe(true);
  });

  test("an unpaid Order says BELUM LUNAS and gives the bank account", () => {
    const message = buildPickupNoticeMessage({ ...base, isPaid: false });

    expect(message).toContain(
      "Status Pembayaran: *BELUM LUNAS*\n\nUntuk pelunasan pembayaran bisa dilakukan dengan transfer ke rekening *BCA 7570751471 (Jovanus)*\n\n*PENTING*"
    );
  });

  test("an unpaid Order with a gateway set up pays through the one Track link", () => {
    const message = buildPickupNoticeMessage({
      ...base,
      isPaid: false,
      canPayOnline: true,
    });

    expect(message).toContain(
      "Lacak & bayar pesanan: https://pos.fresclean.id/track?code=x&phone=y"
    );
    expect(message).toContain("Status Pembayaran: *BELUM LUNAS*\n\n*PENTING*");
    expect(message.split("https://").length - 1).toBe(1);
    expect(message).not.toContain("BCA");
  });

  test("a paid Order keeps the plain Track label even with a gateway set up", () => {
    const message = buildPickupNoticeMessage({
      ...base,
      isPaid: true,
      canPayOnline: true,
    });

    expect(message).toContain("Lacak pesanan: https://");
    expect(message).not.toContain("Lacak & bayar");
  });

  test("an express pair ready early says some, lists it, and counts the rest", () => {
    const message = buildPickupNoticeMessage({
      ...base,
      isPaid: true,
      itemsInWorkshop: 3,
    });

    expect(message).toContain(
      "bahwa sebagian barang anda sudah siap untuk diambil"
    );
    expect(message).toContain(
      "Barang yang siap diambil:\n1. Nike Air Force 1 White (Deep Clean Express)\n3 barang lainnya masih dalam proses.\n\nTotal Transaksi"
    );
  });

  test("the last pairs drop 'some' and the workshop line", () => {
    const message = buildPickupNoticeMessage({
      ...base,
      isPaid: true,
      items: [
        {
          ...nike,
          model: "Samba",
          brand: "Adidas",
          color: "Black",
          services: ["Deep Clean Standard"],
        },
        {
          brand: null,
          color: null,
          model: null,
          services: ["Deep Clean Standard", "Unyellowing"],
        },
      ],
    });

    expect(message).toContain("bahwa barang anda sudah siap");
    expect(message).toContain(
      "Barang yang siap diambil:\n1. Adidas Samba Black (Deep Clean Standard)\n2. Deep Clean Standard, Unyellowing\n\nTotal Transaksi"
    );
    expect(message).not.toContain("lainnya");
  });
});

describe("whatsappUrl", () => {
  test("keeps only the phone's digits and encodes the text", () => {
    expect(whatsappUrl("+62 812-3456", "Halo *A*\nB")).toBe(
      "https://wa.me/628123456?text=Halo%20*A*%0AB"
    );
  });
});
