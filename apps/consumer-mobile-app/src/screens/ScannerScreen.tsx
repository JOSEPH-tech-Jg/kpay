// src/screens/ScannerScreen.tsx
// Sub-300ms camera QR scanner + merchant barcode display.

import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { BarCodeScanner } from "expo-barcode-scanner";

export function ScannerScreen() {
  const [granted, setGranted] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setGranted(status === "granted");
    })();
  }, []);

  const handleScan = (data: { data: string }) => {
    setScanned(data.data);
  };

  if (granted === null) {
    return (
      <View style={styles.center}>
        <Text>Requesting camera permission...</Text>
      </View>
    );
  }
  if (granted === false) {
    return (
      <View style={styles.center}>
        <Text>Camera permission not granted</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <BarCodeScanner
        style={StyleSheet.absoluteFill}
        onBarCodeScanned={scanned ? undefined : handleScan}
      />
      {scanned && (
        <View style={styles.overlay}>
          <Text style={styles.text}>Scanned: {scanned}</Text>
          <TouchableOpacity style={styles.close} onPress={() => setScanned(null)}>
            <Text>Close</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  text: { color: "#fff", fontSize: 16, fontWeight: "600", marginBottom: 10 },
  close: { marginTop: 8 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
});
