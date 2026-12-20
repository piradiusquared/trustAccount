import { getDatabase } from '../lib/database';
import { v7 as uuidv7 } from 'uuid';
import { CreatePaymentInput, EntityId, PaymentInput, PaymentRecord } from '../lib/datatypes';
import { AUD, dinero, Dinero,  } from 'dinero.js';
import { addDaysToDateString } from './utils';


export const paymentService = {
    async getAll(): Promise<PaymentRecord[]> {
        const db = await getDatabase();
        return await db.select<PaymentRecord[]>(`
            SELECT r.*, p.reference
            FROM payments as r
            JOIN leases AS l ON r.leaseId = l.id
            JOIN properties AS p ON l.propertyId = p.id`);
    },

    async getPropertyRef(id: EntityId): Promise<string>{
        const db = await getDatabase();
        const propertyid = await db.select(`
            SELECT l.propertyid
            FROM payments p
            JOIN leases l
                ON ? = p.leaseid`, [id])
        return await db.select(`
            SELECT reference FROM properties
            WHERE id = ?`, [propertyid]);
    },

    // // Warning: all calls to function must have rent in cents
    // async processRent(id: EntityId, rentInc: number): Promise<void> {
    //     const db = await getDatabase();
    //     const now = new Date().toISOString();
        
    //     const rawEntry = await db.select(
    //         `SELECT * FROM rent
    //         WHERE leaseId = ?
    //         `, [id]
    //     );
        
    //     const entry = (rawEntry as RentRecord);
    //     const rawPayment = rentInc + entry.creditCents; // total money available
    //     const rentDaily = Math.ceil(entry.rentCents / 7);

    //     const daysPaid = Math.floor(rawPayment / rentDaily); // important
    //     let paidTo = Date.parse(entry.paidTo);
    //     const newPaidTo = 
        
        
    //     const newCredit = rawPayment - (daysPaid * rentDaily); // money left -> goes to credit
    // }

    /**
     * Processes incoming rent. Deducts "total" due in the lease, and updates stored credit
     * @param paymententry stores all required variables to process rent
     * planning:
     * get leaseid. Lease will have at most 1 rent entry associated. No method of populating rent unless through new lease
     * use leaseid to find corresponding rent id. then use this to get numbers and actively change values inside entry
     * 
     * historical logging would probably need to have another table that tracks each lease's payment progress
     * rentinc is in cents (form processes to cents)
     */
    async processRent(id: EntityId, rentInc: number, updatedAt: string): Promise<void> {
        const db = await getDatabase();
        const now = new Date().toISOString();

        const rows = await db.select<PaymentRecord[]>(
        `SELECT * FROM payments WHERE leaseId = ?`,
        [id]
        );

        if (rows.length === 0) {
        throw new Error(`No rent record found for leaseId: ${id}`);
        }
        // calculation for maths
        const entry = rows[0]; // get entry from rent

        const rawPayment = rentInc + entry.creditCents;
        const daysPaid = Math.floor((rawPayment * 7) / entry.weeklyDueCents);
        const daysLeft = entry.daysLeft + daysPaid;

        const costOfDays = Math.floor((daysPaid * entry.weeklyDueCents) / 7);
        const leaseRemain = entry.leaseRemainCents - costOfDays;
        const newCredit = rawPayment - costOfDays;

        const paidToDate = addDaysToDateString(entry.paidTo, daysPaid);

        await db.execute('BEGIN TRANSACTION;');
        try {
            await db.execute(
                `UPDATE payments 
                SET paidTo = ?, creditCents = ?, daysLeft = ?, leaseRemainCents = ?, updatedAt = ? 
                WHERE leaseId = ?`,
                [paidToDate, newCredit, daysLeft, leaseRemain, updatedAt, id]
            );

            await db.execute(
                `INSERT INTO ledger (
                id, targetType, targetId, kind, amountCents, deltaCents, paymentDate, note, 
                isReconciled, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    crypto.randomUUID(),
                    'lease',
                    id,
                    'payment',
                    rentInc,
                    rentInc,
                    updatedAt,
                    `Rent payment (${daysPaid} days, paid to ${paidToDate})`,
                    0, // 0, not reconciled by default
                    now
                ]
            );

            await db.execute('COMMIT;');
        } catch (error) {
            await db.execute('ROLLBACK;');
            throw error;
        }
        // Save the updated paidTo, creditCents, and updatedAt back to SQLite

    },

    // Not sure if needed
    // async create(input: PaymentInput): Promise<PaymentRecord> {
    //     const db = await getDatabase();
    //     const now = new Date().toISOString();
    //     const record: PaymentRecord = {
    //         ...input,
    //         createdAt: now,
    //         updatedAt: now
    //     };
    // }

}