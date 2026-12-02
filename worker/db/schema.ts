import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// Data Ruang
export const rooms = sqliteTable('rooms', {
    id: integer('id').primaryKey({ autoIncrement: true}),
    name: text('name').notNull(),
    location: text('location').notNull(),
    capacity: integer('capacity').notNull(),
    fasilitas: text('fasilitas'),
    isActive: integer('is_active', {mode: 'boolean'}).notNull().default(true),
})

// Data transaksi

export const booking = sqliteTable('booking', {
    id: integer('id').primaryKey({ autoIncrement: true}),
    roomId: integer ('room_id').notNull().references(() => rooms.id, {onDelete: 'cascade'}),
    namaPeminjam: text('nama_peminjam').notNull(),
    identitasPeminjam: text('identitas_peminjamn').notNull(),
    keperluan: text('keperluan').notNull(),
    tanggal_booking: text('tanggal_booking').notNull(),
    jamMulai: text('jam_mulai').notNull(),
    jamSelesai: text('jam_selesai').notNull(),
    status: text('status').notNull().default('pending'),
    createdAt: text('created_at').notNull()

})