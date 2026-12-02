import { Hono } from 'hono'
import { z } from 'zod'
import { eq, desc } from 'drizzle-orm'
import { getDb } from './db'
import { rooms, booking } from './db/schema'

type Bindings = {
    DB: D1Database
}

const server = new Hono<{ Bindings: Bindings }>()

// cek status server
server.get('/api/healt', (info) => {
    return info.json({
        status: 'ok',
        message: 'API Server aktiv'
    })
})

// endpoint rooms

// ambil semua daftar ruangan
server.get('/api/rooms', async (info) => {
    const db = getDb(info.env.DB)
    const data = await db.select().from(rooms)
    return info.json({ data })
})

// add new rom

const addNewRom = z.object({
   name: z.string().min(1, 'Nama ruangan wajib diisi'),
  location: z.string().min(1, 'Lokasi wajib diisi'),
  capacity: z.number().int().positive('Kapasitas harus lebih dari 0'),
  fasilitas: z.string().optional(),
})

server.post('/api/roms', async (info) => {
    const body = await info.req.json()
    const parsed = addNewRom.safeParse(body)

    if (!parsed.success) {
        return info.json({ error: parsed.error.flatten() }, 400)
    }

    const db = getDb(info.env.DB)
    const [newRoom] = await db.insert(rooms).values(parsed.data).returning()
    return info.json({ data: newRoom}, 201)
})

server.get('/api/bookings', async (c) => {
  const db = getDb(c.env.DB)
  const data = await db
    .select({
      id: booking.id,
      roomId: booking.roomId,
      roomName: rooms.name,
      namaPeminjam: booking.namaPeminjam,
      identitasPeminjam: booking.identitasPeminjam,
      keperluan: booking.keperluan,
      tanggalBooking: booking.tanggalBooking,
      jamMulai: booking.jamMulai,
      jamSelesai: booking.jamSelesai,
      status: booking.status,
      createdAt: booking.createdAt,
    })
    .from(booking)
    .leftJoin(rooms, eq(booking.roomId, rooms.id))
    .orderBy(desc(booking.id))

  return c.json({ data })
})

// Ajukan peminjaman ruangan baru
const createBookingSchema = z.object({
  roomId: z.number().int().positive(),
  namaPeminjam: z.string().min(1),
  identitasPeminjam: z.string().min(1),
  keperluan: z.string().min(1),
  tanggalBooking: z.string().min(1),
  jamMulai: z.string().min(1),
  jamSelesai: z.string().min(1),
})

server.post('/api/bookings', async (c) => {
  const body = await c.req.json()
  const parsed = createBookingSchema.safeParse(body)

  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400)
  }

  const db = getDb(c.env.DB)
  const [newBooking] = await db
    .insert(booking)
    .values({
      ...parsed.data,
      status: 'pending',
      createdAt: new Date().toISOString(),
    })
    .returning()

  return c.json({ data: newBooking }, 201)
})

// Ubah status peminjaman (Approve / Reject untuk Admin)
server.patch('/api/bookings/:id/status', async (c) => {
  const id = Number(c.req.param('id'))
  const { status } = await c.req.json<{ status: 'approved' | 'rejected' }>()

  if (!['approved', 'rejected'].includes(status)) {
    return c.json({ error: 'Status tidak valid' }, 400)
  }

  const db = getDb(c.env.DB)
  const [updated] = await db
    .update(booking)
    .set({ status })
    .where(eq(booking.id, id))
    .returning()

  return c.json({ data: updated })
})

export default server