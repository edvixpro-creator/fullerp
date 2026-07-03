import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiGet, apiPost } from "@/utils/api";

const G = "#7C3AED";

const MONTHS = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

type RoyaltyStatus = "pending" | "submitted" | "paid" | "overdue" | "rejected";

interface RoyaltyRecord {
  id: string;
  month: number;
  year: number;
  amountDue: number;
  amountPaid: number;
  status: RoyaltyStatus;
  dueDate: string | null;
  submittedRef: string | null;
  submittedDate: string | null;
  submittedAmount: number | null;
  submittedAt: string | null;
  rejectionNotes: string | null;
  notes: string | null;
  campusName: string;
}

interface SubmitForm {
  ref: string;
  paymentDate: string;
  amount: string;
}

const STATUS_CONFIG: Record<RoyaltyStatus, { label: string; color: string; bg: string; icon: string }> = {
  pending:   { label: "Pending",   color: "#F59E0B", bg: "#FEF3C7", icon: "time-outline" },
  submitted: { label: "Submitted", color: "#3B82F6", bg: "#DBEAFE", icon: "paper-plane-outline" },
  paid:      { label: "Paid",      color: "#10B981", bg: "#D1FAE5", icon: "checkmark-circle-outline" },
  overdue:   { label: "Overdue",   color: "#EF4444", bg: "#FEE2E2", icon: "alert-circle-outline" },
  rejected:  { label: "Rejected",  color: "#EF4444", bg: "#FEE2E2", icon: "close-circle-outline" },
};

function today(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatMonth(month: number, year: number) {
  return `${MONTHS[(month - 1) % 12]} ${year}`;
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d} ${MONTHS[(parseInt(m) - 1) % 12]} ${y}`;
}

function formatAmount(amount: number | null | undefined) {
  if (amount == null) return "—";
  return amount.toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export default function Royalties() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [expanded, setExpanded] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<RoyaltyRecord | null>(null);
  const [form, setForm] = useState<SubmitForm>({ ref: "", paymentDate: today(), amount: "" });
  const [formErrors, setFormErrors] = useState<Partial<SubmitForm>>({});

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const botPad = insets.bottom + (Platform.OS === "web" ? 34 : 0) + 90;

  const { data: records = [], isLoading, isRefetching, refetch, error } = useQuery<RoyaltyRecord[]>({
    queryKey: ["royalty-records"],
    queryFn: () => apiGet("/campus/royalty/records"),
    retry: 1,
  });

  const submitMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: SubmitForm }) =>
      apiPost(`/campus/royalty/records/${id}/submit`, {
        ref: data.ref.trim(),
        paymentDate: data.paymentDate,
        amount: parseFloat(data.amount),
      }),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["royalty-records"] });
      setSubmitting(null);
      setForm({ ref: "", paymentDate: today(), amount: "" });
      setFormErrors({});
      Alert.alert("Submitted", "Your payment submission has been sent for review.");
    },
    onError: (err: Error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Submission Failed", err.message || "Something went wrong. Please try again.");
    },
  });

  function openSubmit(record: RoyaltyRecord) {
    setForm({
      ref: "",
      paymentDate: today(),
      amount: String(record.amountDue),
    });
    setFormErrors({});
    setSubmitting(record);
  }

  function validateForm(): boolean {
    const errors: Partial<SubmitForm> = {};
    if (!form.ref.trim()) errors.ref = "Payment reference is required";
    if (!form.paymentDate) errors.paymentDate = "Payment date is required";
    const amt = parseFloat(form.amount);
    if (!form.amount || isNaN(amt) || amt <= 0) errors.amount = "Enter a valid amount greater than 0";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleSubmit() {
    if (!submitting || !validateForm()) return;
    submitMutation.mutate({ id: submitting.id, data: form });
  }

  const canSubmit = (status: RoyaltyStatus) => status === "pending" || status === "overdue" || status === "rejected";

  const summaryStats = {
    total: records.length,
    paid: records.filter(r => r.status === "paid").length,
    pending: records.filter(r => r.status === "pending" || r.status === "overdue").length,
    totalDue: records.filter(r => r.status !== "paid").reduce((s, r) => s + (r.amountDue || 0), 0),
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: G }]}>
        <View style={styles.headerContent}>
          <View style={[styles.headerIcon, { backgroundColor: "#FFFFFF20" }]}>
            <Ionicons name="wallet" size={22} color="#FFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Royalties</Text>
            <Text style={styles.headerSub}>Payment history & submissions</Text>
          </View>
        </View>

        {/* Summary row */}
        {records.length > 0 && (
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>{summaryStats.total}</Text>
              <Text style={styles.summaryLbl}>Total</Text>
            </View>
            <View style={[styles.summaryDivider]} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>{summaryStats.paid}</Text>
              <Text style={styles.summaryLbl}>Paid</Text>
            </View>
            <View style={[styles.summaryDivider]} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>{summaryStats.pending}</Text>
              <Text style={styles.summaryLbl}>Pending</Text>
            </View>
            <View style={[styles.summaryDivider]} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryVal}>
                {summaryStats.totalDue > 0 ? formatAmount(summaryStats.totalDue) : "0"}
              </Text>
              <Text style={styles.summaryLbl}>Due Amt</Text>
            </View>
          </View>
        )}
      </View>

      {/* List */}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: botPad, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={G} colors={[G]} />
        }
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={G} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Loading records…</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {error instanceof Error ? error.message : "Failed to load records"}
            </Text>
            <Pressable style={[styles.retryBtn, { borderColor: G }]} onPress={() => refetch()}>
              <Text style={[styles.retryText, { color: G }]}>Retry</Text>
            </Pressable>
          </View>
        ) : records.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="wallet-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Royalty Records</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Your royalty records will appear here once generated by your campus group.
            </Text>
          </View>
        ) : (
          records.map(record => {
            const cfg = STATUS_CONFIG[record.status] ?? STATUS_CONFIG.pending;
            const isOpen = expanded === record.id;
            const allowSubmit = canSubmit(record.status);

            return (
              <View
                key={record.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {/* Card header */}
                <Pressable
                  style={styles.cardHeader}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setExpanded(isOpen ? null : record.id);
                  }}
                >
                  <View style={[styles.monthBadge, { backgroundColor: G + "15" }]}>
                    <Text style={[styles.monthText, { color: G }]}>
                      {MONTHS[(record.month - 1) % 12]}
                    </Text>
                    <Text style={[styles.yearText, { color: G }]}>{record.year}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: colors.foreground }]}>
                      {formatMonth(record.month, record.year)}
                    </Text>
                    <Text style={[styles.cardAmount, { color: colors.mutedForeground }]}>
                      Due: {formatAmount(record.amountDue)}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end", gap: 6 }}>
                    <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                      <Ionicons name={cfg.icon as any} size={12} color={cfg.color} />
                      <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                    <Ionicons
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={16}
                      color={colors.mutedForeground}
                    />
                  </View>
                </Pressable>

                {/* Expanded details */}
                {isOpen && (
                  <View style={[styles.details, { borderTopColor: colors.border }]}>
                    <DetailRow label="Due Date" value={formatDate(record.dueDate)} colors={colors} />
                    <DetailRow label="Amount Due" value={formatAmount(record.amountDue)} colors={colors} />

                    {record.status === "paid" && (
                      <DetailRow label="Amount Paid" value={formatAmount(record.amountPaid)} colors={colors} accent="#10B981" />
                    )}

                    {record.submittedRef && (
                      <>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
                          SUBMISSION DETAILS
                        </Text>
                        <DetailRow label="Reference" value={record.submittedRef} colors={colors} />
                        <DetailRow label="Payment Date" value={formatDate(record.submittedDate)} colors={colors} />
                        <DetailRow label="Amount" value={formatAmount(record.submittedAmount)} colors={colors} />
                        {record.submittedAt && (
                          <DetailRow label="Submitted On" value={formatDate(record.submittedAt.slice(0, 10))} colors={colors} />
                        )}
                      </>
                    )}

                    {record.rejectionNotes && (
                      <>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <View style={[styles.rejectionBox, { backgroundColor: "#FEE2E2", borderColor: "#FECACA" }]}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
                            <Ionicons name="alert-circle" size={16} color="#EF4444" />
                            <Text style={[styles.rejectionTitle, { color: "#EF4444" }]}>Rejection Notes</Text>
                          </View>
                          <Text style={[styles.rejectionNotes, { color: "#991B1B" }]}>
                            {record.rejectionNotes}
                          </Text>
                        </View>
                      </>
                    )}

                    {record.notes && !record.notes.startsWith("Receipt:") === false ? null : record.notes && !record.notes.startsWith("Receipt:") && (
                      <DetailRow label="Notes" value={record.notes} colors={colors} />
                    )}

                    {allowSubmit && (
                      <Pressable
                        style={({ pressed }) => [
                          styles.submitBtn,
                          { backgroundColor: G, opacity: pressed ? 0.85 : 1 },
                        ]}
                        onPress={() => openSubmit(record)}
                      >
                        <Ionicons name="paper-plane-outline" size={16} color="#FFF" />
                        <Text style={styles.submitBtnText}>
                          {record.status === "rejected" ? "Resubmit Payment" : "Submit Payment"}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Submit Payment Modal */}
      <Modal
        visible={!!submitting}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!submitMutation.isPending) setSubmitting(null);
        }}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => { if (!submitMutation.isPending) setSubmitting(null); }}
          />
          <View style={[styles.modalSheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + 24 }]}>
            {/* Handle */}
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />

            {/* Title */}
            <View style={styles.modalTitleRow}>
              <View style={[styles.modalIcon, { backgroundColor: G + "15" }]}>
                <Ionicons name="paper-plane-outline" size={20} color={G} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>Submit Payment</Text>
                {submitting && (
                  <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
                    {formatMonth(submitting.month, submitting.year)} · Due {formatAmount(submitting.amountDue)}
                  </Text>
                )}
              </View>
              <Pressable
                onPress={() => { if (!submitMutation.isPending) setSubmitting(null); }}
                style={{ padding: 4 }}
              >
                <Ionicons name="close" size={22} color={colors.mutedForeground} />
              </Pressable>
            </View>

            <View style={{ gap: 14, marginTop: 8 }}>
              {/* Payment Reference */}
              <View>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                  Payment Reference <Text style={{ color: "#EF4444" }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: formErrors.ref ? "#EF4444" : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  placeholder="e.g. TRX-20240601-001"
                  placeholderTextColor={colors.mutedForeground}
                  value={form.ref}
                  onChangeText={v => setForm(f => ({ ...f, ref: v }))}
                  autoCapitalize="characters"
                />
                {formErrors.ref && (
                  <Text style={styles.fieldError}>{formErrors.ref}</Text>
                )}
              </View>

              {/* Payment Date */}
              <View>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                  Payment Date <Text style={{ color: "#EF4444" }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: formErrors.paymentDate ? "#EF4444" : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.mutedForeground}
                  value={form.paymentDate}
                  onChangeText={v => setForm(f => ({ ...f, paymentDate: v }))}
                  keyboardType="numeric"
                />
                {formErrors.paymentDate && (
                  <Text style={styles.fieldError}>{formErrors.paymentDate}</Text>
                )}
              </View>

              {/* Amount */}
              <View>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                  Amount Paid <Text style={{ color: "#EF4444" }}>*</Text>
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: formErrors.amount ? "#EF4444" : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  placeholder="0.00"
                  placeholderTextColor={colors.mutedForeground}
                  value={form.amount}
                  onChangeText={v => setForm(f => ({ ...f, amount: v }))}
                  keyboardType="decimal-pad"
                />
                {formErrors.amount && (
                  <Text style={styles.fieldError}>{formErrors.amount}</Text>
                )}
              </View>

              {/* Submit button */}
              <Pressable
                style={({ pressed }) => [
                  styles.modalSubmitBtn,
                  { backgroundColor: G, opacity: submitMutation.isPending || pressed ? 0.75 : 1 },
                ]}
                onPress={handleSubmit}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="paper-plane" size={18} color="#FFF" />
                    <Text style={styles.modalSubmitText}>Submit Payment</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function DetailRow({
  label, value, colors, accent,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  accent?: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: accent ?? colors.foreground }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "#FFFFFFAA",
  },
  summaryRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF15",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryVal: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  summaryLbl: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: "#FFFFFFAA",
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: "#FFFFFF30",
    marginVertical: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  monthBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  monthText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  yearText: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 3,
  },
  cardAmount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  details: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 12,
    gap: 10,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  detailValue: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    flexShrink: 1,
    textAlign: "right",
    marginLeft: 16,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  sectionLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  rejectionBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  rejectionTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  rejectionNotes: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    marginTop: 4,
  },
  submitBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
  center: {
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  retryBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 10,
    marginTop: 4,
  },
  retryText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "#00000040",
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  modalIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  modalSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  fieldError: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#EF4444",
    marginTop: 4,
  },
  modalSubmitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 14,
    marginTop: 4,
  },
  modalSubmitText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#FFF",
  },
});
