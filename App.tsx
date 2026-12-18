import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  formatHours,
  validateEntry,
  weeklyTotal,
  type TimesheetEntry,
} from './lib/timesheet';

const STORAGE_KEY = 'nexbrix-timesheet-entries-v1';

function todayString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export default function App() {
  const [entries, setEntries] = useState<TimesheetEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(todayString());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [breakMinutes, setBreakMinutes] = useState('30');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setEntries(JSON.parse(raw) as TimesheetEntry[]);
      } catch {
        // Corrupt storage should not crash the app; start with an empty list.
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = async (next: TimesheetEntry[]) => {
    setEntries(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const preview = useMemo(
    () => validateEntry({ date, startTime, endTime, breakMinutes, note }),
    [date, startTime, endTime, breakMinutes, note],
  );
  const weekHours = useMemo(() => weeklyTotal(entries, date || todayString()), [entries, date]);

  const submit = async () => {
    const result = validateEntry({ date, startTime, endTime, breakMinutes, note });
    if (!result.ok) {
      setErrors(result.errors);
      setSuccess(null);
      return;
    }
    const entry: TimesheetEntry = {
      id: `${Date.now()}`,
      date: date.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      breakMinutes: result.breakMinutes,
      note: note.trim() || undefined,
      hours: result.hours,
      status: 'Submitted',
    };
    const next = [entry, ...entries].sort((a, b) => b.date.localeCompare(a.date));
    await persist(next);
    setErrors([]);
    setSuccess(`Submitted ${formatHours(entry.hours)} for ${entry.date}.`);
    setNote('');
  };

  const remove = async (id: string) => {
    await persist(entries.filter((e) => e.id !== id));
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" />
        <Text style={styles.muted}>Loading your timesheets…</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Timesheet</Text>
      <Text style={styles.subtitle}>Submit your shift. Entries are saved on this device.</Text>
      <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} placeholder="2026-12-18" autoCapitalize="none" />
      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.label}>Start time (HH:MM)</Text>
          <TextInput style={styles.input} value={startTime} onChangeText={setStartTime} placeholder="09:00" autoCapitalize="none" />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>End time (HH:MM)</Text>
          <TextInput style={styles.input} value={endTime} onChangeText={setEndTime} placeholder="17:00" autoCapitalize="none" />
        </View>
      </View>
      <Text style={styles.label}>Unpaid break (minutes)</Text>
      <TextInput style={styles.input} value={breakMinutes} onChangeText={setBreakMinutes} placeholder="30" keyboardType="number-pad" />
      <Text style={styles.label}>Note (optional)</Text>
      <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="e.g. Morning shift" />
      <Text style={styles.preview}>
        {preview.ok ? `Total hours: ${formatHours(preview.hours)}` : 'Total hours: —'}
      </Text>
      {errors.map((e) => (
        <Text key={e} style={styles.error}>• {e}</Text>
      ))}
      {success ? <Text style={styles.success}>{success}</Text> : null}
      <Pressable style={styles.button} onPress={submit}>
        <Text style={styles.buttonText}>Submit timesheet</Text>
      </Pressable>
      <Text style={styles.sectionTitle}>My entries</Text>
      <Text style={styles.muted}>Total for the week of {date || todayString()}: {formatHours(weekHours)}</Text>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.muted}>No entries yet. Submit your first shift above.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.date} · {formatHours(item.hours)}</Text>
              <Text style={styles.muted}>
                {item.startTime}–{item.endTime} · break {item.breakMinutes} min · {item.status}
                {item.note ? ` · ${item.note}` : ''}
              </Text>
            </View>
            <Pressable onPress={() => remove(item.id)} accessibilityLabel={`Delete entry for ${item.date}`}>
              <Text style={styles.delete}>Delete</Text>
            </Pressable>
          </View>
        )}
      />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 56, backgroundColor: '#fff' },
  centered: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  title: { fontSize: 28, fontWeight: '700' },
  subtitle: { color: '#555', marginBottom: 16, marginTop: 4 },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 16 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  preview: { fontSize: 18, fontWeight: '700', marginTop: 16 },
  error: { color: '#b00020', marginTop: 6 },
  success: { color: '#137333', marginTop: 6, fontWeight: '600' },
  button: { backgroundColor: '#111', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sectionTitle: { fontSize: 20, fontWeight: '700', marginTop: 24, marginBottom: 4 },
  muted: { color: '#555' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e3e3e3', borderRadius: 8, padding: 12, marginTop: 10 },
  cardTitle: { fontWeight: '700', fontSize: 16 },
  delete: { color: '#b00020', fontWeight: '600' },
});
