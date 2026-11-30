import { bookingSeatKey, holds } from "../booking/seat-holds.mjs";
import { routeNames } from "../booking/trip-segment.mjs";
import { pool } from "../db/postgres.mjs";
import { randId } from "../db/random-id.mjs";
import { bookingError, wrap } from "../http/api-handler.mjs";
import { dayIsValid } from "../http/input-validation.mjs";

const paymentMethods = new Map([
  ["qr", "QR / Ví điện tử"],
  ["atm", "Thẻ ATM nội địa"],
  ["card", "Thẻ quốc tế"],
]);

export function registerBookingCheckoutRoutes(app) {
  app.get(
    "/api/passenger-types",
    wrap(async (_req, res) => {
      const { rows } = await pool.query(
        `SELECT madoituong AS "id", tendoituong AS "name", tylegiam::numeric AS "rate" FROM public.doituong ORDER BY madoituong`,
      );
      res.json({ source: "postgresql", types: rows.map((r) => ({ ...r, rate: Number(r.rate) })) });
    }),
  );

  // Thanh toán mô phỏng: lưu khách, đơn, giao dịch và vé trong cùng transaction.
  app.post(
    "/api/orders",
    wrap(async (req, res) => {
      const { customer, holdId, paymentMethod, passengers } = req.body || {};
      const { cccd: customerCccd, fullName, phone, email, birthDate, gender } = customer || {};
      const method = paymentMethods.get(paymentMethod);
      const hold = holds.get(holdId);
      if (
        typeof customerCccd !== "string" ||
        !/^\d{12}$/.test(customerCccd) ||
        typeof fullName !== "string" ||
        fullName.trim().length < 3 ||
        (phone && (typeof phone !== "string" || !/^\d{9,15}$/.test(phone))) ||
        (email &&
          (typeof email !== "string" ||
            email.length > 254 ||
            !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) ||
        !method ||
        !Array.isArray(passengers) ||
        !passengers.length ||
        passengers.length > 10
      )
        return res
          .status(400)
          .json({ error: "Kiểm tra thông tin người đặt, hành khách và phương thức thanh toán." });
      if (!hold || hold.expiresAt <= Date.now())
        return res.status(410).json({ error: "Phiên giữ chỗ đã hết hạn. Vui lòng đặt lại." });
      if (hold.processing) return res.status(409).json({ error: "Thanh toán đang được xử lý." });
      if (
        passengers.some(
          (p) =>
            !p ||
            !Number.isSafeInteger(p.carNo) ||
            !Number.isSafeInteger(p.seatNo) ||
            typeof p.name !== "string" ||
            !p.name.trim() ||
            p.name.length > 150 ||
            typeof p.document !== "string" ||
            !p.document.trim() ||
            p.document.length > 30 ||
            typeof p.passengerType !== "string" ||
            !p.passengerType ||
            p.passengerType.length > 20,
        )
      )
        throw bookingError("Kiểm tra thông tin của từng hành khách.");
      const keys = new Set(passengers.map(bookingSeatKey));
      if (
        keys.size !== passengers.length ||
        keys.size !== hold.keys.size ||
        [...keys].some((key) => !hold.keys.has(key))
      )
        throw bookingError("Danh sách chỗ không khớp với phiên giữ chỗ.");
      const { trainId } = hold;
      const client = await pool.connect();
      try {
        if (hold.processing || holds.get(holdId) !== hold)
          return res.status(409).json({ error: "Phiên giữ chỗ đã được xử lý hoặc đã hủy." });
        if (hold.expiresAt <= Date.now())
          return res.status(410).json({ error: "Phiên giữ chỗ đã hết hạn. Vui lòng đặt lại." });
        hold.processing = true;
        await client.query("BEGIN");
        await client.query("SELECT 1 FROM public.chuyentau WHERE machuyentau=$1 FOR KEY SHARE", [
          trainId,
        ]);
        const { a, b } = await routeNames(trainId, hold.a.id, hold.b.id, client);
        for (const key of [...keys].sort())
          await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`${trainId}:${key}`]);
        if (hold.expiresAt <= Date.now()) throw bookingError("Phiên giữ chỗ đã hết hạn.");
        const departure = await client.query(
          `SELECT thoigiandidukien > (clock_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh') AS future
         FROM public.gatrongchuyen WHERE machuyentau=$1 AND thutuga=$2`,
          [trainId, a.seq],
        );
        if (!departure.rows[0]?.future) throw bookingError("Chuyến đã khởi hành.");
        const person = await client.query("SELECT 1 FROM public.nguoidung WHERE cccd=$1", [
          customerCccd,
        ]);
        if (!person.rowCount) {
          const [lastName, ...rest] = fullName.trim().split(/\s+/);
          const firstName = rest.pop();
          const middleName = rest.join(" ");
          if (
            !firstName ||
            [lastName, firstName, middleName].some((part) => part.length > 50) ||
            typeof birthDate !== "string" ||
            !dayIsValid(birthDate) ||
            new Date(`${birthDate}T00:00:00Z`).toISOString().slice(0, 10) !== birthDate ||
            birthDate > new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }) ||
            !["Nam", "Nữ"].includes(gender)
          )
            throw bookingError("Khách mới cần họ tên đầy đủ, ngày sinh và giới tính hợp lệ.");
          await client.query(
            `INSERT INTO public.nguoidung(cccd,ho,tengiua,ten,ngaysinh,gioitinh)
           VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (cccd) DO NOTHING`,
            [customerCccd, lastName, middleName || null, firstName, birthDate, gender],
          );
          if (phone)
            await client.query(
              "INSERT INTO public.nguoidung_sdt(cccd,sdt) VALUES($1,$2) ON CONFLICT DO NOTHING",
              [customerCccd, phone],
            );
          if (email)
            await client.query(
              "INSERT INTO public.nguoidung_email(cccd,email) VALUES($1,$2) ON CONFLICT DO NOTHING",
              [customerCccd, email],
            );
        }
        await client.query("INSERT INTO public.khachhang(cccd) VALUES($1) ON CONFLICT DO NOTHING", [
          customerCccd,
        ]);
        const orderId = holdId;
        await client.query(
          `INSERT INTO public.dondatve(madondatve,ngaytaodon,giotaodon,trangthai,tongtien,cccd_khachhang) VALUES($1,CURRENT_DATE,LOCALTIME,'Đã thanh toán',0,$2)`,
          [orderId, customerCccd],
        );
        for (const [i, p] of passengers.entries()) {
          const available = await client.query(
            `SELECT public.fn_kiem_tra_cho_theo_chang($1,$2,$3,$4,$5) AS ok`,
            [trainId, p.carNo, p.seatNo, a.name, b.name],
          );
          if (!available.rows[0].ok)
            throw Object.assign(new Error(`Cho ${p.carNo}/${p.seatNo} da co ve trung chang`), {
              code: "P0001",
            });
          const quote = await client.query(
            `SELECT giacoso,giamdoituong,thanhtien FROM public.fn_tinh_gia_ve_du_kien($1::varchar,$2::integer,$3::integer,$4::varchar,$5::varchar,$6::varchar)`,
            [trainId, p.carNo, p.seatNo, a.name, b.name, p.passengerType],
          );
          const q = quote.rows[0];
          await client.query(
            `INSERT INTO public.mucdatve(madondatve,sttmuc,hotenhanhkhach,sogiayto,giacoso,giamdoituong,thanhtien,machuyentau,stttoa,sttcho,thutugalen,thutugaxuong,madoituong)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
            [
              orderId,
              i + 1,
              p.name,
              p.document,
              q.giacoso,
              q.giamdoituong,
              q.thanhtien,
              trainId,
              p.carNo,
              p.seatNo,
              a.seq,
              b.seq,
              p.passengerType,
            ],
          );
        }
        // Trigger trigger_order_total cap nhat TongTien tu MucDatVe.
        const check = await client.query(
          `SELECT d.tongtien::numeric AS "total", COALESCE(SUM(m.thanhtien),0)::numeric AS "sum" FROM public.dondatve d LEFT JOIN public.mucdatve m ON m.madondatve=d.madondatve WHERE d.madondatve=$1 GROUP BY d.tongtien`,
          [orderId],
        );
        if (!check.rows.length || Number(check.rows[0].total) !== Number(check.rows[0].sum))
          throw Object.assign(
            new Error("Trigger dong bo TongTien chua duoc cai dat/chua hoat dong"),
            { code: "P0001" },
          );
        await client.query(
          `INSERT INTO public.giaodich(magiaodich,ngaygiaodich,giogiaodich,loaigiaodich,sotien,phuongthucthanhtoan,trangthai,madondatve)
         VALUES($1,CURRENT_DATE,LOCALTIME,'Thu',$2,$3,'Thành công',$4)`,
          [randId("GDW"), check.rows[0].total, method, orderId],
        );
        for (const [i] of passengers.entries()) {
          await client.query(
            `INSERT INTO public.ve(mave,trangthaive,madondatve,sttmuc) VALUES($1,'Có hiệu lực',$2,$3)`,
            [randId("VW"), orderId, i + 1],
          );
        }
        if (hold.expiresAt <= Date.now()) throw bookingError("Phiên giữ chỗ đã hết hạn.");
        await client.query("COMMIT");
        holds.delete(holdId);
        res.status(201).json({
          source: "postgresql",
          orderId,
          status: "Đã thanh toán",
          total: Number(check.rows[0].total),
          issuedTickets: passengers.length,
        });
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        hold.processing = false;
        if (hold.expiresAt <= Date.now()) holds.delete(holdId);
        throw e;
      } finally {
        client.release();
      }
    }),
  );
}
