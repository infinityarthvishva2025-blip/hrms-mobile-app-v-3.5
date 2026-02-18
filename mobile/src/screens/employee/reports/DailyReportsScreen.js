// screens/hrms/dailyreports/DailyReportsScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../services/api';
import DatePickerInput from '../../../components/common/DatePickerInput';
import theme from '../../../constants/theme';
// import api from '../../../services/api'; // your configured axios instance
// import theme from '../../../constants/theme';
// import DatePickerInput from '../../../components/common/DatePickerInput'; // existing component

// Helper to format ISO date to "DD MMM YYYY"
const formatDisplayDate = (isoString) => {
  const date = new Date(isoString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = date.toLocaleString('default', { month: 'short' }); // "Feb"
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
};

// Helper to get today's date in YYYY-MM-DD format
const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const DailyReportsScreen = () => {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch reports when selectedDate changes (or on mount)
  useEffect(() => {
    fetchReports();
  }, [selectedDate]); // refetch when date changes

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      // Use the provided API with selectedDate query param
      const response = await api.get('/DailyReportApi/mysent', {
        params: { selectedDate },
      });
      setReports(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const renderRecipients = (recipients) => {
    if (!recipients || recipients.length === 0) {
      return <Text style={styles.placeholder}>No recipients</Text>;
    }
    return recipients.map((recipient, index) => (
      <View key={index} style={styles.recipientItem}>
        <View style={styles.recipientInfo}>
          <Text style={styles.recipientName}>{recipient.receiverName}</Text>
          <Text style={styles.recipientRole}>{recipient.receiverRole}</Text>
        </View>
        <View style={[styles.readStatus, recipient.isRead ? styles.read : styles.unread]}>
          <Text style={styles.readStatusText}>
            {recipient.isRead ? 'Read' : 'Unread'}
          </Text>
        </View>
      </View>
    ));
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      {/* Date */}
      <View style={styles.dateContainer}>
        <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
        <Text style={styles.dateText}>{formatDisplayDate(item.createdDate)}</Text>
      </View>

      {/* Today's Work */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Today's Work</Text>
        <Text style={styles.sectionContent}>{item.todaysWork || '—'}</Text>
      </View>

      {/* Pending Work */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Pending Work</Text>
        <Text style={styles.sectionContent}>{item.pendingWork || '—'}</Text>
      </View>

      {/* Issues */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Issues</Text>
        <Text style={styles.sectionContent}>{item.issues || '—'}</Text>
      </View>

      {/* Attachment */}
      {item.attachment ? (
        <View style={styles.attachmentContainer}>
          <Ionicons name="attach-outline" size={16} color={theme.colors.primary} />
          <Text style={styles.attachmentText}>{item.attachment}</Text>
        </View>
      ) : null}

      {/* Recipients */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Recipients</Text>
        {renderRecipients(item.recipients)}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Date picker row */}
      <View style={styles.filterContainer}>
        <DatePickerInput
          label="Select Date"
          value={selectedDate}
          onChange={setSelectedDate}
          maximumDate={new Date()} // optional: prevent future dates
        />
        {/* Optional manual refresh button, but we auto-refresh on date change */}
      </View>

      {loading && (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      )}

      {!loading && error && (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchReports}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && !error && reports.length === 0 && (
        <View style={styles.centerContainer}>
          <Ionicons name="document-text-outline" size={48} color={theme.colors.textTertiary} />
          <Text style={styles.emptyText}>No reports for this date</Text>
        </View>
      )}

      {!loading && !error && reports.length > 0 && (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  listContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  dateText: {
    marginLeft: 6,
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  section: {
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textTertiary,
    textTransform: 'uppercase',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  sectionContent: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
  },
  attachmentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 8,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 8,
  },
  attachmentText: {
    marginLeft: 8,
    fontSize: 13,
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
  recipientItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  recipientInfo: {
    flex: 1,
  },
  recipientName: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.text,
  },
  recipientRole: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  readStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  read: {
    backgroundColor: theme.colors.success + '20', // 20% opacity
  },
  unread: {
    backgroundColor: theme.colors.warning + '20',
  },
  readStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: theme.colors.textTertiary,
    textAlign: 'center',
  },
  placeholder: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    fontStyle: 'italic',
  },
});

export default DailyReportsScreen;