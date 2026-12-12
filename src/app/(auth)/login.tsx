import { Link } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../../hooks/useAuth";
import { isBlank, isEmpty } from "../../utils/validation";

export default function LoginScreen() {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (isBlank(email) || isEmpty(password)) {
      Alert.alert("Missing fields", "Please enter both email and password.");
      return;
    }
    try {
      setSubmitting(true);
      await login(email, password);
    } catch (err: any) {
      Alert.alert("Login failed", err?.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      Alert.alert(
        "Enter email",
        "Type your account email first to reset password.",
      );
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert(
        "Reset email sent",
        "Check your inbox for password reset instructions.",
      );
    } catch (err: any) {
      Alert.alert(
        "Reset failed",
        err?.message || "Could not send reset email.",
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Shelfora</Text>
      <Text style={styles.subtitle}>
        Your personalised reading journal & bookshelf
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Log In</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={handleReset} style={styles.linkBtn}>
        <Text style={styles.linkText}>Forgot Password?</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text>New to Shelfora? </Text>
        <Link href="/(auth)/register" style={styles.linkText}>
          Create an account
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#fff",
  },
  title: { fontSize: 30, fontWeight: "700", marginBottom: 4 },
  subtitle: { fontSize: 14, color: "#64748B", marginBottom: 24 },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    fontSize: 15,
  },
  button: {
    backgroundColor: "#0F172A",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  linkBtn: { marginTop: 14, alignItems: "center" },
  linkText: { color: "#2563EB", fontWeight: "600" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
});
