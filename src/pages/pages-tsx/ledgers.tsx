import { Link, useNavigate } from "react-router";

import { ledgerService } from "../../services/ledgerService";
import { useEffect, useState } from "react";
import { LeaseRecord, LedgerRecord } from "../../lib/datatypes";
import { leaseService } from "../../services/leaseService";

export function Ledgers() {

    const [leases, setLeases] = useState<LeaseRecord[]>([]);
    useEffect(() => {
        leaseService.getActive().then(setLeases);
    })

    const [ledgers, setLedgers] = useState<LedgerRecord[]>([]);
    useEffect(() => {
        ledgerService.getEntries().then(setLedgers);
    })


    return (
        <section className="content-container">
            <header className="content-header">
                <h1>Ledgers</h1>
            </header>

            <div className="card-active">
                <h2>Current ledger entries</h2>
                <table className="content-table">
                    <thead>
                        <tr>
                            <th className="content-table-th">Property Ref</th>
                            <th className="content-table-th">Tenant</th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr>
                            <td className="content-table-td">Table data</td>
                        </tr>
                    </tbody>
                </table>
            </div>

        </section>
    )
}