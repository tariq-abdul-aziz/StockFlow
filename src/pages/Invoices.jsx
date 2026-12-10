import React, { useEffect, useState } from "react";
import { FilePlusCorner, Eye } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { getInvoices } from "../services/firestoreService";

const Invoices = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchInvoices = async () => {
      if (!currentUser?.uid) {
        if (isMounted) setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const data = await getInvoices(currentUser.uid);
        if (isMounted) {
          setInvoices(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to fetch invoices:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchInvoices();
    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  const filteredInvoices = invoices.filter((inv) => {
    const search = searchTerm.trim().toLowerCase();
    const phone = String(inv.customer?.phone || "").toLowerCase();

    const matchesSearch =
      !search ||
      inv.invoiceNumber?.toLowerCase().includes(search) ||
      inv.customer?.customerName?.toLowerCase().includes(search) ||
      phone.includes(search);

    const matchesStatus = statusFilter === "" || inv.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (value) => {
    if (!value) return "-";
    if (typeof value?.toDate === "function") {
      return value.toDate().toLocaleDateString("en-IN");
    }
    return String(value);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <Link
          to="/dashboard"
          className="text-sm text-gray-500 hover:text-gray-900"
        >
          ← Back to Dashboard
        </Link>

        <div className="mb-6 mt-2">
          <h1 className="text-2xl font-semibold text-gray-900">Invoices</h1>
          <p className="mt-1 text-sm text-gray-500">
            Search and manage all invoices
          </p>
        </div>

        <section className="bg-white border border-gray-200 rounded-xl">
          <div className="p-4 sm:p-5 border-b border-gray-200 flex gap-5 items-center">
            <h2 className="text-base font-semibold text-gray-900">INVOICES</h2>
            <Link
              to="/invoices/create"
              className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-blue-700 flex gap-1 items-center"
            >
              <FilePlusCorner size={18} color="#045DC9" />
              Create Invoice
            </Link>
          </div>

          <div className="p-4 sm:p-5 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search invoice / customer / phone"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-gray-400"
            />

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-white"
              >
                <option value="">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-medium">
                <tr>
                  <th className="text-left px-5 py-3">Invoice #</th>
                  <th className="text-left px-5 py-3">Customer</th>
                  <th className="text-left px-5 py-3">Date</th>
                  <th className="text-right px-5 py-3">Amount</th>
                  <th className="text-center px-5 py-3">Status</th>
                  <th className="text-center px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-5 py-8 text-center text-gray-500"
                    >
                      Loading invoices...
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-5 py-8 text-center text-gray-500"
                    >
                      No invoices found. Click &quot;Create Invoice&quot; to add
                      one.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv, idx) => (
                    <tr
                      key={inv.id || inv.invoiceNumber || idx}
                      onClick={() => navigate(`/invoices/${inv.invoiceNumber}`)}
                      className="hover:bg-gray-50 cursor-pointer"
                    >
                      <td className="px-5 py-4 font-mono font-medium text-gray-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        {inv.customer?.customerName || "Walk-in Customer"}
                      </td>
                      <td className="px-5 py-4 text-gray-500">
                        {formatDate(inv.invoiceDate)}
                      </td>
                      <td className="px-5 py-4 text-right font-medium text-gray-900">
                        ₹
                        {Number(inv.total || 0).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            inv.status === "Paid"
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                              : "bg-amber-50 text-amber-600 border border-amber-100"
                          }`}
                        >
                          {inv.status || "Pending"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/invoices/${inv.invoiceNumber}`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition cursor-pointer shadow-xs"
                        >
                          <Eye size={14} className="text-gray-500" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Invoices;
