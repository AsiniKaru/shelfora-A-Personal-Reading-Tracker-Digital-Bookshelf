import { Stack } from "expo-router";
import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useApp } from "../context/AppContext";
import {
  changePassword,
  deleteAuthUser,
  deleteUserProfileDoc,
  reauthenticateUser,
} from "../services/firebase/authService";

export default function ProfileScreen() {
  const {
    books,
    readingSessions,
    profile,
    updateUserProfile,
    deleteBook,
    deleteReadingSession,
  } = useApp();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const nameInput = nameDraft ?? profile?.name ?? "";
  const [savingDetails, setSavingDetails] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveDetails = async () => {
    const nextName = nameInput.trim();
    if (!nextName) {
      Alert.alert("Name Required", "Please enter your name.");
      return;
    }
    try {
      setSavingDetails(true);
      await updateUserProfile({ name: nextName });
      setNameDraft(null);
      Alert.alert("Saved", "Your details were updated.");
    } catch {
      Alert.alert("Error", "Could not update your details.");
    } finally {
      setSavingDetails(false);
    }
  };

  const authErrorMessage = (err: any, fallback: string) => {
    if (
      err?.code === "auth/invalid-credential" ||
      err?.code === "auth/wrong-password"
    ) {
      return "Your current password is incorrect.";
    }
    if (err?.code === "auth/weak-password") {
      return "The new password is too weak. Use at least 6 characters.";
    }
    if (err?.code === "auth/requires-recent-login") {
      return "Please log out and log in again, then try once more.";
    }
    return err?.message || fallback;
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert(
        "Check inputs",
        "Enter your current password and a new password (at least 6 characters).",
      );
      return;
    }
    try {
      setSavingPassword(true);
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      Alert.alert("Password Updated", "Your password has been changed.");
    } catch (err: any) {
      Alert.alert(
        "Could Not Change Password",
        authErrorMessage(err, "Please try again."),
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = () => {
    if (!deletePassword) {
      Alert.alert(
        "Password Required",
        "Enter your password before deleting your account.",
      );
      return;
    }

    Alert.alert(
      "Delete Account",
      "This permanently deletes your account, your books and your reading history. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            let dataDeleted = false;
            try {
              setDeletingAccount(true);
              await reauthenticateUser(deletePassword);
              await Promise.all(books.map((b) => deleteBook(b.id)));
              await Promise.all(
                readingSessions.map((s) => deleteReadingSession(s.id)),
              );
              await deleteUserProfileDoc();
              dataDeleted = true;
              await deleteAuthUser();
            } catch (err: any) {
              Alert.alert(
                "Could Not Delete Account",
                dataDeleted
                  ? "Your library was removed, but the account could not be deleted. Please log in again and retry."
                  : authErrorMessage(err, "Please try again."),
              );
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ],
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "My Details",
          headerStyle: { backgroundColor: "#F8FAFC" },
          headerTintColor: "#0F172A",
          headerTitleStyle: { fontWeight: "800", fontSize: 18 },
        }}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* My Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>My Details</Text>
          <Text style={styles.goalCaption}>
            {profile?.email || "No email"}
          </Text>

          <View style={styles.goalRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={nameInput}
              onChangeText={setNameDraft}
              placeholder="Your name"
            />
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveDetails}
              disabled={savingDetails}
            >
              <Text style={styles.saveBtnText}>
                {savingDetails ? "Saving..." : "Update Name"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Change Password Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Change Password</Text>
          <TextInput
            style={[styles.input, { marginBottom: 10 }]}
            placeholder="Current password"
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <TextInput
            style={[styles.input, { marginBottom: 10 }]}
            placeholder="New password (min 6 characters)"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TouchableOpacity
            style={styles.formBtn}
            onPress={handleChangePassword}
            disabled={savingPassword}
          >
            <Text style={styles.formBtnText}>
              {savingPassword ? "Saving..." : "Change Password"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Delete Account Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delete Account</Text>
          <Text style={styles.goalCaption}>
            This removes your account, books and reading history. This cannot
            be undone.
          </Text>
          <TextInput
            style={[styles.input, { marginBottom: 10 }]}
            placeholder="Password to confirm"
            secureTextEntry
            value={deletePassword}
            onChangeText={setDeletePassword}
          />
          <TouchableOpacity
            style={styles.dangerBtn}
            onPress={handleDeleteAccount}
            disabled={deletingAccount}
          >
            <Text style={styles.dangerBtnText}>
              {deletingAccount ? "Deleting..." : "Delete My Account"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 44 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  goalCaption: { fontSize: 13, color: "#475569", marginBottom: 8 },
  goalRow: { flexDirection: "row", gap: 10 },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    padding: 10,
    fontSize: 15,
    color: "#0F172A",
  },
  saveBtn: {
    backgroundColor: "#0F172A",
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  saveBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  formBtn: {
    backgroundColor: "#0F172A",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  formBtnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  dangerBtn: {
    backgroundColor: "#B91C1C",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  dangerBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
