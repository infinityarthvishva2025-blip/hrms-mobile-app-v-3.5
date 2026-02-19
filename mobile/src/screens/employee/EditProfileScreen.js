/**
 * EditProfileScreen.js
 * ─────────────────────────────────────────────────────────────
 * Edit Employee Profile – mirrors EditEmployee.html exactly.
 *
 *  • Loads employee data by ID and pre-fills all fields
 *  • 9 sections: Basic, Personal, Experience, Health, Job,
 *    Education, ID Proofs, Bank, Emergency Contact
 *  • Multipart FormData → PUT /api/employees/{id}
 *  • Auto-uppercase, password toggle, "same address" checkbox
 * ─────────────────────────────────────────────────────────────
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import theme from '../../constants/theme';
import EmployeeService from '../../services/employee/EmployeeService';

// ─── Picker-like selector (simple modal-less approach) ────────
const PickerField = ({ label, value, options, onChange }) => {
    const [open, setOpen] = useState(false);
    return (
        <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <TouchableOpacity style={[styles.input, styles.pickerBtn]} onPress={() => setOpen(!open)}>
                <Text style={value ? styles.pickerText : styles.pickerPlaceholder}>
                    {value || '-- Select --'}
                </Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#6B7280" />
            </TouchableOpacity>
            {open && (
                <View style={styles.pickerDropdown}>
                    {options.map(opt => (
                        <TouchableOpacity
                            key={opt}
                            style={[styles.pickerOption, value === opt && styles.pickerOptionSelected]}
                            onPress={() => { onChange(opt); setOpen(false); }}
                        >
                            <Text style={[styles.pickerOptionText, value === opt && styles.pickerOptionTextSelected]}>{opt}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
};

// ─── Text input with auto-uppercase ───────────────────────────
const FieldInput = ({ label, value, onChange, multiline = false, keyboardType = 'default', editable = true, secureTextEntry = false }) => (
    <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <TextInput
            style={[styles.input, multiline && styles.inputMulti, !editable && styles.inputReadonly]}
            value={value ?? ''}
            onChangeText={t => onChange(t.toUpperCase())}
            multiline={multiline}
            numberOfLines={multiline ? 3 : 1}
            keyboardType={keyboardType}
            editable={editable}
            secureTextEntry={secureTextEntry}
            autoCapitalize="characters"
            placeholderTextColor="#9CA3AF"
        />
    </View>
);

// ─── Password input with toggle ───────────────────────────────
const PasswordField = ({ label, value, onChange }) => {
    const [show, setShow] = useState(false);
    return (
        <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <View style={styles.passwordRow}>
                <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={value ?? ''}
                    onChangeText={onChange}
                    secureTextEntry={!show}
                    autoCapitalize="none"
                    placeholderTextColor="#9CA3AF"
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShow(!show)}>
                    <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6B7280" />
                </TouchableOpacity>
            </View>
        </View>
    );
};

// ─── Section card ──────────────────────────────────────────────
const SectionCard = ({ title, icon, children }) => (
    <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
            <View style={styles.sectionIconBg}>
                <Ionicons name={icon} size={16} color={theme.colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <View style={styles.sectionBody}>{children}</View>
    </View>
);

// ─── Format date for input (YYYY-MM-DD) ───────────────────────
const dateToInput = (d) => {
    if (!d) return '';
    try { return new Date(d).toISOString().split('T')[0]; } catch { return ''; }
};

// ─── Main Screen ───────────────────────────────────────────────
const EditProfileScreen = ({ navigation, route }) => {
    const insets = useSafeAreaInsets();
    const { employeeId } = route.params || {};

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(null);
    const [confirmPassword, setConfirmPassword] = useState('');
    const [sameAddress, setSameAddress] = useState(false);

    // ── Load employee data ──
    const loadEmployee = useCallback(async () => {
        try {
            const data = await EmployeeService.getEmployeeById(employeeId);
            // Normalize fields
            setForm({
                id: data.id,
                employeeCode: data.employeeCode ?? '',
                name: data.name ?? '',
                email: data.email ?? '',
                mobileNumber: data.mobileNumber ?? '',
                alternateMobileNumber: data.alternateMobileNumber ?? '',
                password: '',                               // never pre-fill password
                gender: data.gender ?? '',
                fatherName: data.fatherName ?? '',
                motherName: data.motherName ?? '',
                doB_Date: dateToInput(data.doB_Date),
                maritalStatus: data.maritalStatus ?? '',
                address: data.address ?? '',
                permanentAddress: data.permanentAddress ?? '',
                experienceType: data.experienceType ?? '',
                totalExperienceYears: String(data.totalExperienceYears ?? '0'),
                lastCompanyName: data.lastCompanyName ?? '',
                hasDisease: data.hasDisease ?? 'No',
                diseaseName: data.diseaseName ?? '',
                diseaseSince: data.diseaseSince ?? '',
                medicinesRequired: data.medicinesRequired ?? '',
                doctorName: data.doctorName ?? '',
                doctorContact: data.doctorContact ?? '',
                joiningDate: dateToInput(data.joiningDate),
                department: data.department ?? '',
                position: data.position ?? '',
                role: data.role ?? '',
                reportingManager: data.reportingManager ?? '',
                salary: String(data.salary ?? ''),
                hscPercent: String(data.hscPercent ?? ''),
                graduationCourse: data.graduationCourse ?? '',
                graduationPercent: String(data.graduationPercent ?? ''),
                postGraduationCourse: data.postGraduationCourse ?? '',
                postGraduationPercent: String(data.postGraduationPercent ?? ''),
                aadhaarNumber: data.aadhaarNumber ?? '',
                panNumber: data.panNumber ?? '',
                accountHolderName: data.accountHolderName ?? '',
                bankName: data.bankName ?? '',
                accountNumber: data.accountNumber ?? '',
                ifsc: data.ifsc ?? '',
                branch: data.branch ?? '',
                emergencyContactName: data.emergencyContactName ?? '',
                emergencyContactRelationship: data.emergencyContactRelationship ?? '',
                emergencyContactMobile: data.emergencyContactMobile ?? '',
                emergencyContactAddress: data.emergencyContactAddress ?? '',
            });
        } catch (err) {
            Alert.alert('Error', 'Failed to load employee data');
            navigation.goBack();
        } finally {
            setLoading(false);
        }
    }, [employeeId]);

    useEffect(() => { loadEmployee(); }, [loadEmployee]);

    const set = (key) => (val) => setForm(prev => ({ ...prev, [key]: val }));

    // Same address checkbox
    useEffect(() => {
        if (sameAddress && form) {
            setForm(prev => ({ ...prev, permanentAddress: prev.address }));
        }
    }, [sameAddress, form?.address]);

    // ── Submit ──
    const handleSave = async () => {
        if (form.password && form.password !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match');
            return;
        }

        setSaving(true);
        try {
            // Build plain JSON payload (same shape as HTML form)
            const payload = {
                ...form,
                totalExperienceYears: Number(form.totalExperienceYears) || 0,
                salary: Number(form.salary) || 0,
                hscPercent: Number(form.hscPercent) || 0,
                graduationPercent: Number(form.graduationPercent) || 0,
                postGraduationPercent: Number(form.postGraduationPercent) || 0,
                confirmPassword: form.password ? confirmPassword : null,
                lastAffectedDate: '-',
                lastCompOffEarnedDate: null,
            };

            // Use FormData so we match the HTML form encoding
            const fd = new FormData();
            Object.entries(payload).forEach(([k, v]) => {
                if (v !== null && v !== undefined) fd.append(k, String(v));
            });

            await EmployeeService.updateEmployee(form.id, fd);
            Alert.alert('Success', 'Profile updated successfully!', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (err) {
            const msg = err?.response?.data?.message || err?.message || 'Update failed';
            Alert.alert('Error', msg);
        } finally {
            setSaving(false);
        }
    };

    // ── Loading ──
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Loading employee data...</Text>
            </View>
        );
    }

    if (!form) return null;

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.headerBgContainer}>
                <LinearGradient
                    colors={theme.colors.gradientPrimary}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
                >
                    <View style={styles.headerTop}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color="#FFF" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitleText}>Edit Profile</Text>
                        <View style={{ width: 40 }} />
                    </View>
                    <View style={styles.headerSubRow}>
                        <Ionicons name="person-circle-outline" size={16} color="rgba(255,255,255,0.8)" />
                        <Text style={styles.headerSubText}>{form.name}  ·  {form.employeeCode}</Text>
                    </View>
                </LinearGradient>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                {/* ── 1. Basic Details ── */}
                <SectionCard title="Basic Details" icon="person-outline">
                    <FieldInput label="Employee Code" value={form.employeeCode} onChange={set('employeeCode')} editable={false} />
                    <FieldInput label="Full Name" value={form.name} onChange={set('name')} />
                    <FieldInput label="Email" value={form.email} onChange={set('email')} keyboardType="email-address" />
                    <FieldInput label="Mobile Number" value={form.mobileNumber} onChange={set('mobileNumber')} keyboardType="phone-pad" />
                    <FieldInput label="Alternate Mobile" value={form.alternateMobileNumber} onChange={set('alternateMobileNumber')} keyboardType="phone-pad" />
                    <PasswordField label="New Password (optional)" value={form.password} onChange={set('password')} />
                    <PasswordField label="Confirm Password" value={confirmPassword} onChange={setConfirmPassword} />
                </SectionCard>

                {/* ── 2. Personal Details ── */}
                <SectionCard title="Personal Details" icon="happy-outline">
                    <PickerField label="Gender" value={form.gender} onChange={set('gender')}
                        options={['Male', 'Female', 'Other']} />
                    <FieldInput label="Father's Name" value={form.fatherName} onChange={set('fatherName')} />
                    <FieldInput label="Mother's Name" value={form.motherName} onChange={set('motherName')} />
                    <FieldInput label="Date of Birth (YYYY-MM-DD)" value={form.doB_Date} onChange={set('doB_Date')} />
                    <PickerField label="Marital Status" value={form.maritalStatus} onChange={set('maritalStatus')}
                        options={['Single', 'Married', 'Divorced', 'Widowed']} />
                    <FieldInput label="Current Address" value={form.address} onChange={(v) => {
                        set('address')(v);
                        if (sameAddress) setForm(prev => ({ ...prev, address: v, permanentAddress: v }));
                    }} multiline />
                    <View style={styles.switchRow}>
                        <Switch
                            value={sameAddress}
                            onValueChange={setSameAddress}
                            trackColor={{ true: theme.colors.primary }}
                        />
                        <Text style={styles.switchLabel}>Permanent address same as current</Text>
                    </View>
                    <FieldInput label="Permanent Address" value={form.permanentAddress} onChange={set('permanentAddress')} multiline editable={!sameAddress} />
                </SectionCard>

                {/* ── 3. Experience ── */}
                <SectionCard title="Experience Details" icon="briefcase-outline">
                    <PickerField label="Experience Type" value={form.experienceType} onChange={set('experienceType')}
                        options={['Fresher', 'Experienced']} />
                    <FieldInput label="Total Experience (Years)" value={form.totalExperienceYears} onChange={set('totalExperienceYears')} keyboardType="numeric" />
                    <FieldInput label="Last Company Name" value={form.lastCompanyName} onChange={set('lastCompanyName')} />
                </SectionCard>

                {/* ── 4. Health ── */}
                <SectionCard title="Health Information" icon="fitness-outline">
                    <PickerField label="Pre-existing Disease?" value={form.hasDisease} onChange={set('hasDisease')}
                        options={['No', 'Yes']} />
                    {form.hasDisease === 'Yes' && <>
                        <FieldInput label="Disease Name" value={form.diseaseName} onChange={set('diseaseName')} />
                        <FieldInput label="Since" value={form.diseaseSince} onChange={set('diseaseSince')} />
                        <FieldInput label="Medicines Required" value={form.medicinesRequired} onChange={set('medicinesRequired')} />
                        <FieldInput label="Doctor Name" value={form.doctorName} onChange={set('doctorName')} />
                        <FieldInput label="Doctor Contact" value={form.doctorContact} onChange={set('doctorContact')} keyboardType="phone-pad" />
                    </>}
                </SectionCard>

                {/* ── 5. Job Details ── */}
                <SectionCard title="Job Details" icon="business-outline">
                    <FieldInput label="Joining Date (YYYY-MM-DD)" value={form.joiningDate} onChange={set('joiningDate')} />
                    <FieldInput label="Department" value={form.department} onChange={set('department')} />
                    <FieldInput label="Position" value={form.position} onChange={set('position')} />
                    <PickerField label="Role" value={form.role} onChange={set('role')}
                        options={['Intern', 'Employee', 'HR', 'Manager', 'GM', 'VP', 'Director']} />
                    <FieldInput label="Reporting Manager" value={form.reportingManager} onChange={set('reportingManager')} />
                    <FieldInput label="Salary" value={form.salary} onChange={set('salary')} keyboardType="numeric" />
                </SectionCard>

                {/* ── 6. Education ── */}
                <SectionCard title="Education" icon="school-outline">
                    <FieldInput label="12th Percentage" value={form.hscPercent} onChange={set('hscPercent')} keyboardType="numeric" />
                    <FieldInput label="Graduation Course" value={form.graduationCourse} onChange={set('graduationCourse')} />
                    <FieldInput label="Graduation %" value={form.graduationPercent} onChange={set('graduationPercent')} keyboardType="numeric" />
                    <FieldInput label="Post Graduation Course" value={form.postGraduationCourse} onChange={set('postGraduationCourse')} />
                    <FieldInput label="Post Graduation %" value={form.postGraduationPercent} onChange={set('postGraduationPercent')} keyboardType="numeric" />
                </SectionCard>

                {/* ── 7. ID Proofs ── */}
                <SectionCard title="ID Proofs" icon="card-outline">
                    <FieldInput label="Aadhaar Number" value={form.aadhaarNumber} onChange={set('aadhaarNumber')} keyboardType="numeric" />
                    <FieldInput label="PAN Number" value={form.panNumber} onChange={set('panNumber')} />
                </SectionCard>

                {/* ── 8. Bank Details ── */}
                <SectionCard title="Bank Details" icon="wallet-outline">
                    <FieldInput label="Account Holder Name" value={form.accountHolderName} onChange={set('accountHolderName')} />
                    <FieldInput label="Bank Name" value={form.bankName} onChange={set('bankName')} />
                    <FieldInput label="Account Number" value={form.accountNumber} onChange={set('accountNumber')} keyboardType="numeric" />
                    <FieldInput label="IFSC" value={form.ifsc} onChange={set('ifsc')} />
                    <FieldInput label="Branch" value={form.branch} onChange={set('branch')} />
                </SectionCard>

                {/* ── 9. Emergency Contact ── */}
                <SectionCard title="Emergency Contact" icon="medkit-outline">
                    <FieldInput label="Contact Name" value={form.emergencyContactName} onChange={set('emergencyContactName')} />
                    <FieldInput label="Relationship" value={form.emergencyContactRelationship} onChange={set('emergencyContactRelationship')} />
                    <FieldInput label="Mobile" value={form.emergencyContactMobile} onChange={set('emergencyContactMobile')} keyboardType="phone-pad" />
                    <FieldInput label="Address" value={form.emergencyContactAddress} onChange={set('emergencyContactAddress')} multiline />
                </SectionCard>

                {/* ── Save Button ── */}
                <TouchableOpacity
                    style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
                    onPress={handleSave}
                    disabled={saving}
                >
                    {saving
                        ? <ActivityIndicator color="#FFF" />
                        : <>
                            <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" />
                            <Text style={styles.saveBtnText}>Save Changes</Text>
                        </>
                    }
                </TouchableOpacity>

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
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F9' },
    loadingText: { marginTop: 12, color: '#6B7280', fontSize: 14 },

    // Header
    headerBgContainer: { overflow: 'hidden', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
    headerGradient: { paddingBottom: 20 },
    headerTop: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, marginBottom: 8,
    },
    backButton: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
    },
    headerTitleText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
    headerSubRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 4 },
    headerSubText: { fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: '500' },

    // Scroll
    scrollContent: { padding: 16, paddingTop: 20 },

    // Section Card
    sectionCard: {
        backgroundColor: '#FFF', borderRadius: 20, marginBottom: 16,
        overflow: 'hidden', borderWidth: 1, borderColor: '#E5E7EB',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    sectionHeader: {
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
        paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
        backgroundColor: '#FAFAFA',
    },
    sectionIconBg: {
        width: 28, height: 28, borderRadius: 8, backgroundColor: '#EFF6FF',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
    },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
    sectionBody: { padding: 16 },

    // Fields
    fieldWrap: { marginBottom: 14 },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#6B7280', marginBottom: 6, textTransform: 'uppercase' },
    input: {
        borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10,
        paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 12 : 8,
        fontSize: 14, color: '#111827', backgroundColor: '#FFF',
    },
    inputMulti: { minHeight: 80, textAlignVertical: 'top' },
    inputReadonly: { backgroundColor: '#F3F4F6', color: '#6B7280' },

    // Password
    passwordRow: { flexDirection: 'row', alignItems: 'center' },
    passwordInput: { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0 },
    eyeBtn: {
        borderWidth: 1, borderColor: '#D1D5DB', borderLeftWidth: 0,
        borderTopRightRadius: 10, borderBottomRightRadius: 10,
        paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 9,
        backgroundColor: '#F9FAFB',
    },

    // Picker
    pickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    pickerText: { fontSize: 14, color: '#111827' },
    pickerPlaceholder: { fontSize: 14, color: '#9CA3AF' },
    pickerDropdown: {
        borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10,
        backgroundColor: '#FFF', marginTop: 4, overflow: 'hidden',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1, shadowRadius: 6, elevation: 4,
        zIndex: 999,
    },
    pickerOption: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    pickerOptionSelected: { backgroundColor: '#EFF6FF' },
    pickerOptionText: { fontSize: 14, color: '#374151' },
    pickerOptionTextSelected: { color: theme.colors.primary, fontWeight: '700' },

    // Switch
    switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 },
    switchLabel: { fontSize: 13, color: '#374151', flex: 1 },

    // Save Button
    saveBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: theme.colors.primary, borderRadius: 14,
        paddingVertical: 16, marginTop: 8,
        shadowColor: theme.colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
    },
    saveBtnDisabled: { opacity: 0.6 },
    saveBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF', letterSpacing: 0.3 },
});

export default EditProfileScreen;
