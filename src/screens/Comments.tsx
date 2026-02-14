import React, { useEffect, useState, useRef } from 'react';
import {
  SafeAreaView, View, Text, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator, StatusBar, TextInput,
  KeyboardAvoidingView, Platform, UIManager
} from 'react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/Feather';

// Constants (Keep your URLs same)
const COMMENTS_URL = 'http://10.0.2.2:3000/api/v1/comments';
const TICKETS_URL = 'http://10.0.2.2:3000/api/v1/tickets';

// --- Interfaces (Same as your original) ---
interface Comment {
  id: number;
  body: string;
  commented_at: string;
  user: { email: string };
  internal: boolean;
}

const Comments: React.FC<any> = ({ ticketId, onBack, token }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [commentText, setCommentText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  // --- Data Fetching (Keep your original logic) ---
  const loadCommentsData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${COMMENTS_URL}?ticket_id=${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok) setComments(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadTicketData = async () => {
    try {
      const res = await fetch(`${TICKETS_URL}/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok) setTicket(json.data);
    } catch (e) { console.log(e); }
  };

  useEffect(() => {
    loadCommentsData();
    loadTicketData();
  }, [ticketId]);

  const handleAddComment = async () => {
    if (!commentText.trim() || !token) return;
    setSubmitting(true);
    try {
      const res = await fetch(COMMENTS_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ body: commentText.trim(), ticket_id: ticketId, internal: false })
      });
      if (res.ok) {
        setCommentText('');
        loadCommentsData();
      }
    } catch (e) { console.error(e); }
    finally { setSubmitting(false); }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // --- Render Component for Each Comment ---
  const renderItem = ({ item, index }: { item: Comment; index: number }) => {
    // Mock check: If email matches a specific string, align right
    const isMe = item.user.email.includes('admin'); 

    return (
      <Animated.View 
        entering={FadeInDown.delay(index * 100).duration(400)} 
        layout={Layout.springify()}
        style={[styles.messageRow, isMe ? styles.rowRight : styles.rowLeft]}
      >
        {!isMe && (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.user.email[0].toUpperCase()}</Text>
          </View>
        )}
        <View style={[
          styles.bubble, 
          isMe ? styles.bubbleMe : styles.bubbleThem,
          item.internal && styles.internalBubble
        ]}>
          {!isMe && <Text style={styles.senderName}>{item.user.email.split('@')[0]}</Text>}
          <Text style={[styles.bodyText, isMe ? styles.textWhite : styles.textBlack]}>
            {item.body}
          </Text>
          <Text style={[styles.timeText, isMe ? styles.textWhiteDim : styles.textGrey]}>
            {formatDate(item.commented_at)}
          </Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Attractive Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
          <Icon name="arrow-left" size={24} color="#1e293b" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Ticket Support</Text>
          {ticket && <Text style={styles.headerSub}>#{ticket.id} • {ticket.status}</Text>}
        </View>
        <TouchableOpacity onPress={loadCommentsData} style={styles.iconBtn}>
          <Icon name="refresh-cw" size={20} color="#2563eb" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={comments}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listPadding}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Input Area */}
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputArea}>
          <TextInput
            style={styles.textInput}
            placeholder="Type your message..."
            placeholderTextColor="#94a3b8"
            multiline
            value={commentText}
            onChangeText={setCommentText}
          />
          <TouchableOpacity 
            onPress={handleAddComment}
            disabled={!commentText.trim() || submitting}
            style={[styles.sendBtn, !commentText.trim() && styles.sendBtnDisabled]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Icon name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // Header
  header: {
    height: 60, backgroundColor: '#fff', flexDirection: 'row', 
    alignItems: 'center', paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#e2e8f0',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  headerSub: { fontSize: 12, color: '#64748b' },
  iconBtn: { padding: 8 },

  // List & Bubbles
  listPadding: { padding: 16, paddingBottom: 32 },
  messageRow: { flexDirection: 'row', marginBottom: 16, alignItems: 'flex-end' },
  rowLeft: { alignSelf: 'flex-start' },
  rowRight: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  
  avatar: { 
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#2563eb', 
    justifyContent: 'center', alignItems: 'center', marginRight: 8 
  },
  avatarText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },

  bubble: { 
    maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, 
    borderRadius: 20, elevation: 1, shadowColor: '#000', 
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1 
  },
  bubbleThem: { backgroundColor: '#fff', borderBottomLeftRadius: 2 },
  bubbleMe: { backgroundColor: '#2563eb', borderBottomRightRadius: 2 },
  internalBubble: { backgroundColor: '#fef3c7', borderWidth: 1, borderColor: '#fbbf24', borderStyle: 'dashed' },

  // Bubble Text
  senderName: { fontSize: 11, fontWeight: '700', color: '#64748b', marginBottom: 2 },
  bodyText: { fontSize: 15, lineHeight: 20 },
  timeText: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  textWhite: { color: '#fff' },
  textBlack: { color: '#1e293b' },
  textWhiteDim: { color: 'rgba(255,255,255,0.7)' },
  textGrey: { color: '#94a3b8' },

  // Input
  inputArea: { 
    flexDirection: 'row', padding: 12, backgroundColor: '#fff', 
    alignItems: 'center', borderTopWidth: 1, borderTopColor: '#e2e8f0' 
  },
  textInput: { 
    flex: 1, backgroundColor: '#f8fafc', borderRadius: 24, 
    paddingHorizontal: 16, paddingVertical: 8, marginRight: 10, 
    fontSize: 15, color: '#1e293b', borderWidth: 1, borderColor: '#e2e8f0' 
  },
  sendBtn: { 
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#2563eb', 
    justifyContent: 'center', alignItems: 'center' 
  },
  sendBtnDisabled: { backgroundColor: '#94a3b8' }
});

export default Comments;