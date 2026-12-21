import { ChangeEvent, useState } from "react";

/* -----------------------------------------------------------------------------
Functions used for pre-processing the form data. 
*/


/**
 * Shared function for converting bool to int for sqlite
 * > Note: Deprecated
 * @param raw form
 * @returns processed form only containing int
 */
export function mapLeaseFromDb(raw: any): any {
    return {
        ...raw,
        petsAllowed: raw.petsAllowed === undefined ? undefined : raw.petsAllowed === 0,
    };
}

/**
 * Gets local ISO string according to current timezone
 * @returns local iso time
 */
export function getLocalIsoString(): string {
    const date = new Date();
    const timezoneOffset = date.getTimezoneOffset() * 60000;
    const localDate = new Date(date.getTime() - timezoneOffset);

    return localDate.toISOString().slice(0, -1);
}


// safely add days to a "YYYY-MM-DD" string (e.g. for processRent)
export function addDaysToDateString(dateStr: string, days: number): string {
    const [year, month, day] = dateStr.split('-').map(Number);
    const utcDate = new Date(Date.UTC(year, month - 1, day + days));

    return utcDate.toISOString().slice(0, 10); // Always returns "YYYY-MM-DD"
}

// safely calculate days remaining from "YYYY-MM-DD" against today's local calendar date
export function getDaysRemaining(targetDateStr: string): number {
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

    // Expects "YYYY-MM-DD" (e.g., "2026-12-28")
    const [year, month, day] = targetDateStr.slice(0, 10).split('-').map(Number);
    const targetUtc = Date.UTC(year, month - 1, day - 7);

    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    return Math.round((targetUtc - todayUtc) / MS_PER_DAY);
}



/**
 * Combines detailed address components into a single address.  
 * Overseas address is optional
 * @param form raw form
 * @returns form with compressed address for displaying only
 */
export function formatPostalAddress(form: any): string {
    if (form.country !== "Australia") {
        return `${form.overseasAddress}, ${form.country}`;
    }

    // For Australian addresses, build the string step-by-step
    const unit = form.unitNumber ? `Unit/Room ${form.unitNumber}, ` : '';
    const street = `${form.streetNumber} ${form.streetName}`.trim();
    const location = `${form.suburb} ${form.state} ${form.postcode}`.trim();

    // Combine them, filtering out any empty parts
    return [unit + street, location, form.country]
        .filter(part => part.trim() !== '')
        .join(', ');
}

/* -----------------------------------------------------------------------------
Shared form behaviour functions.
*/

/*
Hook used for creating and managing forms. 
*/
/**
 * Hook to create and manage forms. Compatible with any form
 * @param initial form type (any)
 * @param processChange function accepting any generic form field, and updates
 * @returns form, setform function and generic handlechange function
 */
export function useForm<T extends object>(
    initial: T,
    processChange?: (
        nextState: T,
        field: string
    ) => T
) {
    const [form, setForm] = useState<T>(initial);

    function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
        // const target = event.target as HTMLInputElement | HTMLSelectElement;
        const { name, value } = event.target;

        setForm((current) => {
            const nextState = {
                ...current,
                [name]: value,
            }
            // if ('bondCents' in nextState && name === 'rentCents') {
            //     const rentValue = parseFloat(value);
            //     (nextState as any).bondCents = !isNaN(rentValue) && rentValue > 0 ? (rentValue * 4) : 0;
            // }
            return processChange ? processChange(nextState, name) : nextState;
        })
    }
    return { form, setForm, handleChange };
}


/**
 * Based on *useForm*, but stored as an array (used by tenants)
 * @param initial form type (any)
 * @param maxEntries maximum entries in array (fixed memory)
 * @returns form array. Functions: set form arr, add entry, remove entry, handle entry change
 */
export function useFormArray<T extends object>(initial: T, maxEntries: number) {
    const [ formArr, setFormArr ] = useState<T[]>([{ ...initial }]);

    function addEntry() {
        if (formArr.length < maxEntries) {
            setFormArr((prev) => [
                ...prev,
                { ...initial }
            ]);
        }
    };

    // Add in popup to confirm with user
    function removeEntry(removeIdx: number) {
        if (formArr.length > 1) {
            setFormArr((prev) => prev.filter((_, i) => i !== removeIdx));
        }
    };

    function handleEntryChange<K extends keyof T>(idx: number, field: keyof typeof initial, value: T[K]) {
        setFormArr((prev) => {
            const updated = [...prev];
            updated[idx] = { ...updated[idx], [field]: value};
            return updated
        })
    };

    return { formArr, setFormArr, addEntry, removeEntry, handleEntryChange };
}

// Imports for below
// Changing the activity of an entry
import { useEffect, useCallback } from "react";
import { EntityId, LedgerRecord, RecordStatus } from "../lib/datatypes";

export interface StatusRec {
    id: EntityId;
    status: RecordStatus;
}

export interface IsStatusService<T> {
    getActive(): Promise<T[]>;
    getInactive(): Promise<T[]>;
    updateStatus(id: string, status: any): Promise<void>;
}

/**
 * Fetches data required by a specific service (i.e. lease, property)
 * @param service generic service 
 * @returns array of functions for activity, loading and error if applicable
 */
export function useData<T extends StatusRec>(service: IsStatusService<T>) {

    const [active, setActiveItems] = useState<T[]>([]);
    const [inactive, setInactiveItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    // Use useCallback so we can safely include this in useEffect dependencies
    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [active, inactive] = await Promise.all([
            service.getActive(),
            service.getInactive(),
            ]);
            setActiveItems(active);
            setInactiveItems(inactive);
            setError(null);
        } catch (err) {
            setError(err as Error);
        } finally {
            setLoading(false);
        }
    }, [service]);

    // Toggle status dynamically
    const toggleStatus = async (id: string, currentStatus: string, inactiveValue: string = 'inactive') => {
        const nextStatus = currentStatus === 'active' ? inactiveValue : 'active';
        try {
            await service.updateStatus(id, nextStatus);
            await fetchAll(); // Auto-reload the lists on success
        } catch (err) {
            console.error('Failed to toggle status:', err);
            throw err;
        }
    };

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    return { active, inactive, loading, error, refresh: fetchAll, toggleStatus };
}

    // reconciliation, havent put in the ledger records as a data table format
export function convertLedgerToCsv(rows: LedgerRecord[]): string {
    const headers = ['Date', 'Kind', 'Amount ($)', 'Reconciled', 'Note'];
    
    const lines = rows.map((row) => [
        row.paymentDate,
        row.kind,
        (row.amountCents / 100).toFixed(2),
        (row as any).isReconciled ? 'Yes' : 'No',
        `"${(row.note || '').replace(/"/g, '""')}"` // Escape quotes for CSV safety
    ].join(','));

    return [headers.join(','), ...lines].join('\n');
}