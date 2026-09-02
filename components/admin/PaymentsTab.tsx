"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { getAuthHeaders, getAuthSecret } from "@/lib/api";

const COURSE_FEES: Record<string, number> = {
  "Basic Class": 50000,
  "Master Class": 80000,
  "Professional Class": 100000,
};

function paymentStatusColor(total: number, paid: number): { bg: string; text: string; label: string } {
  if (paid >= total) return { bg: "#dcfce7", text: "#166534", label: "Paid" };
  if (paid > 0) return { bg: "#fef3c7", text: "#92400e", label: "Partial" };
  return { bg: "#fee2e2", text: "#991b1b", label: "Unpaid" };
}

interface StudentPayment {
  id: string;
  phone: string;
  firstName: string;
  surname: string;
  course: string;
  totalFee: number;
  paidAmount: number;
  outstanding: number;
  payments: Array<{ id: string; amount: number; reference: string; date: string }>;
  status: { bg: string; text: string; label: string };
}

export function PaymentsTab() {
  const [students, setStudents] = useState<StudentPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedPhone, setExpandedPhone] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payRef, setPayRef] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [reminding, setReminding] = useState(false);
  const [reminderCount, setReminderCount] = useState<number | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/payments", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.students || []).map((s: any) => {
          const totalFee = COURSE_FEES[s.course] || 0;
          const paidAmount = Number(s.paidAmount) || 0;
          const outstanding = totalFee - paidAmount;
          return {
            id: s.id,
            phone: s.phone,
            firstName: s.firstName,
            surname: s.surname,
            course: s.course,
            totalFee,
            paidAmount,
            outstanding,
            payments: s.payments || [],
            status: paymentStatusColor(totalFee, paidAmount),
          };
        });
        setStudents(mapped);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const filteredStudents = useMemo(() => {
    const s = search.toLowerCase();
    return students.filter((st) => {
      if (!s) return true;
      const fullName = `${st.firstName || ""} ${st.surname || ""}`.toLowerCase();
      return fullName.includes(s) || (st.phone || "").includes(s);
    });
  }, [students, search]);

  const totalStudents = students.length;
  const fullyPaid = students.filter((s) => s.status.label === "Paid").length;
  const outstandingTotal = students.reduce((sum, s) => sum + Math.max(0, s.outstanding), 0);

  const recordPayment = async (phone: string) => {
    if (!payAmount || Number(payAmount) <= 0) return alert("Enter a valid amount");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ phone, amount: Number(payAmount), reference: payRef }),
      });
      if (!res.ok) throw new Error("Failed");
      const j = await res.json();
      setSavedMsg("Payment recorded successfully");
      setPayAmount("");
      setPayRef("");
      setTimeout(() => setSavedMsg(null), 2000);
      fetchStudents();
    } catch (e: any) {
      alert(e.message);
    }
    finally { setSaving(false); }
  };

  const sendReminders = async () => {
    setReminding(true);
    try {
      const res = await fetch("/api/admin/reminders", {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Failed");
      const j = await res.json();
      setSavedMsg(`WhatsApp reminders sent to ${j.sent} student(s)${j.errors ? ` (${j.errors} failed)` : ""}`);
      setTimeout(() => setSavedMsg(null), 4000);
    } catch (e: any) {
      alert(e.message);
    }
    finally { setReminding(false); }
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>💰 Payments</h2>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={sendReminders}
            disabled={reminding}
            title="Send WhatsApp reminders to students with outstanding balances"
            style={{
              padding: "8px 16px",
              background: "#16a34a",
              color: "#fff",
              borderRadius: "8px",
              fontWeight: 700,
              border: "none",
              fontSize: "0.85rem",
              cursor: reminding ? "not-allowed" : "pointer",
              opacity: reminding ? 0.6 : 1,
            }}
          >
            {reminding ? "Sending..." : "Send WhatsApp Reminders"}
          </button>
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e5e7eb", fontSize: "0.85rem", width: "240px" }}
          />
        </div>
      </div>

      {savedMsg && (
        <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>
          {savedMsg}
        </div>
      )}

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "20px" }}>
        <div style={{ background: "#f9fafb", borderRadius: "12px", padding: "16px", border: "1px solid #e5e7eb" }}>
          <div style={{ fontSize: "0.7rem", color: "#6b7280", fontWeight: 600, textTransform: "uppercase", marginBottom: "4px" }}>Total Students</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#0B192C" }}>{totalStudents}</div>
        </div>
        <div style={{ background: "#dcfce7", borderRadius: "12px", padding: "16px", border: "1px solid #bbf7d0" }}>
          <div style={{ fontSize: "0.7rem", color: "#166534", fontWeight: 600, textTransform: "uppercase", marginBottom: "4px" }}>Fully Paid</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#166534" }}>{fullyPaid}</div>
        </div>
        <div style={{ background: "#fee2e2", borderRadius: "12px", padding: "16px", border: "1px solid #fecaca" }}>
          <div style={{ fontSize: "0.7rem", color: "#991b1b", fontWeight: 600, textTransform: "uppercase", marginBottom: "4px" }}>Outstanding Total</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#991b1b" }}>NGN {outstandingTotal.toLocaleString()}</div>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "#6b7280", padding: "24px" }}>Loading students...</p>
      ) : (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Name</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Phone</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Course</th>
                  <th style={{ padding: "10px 12px", textAlign: "right", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Total Fee</th>
                  <th style={{ padding: "10px 12px", textAlign: "right", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Paid</th>
                  <th style={{ padding: "10px 12px", textAlign: "right", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Outstanding</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No students found</td></tr>
                ) : filteredStudents.map((student) => {
                  const isExpanded = expandedPhone === student.phone;
                  return (
                    <>
                      <tr
                        key={student.phone}
                        style={{ borderTop: "1px solid #f3f4f6", cursor: "pointer" }}
                        onClick={() => setExpandedPhone(isExpanded ? null : student.phone)}
                      >
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{student.firstName} {student.surname}</td>
                        <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: "0.78rem" }}>{student.phone}</td>
                        <td style={{ padding: "10px 12px" }}>{student.course}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600 }}>NGN {student.totalFee.toLocaleString()}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#166534" }}>NGN {student.paidAmount.toLocaleString()}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: student.outstanding > 0 ? "#991b1b" : "#166534" }}>NGN {student.outstanding.toLocaleString()}</td>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>
                          <span style={{
                            padding: "3px 10px",
                            borderRadius: "999px",
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            background: student.status.bg,
                            color: student.status.text,
                          }}>
                            {student.status.label}
                          </span>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${student.phone}-expanded`}>
                          <td colSpan={7} style={{ padding: "16px", background: "#f9fafb", borderTop: "1px solid #e5e7eb" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                              {/* Payment History */}
                              <div>
                                <h4 style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0B192C", marginBottom: "8px" }}>Payment History</h4>
                                {student.payments.length === 0 ? (
                                  <p style={{ fontSize: "0.78rem", color: "#9ca3af" }}>No payments recorded</p>
                                ) : (
                                  <div style={{ maxHeight: "200px", overflowY: "auto" }}>
                                    {student.payments.map((p) => (
                                      <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #e5e7eb", fontSize: "0.78rem" }}>
                                        <span style={{ color: "#166534", fontWeight: 600 }}>NGN {p.amount.toLocaleString()}</span>
                                        <span style={{ color: "#6b7280" }}>{p.reference || "—"}</span>
                                        <span style={{ color: "#9ca3af" }}>{new Date(p.date).toLocaleDateString()}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Add Payment Form */}
                              <div>
                                <h4 style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0B192C", marginBottom: "8px" }}>Add Payment</h4>
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                  <input
                                    type="number"
                                    placeholder="Amount (NGN)"
                                    value={payAmount}
                                    onChange={(e) => setPayAmount(e.target.value)}
                                    min={0}
                                    style={{ padding: "8px 12px", border: "1.5px solid #e5e7eb", borderRadius: "8px", fontSize: "0.85rem" }}
                                  />
                                  <input
                                    type="text"
                                    placeholder="Reference (optional)"
                                    value={payRef}
                                    onChange={(e) => setPayRef(e.target.value)}
                                    style={{ padding: "8px 12px", border: "1.5px solid #e5e7eb", borderRadius: "8px", fontSize: "0.85rem" }}
                                  />
                                  <button
                                    onClick={(e) => { e.stopPropagation(); recordPayment(student.phone); }}
                                    disabled={saving}
                                    style={{
                                      padding: "8px 16px",
                                      background: "#0B192C",
                                      color: "#fff",
                                      borderRadius: "8px",
                                      fontWeight: 700,
                                      border: "none",
                                      fontSize: "0.85rem",
                                      cursor: saving ? "not-allowed" : "pointer",
                                      opacity: saving ? 0.6 : 1,
                                    }}
                                  >
                                    {saving ? "Recording..." : "Record Payment"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
