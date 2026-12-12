import { EmptyPaymentForm, RentRecord, PaymentInput, LeaseRecord } from '../../lib/datatypes'
import { SubmitEventHandler, useEffect, useState } from 'react'
import { paymentService } from '../../services/paymentService';
import { useForm } from '../../services/utils';
import { leaseService } from '../../services/leaseService';

/**
 * Payment HTML
 * Provides overview of upcoming due rents
 * @returns HTML page of payments
 */
export function Payment() {
    const [rents, setRent] = useState<RentRecord[]>([]);
    useEffect(() => {
        paymentService.getAll().then(setRent);
    })

    const [leaseList, setLeases] = useState<LeaseRecord[]>([]);
    useEffect(() => {
        leaseService.getActive().then(setLeases);
    })

    const { form, setForm, handleChange } = useForm(EmptyPaymentForm);

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        const paymentCents = form.paymentCents * 100;

        // const payload: PaymentInput = {
        //     paymentCents : paymentCents,
        //     reason : form.reason.trim(),
        //     paymentDate: form.paymentDate.trim(),
        //     leaseId : form.leaseId.trim()
        // }

        try {
            const newPayment = await paymentService.processRent(form.leaseId, paymentCents, form.paymentDate);
            console.log('[Frontend] Successful payment: ', newPayment);
            setForm(EmptyPaymentForm);
        } catch (error) {
            console.error("failed to process payment: ?", error);
        }
    }

    return (
        <div className="content-container">
            <header className="content-header">
                <h1>Payment</h1>
                {/* <Link className='new-entry' to='/payment/new-payment'>New Payment</Link> */}
            </header>

            <div className="card-active">
                <h2>Current rent records</h2>
                <table className='content-table'>
                    <thead>
                        <tr>
                            <th className='content-table-th'>Property ref</th>
                            <th className='content-table-th'>Weekly due</th>
                            <th className='content-table-th'>Credit cents</th>
                            <th className='content-table-th'>Days of lease remaining</th>
                            <th className='content-table-th'>Lease remaining</th>
                            <th className='content-table-th'>Paid to</th>
                            <th className='content-table-th'>Rent per week cents</th>
                            <th className='content-table-th'>Rent pay frequency</th>
                        </tr>
                    </thead>

                    <tbody>
                        {rents.map(rent => (
                            <tr key={rent.daysLeft}>
                                <td className='content-table-td'>{}</td>
                                <td className='content-table-td'>{rent.amountDueCents}</td>
                                <td className='content-table-td'>{rent.creditCents}</td>
                                <td className='content-table-td'>{rent.daysLeft}</td>
                                <td className='content-table-td'>{rent.leaseRemainCents}</td>
                                <td className='content-table-td'>{rent.paidTo}</td>
                                <td className='content-table-td'>{rent.rentCents}</td>
                                <td className='content-table-td'>{rent.rentFrequency}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <h1>New payment</h1>
            <div className="content-form-flex">
                <form className='content-form' onSubmit={handleSubmit}>
                    <div className="content-form-flex">
                        <label>
                            <span>Lease Reference</span>
                            <select name="leaseId" value={form.leaseId} onChange={handleChange} required>
                                <option value="">-- Select a Lease --</option>
                                {/* TODO: join property ref to leases, use property reference for readabilty */}
                                {leaseList.map((lease) => (
                                    <option key={lease.id} value={lease.id}>
                                        {(lease as any).propertyRef}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            <span>Payment Amount (dollars)</span>
                            <input name="paymentCents" onChange={handleChange}></input>
                        </label>

                        <label>
                            <span>Payment Date</span>
                            <input type="date" name="paymentDate" onChange={handleChange}></input>
                        </label>

                        <label>
                            <span>Payment Reason</span>
                            <input name="reason" onChange={handleChange}></input>
                        </label>
                    </div>
                    
                    <div className="content-form-actions">
                        <button type='submit' className='drop-right'>
                            Submit Payment
                        </button>
                    </div>
                </form>
                
            </div>
        </div>
    )
}

// export function NewPayment() {
//     return (
//         <div className="content-container">
//             <header className="content-header">
//                 <h1>New Payment</h1>
//                 <Link className='new-entry' to='/payment'>Back</Link>
//             </header>
//         </div>
//     )
// }