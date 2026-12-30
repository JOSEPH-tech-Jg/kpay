// src/screens/MiniAppContainer.tsx
// Sandboxed WebView host injecting miniapp-bridge-sdk.

import { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { WebView } from "react-native-webview";

export function MiniAppContainer() {
  const [url, setUrl] = useState("https://miniapp.kpay.example");

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <TextInput
          style={styles.input}
          value={url}
          onChangeText={setUrl}
          placeholder="Mini-App URL"
        />
        <TouchableOpacity style={styles.go} onPress={() => {}}>
          <Text style={styles.goText}>Go</Text>
        </TouchableOpacity>
      </View>
      <WebView style={styles.webview} source={{ uri: url }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  toolbar: { flexDirection: "row", padding: 10, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  input: { flex: 1, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 8, padding: 8, marginRight: 8, fontSize: 14 },
  go: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#0ea5e9", borderRadius: 8 },
  goText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  webview: { flex: 1 },
});
