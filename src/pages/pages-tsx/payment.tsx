import { EmptyPaymentForm, PaymentRecord, PaymentInput, LeaseRecord } from '../../lib/datatypes'
import { SubmitEventHandler, useEffect, useState } from 'react'
import { paymentService } from '../../services/paymentService';
import { getDaysRemaining, useForm } from '../../services/utils';
import { leaseService } from '../../services/leaseService';

/**
 * Payment HTML
 * Provides overview of upcoming due payments
 * @returns HTML page of payments
 */
export function Payment() {
    const [payments, setPayments] = useState<PaymentRecord[]>([]);
    useEffect(() => {
        paymentService.getAll().then(setPayments);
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
            (document.getElementById("new-payment-form") as HTMLFormElement).reset(); // reset form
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
                            <th className='content-table-th'>Weekly due (dollars)</th>
                            <th className='content-table-th'>Credit cents (dollars)</th>
                            <th className='content-table-th'>Days of lease remaining</th>
                            <th className='content-table-th'>Lease remaining (dollars)</th>
                            <th className='content-table-th'>Paid to</th>
                            <th className='content-table-th'>Rent pay frequency</th>
                        </tr>
                    </thead>

                    <tbody>
                        {payments.map((payment) => {
                            const daysLeft = getDaysRemaining(payment.paidTo);
                            return (
                            <tr key={payment.daysLeft}>
                                <td className='content-table-td'>{(payment as any).reference}</td>
                                <td className='content-table-td'>{payment.weeklyDueCents / 100}</td>
                                <td className='content-table-td'>{payment.creditCents / 100}</td>
                                <td className='content-table-td' style={{color: daysLeft < 0 ? 'red' : 'inherit'}}>{daysLeft}</td>
                                <td className='content-table-td'>{payment.leaseRemainCents / 100}</td>
                                <td className='content-table-td'>{payment.paidTo}</td>
                                <td className='content-table-td'>{payment.rentFrequency}</td>
                            </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <h1>New payment</h1>
            <div className="content-form-flex">
                <form className='content-form' id="new-payment-form" onSubmit={handleSubmit}>
                    <div className="content-form-flex">
                        <label>
                            <span>Lease Reference</span>
                            <select name="leaseId" value={form.leaseId} onChange={handleChange} required>
                                <option value="">-- Select a Lease --</option>
                                {leaseList.map((lease) => (
                                    <option key={lease.id} value={lease.id}>
                                        {(lease as any).propertyRef}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            <span>Payment Amount (dollars)</span>
                            <input name="paymentCents" onChange={handleChange} required></input>
                        </label>

                        <label>
                            <span>Payment Date</span>
                            <input type="date" name="paymentDate" onChange={handleChange} required></input>
                        </label>

                        <label>
                            <span>Payment Reason</span>
                            <input name="reason" onChange={handleChange} required></input>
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