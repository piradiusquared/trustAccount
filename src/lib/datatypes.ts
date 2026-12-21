export type EntityId = string;
export type IsoDate = string;

export type LedgerTargetType = 'lease' | 'property' | 'owner';
export type LedgerKind = 'deposit' | 'payment' | 'expense' | 'withheld' | 'adjustment';
export type InvoiceStatus = 'unpaid' | 'paid' | 'reversed' | 'void';
export type RecordStatus = 'active' | 'inactive';

/**
 * Note:
 * ...Record: Full record which is saved into the sqlite db
 * Create...Input: Compact template used by forms
 * Empty...Form: Empty version used by forms in the app
 */

interface DetailedAddress {
    // Detailed address
    country: string;
    overseasAddress: string;
    unitNumber: string;
    streetNumber: string;
    streetName: string;
    suburb: string;
    state: string;
    postcode: string;
}

/*
Owner RECORD. Plus Owner fields for entry
*/
export interface OwnerRecord {
    id: EntityId;
    reference: string;
    title?: string;
    firstName: string;
    lastName?: string;
    email?: string;
    mobile?: string;
    postalAddress?: string;
    bankName?: string;
    accountName?: string;
    bsb?: string;
    accountNumber?: string;
    paymentRef?: string;
    notes?: string;
    status: RecordStatus;
    createdAt: IsoDate;
    updatedAt: IsoDate;
}

export interface CreateOwnerInput {
    reference: string;
    title?: string;
    firstName: string;
    lastName?: string;
    email?: string;
    mobile?: string;

    postalAddress?: string;
    bankName?: string;
    accountName?: string;
    bsb?: string;
    accountNumber?: string;
    paymentRef?: string;
    notes?: string;
}

export interface OwnerFormState extends DetailedAddress {
    reference: string;
    title: string;
    firstName: string;
    lastName: string;
    email: string;
    mobile: string;

    // Banking
    bankName?: string,
    accountName: string,
    bsb: string,
    accountNumber: string,
    paymentRef: string,

    // Notes
    notes?: string
};

export const EmptyOwnerForm: OwnerFormState = {
    reference: '',
    title: '-',
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',

    country: 'Australia',
    overseasAddress: '',
    unitNumber: '',
    streetNumber: '',
    streetName: '',
    suburb: '',
    state: '',
    postcode: '',

    // Banking
    bankName: '',
    accountName: '',
    bsb: '',
    accountNumber: '',
    paymentRef: '',

    notes: ''
};

/*
Property RECORD. Plus Property entry

Depends on an Owner
*/
export interface PropertyRecord {
    id: EntityId;
    reference: string;
    ownerId: EntityId;
    propertyType: string;
    rentFrequency: string;

    address: string;

    isFurnished: string;
    commissionRatePercent: string;
    adminFeeCents: number;
    backyardMaintenanceFeeCents: number;
    advertisementFeeCents: number;
    agreedSpendingLimitCents: number;
    notes?: string;

    status: RecordStatus;
    createdAt: IsoDate;
    updatedAt: IsoDate;
}

export interface CreatePropertyInput {
    reference: string;
    ownerId: string;
    propertyType: string;
    address: string;
    isFurnished: string;
    rentFrequency: string;
    commissionRatePercent: string;
    adminFeeCents: number;
    backyardMaintenanceFeeCents: number;
    advertisementFeeCents: number;
    agreedSpendingLimitCents: number;
    notes?: string;
}

export interface PropertyFormState extends DetailedAddress {
    reference: string;
    ownerId: string;
    propertyType: string;

    isFurnished: string;
    rentFrequency: string; // derived from property type use switch statement
    commissionRatePercent: string;
    adminFeeCents: number;
    backyardMaintenanceFeeCents: number;
    advertisementFeeCents: number;
    agreedSpendingLimitCents: number;
    notes?: string;
};

export const EmptyPropertyForm: PropertyFormState = {
    reference: '',
    ownerId: '',
    propertyType: 'Townhouse',

    overseasAddress: '', // unused
    unitNumber: '',
    streetNumber: '',
    streetName: '',
    suburb: '',
    state: '',
    postcode: '',
    country: '',

    isFurnished: 'false',
    rentFrequency: '',
    commissionRatePercent: '0',
    adminFeeCents: 0,
    backyardMaintenanceFeeCents: 0,
    advertisementFeeCents: 0,
    agreedSpendingLimitCents: 0,

    notes: ''
};


/*
Lease RECORD. Plus Lease entry

Depends on Property and Owner
*/
export interface LeaseRecord {
    id: EntityId;
    propertyId: EntityId;
    leaseTerm: string;
    startDate: IsoDate;
    endDate: IsoDate;
    rentFrequency: string;
    rentCents: number;
    bondCents: number;
    existingTenantCreditCents: number;
    tenantCount?: number;
    petsAllowed?: number;
    petCount?: number;
    notes?: string;
    actualMoveOutDate?: IsoDate;
    lettingFee?: string;
    status: RecordStatus;
    createdAt: IsoDate;
    updatedAt: IsoDate;
}


export interface CreateLeaseInput {
    // Note: status will automatically be set to "active" for a new lease
    propertyId: string;
    leaseTerm: string;
    startDate: string;
    endDate: string;
    rentFrequency: string;
    rentCents: number;
    bondCents: number;
    existingTenantCreditCents: number;
    tenantCount?: number;
    petsAllowed?: number;
    petCount?: number;
    notes?: string;
    actualMoveOutDate?: string;
    lettingFee?: string;
}

export const EmptyLeaseForm: CreateLeaseInput = {
    propertyId: '',
    leaseTerm: '',
    startDate: '',
    endDate: '',
    rentFrequency: '',
    rentCents: 0,
    bondCents: 0,
    existingTenantCreditCents: 0,
    tenantCount: 0,
    petsAllowed: 0,
    petCount: 0,
    notes: '',
    actualMoveOutDate: '',
    lettingFee: ''
}

// Used in pair with creating a lease
export interface CreateTenantInput {
    firstName: string;
    lastName?: string;
    email?: string;
    mobile?: string;
    notes?: string;
}

export const EmptyTenantForm: CreateTenantInput = {
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    notes: ''
}

/**
 * Rent management. Record, input, empty
 * Used in the background and by the lease page
 */
export interface PaymentRecord {
    id: EntityId;
    leaseId: EntityId;
    creditCents: number;
    rentFrequency: string;
    startDate: string;
    endDate: string;
    paidTo: string;
    daysLeft: number;
    weeklyDueCents: number;
    leaseRemainCents: number;

    createdAt: IsoDate;
    updatedAt: IsoDate;
}

export interface CreatePaymentInput {
    creditCents: number;
    rentFrequency: string;
    startDate: string;
    endDate: string;
    paidTo: string;
    daysLeft: number;
    weeklyDueCents: number;
    leaseRemainCents: number;
}

export const EmptyRentForm: CreatePaymentInput = {
    creditCents: 0,
    rentFrequency: '',
    startDate: '',
    endDate: '',
    paidTo: '',
    daysLeft: 0,
    weeklyDueCents: 0,
    leaseRemainCents: 0
}

/**
 * 
 * leaseid: get from dropdown selection like property selecting owner
 * processrent function: extract payment record, use leaseid to find rent associated (guarantee 1)
 * 
 * 
 */
export interface PaymentRecord {
    leaseId: EntityId;
    paymentCents: number;
    paymentDate: string;
    reason: string;

    createdAt: IsoDate;
    updatedAt: IsoDate;
}

export interface PaymentInput {
    paymentCents: number;
    leaseId: string;
    paymentDate: string;
    reason: string;
}

export const EmptyPaymentForm: PaymentInput = {
    paymentCents: 0,
    leaseId: '',
    paymentDate: '',
    reason: ''
}

/**
 * Reconciliation data entry (named ledgers)
 */
export interface LedgerRecord {
    id: EntityId;
    targetType: string;
    targetId: EntityId;
    kind: string;
    amountCents: number;
    deltaCents: number;
    paymentDate: string;
    note: string;
    isReconciled: number;
    
    createdAt: IsoDate;
}
