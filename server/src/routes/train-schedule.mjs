import { writeAdmin } from "../admin/admin-transaction.mjs";
import { pool } from "../db/postgres.mjs";
import { randId } from "../db/random-id.mjs";
import { bookingError, wrap } from "../http/api-handler.mjs";
import { validId } from "../http/input-validation.mjs";

export function registerTrainScheduleRoutes(app) {
  app.get(
    "/api/schedule",
    wrap(async (req, res) => {
      const { rows } = await pool.query(
        `SELECT g.machuyentau AS "trainId",g.thutuga AS seq,g.manhaga AS "stationId",n.tennhaga AS station,
              g.thoigiandendukien AS arrival,g.thoigiandidukien AS departure
       FROM public.gatrongchuyen g JOIN public.nhaga n USING (manhaga)
       WHERE g.machuyentau=$1 ORDER BY g.thutuga`,
        [req.query.trainId],
      );
      res.json({ source: "postgresql", schedule: rows });
    }),
  );

  function validTime(value) {
    if (value == null || value === "") return true;
    if (
      typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(value) ||
      value.startsWith("0000")
    )
      return false;
    const local = value.replace(" ", "T");
    const withSeconds = local.length === 16 ? `${local}:00` : local;
    const date = new Date(`${withSeconds}Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === withSeconds;
  }

  function validateStopInput({ trainId, seq, arrival, departure }) {
    if (
      !validId(trainId, 30) ||
      !Number.isInteger(seq) ||
      seq < 1 ||
      seq > 2147483647 ||
      arrival === undefined ||
      departure === undefined ||
      !validTime(arrival) ||
      !validTime(departure)
    )
      throw bookingError("Chọn ga, thứ tự và ngày giờ dự kiến hợp lệ.");
  }

  function validateStopTimes({ arrival, departure }, first, last) {
    if ((first ? !!arrival : !arrival) || (last ? !!departure : !departure))
      throw bookingError("Ga đầu chỉ có giờ đi, ga cuối chỉ có giờ đến và ga giữa cần cả hai mốc.");
  }

  async function lockSchedule(db, trainId) {
    const {
      rows: [trip],
    } = await db.query(
      `SELECT thoigiankhoihanhdukien AS start, thoigianketthucdukien AS finish
       FROM public.chuyentau WHERE machuyentau=$1 FOR UPDATE`,
      [trainId],
    );
    if (!trip) return null;
    const { rows: stops } = await db.query(
      `SELECT thutuga AS seq, manhaga AS "stationId", n.tennhaga AS station,
              thoigiandendukien AS arrival, thoigiandidukien AS departure
       FROM public.gatrongchuyen JOIN public.nhaga n USING (manhaga)
       WHERE machuyentau=$1 ORDER BY thutuga`,
      [trainId],
    );
    return { trip, stops };
  }

  function checkPreviousStop(previous, current) {
    if (
      previous &&
      ((previous.stationId != null && previous.stationId !== current.stationId) ||
        previous.arrival !== current.arrival ||
        previous.departure !== current.departure)
    )
      throw bookingError("Lịch ga đã được cập nhật. Hãy tải lại chuyến trước khi lưu.");
  }

  async function shiftStopSequences(db, trainId, stops, change) {
    for (const { seq } of stops) {
      await db.query(
        `UPDATE public.gatrongchuyen SET thutuga=thutuga+$3::integer
         WHERE machuyentau=$1 AND thutuga=$2`,
        [trainId, seq, change],
      );
    }
  }

  async function updateStopTimes(db, trainId, seq, arrival, departure) {
    const {
      rows: [stop],
    } = await db.query(
      `UPDATE public.gatrongchuyen
       SET thoigiandendukien=$3::timestamp,thoigiandidukien=$4::timestamp
       WHERE machuyentau=$1 AND thutuga=$2
       RETURNING machuyentau,thutuga,thoigiandendukien,thoigiandidukien`,
      [trainId, seq, arrival || null, departure || null],
    );
    return stop;
  }

  async function syncTripTimes(db, trainId, trip, start, finish) {
    if (start === trip.start && finish === trip.finish) return;
    if (!start || !finish || start >= finish)
      throw bookingError("Giờ kết thúc chuyến phải sau giờ khởi hành.");
    const {
      rows: [conflict],
    } = await db.query(
      `SELECT concat_ws(' ',n.ho,n.tengiua,n.ten) AS employee, c.machuyentau AS trip
       FROM public.phancongphucvu a JOIN public.phancongphucvu b
         ON b.cccd=a.cccd AND b.machuyentau<>a.machuyentau
       JOIN public.chuyentau c ON c.machuyentau=b.machuyentau
       JOIN public.nguoidung n ON n.cccd=a.cccd
       WHERE a.machuyentau=$1 AND $2::timestamp<c.thoigianketthucdukien
         AND c.thoigiankhoihanhdukien<$3::timestamp
       ORDER BY a.cccd,c.machuyentau LIMIT 1`,
      [trainId, start, finish],
    );
    if (conflict)
      throw bookingError(
        `Khung giờ mới làm nhân viên ${conflict.employee} trùng lịch với chuyến ${conflict.trip}.`,
      );
    await db.query(
      `UPDATE public.chuyentau SET thoigiankhoihanhdukien=$2::timestamp,thoigianketthucdukien=$3::timestamp
       WHERE machuyentau=$1`,
      [trainId, start, finish],
    );
  }

  const scheduleTrigger = "trg_gtc_kiem_tra_lien_tuc_thoi_gian";

  app.post(
    "/api/schedule",
    wrap(async (req, res) => {
      const input = req.body || {};
      const { trainId, seq, arrival, departure, beforeStationId } = input;
      let { stationId } = input;
      const stationName =
        typeof input.stationName === "string" ? input.stationName.trim().normalize("NFC") : "";
      validateStopInput(input);
      if (stationId ? !validId(stationId, 20) || !!stationName : !validId(stationName, 150))
        throw bookingError("Chọn nhà ga có sẵn hoặc nhập tên ga mới (tối đa 150 ký tự).");

      const created = await writeAdmin(async (db) => {
        const schedule = await lockSchedule(db, trainId);
        if (!schedule) return null;
        const { trip, stops } = schedule;
        const following = stops.filter((s) => s.seq >= seq);
        if (
          beforeStationId !== undefined &&
          (beforeStationId !== (following[0]?.stationId ?? null) ||
            seq !== (following[0]?.seq ?? (stops.at(-1)?.seq ?? 0) + 1))
        )
          throw bookingError("Vị trí chèn ga đã thay đổi. Hãy tải lại lịch chuyến.");
        if (following.at(-1)?.seq === 2147483647)
          throw bookingError("Không còn chỗ để tăng thứ tự ga phía sau.");
        const first = following.length === stops.length;
        const last = !!stops.length && !following.length;
        validateStopTimes(input, first, last);

        if (!stationId) {
          const { rows: matching } = await db.query(
            `SELECT manhaga AS id FROM public.nhaga
             WHERE lower(normalize(btrim(tennhaga)))=lower($1) LIMIT 2`,
            [stationName],
          );
          if (matching.length > 1)
            throw bookingError("Có nhiều nhà ga cùng tên. Hãy chọn mã ga trong danh sách.");
          stationId = matching[0]?.id;
          if (!stationId) {
            stationId = randId("GA", 9);
            await db.query(
              `INSERT INTO public.nhaga (manhaga,tennhaga,trangthai,phuongxa,tinhtp)
               VALUES ($1,$2,'Hoạt động','Chưa cập nhật','Chưa cập nhật')`,
              [stationId, stationName],
            );
          }
        }
        const {
          rows: [station],
        } = await db.query("SELECT tennhaga AS name FROM public.nhaga WHERE manhaga=$1", [
          stationId,
        ]);
        if (!station) throw bookingError("Nhà ga đã chọn không tồn tại.");
        if (
          stops.some((s) => s.stationId === stationId || s.station.trim() === station.name.trim())
        )
          throw bookingError("Nhà ga hoặc tên ga này đã có trong lịch chuyến.");

        // Dời đích trước điểm lên để CHECK ThuTuGaLen < ThuTuGaXuong luôn đúng khi cascade.
        await shiftStopSequences(db, trainId, following.reverse(), 1);
        const {
          rows: [stop],
        } = await db.query(
          `INSERT INTO public.gatrongchuyen
             (machuyentau,thutuga,manhaga,thoigiandendukien,thoigiandidukien)
           VALUES ($1,$2,$3,$4::timestamp,$5::timestamp)
           RETURNING machuyentau,thutuga,manhaga,thoigiandendukien,thoigiandidukien`,
          [trainId, seq, stationId, arrival || null, departure || null],
        );

        let start = first ? stop.thoigiandidukien : trip.start;
        let finish = last ? stop.thoigiandendukien : trip.finish;
        if (first && stops.length) {
          const oldFirst = stops[0];
          const newArrival = oldFirst.arrival ?? oldFirst.departure;
          const onlyStop = stops.length === 1;
          await updateStopTimes(
            db,
            trainId,
            oldFirst.seq + 1,
            newArrival,
            onlyStop ? null : oldFirst.departure,
          );
          if (onlyStop) finish = newArrival;
        } else if (last) {
          const oldLast = stops.at(-1);
          if (stops.length === 1) {
            start = oldLast.departure ?? oldLast.arrival;
            await updateStopTimes(db, trainId, oldLast.seq, null, start);
          } else {
            await updateStopTimes(
              db,
              trainId,
              oldLast.seq,
              oldLast.arrival,
              oldLast.departure ?? oldLast.arrival,
            );
          }
        }
        await syncTripTimes(db, trainId, trip, start, finish);
        return stop;
      });
      if (!created) return res.status(404).json({ error: "Không tìm thấy chuyến tàu." });
      res.status(201).json({ created, trigger: scheduleTrigger });
    }),
  );

  app.patch(
    "/api/schedule",
    wrap(async (req, res) => {
      const input = req.body || {};
      const { trainId, seq, arrival, departure, previous } = input;
      validateStopInput(input);

      const updated = await writeAdmin(async (db) => {
        const schedule = await lockSchedule(db, trainId);
        if (!schedule) return null;
        const { trip, stops } = schedule;
        const current = stops.find((s) => s.seq === seq);
        if (!current) return null;
        checkPreviousStop(previous, current);
        const first = seq === stops[0].seq;
        const last = stops.length > 1 && seq === stops.at(-1).seq;
        validateStopTimes(input, first, last);
        const stop = await updateStopTimes(db, trainId, seq, arrival, departure);
        await syncTripTimes(
          db,
          trainId,
          trip,
          first ? stop.thoigiandidukien : trip.start,
          last ? stop.thoigiandendukien : trip.finish,
        );
        return stop;
      });
      if (!updated) return res.status(404).json({ error: "Không tìm thấy ga trong chuyến." });
      res.json({ updated, trigger: scheduleTrigger });
    }),
  );

  app.delete(
    "/api/schedule",
    wrap(async (req, res) => {
      const { trainId, seq, previous } = req.body || {};
      if (!validId(trainId, 30) || !Number.isInteger(seq) || seq < 1 || seq > 2147483647)
        throw bookingError("Chọn ga cần xóa.");
      const deleted = await writeAdmin(async (db) => {
        const schedule = await lockSchedule(db, trainId);
        if (!schedule) return null;
        const { trip, stops } = schedule;
        const index = stops.findIndex((s) => s.seq === seq);
        if (index < 0) return null;
        checkPreviousStop(previous, stops[index]);

        const {
          rows: [trigger],
        } = await db.query(
          `SELECT tgenabled IN ('O','A') AND (tgtype & 8) <> 0 AS active
           FROM pg_trigger WHERE tgrelid='public.gatrongchuyen'::regclass AND tgname=$1`,
          [scheduleTrigger],
        );
        // PostgreSQL uses bit 8 for the DELETE event in pg_trigger.tgtype.
        if (!trigger?.active)
          throw bookingError("Hãy cập nhật và bật Trigger 1 có sự kiện DELETE trước khi xóa ga.");

        try {
          await db.query("DELETE FROM public.gatrongchuyen WHERE machuyentau=$1 AND thutuga=$2", [
            trainId,
            seq,
          ]);
        } catch (error) {
          if (error.constraint === "fk_mdv_ga_len" || error.constraint === "fk_mdv_ga_xuong")
            throw bookingError("Ga này đang là ga lên hoặc ga xuống của một mục đặt vé.");
          throw error;
        }

        // Dời từ ga kế tiếp về cuối: vị trí đích đã trống và ga lên được dời trước ga xuống.
        await shiftStopSequences(db, trainId, stops.slice(index + 1), -1);

        if (index === 0 && stops.length > 1) {
          const newFirst = stops[1];
          await updateStopTimes(db, trainId, newFirst.seq - 1, null, newFirst.departure);
          await syncTripTimes(db, trainId, trip, newFirst.departure, trip.finish);
        } else if (index > 0 && index === stops.length - 1) {
          const newLast = stops[index - 1];
          await updateStopTimes(db, trainId, newLast.seq, newLast.arrival, null);
          await syncTripTimes(db, trainId, trip, trip.start, newLast.arrival);
        }
        return stops[index];
      });
      if (!deleted) return res.status(404).json({ error: "Không tìm thấy ga trong chuyến." });
      res.json({ deleted, trigger: scheduleTrigger });
    }),
  );
}
