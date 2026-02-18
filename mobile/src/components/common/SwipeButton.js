import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withTiming,
    runOnJS,
    interpolate,
    Extrapolation,
    interpolateColor,
} from 'react-native-reanimated';
import theme from '../../constants/theme';

const BUTTON_HEIGHT = 64;
const PADDING = 6;
const SWIPE_THRESHOLD = 0.7;

const SwipeButton = ({
    onSwipeSuccess,
    label = 'SWIPE TO CONFIRM',
    loading = false,
    gradientColors = [theme.colors.primary, theme.colors.primaryDark],
    iconName = 'chevron-forward',
    iconColor = '#FFF',
    disabled = false,
}) => {
    const [containerWidth, setContainerWidth] = useState(0);
    const [swiped, setSwiped] = useState(false);

    // Shared value for drag position (0 to maxDrag)
    const translateX = useSharedValue(0);
    const maxDrag = Math.max(0, containerWidth - BUTTON_HEIGHT);

    // Reset when loading finishes
    useEffect(() => {
        if (!loading && swiped) {
            translateX.value = withTiming(0, { duration: 300 }, () => {
                runOnJS(setSwiped)(false);
            });
        }
    }, [loading]);

    const handleSuccess = () => {
        // Trigger haptic and callback
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (onSwipeSuccess) {
            onSwipeSuccess();
        }
    };

    const pan = Gesture.Pan()
        .enabled(!loading && !disabled && !swiped)
        .onStart(() => {
            runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
        })
        .onUpdate((event) => {
            // Clamp value between 0 and maxDrag
            translateX.value = Math.max(0, Math.min(event.translationX, maxDrag));
        })
        .onEnd(() => {
            if (maxDrag > 0 && translateX.value > maxDrag * SWIPE_THRESHOLD) {
                // Success
                translateX.value = withSpring(maxDrag, { damping: 12 }, (finished) => {
                    if (finished) {
                        runOnJS(setSwiped)(true);
                        runOnJS(handleSuccess)();
                    }
                });
            } else {
                // Reset
                translateX.value = withSpring(0);
            }
        });

    const onLayout = (e) => {
        setContainerWidth(e.nativeEvent.layout.width);
    };

    // -- Animated Styles --

    // Thumb position
    const thumbStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateX: translateX.value }],
        };
    });

    // Background Gradient Opacity & Width
    // enhancing the visual by making the gradient fill up as we drag
    const gradientStyle = useAnimatedStyle(() => {
        const opacity = interpolate(translateX.value, [0, maxDrag], [0.1, 1], Extrapolation.CLAMP);
        return {
            opacity,
        };
    });

    // Label Opacity (fade out as we drag)
    const labelStyle = useAnimatedStyle(() => {
        const opacity = interpolate(
            translateX.value,
            [0, maxDrag * 0.5],
            [1, 0],
            Extrapolation.CLAMP
        );
        return {
            opacity,
        };
    });

    return (
        <View style={styles.container} onLayout={onLayout}>
            {/* Background Layer */}
            <Animated.View style={[StyleSheet.absoluteFill, gradientStyle]}>
                <LinearGradient
                    colors={gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1 }}
                />
            </Animated.View>

            {/* Label Layer */}
            <Animated.Text style={[styles.label, labelStyle]}>{label}</Animated.Text>

            {/* Thumb Layer */}
            <GestureDetector gesture={pan}>
                <Animated.View style={[styles.thumb, thumbStyle]}>
                    <LinearGradient
                        colors={gradientColors}
                        style={styles.thumbGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFF" size="small" />
                        ) : (
                            <Ionicons name={swiped ? "checkmark" : iconName} size={24} color={iconColor} />
                        )}
                    </LinearGradient>
                </Animated.View>
            </GestureDetector>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        height: BUTTON_HEIGHT,
        borderRadius: BUTTON_HEIGHT / 2,
        backgroundColor: '#F1F5F9', // light gray default
        justifyContent: 'center',
        marginVertical: 10,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)'
    },
    label: {
        ...theme.typography.button,
        position: 'absolute',
        width: '100%',
        textAlign: 'center',
        color: theme.colors.textSecondary,
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 1.2,
        zIndex: 1,
    },
    thumb: {
        width: BUTTON_HEIGHT,
        height: BUTTON_HEIGHT,
        borderRadius: BUTTON_HEIGHT / 2,
        position: 'absolute',
        left: 0,
        zIndex: 2,
        padding: PADDING,
    },
    thumbGradient: {
        flex: 1,
        borderRadius: (BUTTON_HEIGHT - PADDING * 2) / 2,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
    }
});

export default SwipeButton;
