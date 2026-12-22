// src/services/ledgerService.ts
import { getDatabase } from '../lib/database';
import { save } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';

export interface LedgerFilter {
  targetId?: string;
  startDate?: string;         // "YYYY-MM-DD"
  endDate?: string;           // "YYYY-MM-DD"
  onlyUnreconciled?: boolean;
}

export async function exportReconciliationCsv(entries: any[]): Promise<void> {
    const headers = ['Date', 'Property', 'Kind', 'Amount ($)', 'Reconciled', 'Note'];
    const lines = entries.map((row) => [
        row.occurredOn,
        row.propertyRef || '-',
        row.kind,
        (row.deltaCents / 100).toFixed(2),
        row.isReconciled === 1 ? 'Yes' : 'No',
        `"${(row.note || '').replace(/"/g, '""')}"`
    ].join(','));

    const csvContent = [headers.join(','), ...lines].join('\n');

    const filePath = await save({
        defaultPath: `reconciliation-${new Date().toISOString().slice(0, 10)}.csv`,
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
    });

    if (filePath) {
        await writeTextFile(filePath, csvContent);
    }
}

export const ledgerService = {
    async getEntries(filter: LedgerFilter = {}): Promise<any[]> {
        const db = await getDatabase();
        const conditions: string[] = [];
        const params: any[] = [];

        if (filter.targetId) {
        conditions.push('le.targetId = ?');
        params.push(filter.targetId);
        }
        if (filter.startDate) {
        conditions.push('le.occurredOn >= ?');
        params.push(filter.startDate);
        }
        if (filter.endDate) {
        conditions.push('le.occurredOn <= ?');
        params.push(filter.endDate);
        }
        if (filter.onlyUnreconciled) {
        conditions.push('le.isReconciled = 0');
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        return await db.select<any[]>(
        `SELECT le.*, p.reference AS propertyRef, p.address AS propertyAddress
        FROM ledgers le
        LEFT JOIN leases l ON le.targetType = 'lease' AND le.targetId = l.id
        LEFT JOIN properties p ON (le.targetType = 'property' AND le.targetId = p.id)
        OR (le.targetType = 'lease' AND l.propertyId = p.id)
        ${whereClause}
        ORDER BY le.occurredOn DESC, le.createdAt DESC`,
        params
        );
    },

    async toggleReconciled(id: string, currentlyReconciled: boolean): Promise<void> {
        const db = await getDatabase();
        const nextVal = currentlyReconciled ? 0 : 1;
        const reconciledAt = nextVal === 1 ? new Date().toISOString() : null;

        await db.execute(
            `UPDATE ledgerEntries SET isReconciled = ?, reconciledAt = ? WHERE id = ?`,
            [nextVal, reconciledAt, id]
        );
    },

    async markManyReconciled(ids: string[]): Promise<void> {
        if (ids.length === 0) return;
        const db = await getDatabase();
        const now = new Date().toISOString();

        await db.execute('BEGIN TRANSACTION;');
        try {
            for (const id of ids) {
                await db.execute(
                    `UPDATE ledgerEntries SET isReconciled = 1, reconciledAt = ? WHERE id = ?`,
                    [now, id]
                );
            }
            await db.execute('COMMIT;');
        } catch (err) {
            await db.execute('ROLLBACK;');
            throw err;
        }
    }
};

export function calculateLedgerSummary(entries: any[]) {
    return entries.reduce(
        (acc, row) => {
        if (row.deltaCents >= 0) {
            acc.totalInCents += row.deltaCents;
        } else {
            acc.totalOutCents += Math.abs(row.deltaCents);
        }

        if (row.isReconciled === 1) {
            acc.reconciledNetCents += row.deltaCents;
        } else {
            acc.unreconciledNetCents += row.deltaCents;
        }

        acc.netCents += row.deltaCents;
        return acc;
        },
        { totalInCents: 0, totalOutCents: 0, netCents: 0, reconciledNetCents: 0, unreconciledNetCents: 0 }
    );
}