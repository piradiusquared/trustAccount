import { Link } from 'react-router'
import { RentRecord } from '../../lib/datatypes'
import { useEffect, useState } from 'react'
import { rentManager } from '../../services/rentManager';

/**
 * Payment HTML
 * Provides overview of upcoming due rents
 * @returns HTML page of payments
 */
export function Payment() {
    const [rents, setRent] = useState<RentRecord[]>([]);
    useEffect(() => {
        rentManager.getAll().then(setRent);
    })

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

            <div className="card-active">
                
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