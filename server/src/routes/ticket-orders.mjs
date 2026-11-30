import { pool } from "../db/postgres.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerTicketOrderRoutes(app) {
  app.get(
    "/api/orders",
    wrap(async (req, res) => {
      const cccd = String(req.query.customerCccd || "");
      if (!/^\d{12}$/.test(cccd))
        return res.status(400).json({ error: "Nhap CCCD khach hang (12 chu so)" });
      const { rows } = await pool.query(
        `SELECT d.madondatve AS "orderId", d.ngaytaodon AS "date", d.trangthai AS "status", d.tongtien::numeric AS "total", COUNT(m.sttmuc)::int AS "items"
      FROM public.dondatve d LEFT JOIN public.mucdatve m ON m.madondatve=d.madondatve
      WHERE d.cccd_khachhang=$1 GROUP BY d.madondatve ORDER BY d.ngaytaodon DESC,d.madondatve DESC`,
        [cccd],
      );
      res.json({
        source: "postgresql",
        orders: rows.map((r) => ({ ...r, total: Number(r.total) })),
      });
    }),
  );
  app.get(
    "/api/orders/:orderId",
    wrap(async (req, res) => {
      const { rows } = await pool.query(
        `SELECT m.madondatve AS "orderId",m.sttmuc AS "itemNo",m.hotenhanhkhach AS "passengerName",m.sogiayto AS "document",m.machuyentau AS "trainId", m.stttoa AS "carNo",m.sttcho AS "seatNo",m.thutugalen AS "fromSeq",m.thutugaxuong AS "toSeq",m.thanhtien::numeric AS "price",d.trangthai AS "orderStatus",d.cccd_khachhang AS "customerCccd", v.mave AS "ticketId",v.trangthaive AS "ticketStatus",
       c.mamactau AS "trainCode",a.manhaga AS "fromId", b.manhaga AS "toId",
       na.tennhaga AS "fromName", nb.tennhaga AS "toName",a.thoigiandidukien AS "departure",
       (v.trangthaive='Có hiệu lực' AND d.trangthai='Đã thanh toán' AND
         a.thoigiandidukien > (clock_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')) IS TRUE AS eligible,
       concat_ws(' ',n.ho,n.tengiua,n.ten) AS "customerName"
      FROM public.mucdatve m JOIN public.dondatve d ON d.madondatve=m.madondatve LEFT JOIN public.ve v ON v.madondatve=m.madondatve AND v.sttmuc=m.sttmuc
      JOIN public.nguoidung n ON n.cccd=d.cccd_khachhang
      JOIN public.chuyentau c ON c.machuyentau=m.machuyentau
      JOIN public.gatrongchuyen a ON a.machuyentau=m.machuyentau AND a.thutuga=m.thutugalen
      JOIN public.gatrongchuyen b ON b.machuyentau=m.machuyentau AND b.thutuga=m.thutugaxuong
      JOIN public.nhaga na ON na.manhaga=a.manhaga JOIN public.nhaga nb ON nb.manhaga=b.manhaga
      WHERE m.madondatve=$1 ORDER BY m.sttmuc`,
        [req.params.orderId],
      );
      res.json({
        source: "postgresql",
        items: rows.map((r) => ({ ...r, price: Number(r.price) })),
      });
    }),
  );
}
