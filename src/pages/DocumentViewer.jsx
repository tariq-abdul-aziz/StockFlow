import React, { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  Printer,
  Share2,
  Download,
  CheckCircle,
} from "lucide-react";
import html2pdf from "html2pdf.js";
import { useAuth } from "../context/AuthContext";
import {
  getInvoices,
  getProformas,
  getBusinessSetting,
  updateInvoiceStatus,
} from "../services/firestoreService";

const DocumentViewer = ({ type = "invoice" }) => {
  const { id } = useParams();
  const { currentUser } = useAuth();
  const documentRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  const isProforma = type === "proforma";
  const label = isProforma ? "Pro Forma" : "Invoice";
  const backPath = isProforma ? "/proforma" : "/invoices";
  const backLabel = isProforma ? "Back to Pro Forma" : "Back to Invoices";

  useEffect(() => {
    const fetchDoc = async () => {
      if (!currentUser?.uid) return;
      try {
        const settings = await getBusinessSetting(currentUser.uid);
        setBusiness(settings);

        if (isProforma) {
          const all = await getProformas(currentUser.uid);
          const matched = all.find(
            (pf) =>
              pf.details?.proformaNumber === id || String(pf.id) === String(id),
          );
          setDoc(matched || null);
        } else {
          const all = await getInvoices(currentUser.uid);
          const matched = all.find(
            (inv) => inv.invoiceNumber === id || String(inv.id) === String(id),
          );
          setDoc(matched || null);
        }
      } catch (err) {
        console.error(`Failed to fetch ${label}:`, err);
      } finally {
        setLoading(false);
      }
    };
    fetchDoc();
  }, [currentUser, id, isProforma, label]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <p className="text-sm text-gray-500">
          Loading {label.toLowerCase()}...
        </p>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
        <h2 className="text-xl font-semibold text-gray-800">
          {label} Not Found
        </h2>
        <p className="text-sm text-gray-500 mt-2">
          The {label.toLowerCase()} with reference{" "}
          <span className="font-mono">{id}</span> does not exist.
        </p>
        <Link
          to={backPath}
          className="mt-4 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm"
        >
          {backLabel}
        </Link>
      </div>
    );
  }

  // Read fields directly from either Invoice or Pro Forma structure
  const docNumber = isProforma
    ? doc.details?.proformaNumber
    : doc.invoiceNumber;
  const issueDate = isProforma ? doc.details?.issueDate : doc.invoiceDate;
  const secondDate = isProforma ? doc.details?.validUntil : doc.dueDate;
  const status = isProforma ? "Quotation" : doc.status || "Pending";

  const subtotal = Number(doc.subtotal ?? doc.subTotal ?? 0);
  const taxAmount = Number(
    doc.taxAmount ??
      doc.items?.reduce((sum, item) => {
        const lineBase =
          (Number(item.quantity) || 0) * (Number(item.rate) || 0);
        return sum + (lineBase * Number(item.gst ?? doc.taxRate ?? 0)) / 100;
      }, 0) ??
      0,
  );
  const total = Number(doc.total ?? subtotal + taxAmount);

  const handleMarkAsPaid = async () => {
    if (!currentUser?.uid || !doc || isProforma) return;
    const targetId = String(doc.id || doc.invoiceNumber);
    try {
      await updateInvoiceStatus(currentUser.uid, targetId, "Paid");
      setDoc((prev) => ({ ...prev, status: "Paid" }));
    } catch (err) {
      console.error("Failed to mark invoice as paid:", err);
      alert("Failed to update status: " + err.message);
    }
  };

  const handleDownloadPdf = async () => {
    if (!documentRef.current || isDownloading) return;
    try {
      setIsDownloading(true);
      const element = documentRef.current;

      const opt = {
        margin: 10,
        filename: `${docNumber || label}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          onclone: (clonedDoc) => {
            clonedDoc.querySelectorAll("*").forEach((el) => {
              const style = clonedDoc.defaultView.getComputedStyle(el);
              if (style.color.includes("oklch")) el.style.color = "#111827";
              if (style.backgroundColor.includes("oklch")) {
                el.style.backgroundColor = "#ffffff";
              }
              if (style.borderColor.includes("oklch")) {
                el.style.borderColor = "#d1d5db";
              }
            });
          },
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };
      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      console.error("PDF download failed:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    const shareData = {
      title: `${label} ${docNumber}`,
      text: `${label} ${docNumber} for ${doc.customer?.customerName || "Customer"}`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert(`${label} link copied to clipboard!`);
      }
    } catch (err) {
      console.error("Share failed:", err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8 print:p-0 print:bg-white">
      {/* Top Controls Bar - Hidden on print */}
      <div className="max-w-4xl mx-auto mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          to={backPath}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={16} /> {backLabel}
        </Link>

        <div className="flex items-center gap-3">
          {!isProforma && status !== "Paid" && (
            <button
              type="button"
              onClick={handleMarkAsPaid}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition cursor-pointer shadow-xs"
            >
              <CheckCircle />
              Mark As Paid
            </button>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 bg-white rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer shadow-sm"
          >
            <Share2 size={16} /> Share
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 bg-white rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer shadow-sm disabled:opacity-50"
          >
            <Download size={16} />
            {isDownloading ? "Downloading..." : "Download PDF"}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition cursor-pointer shadow-sm"
          >
            <Printer size={16} /> Print
          </button>
        </div>
      </div>

      {/* Document Canvas */}
      <div
        ref={documentRef}
        className="max-w-4xl mx-auto bg-white border border-gray-700 rounded-xl p-8 sm:p-12 shadow-sm print:shadow-none print:border-none print:p-0 print:max-w-full"
      >
        {/* Header */}
        <div className="flex justify-between items-start border-b border-gray-200 pb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
              {business?.companyName || "StockFlow"}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              {business?.tagline || "Invoice & Inventory Solutions"}
            </p>
            {business?.gstin && (
              <p className="text-xs font-mono text-gray-600 mt-1">
                GSTIN: {business.gstin}
              </p>
            )}
            {business?.address && (
              <p className="text-xs text-gray-500 mt-1 max-w-xs whitespace-pre-line">
                {business.address}
              </p>
            )}
            {(business?.phone || business?.email) && (
              <p className="text-xs text-gray-500 mt-1">
                {[business.phone, business.email].filter(Boolean).join(" • ")}
              </p>
            )}
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold tracking-wider uppercase text-gray-400">
              {label}
            </span>
            <h2 className="text-2xl font-mono font-bold text-gray-900 mt-0.5">
              {docNumber}
            </h2>
            <span
              className={`inline-block mt-2 text-xs px-2.5 py-0.5 rounded-full font-medium ${
                status === "Paid"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              {status}
            </span>
          </div>
        </div>

        {/* Meta & Customer Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-8 border-b border-gray-200 text-sm">
          <div>
            <h3 className="font-semibold text-gray-400 uppercase text-xs tracking-wider mb-2">
              {isProforma ? "Quotation For" : "Billed To"}
            </h3>
            <p className="font-bold text-gray-900 text-base">
              {doc.customer?.customerName || "Walk-in Customer"}
            </p>
            {doc.customer?.phone && (
              <p className="text-gray-600 mt-1">Phone: {doc.customer.phone}</p>
            )}
            {doc.customer?.email && (
              <p className="text-gray-600">Email: {doc.customer.email}</p>
            )}
            {doc.customer?.gstin && (
              <p className="text-gray-600 font-mono mt-0.5">
                GSTIN: {doc.customer.gstin}
              </p>
            )}
            {doc.customer?.billingAddress && (
              <p className="text-gray-600 mt-1 whitespace-pre-line">
                {doc.customer.billingAddress}
              </p>
            )}
          </div>

          <div className="sm:text-right space-y-1.5">
            <div>
              <span className="text-gray-500">{label} Number: </span>
              <span className="font-medium text-gray-900">
                {docNumber || "-"}
              </span>
            </div>
            <div>
              <span className="text-gray-500">
                {isProforma ? "Issue Date: " : "Invoice Date: "}
              </span>
              <span className="font-medium text-gray-900">
                {issueDate || "-"}
              </span>
            </div>
            <div>
              <span className="text-gray-500">
                {isProforma ? "Valid Until: " : "Due Date: "}
              </span>
              <span className="font-medium text-gray-900">
                {secondDate || "-"}
              </span>
            </div>
          </div>
        </div>

        {/* Item Table */}
        <div className="py-8 border-b border-gray-200 uppercase overflow-x-auto">
          <table className="w-full table-fixed border-collapse border border-gray-300 text-sm">
            <thead>
              <tr className="bg-gray-100 text-xs font-semibold text-gray-700">
                <th className="w-[38%] border border-gray-300 px-3 py-2 text-left">
                  Item Description
                </th>
                <th className="w-[10%] border border-gray-300 px-3 py-2 text-center">
                  Qty
                </th>
                <th className="w-[16%] border border-gray-300 px-3 py-2 text-center">
                  Rate
                </th>
                <th className="w-[18%] border border-gray-300 px-3 py-2 text-center">
                  GST
                </th>
                <th className="w-[18%] border border-gray-300 px-3 py-2 text-right">
                  Total (Incl. GST)
                </th>
              </tr>
            </thead>
            <tbody>
              {(doc.items || []).map((item, idx) => {
                const baseAmount =
                  (Number(item.quantity) || 0) * (Number(item.rate) || 0);
                const gstPercent = Number(item.gst ?? doc.taxRate ?? 18);
                const lineGstAmount = (baseAmount * gstPercent) / 100;
                const lineTotalWithGst = baseAmount + lineGstAmount;

                return (
                  <tr key={item.id || idx} className="even:bg-gray-50/50">
                    <td className="border border-gray-300 px-3 py-3 font-medium text-gray-900 text-left">
                      <div>{item.product || "Untitled Product"}</div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-gray-500 font-normal mt-1">
                        {item.hsn && <span>HSN: {item.hsn}</span>}
                        {item.selectedSerials?.length > 0 && (
                          <span>SN: {item.selectedSerials.join(", ")}</span>
                        )}
                      </div>
                    </td>
                    <td className="border border-gray-300 p-3 font-medium text-gray-700 text-center">
                      {item.quantity}
                    </td>
                    <td className="border border-gray-300 p-3 font-medium text-gray-700 text-right tabular-nums">
                      ₹
                      {Number(item.rate || 0).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="border border-gray-300 p-3 font-medium text-gray-700 text-center tabular-nums">
                      ₹
                      {lineGstAmount.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      <br />({gstPercent}%)
                    </td>
                    <td className="border border-gray-300 p-3 font-semibold text-gray-900 text-right tabular-nums">
                      ₹
                      {lineTotalWithGst.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Total Summary */}
        <div className="pt-6 flex justify-end">
          <div className="w-full sm:w-72 space-y-2.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-medium text-gray-900">
                ₹
                {subtotal.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="flex justify-between text-gray-600">
              <span>GST</span>
              <span className="font-medium text-gray-900">
                ₹
                {taxAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="flex justify-between text-gray-900 font-bold border-t border-gray-200 pt-2 text-base">
              <span>Total</span>
              <span>
                ₹
                {total.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Notes / Footer */}
        {doc.notes && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
              Notes & Terms
            </h4>
            <p className="text-xs text-gray-600 whitespace-pre-line">
              {doc.notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentViewer;
