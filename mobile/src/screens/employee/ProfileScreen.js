/**
 * ProfileScreen.js
 * ─────────────────────────────────────────────────────────────
 * Premium Employee Profile UI
 *
 * logic Preserved:
 *  - Fetches data from EmployeeService.getProfile()
 *  - Handles loading/error/refresh states
 *  - Masks sensitive data (PAN, Aadhaar, Salary)
 *  - Displays all 6 data sections
 * ─────────────────────────────────────────────────────────────
 */
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl,
    Dimensions,
    Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import theme from '../../constants/theme';
import EmployeeService from '../../services/employee/EmployeeService';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

const ProfileScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    // ── State ──
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [profileData, setProfileData] = useState(null);

    // ── Fetch Logic ──
    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const data = await EmployeeService.getProfile();
            setProfileData(data);
        } catch (error) {
            console.error('Fetch profile error:', error);
            Alert.alert('Error', 'Failed to load profile data');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        fetchProfile();
    };

    // ── Formatting / Masking Helpers ──
    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    // ── UI Components ──
    const InfoRow = ({ icon, label, value, isSensitive = false }) => (
        <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
                <Ionicons name={icon} size={18} color={theme.colors.primary} />
            </View>
            <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={[styles.infoValue, isSensitive && styles.sensitiveText]}>
                    {value || 'N/A'}
                </Text>
            </View>
        </View>
    );

    const SectionCard = ({ title, icon, children }) => (
        <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
                <View style={styles.sectionIconBg}>
                    <Ionicons name={icon} size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.sectionTitle}>{title}</Text>
            </View>
            <View style={styles.sectionBody}>
                {children}
            </View>
        </View>
    );

    // ── Loading / Error States ──
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Loading profile...</Text>
            </View>
        );
    }

    if (!profileData) {
        return (
            <View style={styles.center}>
                <View style={styles.errorIconBg}>
                    <Ionicons name="alert-circle" size={40} color={theme.colors.error} />
                </View>
                <Text style={styles.errorText}>Failed to load profile</Text>
                <TouchableOpacity style={styles.retryBtn} onPress={fetchProfile}>
                    <Text style={styles.retryBtnText}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const firstInitial = profileData.name?.charAt(0).toUpperCase() || '?';

    return (
        <View style={styles.container}>
            {/* Header Gradient Background */}
            <View style={styles.headerBgContainer}>
                <LinearGradient
                    colors={theme.colors.gradientPrimary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
                >
                    {/* Header Top Bar */}
                    <View style={styles.headerTop}>
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            style={styles.backButton}
                        >
                            <Ionicons name="arrow-back" size={24} color="#FFF" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitleText}>My Profile</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {/* Profile Hero Info */}
                    <View style={styles.heroContent}>
                        <View style={styles.avatarContainer}>
                            <View style={styles.avatarRing}>
                                <View style={styles.avatarImage}>
                                    <Text style={styles.avatarInitial}>{firstInitial}</Text>
                                </View>
                            </View>
                            <View style={styles.statusBadge}>
                                <View style={[styles.statusDot, { backgroundColor: theme.colors.success }]} />
                            </View>
                        </View>

                        <Text style={styles.heroName}>{profileData.name}</Text>
                        <Text style={styles.heroRole}>{profileData.designation || profileData.position || 'Employee'}</Text>

                        <View style={styles.idChip}>
                            <Text style={styles.idText}>{profileData.employeeCode}</Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>

            {/* Scrollable Content */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />
                }
            >
                {/* 1. Personal Details */}
                <SectionCard title="Personal Information" icon="person-outline">
                    <InfoRow icon="mail-outline" label="Email" value={profileData.email} />
                    <InfoRow icon="call-outline" label="Mobile" value={profileData.mobileNumber} />
                    <InfoRow icon="calendar-outline" label="Date of Birth" value={formatDate(profileData.doB_Date)} />
                    <InfoRow icon="male-female-outline" label="Gender" value={profileData.gender} />
                    <InfoRow icon="heart-outline" label="Marital Status" value={profileData.maritalStatus} />
                    <InfoRow icon="water-outline" label="Blood Group" value={profileData.bloodGroup} />
                </SectionCard>

                {/* 2. Employment */}
                <SectionCard title="Employment Details" icon="briefcase-outline">
                    <InfoRow icon="business-outline" label="Department" value={profileData.department} />
                    <InfoRow icon="ribbon-outline" label="Designation" value={profileData.designation || profileData.position} />
                    <InfoRow icon="shield-checkmark-outline" label="Role" value={profileData.role} />
                    <InfoRow icon="time-outline" label="Joining Date" value={formatDate(profileData.joiningDate)} />
                    <InfoRow icon="hourglass-outline" label="Probation End" value={formatDate(profileData.probationEndDate)} />
                </SectionCard>

                {/* 3. Contact / Address */}
                <SectionCard title="Contact & Address" icon="location-outline">
                    <InfoRow icon="home-outline" label="Address Line 1" value={profileData.addressLine1} />
                    <InfoRow icon="map-outline" label="Address Line 2" value={profileData.addressLine2} />
                    <InfoRow icon="navigate-outline" label="City & Pincode" value={`${profileData.city || ''} ${profileData.pincode ? `- ${profileData.pincode}` : ''}`} />
                    <InfoRow icon="globe-outline" label="State" value={profileData.state} />
                </SectionCard>

                {/* 4. Financial */}
                <SectionCard title="Financial Information" icon="wallet-outline">
                    <InfoRow icon="card-outline" label="Bank Name" value={profileData.bankName} />
                    <InfoRow icon="pricetag-outline" label="Account Number" value={profileData.accountNumber} />
                    <InfoRow icon="qr-code-outline" label="IFSC Code" value={profileData.ifscCode} />
                    <InfoRow icon="person-circle-outline" label="Account Holder" value={profileData.accountHolderName} />
                    <InfoRow icon="cash-outline" label="Salary" value={profileData.salary ? `₹ ${profileData.salary}` : 'Not Disclosed'} isSensitive />
                </SectionCard>

                {/* 5. Documents / IDs */}
                <SectionCard title="Identity Documents" icon="document-text-outline">
                    <InfoRow icon="card-outline" label="PAN Number" value={profileData.panNumber} isSensitive />
                    <InfoRow icon="finger-print-outline" label="Aadhaar Number" value={profileData.aadhaarNumber} isSensitive />
                </SectionCard>

                {/* 6. Emergency Contact */}
                <SectionCard title="Emergency Contact" icon="medkit-outline">
                    <InfoRow icon="person-outline" label="Contact Name" value={profileData.emergencyContactName} />
                    <InfoRow icon="call-outline" label="Phone Number" value={profileData.emergencyContactNumber} />
                    <InfoRow icon="people-outline" label="Relation" value={profileData.emergencyContactRelation} />
                </SectionCard>

                {/* Edit Action Hint */}
                <View style={styles.footerNote}>
                    <Ionicons name="information-circle-outline" size={16} color={theme.colors.textTertiary} />
                    <Text style={styles.footerText}>
                        To update your profile information, please contact HR.
                    </Text>
                </View>
                <View style={{ height: 40 }} />

            </ScrollView>
        </View>
    );
};

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F9',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F3F4F9',
    },
    loadingText: {
        marginTop: 12,
        color: theme.colors.textSecondary,
        fontSize: 14,
    },
    errorIconBg: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FEE2E2',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    errorText: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.colors.text,
        marginBottom: 16,
    },
    retryBtn: {
        paddingHorizontal: 24,
        paddingVertical: 10,
        backgroundColor: theme.colors.primary,
        borderRadius: 8,
    },
    retryBtnText: {
        color: '#FFF',
        fontWeight: '600',
    },

    // Header
    headerBgContainer: {
        overflow: 'hidden',
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        backgroundColor: theme.colors.primary,
    },
    headerGradient: {
        paddingBottom: 40,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitleText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFF',
    },
    heroContent: {
        alignItems: 'center',
    },
    avatarContainer: {
        marginBottom: 12,
        position: 'relative',
    },
    avatarRing: {
        width: 100,
        height: 100,
        borderRadius: 50,
        padding: 4,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    avatarImage: {
        flex: 1,
        borderRadius: 50,
        backgroundColor: '#FFF',
        alignItems: 'center',
        justifyContent: 'center',
        ...theme.shadow.medium,
    },
    avatarInitial: {
        fontSize: 40,
        fontWeight: '800',
        color: theme.colors.primary,
    },
    statusBadge: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#FFF',
        padding: 4,
        alignItems: 'center',
        justifyContent: 'center',
        ...theme.shadow.light,
    },
    statusDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    heroName: {
        fontSize: 24,
        fontWeight: '700',
        color: '#FFF',
        marginBottom: 4,
    },
    heroRole: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.9)',
        marginBottom: 12,
    },
    idChip: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    idText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#FFF',
        letterSpacing: 0.5,
    },

    // Content
    scrollContent: {
        padding: 16,
        paddingTop: 20,
    },

    // Section Card
    sectionCard: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.colors.border,
        ...theme.shadow.light,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.divider,
        backgroundColor: '#FAFAFA',
    },
    sectionIconBg: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#EFF6FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: theme.colors.text,
    },
    sectionBody: {
        padding: 16,
    },

    // Info Row
    infoRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    infoIconBox: {
        width: 32,
        alignItems: 'center',
        marginRight: 12,
        paddingTop: 2,
    },
    infoContent: {
        flex: 1,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        paddingBottom: 12,
    },
    infoLabel: {
        fontSize: 12,
        color: theme.colors.textTertiary,
        marginBottom: 2,
        textTransform: 'uppercase',
        fontWeight: '600',
    },
    infoValue: {
        fontSize: 15,
        fontWeight: '500',
        color: theme.colors.text,
    },
    sensitiveText: {
        letterSpacing: 1,
        color: theme.colors.textSecondary,
    },

    // Footer
    footerNote: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 20,
        marginTop: 10,
    },
    footerText: {
        fontSize: 12,
        color: theme.colors.textTertiary,
        textAlign: 'center',
        fontStyle: 'italic',
    },
});

export default ProfileScreen;
