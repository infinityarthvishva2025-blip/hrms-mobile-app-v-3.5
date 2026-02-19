/**
 * DailyReportFormScreen.js
 * ─────────────────────────────────────────────────────────
 * Form screen that opens when the user initiates Geo Check-Out.
 *
 * Flow:
 *  1. User fills in TodaysWork, PendingWork, Issues, Recipients, Attachment
 *  2. On submit → DailyReportService.sendDailyReport()
 *  3. On success → performCheckOut() (geo-checkout API + state reset)
 *  4. Navigate back with success feedback
 * ─────────────────────────────────────────────────────────
 */
import React, { useState, useCallback } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';

import theme from '../../../constants/theme';
import { useAttendance } from '../../../context/AttendanceContext';
import DailyReportService from '../../../services/DailyReportService';

const DailyReportFormScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { performCheckOut, loading: contextLoading } = useAttendance();

    // ── Form State ──
    const [todaysWork, setTodaysWork] = useState('');
    const [pendingWork, setPendingWork] = useState('');
    const [issues, setIssues] = useState('');
    const [recipientIds, setRecipientIds] = useState('');
    const [attachment, setAttachment] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // ── File Picker ──
    const pickAttachment = useCallback(async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: '*/*',
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets?.length > 0) {
                const file = result.assets[0];
                setAttachment({
                    uri: file.uri,
                    name: file.name,
                    type: file.mimeType || 'application/octet-stream',
                });
            }
        } catch (e) {
            console.error('[DailyReport] File picker error:', e);
        }
    }, []);

    const removeAttachment = useCallback(() => {
        setAttachment(null);
    }, []);

    // ── Validation ──
    const validate = () => {
        if (!todaysWork.trim()) {
            Alert.alert('Validation Error', "Please fill in \"Today's Work\" field.");
            return false;
        }
        if (!recipientIds.trim()) {
            Alert.alert('Validation Error', 'Please enter at least one Recipient ID.');
            return false;
        }
        return true;
    };

    // ── Submit ──
    const handleSubmit = async () => {
        if (!validate()) return;

        setSubmitting(true);

        try {
            const formData = new FormData();

            // Text fields
            formData.append('TodaysWork', todaysWork?.trim() || '');
            formData.append('PendingWork', pendingWork?.trim() || '');
            formData.append('Issues', issues?.trim() || '');

            // Convert comma-separated IDs to array
            const ids = recipientIds
                ?.split(',')
                .map(id => id.trim())
                .filter(id => id.length > 0) || [];

            if (ids.length === 0) {
                Alert.alert('Error', 'Please select at least one recipient.');
                setSubmitting(false);
                return;
            }

            // IMPORTANT: Proper ASP.NET List<int> binding
            ids.forEach((id, index) => {
                formData.append(`SelectedRecipientIds[${index}]`, id);
            });

            // File attachment
            if (attachment) {
                formData.append('Attachment', {
                    uri: attachment.uri,
                    name: attachment.name || `upload_${Date.now()}.jpg`,
                    type: attachment.type || 'application/octet-stream',
                });
            }

            // Step 1: Send daily report
            try {
                await DailyReportService.sendDailyReport(formData);
            } catch (reportError) {
                const msg =
                    reportError?.response?.data?.message ||
                    reportError?.response?.data ||
                    reportError.message ||
                    'Failed to submit daily report';
                Alert.alert('Report Submission Failed', String(msg));
                setSubmitting(false);
                return;
            }

            // Step 2: Perform geo checkout
            try {
                await performCheckOut();
            } catch (checkoutError) {
                Alert.alert(
                    'Report Sent, Check-Out Failed',
                    `Your daily report was submitted successfully, but check-out failed: ${checkoutError.message}. Please try checking out manually.`
                );
                setSubmitting(false);
                return;
            }

            // Step 3: Navigate to Daily Summary
            setSubmitting(false);
            navigation.replace('DailySummary');
        } catch (error) {
            console.log('ERROR:', error?.response?.data || error.message);

            const msg =
                error?.response?.data?.message ||
                error?.response?.data ||
                error.message ||
                'Submission failed';

            Alert.alert('Submission Failed', String(msg));
            setSubmitting(false);
        }
    };


    const isDisabled = submitting || contextLoading;

    // ── Render ──
    return (
        <View style={styles.container}>
            {/* Gradient Header */}
            <LinearGradient
                colors={theme.colors.gradientHeader}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.headerGradient, { paddingTop: insets.top + 12 }]}
            >
                <View style={styles.headerRow}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backBtn}
                        activeOpacity={0.7}
                        disabled={isDisabled}
                    >
                        <Ionicons name="arrow-back" size={22} color="#FFF" />
                    </TouchableOpacity>
                    <View style={styles.headerTextBlock}>
                        <Text style={styles.headerTitle}>Daily Report</Text>
                        <Text style={styles.headerSub}>Submit report & check out</Text>
                    </View>
                    <View style={styles.headerBadge}>
                        <Ionicons name="document-text" size={18} color="#FFF" />
                    </View>
                </View>
            </LinearGradient>

            {/* Form Content */}
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    style={styles.scrollArea}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Form Card */}
                    <View style={[styles.card, theme.shadow.medium]}>
                        {/* Today's Work */}
                        <View style={styles.fieldGroup}>
                            <View style={styles.labelRow}>
                                <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                                <Text style={styles.label}>Today's Work <Text style={styles.required}>*</Text></Text>
                            </View>
                            <TextInput
                                style={[styles.input, styles.multilineInput]}
                                placeholder="Describe today's completed work..."
                                placeholderTextColor={theme.colors.textTertiary}
                                value={todaysWork}
                                onChangeText={setTodaysWork}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                                editable={!isDisabled}
                            />
                        </View>

                        {/* Pending Work */}
                        <View style={styles.fieldGroup}>
                            <View style={styles.labelRow}>
                                <Ionicons name="time" size={16} color={theme.colors.warning} />
                                <Text style={styles.label}>Pending Work</Text>
                            </View>
                            <TextInput
                                style={[styles.input, styles.multilineInput]}
                                placeholder="Any tasks still pending..."
                                placeholderTextColor={theme.colors.textTertiary}
                                value={pendingWork}
                                onChangeText={setPendingWork}
                                multiline
                                numberOfLines={3}
                                textAlignVertical="top"
                                editable={!isDisabled}
                            />
                        </View>

                        {/* Issues */}
                        <View style={styles.fieldGroup}>
                            <View style={styles.labelRow}>
                                <Ionicons name="warning" size={16} color={theme.colors.error} />
                                <Text style={styles.label}>Issues</Text>
                            </View>
                            <TextInput
                                style={[styles.input, styles.multilineInput]}
                                placeholder="Any blockers or issues faced..."
                                placeholderTextColor={theme.colors.textTertiary}
                                value={issues}
                                onChangeText={setIssues}
                                multiline
                                numberOfLines={3}
                                textAlignVertical="top"
                                editable={!isDisabled}
                            />
                        </View>

                        {/* Recipient IDs */}
                        <View style={styles.fieldGroup}>
                            <View style={styles.labelRow}>
                                <Ionicons name="people" size={16} color={theme.colors.primary} />
                                <Text style={styles.label}>Recipient IDs <Text style={styles.required}>*</Text></Text>
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. 21, 41"
                                placeholderTextColor={theme.colors.textTertiary}
                                value={recipientIds}
                                onChangeText={setRecipientIds}
                                keyboardType="default"
                                editable={!isDisabled}
                            />
                            <Text style={styles.hint}>Comma-separated employee IDs</Text>
                        </View>

                        {/* Attachment */}
                        <View style={styles.fieldGroup}>
                            <View style={styles.labelRow}>
                                <Ionicons name="attach" size={16} color={theme.colors.accent} />
                                <Text style={styles.label}>Attachment</Text>
                                <Text style={styles.optional}>(optional)</Text>
                            </View>

                            {attachment ? (
                                <View style={styles.attachmentContainer}>
                                    <View style={styles.attachmentInfo}>
                                        <Ionicons name="document" size={20} color={theme.colors.primary} />
                                        <Text style={styles.attachmentName} numberOfLines={1}>
                                            {attachment.name}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={removeAttachment}
                                        style={styles.removeBtn}
                                        disabled={isDisabled}
                                    >
                                        <Ionicons name="close-circle" size={22} color={theme.colors.error} />
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    style={styles.uploadBtn}
                                    onPress={pickAttachment}
                                    activeOpacity={0.7}
                                    disabled={isDisabled}
                                >
                                    <Ionicons name="cloud-upload" size={20} color={theme.colors.primary} />
                                    <Text style={styles.uploadText}>Choose File</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={isDisabled}
                        activeOpacity={0.8}
                        style={styles.submitWrapper}
                    >
                        <LinearGradient
                            colors={isDisabled ? ['#94A3B8', '#94A3B8'] : [theme.colors.error, '#DC2626']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.submitGradient}
                        >
                            {submitting ? (
                                <ActivityIndicator color="#FFF" size="small" />
                            ) : (
                                <>
                                    <Ionicons name="send" size={18} color="#FFF" />
                                    <Text style={styles.submitText}>Submit Report & Check Out</Text>
                                </>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

// ─────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    flex: {
        flex: 1,
    },

    // ── Header ──
    headerGradient: {
        paddingHorizontal: 20,
        paddingBottom: 24,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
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
    headerBadge: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ── Scroll ──
    scrollArea: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingTop: 20,
    },

    // ── Card ──
    card: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },

    // ── Fields ──
    fieldGroup: {
        marginBottom: 20,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.text,
    },
    required: {
        color: theme.colors.error,
        fontWeight: '700',
    },
    optional: {
        fontSize: 12,
        color: theme.colors.textTertiary,
        fontWeight: '400',
    },
    input: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: theme.colors.text,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    multilineInput: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    hint: {
        fontSize: 11,
        color: theme.colors.textTertiary,
        marginTop: 4,
        marginLeft: 4,
    },

    // ── Attachment ──
    uploadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderStyle: 'dashed',
    },
    uploadText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.primary,
    },
    attachmentContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EEF2FF',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 10,
    },
    attachmentInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    attachmentName: {
        fontSize: 13,
        fontWeight: '500',
        color: theme.colors.text,
        flex: 1,
    },
    removeBtn: {
        padding: 2,
    },

    // ── Submit ──
    submitWrapper: {
        marginTop: 20,
        borderRadius: 16,
        overflow: 'hidden',
    },
    submitGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 16,
        borderRadius: 16,
    },
    submitText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
        letterSpacing: 0.3,
    },
});

export default DailyReportFormScreen;
