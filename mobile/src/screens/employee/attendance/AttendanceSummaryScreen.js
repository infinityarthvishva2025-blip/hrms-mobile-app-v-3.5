/**
 * AttendanceSummaryScreen.js
 * ─────────────────────────────────────────────────────────
 * Premium attendance history screen with date filtering,
 * quick summary stats, and the existing table-based view.
 *
 * All existing functionality preserved:
 *  • Date range filter (DatePickerInput + GradientButton)
 *  • Pull-to-refresh
 *  • AttendanceTable with correction request handling
 *  • Loading / empty states
 *  • useFocusEffect auto-refresh
 * ─────────────────────────────────────────────────────────
 */
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AttendanceTable from '../../../components/common/AttendanceTable';
import DatePickerInput from '../../../components/common/DatePickerInput';
import GradientButton from '../../../components/common/GradientButton';
import theme from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import AttendanceService from '../../../services/AttendanceService';

// ── Helpers ──
const formatDateToString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const AttendanceSummaryScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    // ── State ──
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [attendanceData, setAttendanceData] = useState([]);

    // Default: 30 days back → today
    const [fromDate, setFromDate] = useState(
        formatDateToString(new Date(Date.now() - 30 * 86400000)),
    );
    const [toDate, setToDate] = useState(formatDateToString(new Date()));

    // ── Quick Stats (computed from data) ──
    const stats = useMemo(() => {
        if (!attendanceData.length) return { total: 0, present: 0, absent: 0, late: 0 };
        const present = attendanceData.filter(
            (r) => r.status?.toLowerCase() === 'present' || r.status?.toLowerCase() === 'p',
        ).length;
        const absent = attendanceData.filter(
            (r) => r.status?.toLowerCase() === 'absent' || r.status?.toLowerCase() === 'a',
        ).length;
        const late = attendanceData.filter(
            (r) => r.status?.toLowerCase() === 'late' || r.status?.toLowerCase() === 'l',
        ).length;
        return { total: attendanceData.length, present, absent, late };
    }, [attendanceData]);

    // ── Data Fetching (unchanged logic) ──
    const fetchAttendanceSummary = useCallback(
        async (isRefresh = false) => {
            if (!isRefresh) setLoading(true);
            try {
                if (!fromDate || !toDate) {
                    Alert.alert('Validation', 'Please select both from and to dates');
                    setLoading(false);
                    return;
                }
                if (new Date(fromDate) > new Date(toDate)) {
                    Alert.alert('Validation', 'From date cannot be after To date');
                    setLoading(false);
                    return;
                }

                console.log('Fetching attendance from:', fromDate, 'to:', toDate);

                const data = await AttendanceService.getMySummary({
                    fromDate: fromDate,
                    toDate: toDate,
                });

                if (data && data.records) {
                    setAttendanceData(data.records);
                } else {
                    setAttendanceData([]);
                }
            } catch (error) {
                console.error('Fetch summary error:', error);
                Alert.alert(
                    'Error',
                    error.response?.data?.message || 'Failed to fetch attendance summary',
                );
                setAttendanceData([]);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [fromDate, toDate],
    );

    useFocusEffect(
        useCallback(() => {
            fetchAttendanceSummary();
        }, [fetchAttendanceSummary]),
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchAttendanceSummary(true);
    };

    // ── Correction Handler (unchanged) ──
    const handleCorrectionRequest = (record) => {
        if (!record.token) {
            Alert.alert('Not Allowed', 'Correction request is not available for this record');
            return;
        }
        if (record.correctionStatus === 'Pending') {
            Alert.alert('Already Requested', 'A correction request is already pending for this record');
            return;
        }
        if (record.correctionStatus === 'Approved') {
            Alert.alert('Already Approved', 'Correction has already been approved for this record');
            return;
        }
        if (record.status === 'A') {
            Alert.alert('cant send the request', 'you were absent');
            return;
        }
        if (record.status === 'WO') {
            Alert.alert('cant send the request', 'It was a weekly off');
            return;
        }
                if (record.status === 'WO') {
            Alert.alert('Already Approved', 'Correction has already been approved for this record');
            return;
        }
        navigation.navigate('Regularization', { attendanceRecord: record });
    };

    // ── Render ──
    return (
        <View style={styles.container}>
            {/* ═══════════════════════════════════════
                GRADIENT HEADER
            ═══════════════════════════════════════ */}
            <LinearGradient
                colors={theme.colors.gradientHeader}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.headerGradient, { paddingTop: insets.top + 12 }]}
            >
                {/* Top Bar */}
                <View style={styles.headerRow}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backBtn}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="arrow-back" size={22} color="#FFF" />
                    </TouchableOpacity>
                    <View style={styles.headerTextBlock}>
                        <Text style={styles.headerTitle}>Attendance History</Text>
                        <Text style={styles.headerSub}>
                            {user?.employeeName || 'Employee'} • {user?.employeeCode || ''}
                        </Text>
                    </View>
                    <TouchableOpacity
                        onPress={onRefresh}
                        style={styles.refreshBtn}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="refresh" size={20} color="#FFF" />
                    </TouchableOpacity>
                </View>

                {/* ── Quick Stats Bar ── */}
                <View style={styles.statsBar}>
                    <StatPill label="Total" value={stats.total} color="#FFF" />
                    <View style={styles.statDivider} />
                    <StatPill label="Present" value={stats.present} color="#6EE7B7" />
                    <View style={styles.statDivider} />
                    <StatPill label="Absent" value={stats.absent} color="#FCA5A5" />
                    <View style={styles.statDivider} />
                    <StatPill label="Late" value={stats.late} color="#FDE68A" />
                </View>
            </LinearGradient>

            {/* ═══════════════════════════════════════
                CONTENT
            ═══════════════════════════════════════ */}
            <View style={styles.contentWrapper}>
                {/* ── Date Filter Card (overlapping header) ── */}
                <View style={[styles.filterCard, theme.shadow.medium]}>
                    <View style={styles.filterHeader}>
                        <View style={styles.filterIconWrap}>
                            <Ionicons name="funnel" size={16} color={theme.colors.primary} />
                        </View>
                        <Text style={styles.filterTitle}>Date Range</Text>
                    </View>

                    <View style={styles.filterRow}>
                        <View style={styles.dateInputWrap}>
                            <DatePickerInput
                                label="From"
                                value={fromDate}
                                onChange={setFromDate}
                                maximumDate={new Date()}
                            />
                        </View>
                        <View style={styles.filterArrow}>
                            <Ionicons name="arrow-forward" size={14} color={theme.colors.textTertiary} />
                        </View>
                        <View style={styles.dateInputWrap}>
                            <DatePickerInput
                                label="To"
                                value={toDate}
                                onChange={setToDate}
                                maximumDate={new Date()}
                            />
                        </View>
                    </View>

                    <GradientButton
                        title="Apply Filter"
                        onPress={() => fetchAttendanceSummary()}
                        icon={<Ionicons name="search" size={16} color="#FFF" />}
                        style={styles.filterBtn}
                    />
                </View>

                {/* ── Scrollable Table Area ── */}
                <ScrollView
                    style={styles.scrollArea}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={[theme.colors.primary]}
                            tintColor={theme.colors.primary}
                        />
                    }
                >
                    {loading && !refreshing ? (
                        <View style={styles.loaderWrap}>
                            <View style={styles.loaderCircle}>
                                <ActivityIndicator size="large" color={theme.colors.primary} />
                            </View>
                            <Text style={styles.loaderText}>Syncing records…</Text>
                            <Text style={styles.loaderSub}>Fetching your attendance data</Text>
                        </View>
                    ) : attendanceData.length === 0 ? (
                        <View style={styles.emptyWrap}>
                            <View style={styles.emptyIconBg}>
                                <Ionicons name="calendar-clear" size={40} color={theme.colors.primary} />
                            </View>
                            <Text style={styles.emptyTitle}>No Records Found</Text>
                            <Text style={styles.emptySub}>
                                No attendance logs for the selected date range. Try adjusting the filter above.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.tableWrap}>
                            {/* Record count badge */}
                            <View style={styles.recordCountRow}>
                                <Ionicons name="list" size={14} color={theme.colors.textSecondary} />
                                <Text style={styles.recordCountText}>
                                    {attendanceData.length} record{attendanceData.length !== 1 ? 's' : ''} found
                                </Text>
                            </View>

                            {/* Existing AttendanceTable — UNTOUCHED */}
                            <AttendanceTable
                                data={attendanceData}
                                onRequestCorrection={handleCorrectionRequest}
                            />
                        </View>
                    )}
                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        </View>
    );
};

// ── Stat Pill Component ──
const StatPill = ({ label, value, color }) => (
    <View style={styles.statPill}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

// ─────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },

    // ── Header ──
    headerGradient: {
        paddingHorizontal: 20,
        paddingBottom: 50,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.18)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTextBlock: {
        flex: 1,
        marginLeft: 14,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFF',
        letterSpacing: -0.3,
    },
    headerSub: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.85)',
        marginTop: 2,
        fontWeight: '500',
    },
    refreshBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ── Stats Bar ──
    statsBar: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.14)',
        borderRadius: 16,
        paddingVertical: 12,
        paddingHorizontal: 4,
        alignItems: 'center',
        justifyContent: 'space-around',
    },
    statPill: {
        alignItems: 'center',
        flex: 1,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.75)',
        marginTop: 2,
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },
    statDivider: {
        width: 1,
        height: 28,
        backgroundColor: 'rgba(255,255,255,0.18)',
    },

    // ── Content ──
    contentWrapper: {
        flex: 1,
        marginTop: -32,
        paddingHorizontal: 16,
    },

    // ── Filter Card ──
    filterCard: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    filterHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    filterIconWrap: {
        width: 30,
        height: 30,
        borderRadius: 10,
        backgroundColor: `${theme.colors.primary}12`,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.text,
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    dateInputWrap: {
        flex: 1,
    },
    filterArrow: {
        paddingHorizontal: 6,
        paddingBottom: 14,
        justifyContent: 'center',
    },
    filterBtn: {
        borderRadius: 14,
        height: 46,
    },

    // ── Scroll / Table ──
    scrollArea: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    tableWrap: {
        flex: 1,
    },
    recordCountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    recordCountText: {
        fontSize: 12,
        fontWeight: '600',
        color: theme.colors.textSecondary,
    },

    // ── Loading ──
    loaderWrap: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    loaderCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: `${theme.colors.primary}10`,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    loaderText: {
        fontSize: 15,
        fontWeight: '600',
        color: theme.colors.text,
    },
    loaderSub: {
        fontSize: 13,
        color: theme.colors.textTertiary,
        marginTop: 4,
    },

    // ── Empty State ──
    emptyWrap: {
        alignItems: 'center',
        padding: 40,
        backgroundColor: '#FFF',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    emptyIconBg: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#EEF2FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: theme.colors.text,
        marginBottom: 8,
    },
    emptySub: {
        fontSize: 13,
        color: theme.colors.textTertiary,
        textAlign: 'center',
        maxWidth: 260,
        lineHeight: 20,
    },
});

export default AttendanceSummaryScreen;
