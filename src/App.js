import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

const DEVICE_ID_KEY = "ringable.deviceId";

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function formatPhone(value) {
  const digits = normalizePhone(value);

  if (digits.length !== 10) return value;

  return "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
}

function randomDeviceId() {
  return "device-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

function getStoredDeviceId() {
  const storedId = localStorage.getItem(DEVICE_ID_KEY);

  if (storedId) return storedId;

  const nextId = randomDeviceId();
  localStorage.setItem(DEVICE_ID_KEY, nextId);
  return nextId;
}

function friendToRow(friend, deviceId) {
  return {
    device_id: deviceId,
    name: friend.name.trim(),
    phone_number: friend.phoneNumber.trim(),
    phone_digits: normalizePhone(friend.phoneNumber),
    is_available: true,
  };
}

function rowToFriend(row) {
  return {
    id: row.id,
    name: row.name,
    phoneNumber: row.phone_number,
    phoneDigits: row.phone_digits,
    available: row.is_available,
  };
}

export default function App() {
  const [userAvailable, setUserAvailable] = useState(true);
  const [deviceId, setDeviceId] = useState("");
  const [friends, setFriends] = useState([]);
  const [friendName, setFriendName] = useState("");
  const [friendPhone, setFriendPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    isSupabaseConfigured ? "Add friends by phone number." : "Add your Supabase env values to sync friends.",
  );

  const availableFriends = useMemo(() => {
    return friends.filter((friend) => friend.available);
  }, [friends]);

  const canSave = friendName.trim().length > 0 && normalizePhone(friendPhone).length >= 7 && !saving;

  const loadFriends = useCallback(
    async (nextDeviceId = deviceId) => {
      if (!isSupabaseConfigured || !nextDeviceId) return;

      setLoading(true);

      try {
        const { data, error } = await supabase
          .from("friends")
          .select("id,name,phone_number,phone_digits,is_available,created_at")
          .eq("device_id", nextDeviceId)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setFriends((data || []).map(rowToFriend));
        setStatusMessage("Synced " + (data || []).length + " friends from Supabase.");
      } catch (error) {
        setStatusMessage("Could not load friends from Supabase.");
        Alert.alert("Supabase sync failed", error.message || "Could not load friends.");
      } finally {
        setLoading(false);
      }
    },
    [deviceId],
  );

  useEffect(() => {
    const nextDeviceId = getStoredDeviceId();
    setDeviceId(nextDeviceId);
    loadFriends(nextDeviceId);
  }, [loadFriends]);

  async function addFriend() {
    if (!isSupabaseConfigured) {
      Alert.alert("Supabase not configured", "Create .env from .env and add your Supabase URL and key.");
      return;
    }

    if (!canSave) return;

    setSaving(true);
    setStatusMessage("Saving friend to Supabase...");

    try {
      const { data, error } = await supabase
        .from("friends")
        .insert(friendToRow({ name: friendName, phoneNumber: friendPhone }, deviceId))
        .select("id,name,phone_number,phone_digits,is_available")
        .single();

      if (error) throw error;

      setFriends((current) => [rowToFriend(data), ...current]);
      setFriendName("");
      setFriendPhone("");
      setStatusMessage("Friend saved to Supabase.");
    } catch (error) {
      setStatusMessage("Could not save friend.");
      Alert.alert("Save failed", error.message || "Could not save friend.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteFriend(friend) {
    if (!isSupabaseConfigured) return;

    try {
      const { error } = await supabase.from("friends").delete().eq("id", friend.id).eq("device_id", deviceId);

      if (error) throw error;

      setFriends((current) => current.filter((item) => item.id !== friend.id));
      setStatusMessage("Friend removed from Supabase.");
    } catch (error) {
      Alert.alert("Delete failed", error.message || "Could not delete friend.");
    }
  }

  function callFriend(friend) {
    Linking.openURL("tel:" + friend.phoneNumber);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.appShell}>
        <View style={styles.topBar}>
          <Text style={styles.kicker}>Ringable</Text>
        </View>

        <View style={[styles.statusPanel, userAvailable && styles.statusPanelAvailable]}>
          <View>
            <Text style={styles.panelLabel}>Your call status</Text>
            <Text style={styles.statusCopy}>{userAvailable ? "Available to friends" : "Unavailable"}</Text>
          </View>
          <Switch value={userAvailable} onValueChange={setUserAvailable} trackColor={{ true: "#2f8f68" }} />
        </View>

        <View style={styles.addPanel}>
          <View style={styles.addPanelHeader}>
            <View style={styles.addPanelTitle}>
              <Text style={styles.panelLabel}>Add friend</Text>
              <Text style={styles.mutedCopy}>{statusMessage}</Text>
            </View>
            {loading && <ActivityIndicator color="#15201c" />}
          </View>

          <TextInput
            autoCapitalize="words"
            onChangeText={setFriendName}
            placeholder="Name"
            placeholderTextColor="#8b948f"
            style={styles.input}
            value={friendName}
          />
          <TextInput
            keyboardType="phone-pad"
            onChangeText={setFriendPhone}
            placeholder="Phone number"
            placeholderTextColor="#8b948f"
            style={styles.input}
            value={friendPhone}
          />

          <View style={styles.formActions}>
            <Pressable
              accessibilityRole="button"
              disabled={loading}
              onPress={() => loadFriends()}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, loading && styles.disabledButton]}
            >
              <Text style={styles.secondaryButtonText}>Refresh</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!canSave}
              onPress={addFriend}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, !canSave && styles.disabledButton]}
            >
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Add</Text>}
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Friends</Text>
          <Text style={styles.countBadge}>{availableFriends.length}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.friendList} showsVerticalScrollIndicator={false}>
          {friends.length === 0 && (
            <Text style={styles.emptyState}>
              Add a friend with their phone number. Ringable will save it to Supabase and reload it here.
            </Text>
          )}

          {friends.map((friend) => (
            <View key={friend.id} style={styles.friendCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(friend.name)}</Text>
              </View>
              <View style={styles.friendMain}>
                <Text numberOfLines={1} style={styles.friendName}>
                  {friend.name}
                </Text>
                <View style={styles.friendMeta}>
                  <View style={friend.available ? styles.availableDot : styles.unavailableDot} />
                  <Text numberOfLines={1} style={styles.friendNote}>
                    {formatPhone(friend.phoneNumber)}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Call " + friend.name}
                onPress={() => callFriend(friend)}
                style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}
              >
                <Text style={styles.callButtonText}>☎</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Remove " + friend.name}
                onPress={() => deleteFriend(friend)}
                style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
              >
                <Text style={styles.removeButtonText}>×</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>

        <View style={styles.bottomNav}>
          <Text style={styles.bottomNavIcon}>◉</Text>
          <Text style={styles.bottomNavText}>Friends</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#e4efe9",
  },
  appShell: {
    flex: 1,
    gap: 16,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    backgroundColor: "#f7f4ee",
  },
  topBar: {
    paddingTop: 8,
  },
  kicker: {
    color: "#69746f",
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  statusPanel: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#dfe7e2",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  statusPanelAvailable: {
    borderColor: "rgba(47, 143, 104, 0.36)",
    backgroundColor: "#edf8f2",
  },
  panelLabel: {
    marginBottom: 4,
    color: "#69746f",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  statusCopy: {
    color: "#15201c",
    fontSize: 18,
    fontWeight: "800",
  },
  addPanel: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: "#dfe7e2",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  addPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  addPanelTitle: {
    flex: 1,
  },
  mutedCopy: {
    color: "#69746f",
    fontSize: 14,
    lineHeight: 19,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#dfe7e2",
    borderRadius: 8,
    backgroundColor: "#f7f4ee",
    color: "#15201c",
    fontSize: 16,
    paddingHorizontal: 12,
  },
  formActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  primaryButton: {
    minWidth: 76,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "#15201c",
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "800",
  },
  secondaryButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#dfe7e2",
    borderRadius: 999,
    backgroundColor: "#fff",
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: "#15201c",
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.48,
  },
  pressed: {
    opacity: 0.84,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  sectionTitle: {
    color: "#15201c",
    fontSize: 17,
    fontWeight: "800",
  },
  countBadge: {
    minWidth: 30,
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "#dfe7e2",
    color: "#69746f",
    fontWeight: "800",
    paddingHorizontal: 9,
    paddingVertical: 4,
    textAlign: "center",
  },
  friendList: {
    flexGrow: 1,
    gap: 10,
    paddingBottom: 18,
  },
  friendCard: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#dfe7e2",
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.86)",
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: "#2f8f68",
  },
  avatarText: {
    color: "#fff",
    fontWeight: "900",
  },
  friendMain: {
    flex: 1,
    minWidth: 0,
  },
  friendName: {
    color: "#15201c",
    fontSize: 16,
    fontWeight: "800",
  },
  friendMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 3,
  },
  availableDot: {
    width: 9,
    height: 9,
    borderRadius: 9,
    backgroundColor: "#2f8f68",
  },
  unavailableDot: {
    width: 9,
    height: 9,
    borderRadius: 9,
    backgroundColor: "#e86f55",
  },
  friendNote: {
    flex: 1,
    color: "#69746f",
    fontSize: 14,
  },
  callButton: {
    width: 44,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "#15201c",
  },
  callButtonText: {
    color: "#fff",
    fontSize: 18,
  },
  removeButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "#edf1ee",
  },
  removeButtonText: {
    color: "#69746f",
    fontSize: 22,
    fontWeight: "700",
    lineHeight: 24,
  },
  emptyState: {
    marginTop: 80,
    alignSelf: "center",
    maxWidth: 270,
    color: "#69746f",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  bottomNav: {
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#dfe7e2",
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
  },
  bottomNavIcon: {
    color: "#176247",
    fontSize: 18,
  },
  bottomNavText: {
    color: "#176247",
    fontSize: 12,
    fontWeight: "800",
  },
});
