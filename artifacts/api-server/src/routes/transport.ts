import { Router } from "express";
import { db } from "@workspace/db";
import { requireAuth, requireSchool, getCtx } from "../lib/auth";
import { randomUUID } from "crypto";
import { sql } from "drizzle-orm";

const router = Router();
router.use(requireAuth, requireSchool);

// ─── Helper ───────────────────────────────────────────────────────────────────
function raw(query: string, values: any[] = []) {
  return db.execute(sql.raw(query.replace(/\$(\d+)/g, (_, i) => `'${String(values[Number(i) - 1]).replace(/'/g, "''")}'`)));
}

async function rawQ(query: string, params: Record<string, any> = {}) {
  let q = query;
  const vals: any[] = [];
  let idx = 1;
  for (const [k, v] of Object.entries(params)) {
    q = q.replace(new RegExp(`:${k}`, "g"), () => { vals.push(v); return `$${idx++}`; });
  }
  return db.execute(sql.raw(vals.reduce((s, v, i) => s.replace(`$${i + 1}`, v === null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`), q)));
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────
router.get("/transport/stats", async (req, res) => {
  const { schoolId } = getCtx(req);
  const sid = schoolId!;
  const [vehicles, drivers, routes, stops, assignments, maintenance] = await Promise.all([
    db.execute(sql.raw(`SELECT COUNT(*) as total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN status='maintenance' THEN 1 ELSE 0 END) as in_maintenance FROM transport_vehicles WHERE school_id='${sid}'`)),
    db.execute(sql.raw(`SELECT COUNT(*) as total FROM transport_drivers WHERE school_id='${sid}' AND status='active'`)),
    db.execute(sql.raw(`SELECT COUNT(*) as total FROM transport_routes WHERE school_id='${sid}' AND status='active'`)),
    db.execute(sql.raw(`SELECT COUNT(*) as total FROM transport_stops WHERE school_id='${sid}'`)),
    db.execute(sql.raw(`SELECT COUNT(*) as total FROM transport_student_assignments WHERE school_id='${sid}' AND status='active'`)),
    db.execute(sql.raw(`SELECT COUNT(*) as total FROM transport_maintenance WHERE school_id='${sid}'`)),
  ]);
  const v = (vehicles.rows[0] as any);
  res.json({
    totalVehicles: Number(v?.total ?? 0),
    activeVehicles: Number(v?.active ?? 0),
    inMaintenance: Number(v?.in_maintenance ?? 0),
    activeDrivers: Number((drivers.rows[0] as any)?.total ?? 0),
    activeRoutes: Number((routes.rows[0] as any)?.total ?? 0),
    totalStops: Number((stops.rows[0] as any)?.total ?? 0),
    transportStudents: Number((assignments.rows[0] as any)?.total ?? 0),
    maintenanceRecords: Number((maintenance.rows[0] as any)?.total ?? 0),
  });
});

// ─── Vehicles ─────────────────────────────────────────────────────────────────
router.get("/transport/vehicles", async (req, res) => {
  const { schoolId } = getCtx(req);
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_vehicles WHERE school_id='${schoolId}' ORDER BY created_at DESC`));
  res.json(rows.rows);
});

router.post("/transport/vehicles", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { vehicle_number, vehicle_name, vehicle_type, registration_number, model, seating_capacity, engine_number, chassis_number, insurance_expiry, fitness_expiry, fuel_type, status, notes } = req.body;
  const id = randomUUID();
  const insExp = insurance_expiry || null;
  const fitExp = fitness_expiry || null;
  await db.execute(sql.raw(`INSERT INTO transport_vehicles (id,school_id,vehicle_number,vehicle_name,vehicle_type,registration_number,model,seating_capacity,engine_number,chassis_number,insurance_expiry,fitness_expiry,fuel_type,status,notes) VALUES ('${id}','${schoolId}','${vehicle_number}','${vehicle_name || ""}','${vehicle_type || "Bus"}','${registration_number || ""}','${model || ""}',${Number(seating_capacity)||0},'${engine_number || ""}','${chassis_number || ""}',${insExp ? `'${insExp}'` : "NULL"},${fitExp ? `'${fitExp}'` : "NULL"},'${fuel_type || "Diesel"}','${status || "active"}','${(notes || "").replace(/'/g, "''")}') ON CONFLICT (id) DO NOTHING`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_vehicles WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.put("/transport/vehicles/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { id } = req.params;
  const { vehicle_number, vehicle_name, vehicle_type, registration_number, model, seating_capacity, engine_number, chassis_number, insurance_expiry, fitness_expiry, fuel_type, status, notes } = req.body;
  const insExp = insurance_expiry || null;
  const fitExp = fitness_expiry || null;
  await db.execute(sql.raw(`UPDATE transport_vehicles SET vehicle_number='${vehicle_number}',vehicle_name='${vehicle_name || ""}',vehicle_type='${vehicle_type || "Bus"}',registration_number='${registration_number || ""}',model='${model || ""}',seating_capacity=${Number(seating_capacity)||0},engine_number='${engine_number || ""}',chassis_number='${chassis_number || ""}',insurance_expiry=${insExp ? `'${insExp}'` : "NULL"},fitness_expiry=${fitExp ? `'${fitExp}'` : "NULL"},fuel_type='${fuel_type || "Diesel"}',status='${status || "active"}',notes='${(notes || "").replace(/'/g, "''")}' WHERE id='${id}' AND school_id='${schoolId}'`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_vehicles WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.delete("/transport/vehicles/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  await db.execute(sql.raw(`DELETE FROM transport_vehicles WHERE id='${req.params.id}' AND school_id='${schoolId}'`));
  res.json({ ok: true });
});

// ─── Drivers ──────────────────────────────────────────────────────────────────
router.get("/transport/drivers", async (req, res) => {
  const { schoolId } = getCtx(req);
  const rows = await db.execute(sql.raw(`SELECT d.*, v.vehicle_number, v.vehicle_name FROM transport_drivers d LEFT JOIN transport_vehicles v ON d.vehicle_id=v.id WHERE d.school_id='${schoolId}' ORDER BY d.created_at DESC`));
  res.json(rows.rows);
});

router.post("/transport/drivers", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { driver_name, cnic, mobile, address, license_number, license_expiry, joining_date, emergency_contact, vehicle_id, status } = req.body;
  const id = randomUUID();
  const licExp = license_expiry || null;
  const joinDt = joining_date || null;
  const vid = vehicle_id || null;
  await db.execute(sql.raw(`INSERT INTO transport_drivers (id,school_id,driver_name,cnic,mobile,address,license_number,license_expiry,joining_date,emergency_contact,vehicle_id,status) VALUES ('${id}','${schoolId}','${driver_name}','${cnic || ""}','${mobile || ""}','${(address || "").replace(/'/g, "''")}','${license_number || ""}',${licExp ? `'${licExp}'` : "NULL"},${joinDt ? `'${joinDt}'` : "NULL"},'${emergency_contact || ""}',${vid ? `'${vid}'` : "NULL"},'${status || "active"}') ON CONFLICT (id) DO NOTHING`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_drivers WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.put("/transport/drivers/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { id } = req.params;
  const { driver_name, cnic, mobile, address, license_number, license_expiry, joining_date, emergency_contact, vehicle_id, status } = req.body;
  const licExp = license_expiry || null;
  const joinDt = joining_date || null;
  const vid = vehicle_id || null;
  await db.execute(sql.raw(`UPDATE transport_drivers SET driver_name='${driver_name}',cnic='${cnic || ""}',mobile='${mobile || ""}',address='${(address || "").replace(/'/g, "''")}',license_number='${license_number || ""}',license_expiry=${licExp ? `'${licExp}'` : "NULL"},joining_date=${joinDt ? `'${joinDt}'` : "NULL"},emergency_contact='${emergency_contact || ""}',vehicle_id=${vid ? `'${vid}'` : "NULL"},status='${status || "active"}' WHERE id='${id}' AND school_id='${schoolId}'`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_drivers WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.delete("/transport/drivers/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  await db.execute(sql.raw(`DELETE FROM transport_drivers WHERE id='${req.params.id}' AND school_id='${schoolId}'`));
  res.json({ ok: true });
});

// ─── Routes ───────────────────────────────────────────────────────────────────
router.get("/transport/routes", async (req, res) => {
  const { schoolId } = getCtx(req);
  const rows = await db.execute(sql.raw(`SELECT r.*, v.vehicle_number, d.driver_name, (SELECT COUNT(*) FROM transport_stops s WHERE s.route_id=r.id) as stop_count FROM transport_routes r LEFT JOIN transport_vehicles v ON r.vehicle_id=v.id LEFT JOIN transport_drivers d ON r.driver_id=d.id WHERE r.school_id='${schoolId}' ORDER BY r.created_at DESC`));
  res.json(rows.rows);
});

router.post("/transport/routes", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { route_name, route_code, starting_point, ending_point, total_distance, estimated_time, vehicle_id, driver_id, status } = req.body;
  const id = randomUUID();
  const vid = vehicle_id || null;
  const did = driver_id || null;
  await db.execute(sql.raw(`INSERT INTO transport_routes (id,school_id,route_name,route_code,starting_point,ending_point,total_distance,estimated_time,vehicle_id,driver_id,status) VALUES ('${id}','${schoolId}','${route_name}','${route_code || ""}','${starting_point || ""}','${ending_point || ""}','${total_distance || ""}','${estimated_time || ""}',${vid ? `'${vid}'` : "NULL"},${did ? `'${did}'` : "NULL"},'${status || "active"}') ON CONFLICT (id) DO NOTHING`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_routes WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.put("/transport/routes/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { id } = req.params;
  const { route_name, route_code, starting_point, ending_point, total_distance, estimated_time, vehicle_id, driver_id, status } = req.body;
  const vid = vehicle_id || null;
  const did = driver_id || null;
  await db.execute(sql.raw(`UPDATE transport_routes SET route_name='${route_name}',route_code='${route_code || ""}',starting_point='${starting_point || ""}',ending_point='${ending_point || ""}',total_distance='${total_distance || ""}',estimated_time='${estimated_time || ""}',vehicle_id=${vid ? `'${vid}'` : "NULL"},driver_id=${did ? `'${did}'` : "NULL"},status='${status || "active"}' WHERE id='${id}' AND school_id='${schoolId}'`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_routes WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.delete("/transport/routes/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  await db.execute(sql.raw(`DELETE FROM transport_routes WHERE id='${req.params.id}' AND school_id='${schoolId}'`));
  res.json({ ok: true });
});

// ─── Stops ────────────────────────────────────────────────────────────────────
router.get("/transport/stops", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { route_id } = req.query;
  const filter = route_id ? `AND s.route_id='${route_id}'` : "";
  const rows = await db.execute(sql.raw(`SELECT s.*, r.route_name FROM transport_stops s LEFT JOIN transport_routes r ON s.route_id=r.id WHERE r.school_id='${schoolId}' OR s.school_id='${schoolId}' ${filter} ORDER BY s.sequence ASC, s.created_at ASC`));
  res.json(rows.rows);
});

router.post("/transport/stops", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { route_id, stop_name, area, pickup_time, drop_time, sequence, monthly_fee } = req.body;
  const id = randomUUID();
  const rid = route_id || null;
  await db.execute(sql.raw(`INSERT INTO transport_stops (id,school_id,route_id,stop_name,area,pickup_time,drop_time,sequence,monthly_fee) VALUES ('${id}','${schoolId}',${rid ? `'${rid}'` : "NULL"},'${stop_name}','${area || ""}','${pickup_time || ""}','${drop_time || ""}',${Number(sequence)||0},${Number(monthly_fee)||0}) ON CONFLICT (id) DO NOTHING`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_stops WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.put("/transport/stops/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { id } = req.params;
  const { route_id, stop_name, area, pickup_time, drop_time, sequence, monthly_fee } = req.body;
  const rid = route_id || null;
  await db.execute(sql.raw(`UPDATE transport_stops SET route_id=${rid ? `'${rid}'` : "NULL"},stop_name='${stop_name}',area='${area || ""}',pickup_time='${pickup_time || ""}',drop_time='${drop_time || ""}',sequence=${Number(sequence)||0},monthly_fee=${Number(monthly_fee)||0} WHERE id='${id}' AND school_id='${schoolId}'`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_stops WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.delete("/transport/stops/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  await db.execute(sql.raw(`DELETE FROM transport_stops WHERE id='${req.params.id}' AND school_id='${schoolId}'`));
  res.json({ ok: true });
});

// ─── Student Assignments ──────────────────────────────────────────────────────
router.get("/transport/assignments", async (req, res) => {
  const { schoolId } = getCtx(req);
  const rows = await db.execute(sql.raw(`SELECT a.*, r.route_name, s.stop_name, v.vehicle_number FROM transport_student_assignments a LEFT JOIN transport_routes r ON a.route_id=r.id LEFT JOIN transport_stops s ON a.stop_id=s.id LEFT JOIN transport_vehicles v ON a.vehicle_id=v.id WHERE a.school_id='${schoolId}' AND a.status='active' ORDER BY a.created_at DESC`));
  res.json(rows.rows);
});

router.post("/transport/assignments", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { student_name, admission_number, class_name, route_id, stop_id, vehicle_id, pickup_time, drop_time, monthly_fee } = req.body;
  const id = randomUUID();
  const rid = route_id || null;
  const sid2 = stop_id || null;
  const vid = vehicle_id || null;
  await db.execute(sql.raw(`INSERT INTO transport_student_assignments (id,school_id,student_name,admission_number,class_name,route_id,stop_id,vehicle_id,pickup_time,drop_time,monthly_fee,status) VALUES ('${id}','${schoolId}','${student_name || ""}','${admission_number || ""}','${class_name || ""}',${rid ? `'${rid}'` : "NULL"},${sid2 ? `'${sid2}'` : "NULL"},${vid ? `'${vid}'` : "NULL"},'${pickup_time || ""}','${drop_time || ""}',${Number(monthly_fee)||0},'active') ON CONFLICT (id) DO NOTHING`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_student_assignments WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.put("/transport/assignments/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { id } = req.params;
  const { student_name, admission_number, class_name, route_id, stop_id, vehicle_id, pickup_time, drop_time, monthly_fee, status } = req.body;
  const rid = route_id || null;
  const sid2 = stop_id || null;
  const vid = vehicle_id || null;
  await db.execute(sql.raw(`UPDATE transport_student_assignments SET student_name='${student_name || ""}',admission_number='${admission_number || ""}',class_name='${class_name || ""}',route_id=${rid ? `'${rid}'` : "NULL"},stop_id=${sid2 ? `'${sid2}'` : "NULL"},vehicle_id=${vid ? `'${vid}'` : "NULL"},pickup_time='${pickup_time || ""}',drop_time='${drop_time || ""}',monthly_fee=${Number(monthly_fee)||0},status='${status || "active"}' WHERE id='${id}' AND school_id='${schoolId}'`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_student_assignments WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.delete("/transport/assignments/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  await db.execute(sql.raw(`DELETE FROM transport_student_assignments WHERE id='${req.params.id}' AND school_id='${schoolId}'`));
  res.json({ ok: true });
});

// ─── Maintenance ──────────────────────────────────────────────────────────────
router.get("/transport/maintenance", async (req, res) => {
  const { schoolId } = getCtx(req);
  const rows = await db.execute(sql.raw(`SELECT m.*, v.vehicle_number, v.vehicle_name FROM transport_maintenance m LEFT JOIN transport_vehicles v ON m.vehicle_id=v.id WHERE m.school_id='${schoolId}' ORDER BY m.created_at DESC`));
  res.json(rows.rows);
});

router.post("/transport/maintenance", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { vehicle_id, maintenance_type, description, cost, maintenance_date, next_service_date, done_by, status } = req.body;
  const id = randomUUID();
  const md = maintenance_date || null;
  const nsd = next_service_date || null;
  await db.execute(sql.raw(`INSERT INTO transport_maintenance (id,school_id,vehicle_id,maintenance_type,description,cost,maintenance_date,next_service_date,done_by,status) VALUES ('${id}','${schoolId}','${vehicle_id}','${maintenance_type || ""}','${(description || "").replace(/'/g, "''")}',${Number(cost)||0},${md ? `'${md}'` : "NULL"},${nsd ? `'${nsd}'` : "NULL"},'${done_by || ""}','${status || "completed"}') ON CONFLICT (id) DO NOTHING`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_maintenance WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.put("/transport/maintenance/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  const { id } = req.params;
  const { vehicle_id, maintenance_type, description, cost, maintenance_date, next_service_date, done_by, status } = req.body;
  const md = maintenance_date || null;
  const nsd = next_service_date || null;
  await db.execute(sql.raw(`UPDATE transport_maintenance SET vehicle_id='${vehicle_id}',maintenance_type='${maintenance_type || ""}',description='${(description || "").replace(/'/g, "''")}',cost=${Number(cost)||0},maintenance_date=${md ? `'${md}'` : "NULL"},next_service_date=${nsd ? `'${nsd}'` : "NULL"},done_by='${done_by || ""}',status='${status || "completed"}' WHERE id='${id}' AND school_id='${schoolId}'`));
  const rows = await db.execute(sql.raw(`SELECT * FROM transport_maintenance WHERE id='${id}'`));
  res.json(rows.rows[0]);
});

router.delete("/transport/maintenance/:id", async (req, res) => {
  const { schoolId } = getCtx(req);
  await db.execute(sql.raw(`DELETE FROM transport_maintenance WHERE id='${req.params.id}' AND school_id='${schoolId}'`));
  res.json({ ok: true });
});

// ─── Generate Fee Invoices from Transport Assignments ─────────────────────────
router.post("/transport/generate-fee-invoices", async (req, res): Promise<void> => {
  const { schoolId } = getCtx(req);
  const sid = schoolId!;
  const { month, class_name } = req.body as { month?: string; class_name?: string };

  if (!month) {
    res.status(400).json({ error: "month is required (e.g. '2026-06')" });
    return;
  }

  // Find transport fee head (category = 'transport')
  const headRows = await db.execute(sql.raw(`SELECT id FROM fee_heads WHERE school_id='${sid}' AND category='transport' AND is_active=true ORDER BY created_at ASC LIMIT 1`));
  const feeHeadId: string | null = (headRows.rows[0] as any)?.id ?? null;

  // Get active assignments
  let assignQuery = `SELECT * FROM transport_student_assignments WHERE school_id='${sid}' AND status='active'`;
  if (class_name) {
    assignQuery += ` AND class_name='${class_name.replace(/'/g, "''")}'`;
  }
  const assignRows = await db.execute(sql.raw(assignQuery));
  const assignments = assignRows.rows as any[];

  let created = 0;
  let skipped = 0;
  let noStudent = 0;

  for (const a of assignments) {
    const admNo = (a.admission_number ?? "").trim();
    const studentName = (a.student_name ?? "").trim();

    // Find matching student by admission_number (preferred) or name
    let studentId: string | null = null;
    if (admNo) {
      const sr = await db.execute(sql.raw(`SELECT id FROM students WHERE school_id='${sid}' AND admission_no='${admNo.replace(/'/g, "''")}' LIMIT 1`));
      studentId = (sr.rows[0] as any)?.id ?? null;
    }
    if (!studentId && studentName) {
      const sr = await db.execute(sql.raw(`SELECT id FROM students WHERE school_id='${sid}' AND LOWER(first_name || ' ' || last_name)=LOWER('${studentName.replace(/'/g, "''")}') LIMIT 1`));
      studentId = (sr.rows[0] as any)?.id ?? null;
    }

    if (!studentId) { noStudent++; continue; }

    const monthlyFee = Number(a.monthly_fee) || 0;
    const description = `Transport Fee - ${month}`;

    // Check for existing invoice for this student+month (transport)
    const fhClause = feeHeadId
      ? `(fee_head_id='${feeHeadId}' OR description='${description}')`
      : `description='${description}'`;
    const existingQ = `SELECT id FROM fee_invoices WHERE school_id='${sid}' AND student_id='${studentId}' AND month='${month}' AND ${fhClause} LIMIT 1`;
    const existing = await db.execute(sql.raw(existingQ));
    if ((existing.rows as any[]).length > 0) { skipped++; continue; }

    const id = randomUUID();
    const fhVal = feeHeadId ? `'${feeHeadId}'` : "NULL";
    await db.execute(sql.raw(
      `INSERT INTO fee_invoices (id,school_id,student_id,fee_head_id,month,description,amount,amount_paid,fine_amount,concession_amount,status)
       VALUES ('${id}','${sid}','${studentId}',${fhVal},'${month}','${description}',${monthlyFee},0,0,0,'unpaid')`
    ));
    created++;
  }

  res.status(201).json({ created, skipped, noStudent, total: assignments.length });
});

export default router;
