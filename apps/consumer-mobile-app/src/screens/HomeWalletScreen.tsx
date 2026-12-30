// src/screens/HomeWalletScreen.tsx
// Instant balance, quick send, transaction feed.

import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, Alert } from "react-native";
import { transferMoney } from "../offline/offline-queue";

export interface Txn {
  id: string;
  counterparty: string;
  amount: string;
  type: "credit" | "debit";
  time: string;
}

export function HomeWalletScreen() {
  const [balance, setBalance] = useState("0");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [txns, setTxns] = useState<Txn[]>([
    { id: "1", counterparty: "M-Pesa Top-up", amount: "5,000.00", type: "credit", time: "10:30 AM" },
    { id: "2", counterparty: "Naivas Supermarket", amount: "-1,250.00", type: "debit", time: "Yesterday" },
  ]);

  const refresh = async () => {
    try {
      const res = await fetch("http://localhost:8080/v1/wallet/balance");
      const data = await res.json();
      setBalance(data.balance ?? "0");
    } catch (e) {
      setBalance("offline");
    }
  };

  const send = () => {
    if (!phone || !amount) {
      Alert.alert("Enter phone and amount");
      return;
    }
    transferMoney({ to: phone, amount, note: "KPay P2P" });
    Alert.alert("Sent", "Payment queued (offline-safe)");
    setPhone("");
    setAmount("");
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.label}>Available Balance (KES)</Text>
        <Text style={styles.balance}>{balance === "offline" ? "—" : balance}</Text>
        <TouchableOpacity style={styles.refresh} onPress={refresh}>
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Send</Text>
        <TextInput
          style={styles.input}
          placeholder="Phone (e.g. 2547XXXXXXXX)"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <TextInput
          style={styles.input}
          placeholder="Amount (KES)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={send}>
          <Text style={styles.sendBtnText}>Send</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        <FlatList
          data={txns}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.txnRow}>
              <Text style={styles.txnName}>{item.counterparty}</Text>
              <Text style={[styles.txnAmount, item.type === "credit" ? styles.txnCredit : styles.txnDebit]}>
                {item.type === "credit" ? "+" : ""}{item.amount}
              </Text>
              <Text style={styles.txnTime}>{item.time}</Text>
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16 },
  card: { backgroundColor: "#f0f9ff", borderRadius: 16, padding: 20, marginBottom: 20, alignItems: "center" },
  label: { fontSize: 14, color: "#6b7280" },
  balance: { fontSize: 36, fontWeight: "800", color: "#0f172a" },
  refresh: { marginTop: 10 },
  refreshText: { fontSize: 13, color: "#0ea5e9", fontWeight: "600" },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#111827", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    fontSize: 14,
  },
  sendBtn: { backgroundColor: "#0ea5e9", borderRadius: 10, padding: 14, alignItems: "center" },
  sendBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  txnRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  txnName: { fontSize: 14, color: "#111827" },
  txnAmount: { fontSize: 14, fontWeight: "600" },
  txnCredit: { color: "#15803d" },
  txnDebit: { color: "#dc2626" },
  txnTime: { fontSize: 12, color: "#6b7280" },
});
