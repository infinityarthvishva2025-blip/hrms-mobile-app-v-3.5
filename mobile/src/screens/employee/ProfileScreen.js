/**
 * ProfileScreen.js
 * ─────────────────────────────────────────────────────────────
 * My Profile – matches My_Profile.html functionality exactly.
 *
 *  • Fetches employee by ID (GET /api/employees/{id})
 *  • Profile photo via ViewDocument API, falls back to initials
 *  • 8 data sections with "View Document" deep links
 *  • Edit button navigates to EditProfile screen
 *  • Pull-to-refresh
 * ─────────────────────────────────────────────────────────────
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    Linking,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import theme from '../../constants/theme';
import EmployeeService from '../../services/employee/EmployeeService';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

// ─── Helper: format date string ───────────────────────────────
const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
        });
    } catch {
        return 'N/A';
    }
};

// ─── Helper: check if value is meaningful ─────────────────────
const hasValue = (v) => v && v !== '-' && v !== 'null';

// ─── Sub-component: single info row ───────────────────────────
const InfoRow = ({ icon, label, value }) => {
    if (!hasValue(value)) return null;
    return (
        <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
                <Ionicons name={icon} size={16} color={theme.colors.primary} />
            </View>
            <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
            </View>
        </View>
    );
};

// ─── Sub-component: document button ───────────────────────────
const DocButton = ({ label, empCode, fileName }) => {
    const url = EmployeeService.getDocumentUrl(empCode, fileName);
    if (!url) return null;
    return (
        <TouchableOpacity
            style={styles.docBtn}
            onPress={() => Linking.openURL(url).catch(() =>
                Alert.alert('Error', 'Cannot open document')
            )}
        >
            <Ionicons name="document-text-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.docBtnText}>{label}</Text>
        </TouchableOpacity>
    );
};

// ─── Sub-component: section card ──────────────────────────────
const SectionCard = ({ title, icon, children }) => (
    <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
            <View style={styles.sectionIconBg}>
                <Ionicons name={icon} size={18} color={theme.colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <View style={styles.sectionBody}>{children}</View>
    </View>
);

// ─── Main Screen ──────────────────────────────────────────────
const ProfileScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [emp, setEmp] = useState(null);
    const [photoError, setPhotoError] = useState(false);

    const fetchProfile = useCallback(async () => {
        try {
            const id = user?.employeeId;
            if (!id) throw new Error('No employee ID in session');
            const data = await EmployeeService.getEmployeeById(id);
            setEmp(data);
            setPhotoError(false);
        } catch (error) {
            console.error('Fetch profile error:', error);
            Alert.alert('Error', 'Failed to load profile data');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user]);

    useEffect(() => { fetchProfile(); }, [fetchProfile]);

    const handleRefresh = () => { setRefreshing(true); fetchProfile(); };

    // ── Loading ──
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Loading profile...</Text>
            </View>
        );
    }

    // ── Error ──
    if (!emp) {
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

    const initials = emp.name
        ? emp.name.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase()
        : '?';

    const photoUrl = EmployeeService.getDocumentUrl(emp.employeeCode, emp.profileImagePath);

    return (
        <View style={styles.container}>

            {/* ── Gradient Header ── */}
            <View style={styles.headerBgContainer}>
                <LinearGradient
                    colors={theme.colors.gradientPrimary}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
                >
                    {/* Top bar */}
                    <View style={styles.headerTop}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color="#FFF" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitleText}>My Profile</Text>
                        {/* Edit button */}
                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() => navigation.navigate('EditProfile', { employeeId: emp.id })}
                        >
                            <Ionicons name="create-outline" size={20} color="#FFF" />
                        </TouchableOpacity>
                    </View>

                    {/* Avatar + name */}
                    <View style={styles.heroContent}>
                        <View style={styles.avatarContainer}>
                            <View style={styles.avatarRing}>
                                {photoUrl && !photoError ? (
                                    <Image
                                        source={{ uri: photoUrl }}
                                        style={styles.avatarPhoto}
                                        onError={() => setPhotoError(true)}
                                    />
                                ) : (
                                    <View style={styles.avatarImage}>
                                        <Text style={styles.avatarInitial}>{initials}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                        <Text style={styles.heroName}>{emp.name}</Text>
                        <Text style={styles.heroRole}>{emp.position || emp.role || 'Employee'}</Text>
                        <View style={styles.idChip}>
                            <Text style={styles.idText}>{emp.employeeCode}</Text>
                        </View>
                        {/* Status */}
                        <View style={[styles.statusPill,
                        { backgroundColor: emp.status === 'Active' ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)' }]}>
                            <Text style={[styles.statusPillText,
                            { color: emp.status === 'Active' ? '#22C55E' : '#EF4444' }]}>
                                {emp.status || 'Unknown'}
                            </Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>

            {/* ── Scrollable Content ── */}
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />
                }
            >

                {/* 1. Basic / Personal */}
                <SectionCard title="Personal Information" icon="person-outline">
                    <InfoRow icon="mail-outline" label="Email" value={emp.email} />
                    <InfoRow icon="call-outline" label="Mobile" value={emp.mobileNumber} />
                    <InfoRow icon="call-outline" label="Alternate Mobile" value={emp.alternateMobileNumber} />
                    <InfoRow icon="male-female-outline" label="Gender" value={emp.gender} />
                    <InfoRow icon="calendar-outline" label="Date of Birth" value={formatDate(emp.doB_Date)} />
                    <InfoRow icon="heart-outline" label="Marital Status" value={emp.maritalStatus} />
                    <InfoRow icon="person-outline" label="Father's Name" value={emp.fatherName} />
                    <InfoRow icon="person-outline" label="Mother's Name" value={emp.motherName} />
                </SectionCard>

                {/* 2. Address */}
                <SectionCard title="Address" icon="location-outline">
                    <InfoRow icon="home-outline" label="Current Address" value={emp.address} />
                    <InfoRow icon="home-outline" label="Permanent Address" value={emp.permanentAddress} />
                </SectionCard>

                {/* 3. Job Details */}
                <SectionCard title="Job Details" icon="briefcase-outline">
                    <InfoRow icon="calendar-outline" label="Joining Date" value={formatDate(emp.joiningDate)} />
                    <InfoRow icon="business-outline" label="Department" value={emp.department} />
                    <InfoRow icon="ribbon-outline" label="Position" value={emp.position} />
                    <InfoRow icon="shield-checkmark-outline" label="Role" value={emp.role} />
                    <InfoRow icon="person-outline" label="Reporting Manager" value={emp.reportingManager} />
                    <InfoRow icon="cash-outline" label="Salary" value={emp.salary ? `₹ ${emp.salary.toLocaleString()}` : null} />
                    <InfoRow icon="hourglass-outline" label="Experience" value={
                        emp.totalExperienceYears > 0 ? `${emp.totalExperienceYears} yr(s)` : 'Fresher'
                    } />
                    <InfoRow icon="briefcase-outline" label="Last Company" value={emp.lastCompanyName} />
                </SectionCard>

                {/* 4. Education */}
                <SectionCard title="Education" icon="school-outline">
                    <InfoRow icon="document-text-outline" label="12th Percentage" value={emp.hscPercent ? `${emp.hscPercent}%` : null} />
                    <InfoRow icon="document-text-outline" label="Graduation" value={
                        emp.graduationCourse ? `${emp.graduationCourse} (${emp.graduationPercent}%)` : null
                    } />
                    <InfoRow icon="document-text-outline" label="Post Graduation" value={
                        emp.postGraduationCourse ? `${emp.postGraduationCourse} (${emp.postGraduationPercent}%)` : null
                    } />
                    <View style={styles.docRow}>
                        <DocButton label="12th Marksheet" empCode={emp.employeeCode} fileName={emp.twelfthMarksheetFilePath} />
                        <DocButton label="Graduation" empCode={emp.employeeCode} fileName={emp.graduationMarksheetFilePath} />
                        <DocButton label="Post Graduation" empCode={emp.employeeCode} fileName={emp.postGraduationMarksheetFilePath} />
                    </View>
                </SectionCard>

                {/* 5. ID Proofs */}
                <SectionCard title="ID Proofs" icon="card-outline">
                    <InfoRow icon="finger-print-outline" label="Aadhaar Number" value={emp.aadhaarNumber} />
                    <InfoRow icon="card-outline" label="PAN Number" value={emp.panNumber} />
                    <View style={styles.docRow}>
                        <DocButton label="View Aadhaar" empCode={emp.employeeCode} fileName={emp.aadhaarFilePath} />
                        <DocButton label="View PAN" empCode={emp.employeeCode} fileName={emp.panFilePath} />
                    </View>
                </SectionCard>

                {/* 6. Bank Details */}
                <SectionCard title="Bank Details" icon="wallet-outline">
                    <InfoRow icon="person-circle-outline" label="Account Holder" value={emp.accountHolderName} />
                    <InfoRow icon="business-outline" label="Bank Name" value={emp.bankName} />
                    <InfoRow icon="pricetag-outline" label="Account Number" value={emp.accountNumber} />
                    <InfoRow icon="qr-code-outline" label="IFSC" value={emp.ifsc} />
                    <InfoRow icon="location-outline" label="Branch" value={emp.branch} />
                    <View style={styles.docRow}>
                        <DocButton label="View Passbook" empCode={emp.employeeCode} fileName={emp.passbookFilePath} />
                    </View>
                </SectionCard>

                {/* 7. Emergency Contact */}
                <SectionCard title="Emergency Contact" icon="medkit-outline">
                    <InfoRow icon="person-outline" label="Name" value={emp.emergencyContactName} />
                    <InfoRow icon="people-outline" label="Relationship" value={emp.emergencyContactRelationship} />
                    <InfoRow icon="call-outline" label="Mobile" value={emp.emergencyContactMobile} />
                    <InfoRow icon="home-outline" label="Address" value={emp.emergencyContactAddress} />
                </SectionCard>

                {/* 8. Health */}
                <SectionCard title="Health Information" icon="fitness-outline">
                    <InfoRow icon="medkit-outline" label="Pre-existing Disease?" value={emp.hasDisease} />
                    {emp.hasDisease === 'Yes' && <>
                        <InfoRow icon="alert-outline" label="Disease Name" value={emp.diseaseName} />
                        <InfoRow icon="alert-outline" label="Disease Type" value={emp.diseaseType} />
                        <InfoRow icon="calendar-outline" label="Since" value={emp.diseaseSince} />
                        <InfoRow icon="medical-outline" label="Medicines Required" value={emp.medicinesRequired} />
                        <InfoRow icon="person-outline" label="Doctor Name" value={emp.doctorName} />
                        <InfoRow icon="call-outline" label="Doctor Contact" value={emp.doctorContact} />
                    </>}
                    <View style={styles.docRow}>
                        <DocButton label="Medical Document" empCode={emp.employeeCode} fileName={emp.medicalDocumentFilePath} />
                    </View>
                </SectionCard>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
};

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F9' },
    center: {
        flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F9',
    },
    loadingText: { marginTop: 12, color: theme.colors.textSecondary, fontSize: 14 },
    errorIconBg: {
        width: 80, height: 80, borderRadius: 40, backgroundColor: '#FEE2E2',
        alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    },
    errorText: { fontSize: 16, fontWeight: '600', color: theme.colors.text, marginBottom: 16 },
    retryBtn: { paddingHorizontal: 24, paddingVertical: 10, backgroundColor: theme.colors.primary, borderRadius: 8 },
    retryBtnText: { color: '#FFF', fontWeight: '600' },

    // Header
    headerBgContainer: { overflow: 'hidden', borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
    headerGradient: { paddingBottom: 32 },
    headerTop: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, marginBottom: 20,
    },
    backButton: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
    },
    editButton: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
    },
    headerTitleText: { fontSize: 18, fontWeight: '600', color: '#FFF' },
    heroContent: { alignItems: 'center' },
    avatarContainer: { marginBottom: 12 },
    avatarRing: {
        width: 100, height: 100, borderRadius: 50, padding: 4,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    avatarPhoto: { width: '100%', height: '100%', borderRadius: 50 },
    avatarImage: {
        flex: 1, borderRadius: 50, backgroundColor: '#FFF',
        alignItems: 'center', justifyContent: 'center',
    },
    avatarInitial: { fontSize: 36, fontWeight: '800', color: theme.colors.primary },
    heroName: { fontSize: 22, fontWeight: '700', color: '#FFF', marginBottom: 4 },
    heroRole: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 8 },
    idChip: {
        paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)', marginBottom: 8,
    },
    idText: { fontSize: 12, fontWeight: '600', color: '#FFF', letterSpacing: 0.5 },
    statusPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
    statusPillText: { fontSize: 12, fontWeight: '700' },

    // Content
    scrollContent: { padding: 16, paddingTop: 20 },

    // Section Card
    sectionCard: {
        backgroundColor: '#FFF', borderRadius: 20, marginBottom: 16,
        overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.border || '#E5E7EB',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    sectionHeader: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
        paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
        backgroundColor: '#FAFAFA',
    },
    sectionIconBg: {
        width: 30, height: 30, borderRadius: 10, backgroundColor: '#EFF6FF',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
    },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: theme.colors.text },
    sectionBody: { padding: 16 },

    // Info Row
    infoRow: { flexDirection: 'row', marginBottom: 14 },
    infoIconBox: { width: 28, alignItems: 'center', marginRight: 10, paddingTop: 2 },
    infoContent: { flex: 1, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 10 },
    infoLabel: {
        fontSize: 11, color: theme.colors.textTertiary || '#9CA3AF',
        textTransform: 'uppercase', fontWeight: '600', marginBottom: 2,
    },
    infoValue: { fontSize: 14, fontWeight: '500', color: theme.colors.text || '#111827' },

    // Document buttons
    docRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    docBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
        borderWidth: 1, borderColor: theme.colors.primary, backgroundColor: '#EFF6FF',
    },
    docBtnText: { fontSize: 12, fontWeight: '600', color: theme.colors.primary },
});

export default ProfileScreen;
