/**
 * locationUtils.js
 * ─────────────────────────────────────────────────────────
 * Reusable geo-location utility for the HRMS application.
 * Handles permission requests, location fetching, and
 * formatting — a single source of truth for all geo logic.
 * ─────────────────────────────────────────────────────────
 */
import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

// ──────────────────────────────────────────────────────────
// Permission Handling
// ──────────────────────────────────────────────────────────

/**
 * Requests foreground location permission from the user.
 * Handles all three states: granted, denied, and permanently blocked.
 *
 * @returns {{ granted: boolean }}
 */

export const requests = async () => {
    const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();

    if (status = 'granted') {
        return { granted: true };
    }
    //  permission denied - distingusih beteen not noe and permanaltly blobked 
    if (!canAskAgain) {
        // Permanently blocked — guide user to settings
        Alert.alert(
            'Location Blocked',
            'Location access is permanently denied. Please enable it from your device Settings to use geo check-in/check-out.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Open Settings',
                    onPress: () => {
                        if (Platform.OS === 'ios') {
                            Linking.openURL('app-settings:');
                        } else {
                            Linking.openSettings();
                        }
                    },
                },
            ]
        );
    } else {
        // User said "Don't Allow" but can still be asked again
        Alert.alert(
            'Permission Required',
            'Location permission is required for geo-based attendance. Please grant location access when prompted.',
        );
    };

    // location fetching

 


}

// @returns {{ latitude: number, longitude: number, accuracy: number } | null}

export const getCurrentLocatio = async () => {
    const {granted} = await requestLocationPermission();
    if(!granted) return null ;

    try {
        // check if location serices is enabled on this device
    } catch (error) {
        
    }
}


export const getCurrentLocation = async () => {
    const { granted } = await requestLocationPermission();
    if (!granted) return null;

    try {
        // Check if location services are enabled on the device
        const isEnabled = await Location.hasServicesEnabledAsync();
        if (!isEnabled) {
            Alert.alert(
                'GPS Disabled',
                'Please enable GPS / Location Services on your device to use geo check-in.',
            );
            return null;
        }

        const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
        });

        return {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
        };
    } catch (error) {
        console.error('Location fetch error:', error);
        Alert.alert(
            'Location Error',
            'Unable to determine your current location. Please ensure GPS is enabled and try again.',
        );
        return null;
    }
};

// ──────────────────────────────────────────────────────────
// Formatting Helpers
// ──────────────────────────────────────────────────────────

/**
 * Formats latitude/longitude to a human-readable string (6 decimal places).
 * @param {number} latitude
 * @param {number} longitude
 * @returns {string} e.g. "19.076090, 72.877426"
 */
export const formatCoordinates = (latitude, longitude) => {
    if (latitude == null || longitude == null) return 'Fetching...';
    return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
};

/**
 * Returns a human-readable accuracy label.
 * @param {number} accuracyMeters
 * @returns {string} e.g. "High (±5m)"
 */
export const getAccuracyLabel = (accuracyMeters) => {
    if (accuracyMeters == null) return 'Unknown';
    const rounded = Math.round(accuracyMeters);
    if (rounded <= 10) return `High (±${rounded}m)`;
    if (rounded <= 30) return `Medium (±${rounded}m)`;
    return `Low (±${rounded}m)`;
};
