import React, { useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Keyboard,
    TouchableOpacity,
    Image,
    Modal,
    Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import theme from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import GradientButton from '../../../components/common/GradientButton';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const LoginScreen = () => {
    const { login, resetPassword } = useAuth();

    // Login Form State
    const [userId, setUserId] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Forgot Password Modal State
    const [forgotModalVisible, setForgotModalVisible] = useState(false);
    const [forgotEmpCode, setForgotEmpCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showForgotPasswords, setShowForgotPasswords] = useState(false);
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotError, setForgotError] = useState('');
    const [forgotSuccess, setForgotSuccess] = useState('');

    // Pre-fill forgot password field with current userId when modal opens
    useEffect(() => {
        if (forgotModalVisible) {
            setForgotEmpCode(userId);
        }
    }, [forgotModalVisible, userId]);

    const handleLogin = useCallback(async () => {
        Keyboard.dismiss();
        setError('');

        if (!userId.trim() || !password) {
            setError('Please enter both Employee Code and Password');
            return;
        }

        setLoading(true);
        try {
            const result = await login(userId.trim(), password);
            if (!result.success) {
                setError(result.message || 'Login failed');
            }
        } catch (err) {
            setError('An unexpected error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [userId, password, login]);

    const handleForgotPassword = useCallback(async () => {
        setForgotError('');
        setForgotSuccess('');

        if (!forgotEmpCode.trim() || !newPassword || !confirmPassword) {
            setForgotError('All fields are required');
            return;
        }

        if (newPassword !== confirmPassword) {
            setForgotError('Passwords do not match');
            return;
        }

        if (newPassword.length < 6) {
            setForgotError('Password must be at least 6 characters');
            return;
        }

        setForgotLoading(true);
        try {
            const result = await resetPassword(forgotEmpCode.trim(), newPassword, confirmPassword);
            if (result.success) {
                setForgotSuccess('Password reset successfully!');
                setTimeout(() => {
                    closeForgotModal();
                }, 100);
            } else {
                setForgotError(result.message || 'Failed to reset password');
            }
        } catch (err) {
            setForgotError('An unexpected error occurred. Please try again.');
        } finally {
            setForgotLoading(false);
        }
    }, [forgotEmpCode, newPassword, confirmPassword, resetPassword]);

    const closeForgotModal = useCallback(() => {
        setForgotModalVisible(false);
        setForgotEmpCode('');
        setNewPassword('');
        setConfirmPassword('');
        setForgotError('');
        setForgotSuccess('');
    }, []);

    const openForgotModal = useCallback(() => {
        setForgotModalVisible(true);
    }, []);

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <LinearGradient
                colors={['#F9FAFB', '#F3F4F6']}
                style={styles.backgroundGradient}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.content}>
                        {/* Logo Section */}
                        <View style={styles.logoContainer}>
                            <Image
                                source={require('../../../../assets/images/infinity-logo.png')}
                                style={styles.logo}
                                resizeMode="contain"
                            />
                        </View>

                        {/* Welcome Header */}
                        <View style={styles.welcomeContainer}>
                            <Text style={styles.welcomeTitle}>Welcome back</Text>
                            <Text style={styles.welcomeSubtitle}>Sign in to your account</Text>
                        </View>

                        {/* Login Card */}
                        <View style={styles.card}>
                            {error ? (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="alert-circle" size={18} color={theme.colors.error} />
                                    <Text style={styles.errorText}>{error}</Text>
                                </View>
                            ) : null}

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Employee Code</Text>
                                <View style={[styles.inputWrapper, userId ? styles.inputFilled : null]}>
                                    <Ionicons name="person-outline" size={18} color={theme.colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="e.g. IA00087"
                                        value={userId}
                                        onChangeText={setUserId}
                                        autoCapitalize="characters"
                                        autoCorrect={false}
                                        importantForAutofill="noExcludeDescendants"
                                        placeholderTextColor={theme.colors.textTertiary}
                                    />
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <View style={styles.labelRow}>
                                    <Text style={styles.label}>Password</Text>
                                    <TouchableOpacity
                                        onPress={openForgotModal}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <Text style={styles.forgotPassLink}>Forgot?</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={[styles.inputWrapper, password ? styles.inputFilled : null]}>
                                    <Ionicons name="lock-closed-outline" size={18} color={theme.colors.textSecondary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Enter password"
                                        value={password}
                                        onChangeText={setPassword}
                                        secureTextEntry={!showPassword}
                                        autoCorrect={false}
                                        importantForAutofill="noExcludeDescendants"
                                        placeholderTextColor={theme.colors.textTertiary}
                                    />
                                    <TouchableOpacity
                                        onPress={() => setShowPassword(prev => !prev)}
                                        style={styles.eyeIcon}
                                    >
                                        <Ionicons
                                            name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                                            size={18}
                                            color={theme.colors.textSecondary}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <GradientButton
                                title={loading ? "Verifying..." : "Sign In"}
                                onPress={handleLogin}
                                disabled={loading}
                                loading={loading}
                                style={styles.loginButton}
                            />

                            <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>secured by Infinity HRMS</Text>
                                <View style={styles.dividerLine} />
                            </View>
                        </View>

                        <Text style={styles.copyrightText}>© 2026 Infinity HRMS. All rights reserved.</Text>
                    </View>
                </ScrollView>
            </LinearGradient>

            {/* Forgot Password Modal */}
            <Modal
                visible={forgotModalVisible}
                animationType="none"
                transparent={true}
                onRequestClose={closeForgotModal}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalDismissArea}
                        activeOpacity={1}
                        onPress={closeForgotModal}
                    />
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalContentWrapper}
                    >
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Reset password</Text>
                                <TouchableOpacity onPress={closeForgotModal} style={styles.closeButton}>
                                    <Ionicons name="close" size={22} color={theme.colors.text} />
                                </TouchableOpacity>
                            </View>

                            {forgotError ? (
                                <View style={styles.modalErrorContainer}>
                                    <Ionicons name="alert-circle" size={16} color={theme.colors.error} />
                                    <Text style={styles.modalErrorText}>{forgotError}</Text>
                                </View>
                            ) : null}

                            {forgotSuccess ? (
                                <View style={styles.successContainer}>
                                    <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                                    <Text style={styles.successText}>{forgotSuccess}</Text>
                                </View>
                            ) : null}

                            <View style={styles.modalInputGroup}>
                                <Text style={styles.modalLabel}>Employee Code</Text>
                                <View style={styles.modalInputWrapper}>
                                    <Ionicons name="id-card-outline" size={16} color={theme.colors.textSecondary} style={styles.modalIcon} />
                                    <TextInput
                                        style={styles.modalInput}
                                        placeholder="Enter your employee code"
                                        value={forgotEmpCode}
                                        onChangeText={setForgotEmpCode}
                                        autoCapitalize="characters"
                                        autoCorrect={false}
                                        placeholderTextColor={theme.colors.textTertiary}
                                    />
                                </View>
                            </View>

                            <View style={styles.modalInputGroup}>
                                <Text style={styles.modalLabel}>New Password</Text>
                                <View style={styles.modalInputWrapper}>
                                    <Ionicons name="lock-closed-outline" size={16} color={theme.colors.textSecondary} style={styles.modalIcon} />
                                    <TextInput
                                        style={styles.modalInput}
                                        placeholder="At least 6 characters"
                                        value={newPassword}
                                        onChangeText={setNewPassword}
                                        secureTextEntry={!showForgotPasswords}
                                        placeholderTextColor={theme.colors.textTertiary}
                                    />
                                </View>
                            </View>

                            <View style={styles.modalInputGroup}>
                                <Text style={styles.modalLabel}>Confirm Password</Text>
                                <View style={styles.modalInputWrapper}>
                                    <Ionicons name="shield-checkmark-outline" size={16} color={theme.colors.textSecondary} style={styles.modalIcon} />
                                    <TextInput
                                        style={styles.modalInput}
                                        placeholder="Re-enter new password"
                                        value={confirmPassword}
                                        onChangeText={setConfirmPassword}
                                        secureTextEntry={!showForgotPasswords}
                                        placeholderTextColor={theme.colors.textTertiary}
                                    />
                                    <TouchableOpacity onPress={() => setShowForgotPasswords(!showForgotPasswords)}>
                                        <Ionicons
                                            name={showForgotPasswords ? "eye-outline" : "eye-off-outline"}
                                            size={16}
                                            color={theme.colors.textSecondary}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.modalActionRow}>
                                <TouchableOpacity
                                    onPress={closeForgotModal}
                                    style={styles.modalCancelButton}
                                >
                                    <Text style={styles.modalCancelText}>Cancel</Text>
                                </TouchableOpacity>

                                <View style={{ flex: 2 }}>
                                    <GradientButton
                                        title={forgotLoading ? "Processing..." : "Update Password"}
                                        onPress={handleForgotPassword}
                                        disabled={forgotLoading || !!forgotSuccess}
                                        loading={forgotLoading}
                                        style={styles.modalSubmitButton}
                                    />
                                </View>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    backgroundGradient: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 24,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    logoContainer: {
        alignItems: 'center',
        marginTop: 60,
        marginBottom: 20,
    },
    logo: {
        width: 140,
        height: 60,
    },
    welcomeContainer: {
        marginBottom: 32,
    },
    welcomeTitle: {
        fontSize: 28,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 4,
        letterSpacing: -0.5,
    },
    welcomeSubtitle: {
        fontSize: 15,
        color: '#6B7280',
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 12,
        elevation: 2,
    },
    inputGroup: {
        marginBottom: 20,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
    },
    forgotPassLink: {
        fontSize: 13,
        fontWeight: '500',
        color: theme.colors.primary,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 14,
        paddingHorizontal: 14,
        height: 52,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    inputFilled: {
        borderColor: theme.colors.primary,
        backgroundColor: '#FFFFFF',
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: '#111827',
        height: '100%',
    },
    eyeIcon: {
        padding: 6,
    },
    loginButton: {
        marginTop: 8,
        height: 52,
        borderRadius: 14,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        padding: 12,
        borderRadius: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#FEE2E2',
    },
    errorText: {
        flex: 1,
        color: '#B91C1C',
        fontSize: 13,
        fontWeight: '500',
        marginLeft: 8,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E5E7EB',
    },
    dividerText: {
        fontSize: 11,
        color: '#9CA3AF',
        marginHorizontal: 12,
        fontWeight: '500',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    copyrightText: {
        textAlign: 'center',
        marginTop: 32,
        color: '#9CA3AF',
        fontSize: 11,
        fontWeight: '400',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalDismissArea: {
        flex: 1,
    },
    modalContentWrapper: {
        width: '100%',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#111827',
    },
    closeButton: {
        backgroundColor: '#F3F4F6',
        borderRadius: 20,
        padding: 6,
    },
    modalErrorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF2F2',
        padding: 10,
        borderRadius: 10,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#FEE2E2',
    },
    modalErrorText: {
        flex: 1,
        color: '#B91C1C',
        fontSize: 13,
        fontWeight: '500',
        marginLeft: 8,
    },
    successContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        padding: 12,
        borderRadius: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#DCFCE7',
    },
    successText: {
        flex: 1,
        color: '#166534',
        fontSize: 13,
        fontWeight: '500',
        marginLeft: 8,
    },
    modalInputGroup: {
        marginBottom: 18,
    },
    modalLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 6,
    },
    modalInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 48,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    modalIcon: {
        marginRight: 8,
    },
    modalInput: {
        flex: 1,
        fontSize: 15,
        color: '#111827',
        height: '100%',
    },
    modalActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 16,
    },
    modalSubmitButton: {
        height: 50,
        borderRadius: 12,
    },
    modalCancelButton: {
        flex: 1,
        height: 50,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
    },
    modalCancelText: {
        fontSize: 15,
        color: '#4B5563',
        fontWeight: '600',
    },
});

export default LoginScreen;