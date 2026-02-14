import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Dimensions,
} from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { ArrowLeft, CheckCircle2, Cpu, Globe, Terminal } from 'lucide-react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

const { width } = Dimensions.get('window');

interface Props {
  token: string;
  onDone?: () => void;
}

const API_URL = 'http://10.0.2.2:3000/api/v1/tickets';

const CreateTicket: React.FC<Props> = ({ token, onDone }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Software');
  const [loading, setLoading] = useState(false);
  const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);

  const priorities = [
    { label: 'Low', color: '#10b981' },
    { label: 'Medium', color: '#f59e0b' },
    { label: 'High', color: '#ef4444' },
    { label: 'Critical', color: '#7f1d1d' },
  ];

  const categories = [
    { label: 'Hardware', icon: Cpu },
    { label: 'Software', icon: Terminal },
    { label: 'Network', icon: Globe },
  ];

  const submit = async () => {
    if (!title || !description) {
      Alert.alert('Hold on', 'Please fill in both the title and description.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ticket: { title, description, priority, category, status: 'open' },
        }),
      });

      if (res.ok) {
        // Small delay helps Android render modal reliably after network
        setTimeout(() => {
          setIsSuccessModalVisible(true);
        }, 100);
      } else {
        const json = await res.json();
        Alert.alert('Error', json.message || 'Failed to create ticket');
      }
    } catch (err: any) {
      Alert.alert('Network error', 'Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onDone} style={styles.backBtn}>
              <ArrowLeft size={24} color="#1e293b" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Ticket</Text>
            <View style={{ width: 40 }} />
          </View>

          <Animated.View entering={FadeInUp.delay(200)} style={styles.formCard}>
            <Text style={styles.label}>What's the issue?</Text>
            <TextInput
              placeholder="Brief summary"
              value={title}
              onChangeText={setTitle}
              style={styles.input}
              placeholderTextColor="#94a3b8"
            />

            <Text style={styles.label}>Detailed Description</Text>
            <TextInput
              placeholder="Tell us more..."
              value={description}
              onChangeText={setDescription}
              style={[styles.input, styles.textArea]}
              multiline
              numberOfLines={4}
              placeholderTextColor="#94a3b8"
            />

            <Text style={styles.label}>Priority Level</Text>
            <View style={styles.chipContainer}>
              {priorities.map((p) => (
                <TouchableOpacity
                  key={p.label}
                  onPress={() => setPriority(p.label)}
                  style={[
                    styles.priorityChip,
                    priority === p.label && { backgroundColor: p.color, borderColor: p.color },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      priority === p.label && { color: '#fff' },
                    ]}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryContainer}>
              {categories.map((c) => {
                const Icon = c.icon;
                const isActive = category === c.label;
                return (
                  <TouchableOpacity
                    key={c.label}
                    onPress={() => setCategory(c.label)}
                    style={[styles.catCard, isActive && styles.catCardActive]}
                  >
                    <Icon size={20} color={isActive ? '#2563eb' : '#64748b'} />
                    <Text
                      style={[styles.catText, isActive && styles.catTextActive]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={submit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Create Ticket</Text>
                  <CheckCircle2 size={20} color="#fff" />
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* SUCCESS MODAL */}
      <Modal
        visible={isSuccessModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            entering={ZoomIn.duration(400)}
            style={styles.modalContent}
          >
            <View style={styles.successCircle}>
              <CheckCircle2 size={50} color="#fff" />
            </View>

            <Text style={styles.modalTitle}>Ticket Created!</Text>
            <Text style={styles.modalSubTitle}>
              Your support request has been logged successfully. We'll notify you
              of updates.
            </Text>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => {
                setIsSuccessModalVisible(false);
                onDone?.();
              }}
            >
              <Text style={styles.modalButtonText}>Got it!</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      {/* Confetti at root level – shoots over the modal */}
      {isSuccessModalVisible && (
        <ConfettiCannon
          count={60}
          origin={{ x: width / 2, y: -20 }}
          fadeOut
          fallSpeed={2500}
          explosionSpeed={600} // optional: feels snappier
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { padding: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#1e293b' },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    elevation: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    borderRadius: 12,
    color: '#1e293b',
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  priorityChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  categoryContainer: { flexDirection: 'row', gap: 10 },
  catCard: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    gap: 4,
  },
  catCardActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  catText: { fontSize: 11, fontWeight: '600', color: '#64748b' },
  catTextActive: { color: '#2563eb' },
  submitBtn: {
    backgroundColor: '#2563eb',
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 30,
  },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 30,
    alignItems: 'center',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  successCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 10,
  },
  modalSubTitle: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 25,
  },
  modalButton: {
    backgroundColor: '#0f172a',
    paddingVertical: 15,
    borderRadius: 15,
    width: '100%',
    alignItems: 'center',
  },
  modalButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default CreateTicket;