import React, { useEffect, useState, useRef } from 'react';
import {
  SafeAreaView, View, Text, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator, StatusBar, Dimensions, Image
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { LogOut, PlusCircle, History, MessageSquare, ShieldCheck, Zap, Bell } from 'lucide-react-native';
import PushNotification from 'react-native-push-notification';

const { width } = Dimensions.get('window');
const API_URL = 'http://10.0.2.2:3000/api/v1/tickets';
const NOTIFICATIONS_API_URL = 'http://10.0.2.2:3000/api/v1/notifications';

const Dashboard: React.FC<any> = ({ onLogout, onNavigate, token }) => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentCounts, setCommentCounts] = useState<{ [key: number]: number }>({});
  const [carouselIndex, setCarouselIndex] = useState(0);
  const flatListRef = useRef<FlatList<any>>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestNotification, setLatestNotification] = useState<any | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning,';
    if (hour < 18) return 'Good Afternoon,';
    return 'Good Evening,';
  };

  const carouselImages = [
    { id: 1, uri: 'https://t3.ftcdn.net/jpg/02/37/68/16/360_F_237681688_Ud7ldjHjG4pBzFMNVzd1UgOVHPAxhEI1.jpg?w=800' },
    { id: 2, uri: 'https://i0.wp.com/blogs.xpheno.com/wp-content/uploads/2025/01/Desktop-Support-Engineer-Responsibilities-1.png?resize=982%2C604&ssl=1?w=800' },
    { id: 3, uri: 'https://i0.wp.com/blogs.xpheno.com/wp-content/uploads/2025/01/Desktop-Support-Engineer-Responsibilities-2.jpg?resize=1024%2C683&ssl=1?w=800' },
  ];

  // ... [keep your existing handleLogout and fetchCommentCount logic here] ...

  // Auto-scroll carousel every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIndex((prev) => {
        const next = prev === carouselImages.length - 1 ? 0 : prev + 1;
        flatListRef.current?.scrollToIndex({
          index: next,
          animated: true,
        });
        return next;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      if (!token) return;
      setLoading(true);
      try {
        const res = await fetch(API_URL, { headers: { Authorization: `Bearer ${token}` } });
        const json = await res.json();
        if (res.ok) {
          setTickets(json);
          json.forEach((ticket: any) => fetchCommentCount(ticket.id));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetchNotifications();
  }, [token]);

  const fetchCommentCount = async (ticketId: number) => {
    try {
      const res = await fetch(`http://10.0.2.2:3000/api/v1/comments?ticket_id=${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCommentCounts(prev => ({ ...prev, [ticketId]: json.data.length }));
      }
    } catch (e) { }
  };

  const getLatestUpdatedTickets = (ticketsList: any[]) => {
    return ticketsList
      .sort((a, b) => {
        const dateA = new Date(a.updated_at || a.created_at || 0).getTime();
        const dateB = new Date(b.updated_at || b.created_at || 0).getTime();
        return dateB - dateA; // newest first
      })
      .slice(0, 3); // only top 3
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch(NOTIFICATIONS_API_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setNotifications(json.data);
        const unread = json.data.filter((n: any) => !n.read).length;
        setUnreadCount(unread);
        // update app icon badge (requires native setup)
        try {
          PushNotification.setApplicationIconBadgeNumber(unread);
        } catch (e) {
          console.warn('Badge update failed', e);
        }
        setLatestNotification(json.data[0] || null);
      }
    } catch (e) {
      console.error('Error fetching notifications', e);
    }
  };

  const handleNotificationPress = async (notification: any) => {
    try {
      // optimistic local update
      setNotifications(prev => {
        const updated = prev.map(n =>
          n.id === notification.id ? { ...n, read: true } : n
        );
        const unread = updated.filter(n => !n.read).length;
        setUnreadCount(unread);
        try {
          PushNotification.setApplicationIconBadgeNumber(unread);
        } catch (e) {
          console.warn('Badge update failed', e);
        }
        const nextLatest = updated.find(n => !n.read) || updated[0] || null;
        setLatestNotification(nextLatest);
        return updated.filter(n => !n.read);
      });

      // inform backend this notification is now read
      await fetch(`${NOTIFICATIONS_API_URL}/${notification.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ read: true }),
      });
    } catch (e) {
      console.error('Error marking notification as read', e);
    }
  };

  const renderTicketItem = ({ item, index }: { item: any, index: number }) => {
    const count = commentCounts[item.id] ?? 0;
    const isHigh = item.priority?.toLowerCase() === 'high';

    return (
      <Animated.View entering={FadeInDown.delay(index * 100).duration(500)}>
        <TouchableOpacity
          style={styles.ticketCard}
          onPress={() => onNavigate && onNavigate('comments', item.id)}
          activeOpacity={0.9}
        >
          <View style={styles.cardHeader}>
            <View style={styles.idBadge}>
              <Text style={styles.ticketId}>#{item.id}</Text>
            </View>
            <View style={[styles.statusBadge, item.status === 'open' ? styles.bgOpen : styles.bgClosed]}>
              <Text style={[styles.statusText, item.status === 'open' ? styles.textOpen : styles.textClosed]}>
                {item.status}
              </Text>
            </View>
          </View>

          <Text style={styles.ticketTitle} numberOfLines={1}>{item.title}</Text>

          <View style={styles.cardFooter}>
            <View style={styles.footerLeft}>
              <MessageSquare size={14} color="#64748b" />
              <Text style={styles.footerText}>{count} Comments</Text>
            </View>
            <View style={styles.footerRight}>
              <Zap size={14} color={isHigh ? '#ef4444' : '#2563eb'} />
              <Text style={[styles.footerText, isHigh && { color: '#ef4444', fontWeight: '700' }]}>
                {item.priority}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />

      {/* Header Section */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.title}>Help Desk</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.bellBtn}
            activeOpacity={0.8}
            onPress={() => setShowNotifications(true)}
          >
            <Bell size={20} color="#0f172a" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
            <LogOut size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      

      {/* Modern Action Cards */}
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: '#2563eb' }]}
          onPress={() => onNavigate('create')}
        >
          <PlusCircle size={24} color="#fff" />
          <Text style={styles.actionLabel}>New Ticket</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: '#0f172a' }]}
          onPress={() => onNavigate('view')}
        >
          <History size={24} color="#fff" />
          <Text style={styles.actionLabel}>View History</Text>
        </TouchableOpacity>
      </View>

      {/* Visual Carousel */}
      <View style={styles.carouselWrapper}>
        <FlatList
          ref={flatListRef}
          data={carouselImages}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => setCarouselIndex(Math.round(e.nativeEvent.contentOffset.x / (width - 48)))}
          renderItem={({ item }) => (
            <Animated.View entering={FadeInRight} style={styles.carouselItem}>
              <Image
                source={{ uri: item.uri }}
                style={styles.carouselImg}
                resizeMode="cover"   // or "contain"
              />

              <View style={styles.carouselOverlay}>
                <ShieldCheck color="#fff" size={20} />
                <Text style={styles.overlayText}>Secure Support Encryption Active</Text>
              </View>
            </Animated.View>
          )}
        />
        <View style={styles.dotContainer}>
          {carouselImages.map((_, i) => (
            <View key={i} style={[styles.dot, carouselIndex === i && styles.dotActive]} />
          ))}
        </View>
      </View>

      {/* Latest Updates Section */}
      <View style={styles.listContainer}>
        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Latest Updates</Text>
          <TouchableOpacity onPress={() => onNavigate('view')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color="#2563eb" size="large" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={getLatestUpdatedTickets(tickets)}
            renderItem={renderTicketItem}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={{ paddingBottom: 40 }}
            ListEmptyComponent={<Text style={styles.empty}>No active tickets</Text>}
            showsVerticalScrollIndicator={false}   // 👈 hide scrollbar
          />

        )}
      </View>

      {showNotifications && (
        <View style={styles.notificationOverlay}>
          <TouchableOpacity
            style={styles.overlayBackdrop}
            activeOpacity={1}
            onPress={() => setShowNotifications(false)}
          />
          <View style={styles.notificationDrawer}>
            <View style={styles.notificationDrawerHeader}>
              <Text style={styles.notificationDrawerTitle}>Notifications</Text>
              <Text style={styles.notificationDrawerSubtitle}>
                {unreadCount} unread
              </Text>
            </View>

            <FlatList
              data={notifications}
              keyExtractor={item => item.id.toString()}
              contentContainerStyle={styles.notificationList}
              ListEmptyComponent={
                <Text style={styles.notificationEmpty}>No notifications</Text>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.notificationItem}
                  onPress={() => handleNotificationPress(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.notificationItemContent}>
                    <Text
                      style={[
                        styles.notificationItemMessage,
                        !item.read && styles.notificationItemMessageUnread,
                      ]}
                      numberOfLines={2}
                    >
                      {item.message}
                    </Text>
                    <Text style={styles.notificationItemMeta}>
                      {new Date(item.created_at).toLocaleString()}
                    </Text>
                  </View>
                  {!item.read && <View style={styles.unreadDot} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 20
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  greeting: { fontSize: 16, color: '#64748b', fontWeight: '500' },
  title: { fontSize: 28, fontWeight: '800', color: '#1e293b' },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  logoutBtn: {
    width: 45, height: 45, borderRadius: 15, backgroundColor: '#fee2e2',
    justifyContent: 'center', alignItems: 'center'
  },
  notificationBanner: {
    marginTop: 12,
    marginHorizontal: 24,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#e0f2fe',
  },
  notificationTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0369a1',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  notificationMessage: {
    fontSize: 13,
    color: '#0f172a',
  },
  notificationOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    zIndex: 999,
    elevation: 10,
  },
  overlayBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.4)',
  },
  notificationDrawer: {
    width: width * 0.75,
    backgroundColor: '#0f172a',
    paddingTop: 40,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  notificationDrawerHeader: {
    marginBottom: 16,
  },
  notificationDrawerTitle: {
    color: '#e5e7eb',
    fontSize: 18,
    fontWeight: '800',
  },
  notificationDrawerSubtitle: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2,
  },
  notificationList: {
    paddingBottom: 40,
  },
  notificationEmpty: {
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 24,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1f2937',
  },
  notificationItemContent: {
    flex: 1,
  },
  notificationItemMessage: {
    color: '#e5e7eb',
    fontSize: 13,
  },
  notificationItemMessageUnread: {
    fontWeight: '700',
  },
  notificationItemMeta: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
    marginLeft: 8,
  },
  actionGrid: { flexDirection: 'row', gap: 15, paddingHorizontal: 24, marginVertical: 20 },
  actionCard: {
    flex: 1, height: 100, borderRadius: 20, padding: 16,
    justifyContent: 'space-between', elevation: 8, shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8
  },
  actionLabel: { color: '#fff', fontWeight: '700', fontSize: 14 },

  carouselWrapper: { marginVertical: 10 },
  carouselItem: { width: width - 48, height: 200, marginHorizontal: 24, borderRadius: 24, overflow: 'hidden' },
  carouselImg: { width: '100%', height: '100%' },
  carouselOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0, padding: 15,
    backgroundColor: 'rgba(0,0,0,0.3)', flexDirection: 'row', alignItems: 'center', gap: 8
  },
  overlayText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  dotContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 10, gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#cbd5e1' },
  dotActive: { backgroundColor: '#2563eb', width: 20 },

  listContainer: {
  flex: 1,
  paddingHorizontal: 24,
  marginTop: 10,
  backgroundColor: '#6ec2e9',   // 👈 change to any color you like
  borderTopLeftRadius: 30,
  borderTopRightRadius: 30,
  paddingTop: 20,
},
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  seeAll: { color: '#2563eb', fontWeight: '600', fontSize: 13 },

  ticketCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#f1f5f9', elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  idBadge: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  ticketId: { color: '#64748b', fontSize: 12, fontWeight: '700' },
  ticketTitle: { fontSize: 16, fontWeight: '700', color: '#334155', marginBottom: 12 },

  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  bgOpen: { backgroundColor: '#dcfce7' },
  textOpen: { color: '#15803d' },
  bgClosed: { backgroundColor: '#fee2e2' },
  textClosed: { color: '#b91c1c' },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f8fafc', paddingTop: 10 },
  footerLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerText: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 20 }
});

export default Dashboard;