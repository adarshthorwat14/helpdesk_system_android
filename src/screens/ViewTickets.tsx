import React, { useEffect, useState } from 'react';
import {
  SafeAreaView, View, Text, SectionList, StyleSheet,
  ActivityIndicator, TouchableOpacity, Alert, StatusBar, RefreshControl
} from 'react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/Feather';

interface Props {
  token: string;
  onBack?: () => void;
  onNavigate?: (screen: 'comments', ticketId?: number) => void;
}

const API_URL = 'http://10.0.2.2:3000/api/v1/tickets';

const ViewTickets: React.FC<Props> = ({ token, onBack, onNavigate }) => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTickets = async () => {
    try {
      const res = await fetch(API_URL, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      const json = await res.json();
      if (!res.ok) {
        Alert.alert('Error', json.message || 'Failed to fetch tickets');
        return;
      }
      // Assuming json is the array, or json.data based on your API structure
      setTickets(Array.isArray(json) ? json : json.data || []);
    } catch (err: any) {
      Alert.alert('Network error', err.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [token]);

  const onRefresh = () => {
    setRefreshing(true);
    loadTickets();
  };

  const getStatusStyle = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'open': return { bg: '#dcfce7', text: '#166534' };
      case 'closed': return { bg: '#fee2e2', text: '#991b1b' };
      default: return { bg: '#f1f5f9', text: '#475569' };
    }
  };

  const getStatusCounts = (ticketsList: any[]) => {
    const counts: { [key: string]: number } = {};
    ticketsList.forEach(ticket => {
      const status = ticket.status?.toLowerCase() || 'unknown';
      counts[status] = (counts[status] || 0) + 1;
    });
    return counts;
  };

  const statusCounts = getStatusCounts(tickets);

  const partitionByStatus = (ticketsList: any[]) => {
    const grouped: { [key: string]: any[] } = {}
    ticketsList.forEach(ticket => {
      const status = ticket.status?.toLowerCase() || 'unknown'
      if (!grouped[status]) {
        grouped[status] = []
      }
      grouped[status].push(ticket)
    })
    
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([status, ticketData]) => ({
        title: status.charAt(0).toUpperCase() + status.slice(1),
        status,
        data: ticketData
      }))
  };

  const renderTicket = ({ item, index }: { item: any, index: number }) => {
    const status = getStatusStyle(item.status);

    return (
      <Animated.View 
        entering={FadeInDown.delay(index * 100).duration(500)}
        layout={Layout.springify()}
      >
        <TouchableOpacity
          style={styles.ticketCard}
          onPress={() => onNavigate && onNavigate('comments', item.id)}
          activeOpacity={0.8}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
              <Text style={[styles.statusText, { color: status.text }]}>
                {item.status || 'General'}
              </Text>
            </View>
            <Text style={styles.ticketId}>#{item.id}</Text>
          </View>

          <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.itemSub} numberOfLines={2}>{item.description}</Text>

          <View style={styles.cardFooter}>
            <View style={styles.categoryTag}>
              <Icon name="layout" size={12} color="#64748b" />
              <Text style={styles.categoryText}>{item.category || 'Support'}</Text>
            </View>
            <Icon name="chevron-right" size={18} color="#cbd5e1" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      
      {/* Header Area */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backCircle} onPress={onBack}>
          <Icon name="arrow-left" size={20} color="#1e293b" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Support Portal</Text>
          <Text style={styles.headerSubTitle}>{tickets.length} Total Tickets</Text>
        </View>
        <TouchableOpacity style={styles.headerIcon}>
           <Icon name="plus" size={24} color="#2563eb" />
        </TouchableOpacity>
      </View>

      {/* Status Count Summary */}
      <View style={styles.summaryContainer}>
        {Object.entries(statusCounts).map(([status, count]) => {
          const statusStyle = getStatusStyle(status);
          return (
            <View key={status} style={styles.countCard}>
              <View style={[styles.countBadge, { backgroundColor: statusStyle.bg }]}>
                <Text style={[styles.countText, { color: statusStyle.text }]}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Text>
              </View>
              <Text style={styles.countNumber}>{count}</Text>
            </View>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Fetching your tickets...</Text>
        </View>
      ) : (
        <SectionList
          sections={partitionByStatus(tickets)}
          keyExtractor={(item) => item.id?.toString()}
          renderItem={renderTicket}
          renderSectionHeader={({ section: { title } }) => (
            <Text style={styles.sectionHeader}>{title} Tickets</Text>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No tickets found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#1e293b',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#334155'
  },
  backCircle: {
    width: 36, height: 36, borderRadius: 18, 
    backgroundColor: '#e9ebee', justifyContent: 'center', alignItems: 'center'
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#f1f5f9' },
  headerSubTitle: { fontSize: 13, color: '#cbd5e1', fontWeight: '500' },
  headerIcon: { padding: 4 },

  // List
  listContent: { padding: 16, paddingBottom: 100 },
  sectionHeader: { fontSize: 14, fontWeight: '700', color: '#cbd5e1', marginTop: 12, marginBottom: 10, paddingHorizontal: 4 },

  // Summary Section
  summaryContainer: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 10, backgroundColor: '#1e293b', borderBottomWidth: 1, borderBottomColor: '#334155' },
  countCard: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, backgroundColor: '#334155', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4 },
  countBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginBottom: 6 },
  countText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  countNumber: { fontSize: 18, fontWeight: '800', color: '#f1f5f9' },
  
  // Ticket Card
  ticketCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
    elevation: 3,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8
  },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  ticketId: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  
  itemTitle: { fontSize: 16, fontWeight: '700', color: '#f1f5f9', marginBottom: 6 },
  itemSub: { fontSize: 14, color: '#cbd5e1', lineHeight: 20, marginBottom: 12 },
  
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 12
  },
  categoryTag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  categoryText: { fontSize: 12, color: '#cbd5e1', fontWeight: '600' },

  // States
  loadingText: { marginTop: 10, color: '#cbd5e1', fontSize: 14 },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { marginTop: 12, color: '#64748b', fontSize: 16, fontWeight: '500' }
});

export default ViewTickets;