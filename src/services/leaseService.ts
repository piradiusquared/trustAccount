
import { getDatabase } from '../lib/database';
import { LeaseRecord, CreateLeaseInput, EntityId, IsoDate, CreateTenantInput } from '../lib/datatypes';
import { mapLeaseFromDb } from './utils';
import { v7 as uuidv7 } from 'uuid'

export interface LeaseWithPropertyDetails extends LeaseRecord {
    propertyAddress: string;
}

export const leaseService = {
    /**
     * Fetches only active leases (ignoring historic/expired ones)
     * @returns record with address of all active leases
     */
    async getActive(): Promise<LeaseWithPropertyDetails[]> {
        const db = await getDatabase();
        const raws = await db.select<any[]>(
            `SELECT l.*, p.reference as propertyRef
       FROM leases l
       INNER JOIN properties p ON l.propertyId = p.id
       WHERE l.status = 'active'`
        );
        return raws.map((raw) => mapLeaseFromDb(raw) as LeaseWithPropertyDetails);
    },

    async getActiveAndTenants(): Promise<LeaseWithPropertyDetails[]> {
        const db = await getDatabase();
        const raws = await db.select<any[]>(
            `SELECT l.*, p.reference as propertyRef, STRING_AGG(t.firstName, ', ') as tenantNames
        FROM leases l
        INNER JOIN properties p ON l.propertyId = p.id
        JOIN tenants t ON t.leaseId = l.id
        WHERE l.status = 'active'`
        );
        return raws.map((raw) => mapLeaseFromDb(raw) as LeaseWithPropertyDetails);
    },

    /**
     * Fetches only inactive leases
     * @returns record with address of all inactive leases
     */
    async getInactive(): Promise<LeaseWithPropertyDetails[]> {
        const db = await getDatabase();
        const raws = await db.select<any[]>(
            `SELECT l.*, p.address as propertyAddress 
       FROM leases l
       INNER JOIN properties p ON l.propertyId = p.id
       WHERE l.status = 'inactive'`
        );
        return raws.map((raw) => mapLeaseFromDb(raw) as LeaseWithPropertyDetails);
    },

    /**
     * Sets status of a specific lease
     * @param id lease id
     * @param status active or inactive
     */
    async updateStatus(id: EntityId, status: 'active' | 'inactive'): Promise<void> {
        const db = await getDatabase();
        const now = new Date().toISOString();
        await db.execute(
        'UPDATE leases SET status = ?, updatedAt = ? WHERE id = ?',
        [status, now, id]
        );
    },

    // Also adds to tenant table, AND one entry for rent
    /**
     * Creates a new lease. Adds into tenant table AND rent table
     * @param input new lease entry
     * @param tenants tenants associated with lease
     * @returns 
     */
    async create(input: CreateLeaseInput, tenants: CreateTenantInput[]): Promise<LeaseRecord> {
        const db = await getDatabase();
        const leaseId = uuidv7();
        const now = new Date().toISOString();

        const record: LeaseRecord = {
            ...input,
            id: leaseId,
            status: 'active', // Might need to do some pre-processing checks if lease can be active (i.e. no lease starting in the future)
            createdAt: now,
            updatedAt: now,
        };
        
        const rentCents = record.rentCents * 100;
        const bondCents = record.bondCents * 100;
        const existingTenantCreditCents = record.existingTenantCreditCents * 100;

        await db.execute(
            `INSERT INTO leases (
        id, propertyId, leaseTerm, startDate, endDate, rentFrequency, rentCents,
        bondCents, existingTenantCreditCents, tenantCount, petsAllowed, petCount,
        actualMoveOutDate, lettingFeeSelection, status, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                record.id, record.propertyId, record.leaseTerm, record.startDate, record.endDate, record.rentFrequency, rentCents,
                bondCents, existingTenantCreditCents, record.tenantCount,
                record.petsAllowed, record.petCount, record.actualMoveOutDate, record.lettingFee,
                record.status, record.createdAt, record.updatedAt
            ]
        );

        for (const tenant of tenants) {
            await db.execute(
            `INSERT INTO tenants (
                id, leaseId, firstName, lastName, email, mobile, notes, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                uuidv7(), leaseId, tenant.firstName, tenant.lastName,
                tenant.email, tenant.mobile, tenant.notes, now, now
            ]
            );
        }

        const leaseRemaining = rentCents * ((record.leaseTerm as unknown) as number);
        const daysLeft = -7;
        const paidTo = record.startDate;

        await db.execute(
            `INSERT INTO payments (
                id, leaseId, creditCents, rentFrequency, startDate,
                endDate, paidTo, daysLeft, weeklyDueCents, leaseRemainCents
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                uuidv7(), leaseId, existingTenantCreditCents,
                record.rentFrequency, record.startDate, record.endDate, paidTo, // paidto = lease start 
                daysLeft, rentCents, // weeklyDueCents
                leaseRemaining // 1 week rent due at lease start
                
            ]
        )
        return record;
    },

    /**
     * Terminates a lease and sets the destined move out date
     * @param id lease id to terminate
     * @param moveOutDate date which tenants must move out by
     */
    async terminateLease(id: EntityId, moveOutDate: IsoDate): Promise<void> {
        const db = await getDatabase();
        const now = new Date().toISOString();

        await db.execute(
            `UPDATE leases 
            SET status = 'inactive', actualMoveOutDate = ?, updatedAt = ? 
            WHERE id = ?`,
            [moveOutDate, now, id]
        );
    },
};