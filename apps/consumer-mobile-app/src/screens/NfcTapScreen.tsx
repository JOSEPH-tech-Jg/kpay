// src/screens/NfcTapScreen.tsx
// Offline/online HCE tap-to-pay screen.

import { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { generateNfcToken } from "@kpay/crypto-security";

export function NfcTapScreen() {
  const [amount, setAmount] = useState("");
  const [token, setToken] = useState<string | null>(null);

  const issueToken = () => {
    if (!amount) {
      Alert.alert("Enter amount");
      return;
    }
    const nfc = generateNfcToken({
      accountId: "user_account_1",
      deviceId: "device_" + Math.random().toString(36).slice(2, 10),
      amount,
      currency: "KES",
      secretKey: "dev-nfc-secret",
    });
    setToken(nfc.tokenId);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>NFC Tap-to-Pay</Text>
        <Text style={styles.subtitle}>Hold phone to merchant terminal</Text>
      </View>

      <TextInput placeholder="Amount (KES)" value={amount} onChangeText={setAmount} style={styles.input} keyboardType="numeric" />
      <TouchableOpacity style={styles.btn} onPress={issueToken}>
        <Text style={styles.btnText}>Issue Tap Token</Text>
      </TouchableOpacity>

      {token && (
        <View style={styles.tokenCard}>
          <Text style={styles.tokenLabel}>Token</Text>
          <Text style={styles.tokenValue}>{token}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20 },
  card: { backgroundColor: "#f0fdf4", borderRadius: 16, padding: 24, alignItems: "center", marginBottom: 20 },
  title: { fontSize: 24, fontWeight: "800", color: "#14532d" },
  subtitle: { fontSize: 14, color: "#6b7280", marginTop: 6 },
  input: { borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 14 },
  btn: { backgroundColor: "#0ea5e9", borderRadius: 10, padding: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  tokenCard: { marginTop: 20, backgroundColor: "#eff6ff", borderRadius: 12, padding: 14, alignItems: "center" },
  tokenLabel: { fontSize: 12, color: "#6b7280", textTransform: "uppercase", marginBottom: 6 },
  tokenValue: { fontSize: 16, fontWeight: "700", color: "#0f172a", fontFamily: "monospace" },
});
