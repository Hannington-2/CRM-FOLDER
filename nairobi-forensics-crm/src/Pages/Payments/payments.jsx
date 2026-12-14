// src/Pages/Payments/payments.jsx
import { useState, useEffect } from 'react';
import { FaSearch, FaMoneyBillWave, FaPlus, FaTimes, FaSyncAlt } from 'react-icons/fa';
import { apiFetch } from '../../utils/api';
import './payments.css';
import { FaFileExcel } from 'react-icons/fa';
import { downloadExcel } from '../../utils/excelDownload';
import { useNotifications } from '../../context/NotificationContext';
import LoadingSpinner from '../../Components/LoadingSpinner/LoadingSpinner';
import PaymentModal from '../Invoices/PaymentModal';

const getOutstandingBalance = (invoice) => {
    const total = Number(invoice.total || 0);
    const totalCredited = Number(invoice.totalCredited || 0);
    const storedNetTotal = Number(invoice.netTotal);
    const netTotal = Number.isFinite(storedNetTotal) &&
        (storedNetTotal > 0 || total === 0 || totalCredited >= total)
        ? storedNetTotal
        : Math.max(0, total - totalCredited);
    const calculatedBalance = Math.max(0, netTotal - Number(invoice.totalPaid || 0));
    const storedBalance = Number(invoice.balance || 0);

    const hasTotalData = invoice.netTotal !== undefined || invoice.total !== undefined;
    return hasTotalData ? calculatedBalance : Math.max(0, storedBalance);
};

const Payments = () => {
    const [payments, setPayments] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [search, setSearch] = useState('');
    const [methodFilter, setMethodFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { showToast } = useNotifications();
    const [invoicePickerOpen, setInvoicePickerOpen] = useState(false);
    const [availableInvoices, setAvailableInvoices] = useState([]);
    const [invoicesLoading, setInvoicesLoading] = useState(false);
    const [invoiceError, setInvoiceError] = useState('');
    const [selectedInvoice, setSelectedInvoice] = useState(null);

    const load = async () => {
        try {
            setLoading(true);
            const data = await apiFetch('/payments');
            setPayments(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const loadAvailableInvoices = async () => {
        setInvoicesLoading(true);
        setInvoiceError('');
        try {
            const invoices = await apiFetch('/invoices');
            setAvailableInvoices(invoices
                .filter(invoice => invoice.status !== 'cancelled')
                .map(invoice => ({
                    ...invoice,
                    balance: getOutstandingBalance(invoice)
                }))
                .filter(invoice => invoice.balance > 0));
        } catch (err) {
            setInvoiceError(err.message || 'Could not load invoices.');
        } finally {
            setInvoicesLoading(false);
        }
    };

    const openInvoicePicker = () => {
        setInvoicePickerOpen(true);
        loadAvailableInvoices();
    };

    useEffect(() => { load(); }, []);

    // Filter
    useEffect(() => {
        let result = [...payments];
        if (methodFilter !== 'all') {
            result = result.filter(p => p.method === methodFilter);
        }
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(p =>
                p.paymentNumber?.toLowerCase().includes(q) ||
                p.client?.name?.toLowerCase().includes(q) ||
                p.invoice?.invoiceNumber?.toLowerCase().includes(q) ||
                p.reference?.toLowerCase().includes(q)
            );
        }
        setFiltered(result);
    }, [search, methodFilter, payments]);

    const formatKES = (amount) =>
        `KES ${Number(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;

    const formatDate = (date) =>
        new Date(date).toLocaleDateString('en-KE', {
            day: '2-digit', month: 'short', year: 'numeric'
        });

    const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
    const [exporting, setExporting] = useState(false);

    const handleExportAll = async () => {
        setExporting(true);
        try {
            await downloadExcel(
                '/exports/payments',
                `All-Clients-Payments-${new Date().toISOString().split('T')[0]}.xlsx`
            );
            showToast({
                type: 'ui_success',
                title: 'Excel exported',
                message: 'The payments report was downloaded.'
            });
        } catch (err) {
            showToast({
                type: 'ui_error',
                title: 'Export failed',
                message: err.message || 'Could not export to Excel'
            });
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="payments-page">
                <div className="page-header">
                    <div>
                        <h1>Payments</h1>
                        <p>All payments recorded across invoices</p>
                    </div>
                    <button
                        className="btn-export-excel"
                        onClick={handleExportAll}
                        disabled={exporting}
                    >
                        <FaFileExcel /> {exporting ? 'Generating...' : 'Export to Excel'}
                    </button>
                    <button
                        className="btn-payment"
                        onClick={openInvoicePicker}
                    >
                        <FaPlus /> Add Payment
                    </button>
            </div>

            {/* Summary */}
            <div className="invoice-stats">
                <div className="mini-stat green">
                    <span className="mini-label">Total Payments</span>
                    <span className="mini-value">{payments.length}</span>
                </div>
                <div className="mini-stat green">
                    <span className="mini-label">Total Amount</span>
                    <span className="mini-value">{formatKES(totalAmount)}</span>
                </div>
            </div>

            {/* Toolbar */}
            <div className="toolbar">
                <div className="search-box">
                    <FaSearch />
                    <input
                        type="text"
                        placeholder="Search by payment #, client, invoice, or reference..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <select
                    className="filter-select"
                    value={methodFilter}
                    onChange={(e) => setMethodFilter(e.target.value)}
                >
                    <option value="all">All Methods</option>
                    <option value="mpesa">M-Pesa</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                    <option value="card">Card</option>
                    <option value="other">Other</option>
                </select>
                <span className="result-count">
                    {filtered.length} {filtered.length === 1 ? 'payment' : 'payments'}
                </span>
            </div>

            {/* Table */}
            <div className="panel">
                {loading ? (
                    <LoadingSpinner label="Loading payments..." />
                ) : error ? (
                    <p className="empty-state error">{error}</p>
                ) : filtered.length === 0 ? (
                    <div className="empty-state">
                        <FaMoneyBillWave size={40} />
                        <p>No payments found.</p>
                    </div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Payment #</th>
                                <th>Date</th>
                                <th>Client</th>
                                <th>Invoice</th>
                                <th>Method</th>
                                <th>Reference</th>
                                <th style={{ textAlign: 'right' }}>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(p => (
                                <tr key={p._id}>
                                    <td><strong>{p.paymentNumber}</strong></td>
                                    <td>{formatDate(p.paymentDate)}</td>
                                    <td>{p.client?.name || '—'}</td>
                                    <td>{p.invoice?.invoiceNumber || '—'}</td>
                                    <td style={{ textTransform: 'capitalize' }}>
                                        {(p.method || '').replace('_', ' ')}
                                    </td>
                                    <td>{p.reference || '—'}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        <strong>{formatKES(p.amount)}</strong>
                                    </td>
                                    <td>
                                        <span className={`status-badge ${p.status === 'active' ? 'paid' : 'cancelled'}`}>
                                            {p.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {invoicePickerOpen && (
                <div
                    className="payment-picker-backdrop"
                    onClick={() => setInvoicePickerOpen(false)}
                >
                    <section
                        className="payment-invoice-picker"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="payment-picker-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="payment-picker-header">
                            <div>
                                <h2 id="payment-picker-title">Choose an invoice</h2>
                                <p>Select the invoice this payment should be applied to.</p>
                            </div>
                            <div className="payment-picker-header-actions">
                                <button
                                    type="button"
                                    className="payment-picker-refresh"
                                    onClick={loadAvailableInvoices}
                                    disabled={invoicesLoading}
                                >
                                    <FaSyncAlt /> Refresh
                                </button>
                                <button
                                    type="button"
                                    className="payment-picker-close"
                                    onClick={() => setInvoicePickerOpen(false)}
                                    aria-label="Close invoice selection"
                                >
                                    <FaTimes />
                                </button>
                            </div>
                        </div>

                        <div className="payment-picker-list">
                            {invoicesLoading ? (
                                <LoadingSpinner label="Loading invoices..." />
                            ) : invoiceError ? (
                                <p className="payment-picker-message error">{invoiceError}</p>
                            ) : availableInvoices.length === 0 ? (
                                <p className="payment-picker-message">
                                    No invoices have an outstanding balance. Create an invoice before recording a payment.
                                </p>
                            ) : (
                                availableInvoices.map(invoice => (
                                    <button
                                        type="button"
                                        className="payment-invoice-option"
                                        key={invoice._id}
                                        onClick={() => {
                                            setSelectedInvoice(invoice);
                                            setInvoicePickerOpen(false);
                                        }}
                                    >
                                        <span>
                                            <strong>{invoice.invoiceNumber}</strong>
                                            <small>{invoice.client?.name || 'Unknown client'}</small>
                                        </span>
                                        <span className="payment-invoice-balance">
                                            Balance {formatKES(invoice.balance)}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    </section>
                </div>
            )}

            {selectedInvoice && (
                <PaymentModal
                    invoice={selectedInvoice}
                    onClose={() => setSelectedInvoice(null)}
                    onSuccess={() => {
                        setSelectedInvoice(null);
                        load();
                    }}
                />
            )}
        </div>
    );
};

export default Payments;