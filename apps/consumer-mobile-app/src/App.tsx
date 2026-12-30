// src/App.tsx
// KPay consumer super-app root: wallet balance, quick send, QR scanner, NFC tap, Mini-Apps.

import { useState } from "react";
import { View, Text, Button, FlatList, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { HomeWalletScreen } from "./screens/HomeWalletScreen";
import { ScannerScreen } from "./screens/ScannerScreen";
import { NfcTapScreen } from "./screens/NfcTapScreen";
import { MiniAppContainer } from "./screens/MiniAppContainer";

export type Tab = "wallet" | "send" | "scan" | "nfc" | "miniapps";

export default function App() {
  const [tab, setTab] = useState<Tab>("wallet");

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>KPay</Text>
        <Text style={styles.subtitle}>Mobile Money Super-App</Text>
      </View>

      {tab === "wallet" && <HomeWalletScreen />}
      {tab === "send" && <HomeWalletScreen />}
      {tab === "scan" && <ScannerScreen />}
      {tab === "nfc" && <NfcTapScreen />}
      {tab === "miniapps" && <MiniAppContainer />}

      <View style={styles.nav}>
        {[
          { key: "wallet", label: "Wallet" },
          { key: "send", label: "Send" },
          { key: "scan", label: "Scan" },
          { key: "nfc", label: "NFC Tap" },
          { key: "miniapps", label: "Mini-Apps" },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.navItem, tab === t.key && styles.navActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.navText, tab === t.key && styles.navTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff", padding: 16 },
  header: { marginTop: 40, marginBottom: 24, alignItems: "center" },
  title: { fontSize: 32, fontWeight: "800", color: "#0ea5e9" },
  subtitle: { fontSize: 14, color: "#6b7280", marginTop: 4 },
  nav: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: "auto",
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  navItem: { alignItems: "center", paddingVertical: 6 },
  navText: { fontSize: 12, color: "#6b7280" },
  navTextActive: { color: "#0ea5e9", fontWeight: "700" },
  navActive: {},
});
