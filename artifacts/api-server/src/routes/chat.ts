import { Router } from "express";
import { z } from "zod";
import {
  db, chatRoomsTable, chatMessagesTable, chatParticipantsTable,
  classesTable, staffTable, studentsTable, guardiansTable,
  guardianStudentsTable, timetableTable,
} from "@workspace/db";
import { getCtx, requireSchool } from "../lib/auth";
import { eq, and, desc, asc, inArray, ne, sql } from "drizzle-orm";

const router = Router();
router.use(requireSchool);

// ── helpers ───────────────────────────────────────────────────────────────────

/** Returns the stable entity ID to use in chat participant lookups.
 *  - teacher/staff  → ctx.staffId
 *  - student        → ctx.studentId
 *  - parent         → ctx.guardianId
 *  - admin/clerk    → ctx.user.id
 */
function callerEntityId(ctx: ReturnType<typeof getCtx>): string {
  return (ctx as any).staffId || (ctx as any).studentId || (ctx as any).guardianId || ctx.user.id;
}

async function ensureParticipant(roomId: string, userId: string, userRole: string, displayName: string) {
  const existing = await db.select().from(chatParticipantsTable)
    .where(and(eq(chatParticipantsTable.roomId, roomId), eq(chatParticipantsTable.userId, userId)))
    .limit(1);
  if (!existing.length) {
    await db.insert(chatParticipantsTable).values({ roomId, userId, userRole, displayName });
  }
}

async function getUnreadCount(roomId: string, userId: string) {
  const participant = await db.select().from(chatParticipantsTable)
    .where(and(eq(chatParticipantsTable.roomId, roomId), eq(chatParticipantsTable.userId, userId)))
    .limit(1);
  const lastReadAt = participant[0]?.lastReadAt;
  if (!lastReadAt) {
    const count = await db.select({ c: sql<number>`count(*)` }).from(chatMessagesTable)
      .where(eq(chatMessagesTable.roomId, roomId));
    return Number(count[0]?.c ?? 0);
  }
  const count = await db.select({ c: sql<number>`count(*)` }).from(chatMessagesTable)
    .where(and(eq(chatMessagesTable.roomId, roomId), sql`${chatMessagesTable.createdAt} > ${lastReadAt}`));
  return Number(count[0]?.c ?? 0);
}

// ── GET /api/chat/rooms ───────────────────────────────────────────────────────
router.get("/chat/rooms", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const entityId = callerEntityId(ctx);
    const role = (ctx.user as any).activeRole || "school_admin";

    let rooms;
    if (role === "school_admin") {
      rooms = await db.select().from(chatRoomsTable)
        .where(eq(chatRoomsTable.schoolId, schoolId!))
        .orderBy(desc(chatRoomsTable.updatedAt));
    } else {
      const myParticipations = await db.select().from(chatParticipantsTable)
        .where(eq(chatParticipantsTable.userId, entityId));
      const roomIds = myParticipations.map(p => p.roomId);
      if (!roomIds.length) return res.json([]);
      rooms = await db.select().from(chatRoomsTable)
        .where(and(eq(chatRoomsTable.schoolId, schoolId!), inArray(chatRoomsTable.id, roomIds)))
        .orderBy(desc(chatRoomsTable.updatedAt));
    }

    // For DM rooms, resolve the OTHER participant's display name
    const dmRoomIds = rooms.filter(r => r.type === "direct").map(r => r.id);
    let otherPersonMap = new Map<string, string>();
    if (dmRoomIds.length) {
      const others = await db.select().from(chatParticipantsTable)
        .where(and(
          inArray(chatParticipantsTable.roomId, dmRoomIds),
          ne(chatParticipantsTable.userId, entityId),
        ));
      for (const p of others) {
        if (p.displayName && !otherPersonMap.has(p.roomId)) {
          otherPersonMap.set(p.roomId, p.displayName);
        }
      }
    }

    const enriched = await Promise.all(rooms.map(async (room) => {
      const lastMsg = await db.select().from(chatMessagesTable)
        .where(eq(chatMessagesTable.roomId, room.id))
        .orderBy(desc(chatMessagesTable.createdAt))
        .limit(1);
      const unread = await getUnreadCount(room.id, entityId);
      // For DM rooms show the other person's name
      const displayName = room.type === "direct"
        ? (otherPersonMap.get(room.id) || room.name)
        : room.name;
      return { ...room, name: displayName, lastMessage: lastMsg[0] ?? null, unreadCount: unread };
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ── POST /api/chat/rooms ──────────────────────────────────────────────────────
const RoomBody = z.object({
  type: z.enum(["direct", "group", "class", "staff", "announcement", "broadcast"]),
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  classId: z.string().uuid().optional().nullable(),
  className: z.string().optional().nullable(),
  isReadOnly: z.boolean().default(false),
  allowedRoles: z.array(z.string()).optional(),
  participantIds: z.array(z.string()).optional(),
});

router.post("/chat/rooms", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const body = RoomBody.parse(req.body);
    const entityId = callerEntityId(ctx);
    const role = (ctx.user as any).activeRole || "school_admin";

    const [room] = await db.insert(chatRoomsTable).values({
      schoolId: schoolId!,
      type: body.type,
      name: body.name,
      description: body.description,
      classId: body.classId,
      className: body.className,
      isReadOnly: body.isReadOnly,
      allowedRoles: body.allowedRoles ? JSON.stringify(body.allowedRoles) : null,
      createdBy: entityId,
    }).returning();

    await ensureParticipant(room.id, entityId, role, "Admin");
    if (body.participantIds?.length) {
      await Promise.all(body.participantIds.map(pid => ensureParticipant(room.id, pid, "member", "")));
    }
    await db.insert(chatMessagesTable).values({
      roomId: room.id, senderId: null, senderName: "System", senderRole: "system",
      content: `${body.name || body.type} room created.`, messageType: "system",
    });

    res.json(room);
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// ── GET /api/chat/rooms/:roomId/messages ──────────────────────────────────────
router.get("/chat/rooms/:roomId/messages", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const { roomId } = req.params;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const entityId = callerEntityId(ctx);
    const role = (ctx.user as any).activeRole || "school_admin";

    const [room] = await db.select().from(chatRoomsTable)
      .where(and(eq(chatRoomsTable.id, roomId), eq(chatRoomsTable.schoolId, schoolId!)));
    if (!room) return res.status(404).json({ error: "Room not found" });

    // Auto-join the caller as participant so they can track reads
    // For DMs fetch display name from the participant record we know
    const [myParticipant] = await db.select().from(chatParticipantsTable)
      .where(and(eq(chatParticipantsTable.roomId, roomId), eq(chatParticipantsTable.userId, entityId)))
      .limit(1);
    if (!myParticipant) {
      const roleName = role === "school_admin" ? "Admin" : role.charAt(0).toUpperCase() + role.slice(1);
      await ensureParticipant(roomId, entityId, role, roleName);
    }

    const msgs = await db.select().from(chatMessagesTable)
      .where(eq(chatMessagesTable.roomId, roomId))
      .orderBy(asc(chatMessagesTable.createdAt))
      .limit(limit);

    res.json(msgs);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ── POST /api/chat/rooms/:roomId/messages ─────────────────────────────────────
const MsgBody = z.object({
  content: z.string().min(1),
  senderName: z.string().min(1),
  senderRole: z.string().optional(),
});

router.post("/chat/rooms/:roomId/messages", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const { roomId } = req.params;
    const body = MsgBody.parse(req.body);
    const entityId = callerEntityId(ctx);
    const role = (ctx.user as any).activeRole || "school_admin";

    const [room] = await db.select().from(chatRoomsTable)
      .where(and(eq(chatRoomsTable.id, roomId), eq(chatRoomsTable.schoolId, schoolId!)));
    if (!room) return res.status(404).json({ error: "Room not found" });

    if (room.isReadOnly && role !== "school_admin") {
      return res.status(403).json({ error: "This room is read-only" });
    }

    const [msg] = await db.insert(chatMessagesTable).values({
      roomId, senderId: entityId, senderName: body.senderName,
      senderRole: body.senderRole || role, content: body.content, messageType: "text",
    }).returning();

    await db.update(chatRoomsTable).set({ updatedAt: new Date() }).where(eq(chatRoomsTable.id, roomId));
    res.json(msg);
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// ── PATCH /api/chat/rooms/:roomId/read ────────────────────────────────────────
router.patch("/chat/rooms/:roomId/read", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { roomId } = req.params;
    const entityId = callerEntityId(ctx);
    const role = (ctx.user as any).activeRole || "school_admin";
    const now = new Date();

    const existing = await db.select().from(chatParticipantsTable)
      .where(and(eq(chatParticipantsTable.roomId, roomId), eq(chatParticipantsTable.userId, entityId)))
      .limit(1);

    if (existing.length) {
      await db.update(chatParticipantsTable).set({ lastReadAt: now })
        .where(and(eq(chatParticipantsTable.roomId, roomId), eq(chatParticipantsTable.userId, entityId)));
    } else {
      await db.insert(chatParticipantsTable).values({
        roomId, userId: entityId, userRole: role, displayName: "User", lastReadAt: now,
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ── DELETE /api/chat/rooms/:roomId ────────────────────────────────────────────
router.delete("/chat/rooms/:roomId", async (req, res) => {
  try {
    const { schoolId } = getCtx(req);
    const { roomId } = req.params;
    await db.delete(chatMessagesTable).where(eq(chatMessagesTable.roomId, roomId));
    await db.delete(chatParticipantsTable).where(eq(chatParticipantsTable.roomId, roomId));
    await db.delete(chatRoomsTable).where(and(eq(chatRoomsTable.id, roomId), eq(chatRoomsTable.schoolId, schoolId!)));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ── POST /api/chat/broadcast ──────────────────────────────────────────────────
router.post("/chat/broadcast", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const body = z.object({
      target: z.string(),
      content: z.string().min(1),
      senderName: z.string().min(1),
    }).parse(req.body);
    const entityId = callerEntityId(ctx);

    const roomName = `Broadcast — ${body.target === "all" ? "Everyone" : body.target.charAt(0).toUpperCase() + body.target.slice(1)}`;
    let [room] = await db.select().from(chatRoomsTable).where(and(
      eq(chatRoomsTable.schoolId, schoolId!),
      eq(chatRoomsTable.type, "broadcast"),
      sql`${chatRoomsTable.allowedRoles} = ${body.target}`,
    ));

    if (!room) {
      [room] = await db.insert(chatRoomsTable).values({
        schoolId: schoolId!, type: "broadcast", name: roomName,
        isReadOnly: true, allowedRoles: body.target, createdBy: entityId,
      }).returning();
    }

    const [msg] = await db.insert(chatMessagesTable).values({
      roomId: room.id, senderId: entityId, senderName: body.senderName,
      senderRole: "school_admin", content: body.content, messageType: "text",
    }).returning();

    await db.update(chatRoomsTable).set({ updatedAt: new Date() }).where(eq(chatRoomsTable.id, room.id));
    res.json({ room, message: msg });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// ── GET /api/chat/users ───────────────────────────────────────────────────────
// Role-aware people list for DM picker
router.get("/chat/users", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const entityId = callerEntityId(ctx);
    const role = (ctx.user as any).activeRole || "school_admin";

    // ── Teacher: sees their class students + all other staff ──────────────────
    if (role === "teacher" && (ctx as any).staffId) {
      const staffId = (ctx as any).staffId as string;

      // Classes this teacher teaches (homeroom + timetable)
      const homeroomClassIds = (await db.select({ id: classesTable.id }).from(classesTable)
        .where(and(eq(classesTable.schoolId, schoolId!), eq(classesTable.classTeacherId, staffId))))
        .map(r => r.id);

      const timetableClassIds = [...new Set(
        (await db.select({ classId: timetableTable.classId }).from(timetableTable)
          .where(and(eq(timetableTable.schoolId, schoolId!), eq(timetableTable.teacherId, staffId))))
          .map(r => r.classId).filter(Boolean) as string[]
      )];

      const allClassIds = [...new Set([...homeroomClassIds, ...timetableClassIds])];

      // Students in those classes
      let studentPeople: { id: string; name: string; role: string; email: string | null }[] = [];
      if (allClassIds.length) {
        const students = await db.select({
          id: studentsTable.id, firstName: studentsTable.firstName,
          lastName: studentsTable.lastName, email: studentsTable.email,
        }).from(studentsTable)
          .where(and(eq(studentsTable.schoolId, schoolId!), inArray(studentsTable.classId, allClassIds)))
          .orderBy(asc(studentsTable.firstName));
        studentPeople = students.map(s => ({
          id: s.id, name: `${s.firstName} ${s.lastName}`.trim(), role: "student", email: s.email,
        }));
      }

      // Other staff (excluding self)
      const staffPeople = (await db.select({
        id: staffTable.id, firstName: staffTable.firstName,
        lastName: staffTable.lastName, role: staffTable.role, email: staffTable.email,
      }).from(staffTable)
        .where(eq(staffTable.schoolId, schoolId!))
        .orderBy(asc(staffTable.firstName)))
        .filter(s => s.id !== staffId)
        .map(s => ({ id: s.id, name: `${s.firstName} ${s.lastName}`.trim(), role: s.role || "teacher", email: s.email }));

      return res.json([...staffPeople, ...studentPeople]);
    }

    // ── Parent: sees their children's teachers ────────────────────────────────
    if (role === "parent" && (ctx as any).guardianId) {
      const guardianId = (ctx as any).guardianId as string;

      // Children of this guardian
      const children = await db.select({ studentId: guardianStudentsTable.studentId })
        .from(guardianStudentsTable).where(eq(guardianStudentsTable.guardianId, guardianId));
      const studentIds = children.map(c => c.studentId);

      if (!studentIds.length) return res.json([]);

      // Class IDs of those students
      const studentRows = await db.select({ id: studentsTable.id, classId: studentsTable.classId, firstName: studentsTable.firstName, lastName: studentsTable.lastName })
        .from(studentsTable).where(inArray(studentsTable.id, studentIds));
      const classIds = [...new Set(studentRows.map(s => s.classId).filter(Boolean) as string[])];

      if (!classIds.length) return res.json([]);

      // Teachers in those classes (class teacher + timetable teachers)
      const classTeacherIds = (await db.select({ classTeacherId: classesTable.classTeacherId })
        .from(classesTable).where(inArray(classesTable.id, classIds)))
        .map(r => r.classTeacherId).filter(Boolean) as string[];

      const timetableTeacherIds = [...new Set(
        (await db.select({ teacherId: timetableTable.teacherId }).from(timetableTable)
          .where(and(eq(timetableTable.schoolId, schoolId!), inArray(timetableTable.classId, classIds))))
          .map(r => r.teacherId).filter(Boolean) as string[]
      )];

      const allTeacherIds = [...new Set([...classTeacherIds, ...timetableTeacherIds])];
      if (!allTeacherIds.length) return res.json([]);

      const teachers = await db.select({
        id: staffTable.id, firstName: staffTable.firstName,
        lastName: staffTable.lastName, role: staffTable.role, email: staffTable.email,
      }).from(staffTable).where(inArray(staffTable.id, allTeacherIds)).orderBy(asc(staffTable.firstName));

      return res.json(teachers.map(s => ({
        id: s.id, name: `${s.firstName} ${s.lastName}`.trim(), role: s.role || "teacher", email: s.email,
      })));
    }

    // ── Student: sees their class teachers ────────────────────────────────────
    if (role === "student" && (ctx as any).studentId) {
      const studentId = (ctx as any).studentId as string;

      const [student] = await db.select({ classId: studentsTable.classId })
        .from(studentsTable).where(eq(studentsTable.id, studentId));
      if (!student?.classId) return res.json([]);

      const classId = student.classId;

      const classTeacherIds = (await db.select({ classTeacherId: classesTable.classTeacherId })
        .from(classesTable).where(eq(classesTable.id, classId)))
        .map(r => r.classTeacherId).filter(Boolean) as string[];

      const timetableTeacherIds = [...new Set(
        (await db.select({ teacherId: timetableTable.teacherId }).from(timetableTable)
          .where(and(eq(timetableTable.schoolId, schoolId!), eq(timetableTable.classId, classId))))
          .map(r => r.teacherId).filter(Boolean) as string[]
      )];

      const allTeacherIds = [...new Set([...classTeacherIds, ...timetableTeacherIds])];
      if (!allTeacherIds.length) return res.json([]);

      const teachers = await db.select({
        id: staffTable.id, firstName: staffTable.firstName,
        lastName: staffTable.lastName, role: staffTable.role, email: staffTable.email,
      }).from(staffTable).where(inArray(staffTable.id, allTeacherIds)).orderBy(asc(staffTable.firstName));

      return res.json(teachers.map(s => ({
        id: s.id, name: `${s.firstName} ${s.lastName}`.trim(), role: s.role || "teacher", email: s.email,
      })));
    }

    // ── Admin (default): all staff ────────────────────────────────────────────
    const staff = await db.select({
      id: staffTable.id, firstName: staffTable.firstName,
      lastName: staffTable.lastName, role: staffTable.role, email: staffTable.email,
    }).from(staffTable).where(eq(staffTable.schoolId, schoolId!)).orderBy(asc(staffTable.firstName));

    return res.json(staff
      .filter(s => s.id !== entityId)
      .map(s => ({ id: s.id, name: `${s.firstName} ${s.lastName}`.trim(), role: s.role || "teacher", email: s.email })));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// ── POST /api/chat/direct ─────────────────────────────────────────────────────
router.post("/chat/direct", async (req, res) => {
  try {
    const ctx = getCtx(req);
    const { schoolId } = ctx;
    const body = z.object({
      targetUserId: z.string(),
      targetName: z.string(),
      targetRole: z.string().optional(),
      myName: z.string(),
    }).parse(req.body);

    const myId = callerEntityId(ctx);
    const myRole = (ctx.user as any).activeRole || "school_admin";

    // Stable DM key (sorted pair of entity IDs)
    const dmKey = [myId, body.targetUserId].sort().join("::");

    const [existing] = await db.select().from(chatRoomsTable).where(and(
      eq(chatRoomsTable.schoolId, schoolId!),
      eq(chatRoomsTable.type, "direct"),
      sql`${chatRoomsTable.allowedRoles} = ${dmKey}`,
    ));

    if (existing) {
      await ensureParticipant(existing.id, myId, myRole, body.myName);
      await ensureParticipant(existing.id, body.targetUserId, body.targetRole || "teacher", body.targetName);
      const lastMsg = await db.select().from(chatMessagesTable)
        .where(eq(chatMessagesTable.roomId, existing.id))
        .orderBy(desc(chatMessagesTable.createdAt)).limit(1);
      const unread = await getUnreadCount(existing.id, myId);
      // Always show the OTHER person's name to the current caller
      return res.json({ ...existing, name: body.targetName, lastMessage: lastMsg[0] ?? null, unreadCount: unread });
    }

    const [room] = await db.insert(chatRoomsTable).values({
      schoolId: schoolId!, type: "direct",
      name: body.targetName,       // from caller's perspective
      description: body.myName,    // other side's display name
      allowedRoles: dmKey,
      isReadOnly: false, createdBy: myId,
    }).returning();

    await ensureParticipant(room.id, myId, myRole, body.myName);
    await ensureParticipant(room.id, body.targetUserId, body.targetRole || "teacher", body.targetName);

    res.json({ ...room, lastMessage: null, unreadCount: 0 });
  } catch (err) {
    res.status(400).json({ error: String(err) });
  }
});

// ── GET /api/chat/classes ─────────────────────────────────────────────────────
router.get("/chat/classes", async (req, res) => {
  try {
    const { schoolId } = getCtx(req);
    const classes = await db.select().from(classesTable)
      .where(eq(classesTable.schoolId, schoolId!))
      .orderBy(asc(classesTable.name));
    res.json(classes);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
