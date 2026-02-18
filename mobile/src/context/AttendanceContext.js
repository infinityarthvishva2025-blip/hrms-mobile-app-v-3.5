/**
 * AttendanceContext.js
 * ─────────────────────────────────────────────────────────
 * Global attendance state with server reconciliation.
 * Uses throttling and one-time logging to avoid console spam.
 *
 * Check-out flow:
 *   Swipe → navigate to DailyReportForm → submit report →
 *   performCheckOut() → geo-checkout API → reset state.
 * ─────────────────────────────────────────────────────────
 */
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Alert } from 'react-native';

import AttendanceService, {
  STORAGE_KEYS,
  getUserStorageKey,
} from '../services/AttendanceService';
import { useAuth } from './AuthContext';
import { getCurrentLocation } from '../utils/locationUtils';
import { useTimer } from '../utils/useTimer';

const AttendanceContext = createContext(null);

// ── Constants ─────────────────────────────────────────────
const SHIFT_DURATION_MON_FRI_SECONDS = 8.5 * 3600;
const SHIFT_DURATION_SAT_SECONDS = 7 * 3600;
const SYNC_THROTTLE_MS = 2000; // Minimum time between sync calls

const getShiftDurationForDate = (date) =>
  date.getDay() === 6 ? SHIFT_DURATION_SAT_SECONDS : SHIFT_DURATION_MON_FRI_SECONDS;

const isoDateOnly = (d) => d.toISOString().slice(0, 10);
const addDays = (d, days) => {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
};
const parseTimeIntoDate = (baseDate, timeStr) => {
  if (!timeStr) return null;
  const result = new Date(baseDate);
  const parts = timeStr.split(':');
  result.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2] || '0', 10), 0);
  return result;
};

// ── Provider ──────────────────────────────────────────────
export const AttendanceProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.employeeId;

  // Core state
  const [attendanceStatus, setAttendanceStatus] = useState('NOT_CHECKED_IN');
  const [checkInTime, setCheckInTime] = useState(null);
  const [shiftEndTime, setShiftEndTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [todayRecord, setTodayRecord] = useState(null);

  // Flags and refs
  const optimisticCheckInRef = useRef(false);
  const hasLoggedWaitingRef = useRef(false);
  const lastSyncTimestampRef = useRef(0);
  const syncInProgressRef = useRef(false);

  // Timer hook — now with startTime for elapsed tracking
  const { stopTimer, elapsedSeconds } = useTimer(
    checkInTime,
    shiftEndTime,
    setRemainingSeconds,
    () => {
      console.log('[Attendance] Shift duration reached');
    }
  );

  // Per-user storage keys
  const keys = useMemo(() => {
    if (!userId) return null;
    return {
      checkIn: getUserStorageKey(STORAGE_KEYS.CHECK_IN_TIMESTAMP, userId),
      shiftEnd: getUserStorageKey(STORAGE_KEYS.SHIFT_END_TIMESTAMP, userId),
      duration: getUserStorageKey(STORAGE_KEYS.SHIFT_DURATION, userId),
    };
  }, [userId]);

  // ── Persistence helpers ─────────────────────────────────
  const persistTimerData = useCallback(
    async (cInTime, sEndTime, duration) => {
      if (!keys) return;
      try {
        await AsyncStorage.multiSet([
          [keys.checkIn, String(cInTime.getTime())],
          [keys.shiftEnd, String(sEndTime.getTime())],
          [keys.duration, String(duration)],
        ]);
      } catch (e) {
        console.error('[Attendance] Persist failed', e);
      }
    },
    [keys]
  );

  const clearPersistedData = useCallback(async () => {
    if (!keys) return;
    try {
      await AsyncStorage.multiRemove([keys.checkIn, keys.shiftEnd, keys.duration]);
    } catch (e) {
      console.error('[Attendance] Clear persisted failed', e);
    }
  }, [keys]);

  // ── Bootstrap from AsyncStorage (optimistic) ────────────
  const bootstrapAsync = useCallback(async () => {
    if (!keys) return;
    try {
      const [checkInRaw, shiftEndRaw] = await AsyncStorage.multiGet([
        keys.checkIn,
        keys.shiftEnd,
      ]);
      const checkIn = checkInRaw[1] ? new Date(parseInt(checkInRaw[1], 10)) : null;
      const shiftEnd = shiftEndRaw[1] ? new Date(parseInt(shiftEndRaw[1], 10)) : null;

      if (checkIn && shiftEnd) {
        // 🆕 Validate that the check-in is from today
        const todayStr = new Date().toDateString();
        const checkInDateStr = checkIn.toDateString();

        if (checkInDateStr === todayStr) {
          // Valid today's check-in – restore
          setCheckInTime(checkIn);
          setShiftEndTime(shiftEnd);
          setAttendanceStatus('CHECKED_IN');
        } else {
          // Stale check-in from previous day – discard
          await clearPersistedData();
          setAttendanceStatus('NOT_CHECKED_IN');
        }
      } else {
        await clearPersistedData();
      }
    } catch (e) {
      console.error('[Attendance] Bootstrap error', e);
    }
  }, [keys, clearPersistedData]);




  // ── Server sync with throttling ─────────────────────────
  const syncWithServer = useCallback(async () => {
    if (!userId) return;

    // Throttle: skip if last sync was too recent
    const now = Date.now();
    if (now - lastSyncTimestampRef.current < SYNC_THROTTLE_MS) {
      return;
    }
    lastSyncTimestampRef.current = now;

    // Prevent concurrent syncs
    if (syncInProgressRef.current) return;
    syncInProgressRef.current = true;

    setLoading(true);
    try {
      const todayStr = isoDateOnly(new Date());
      const summary = await AttendanceService.getMySummary({
        fromDate: isoDateOnly(addDays(new Date(), -2)),
        toDate: todayStr,
      });

      const records = Array.isArray(summary?.records) ? summary.records : [];
      const todaysRecord = records.find((r) => isoDateOnly(new Date(r.date)) === todayStr);

      setTodayRecord(todaysRecord || null);

      // Inside syncWithServer, after fetching summary:
      if (todaysRecord) {
        // Existing reconciliation code (unchanged)
        // ...
      } else {
        // No server record for today
        if (attendanceStatus === 'CHECKED_IN') {
          // Still waiting for server to reflect check-in – keep local state
          if (optimisticCheckInRef.current && !hasLoggedWaitingRef.current) {
            console.log('[Attendance] Waiting for server to reflect check-in');
            hasLoggedWaitingRef.current = true;
          }
          // Do NOT reset state or clear storage
        } else {
          // For NOT_CHECKED_IN or CHECKED_OUT, nothing to do.
          // (If you ever need to clear stale data for these states, add it here.)
        }
      }



    } catch (e) {
      console.error('[Attendance] Sync error', e);
    } finally {
      setLoading(false);
      syncInProgressRef.current = false;
    }
  }, [userId, attendanceStatus, keys, persistTimerData, clearPersistedData]);

  // ── Actions ─────────────────────────────────────────────

  /** Geo Check-In: fetch GPS → call API → optimistic update */
  const markCheckIn = async () => {
    setLoading(true);
    try {
      const location = await getCurrentLocation({ useCache: false });
      if (!location) return;

      await AttendanceService.geoCheckIn({
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      });

      // Optimistic update
      const now = new Date();
      const duration = getShiftDurationForDate(now);
      const localShiftEnd = new Date(now.getTime() + duration * 1000);

      setAttendanceStatus('CHECKED_IN');
      setCheckInTime(now);
      setShiftEndTime(localShiftEnd);
      setCheckOutTime(null);
      setRemainingSeconds(Math.max(0, Math.floor((localShiftEnd.getTime() - now.getTime()) / 1000)));

      await persistTimerData(now, localShiftEnd, duration);
      optimisticCheckInRef.current = true;
      hasLoggedWaitingRef.current = false;

      Alert.alert('✅ Checked In', 'Your geo check-in has been recorded.');

      // Trigger a background sync (will be throttled)
      syncWithServer();
    } catch (e) {
      const msg = e?.response?.data?.message || e.message || 'Check-in failed';
      Alert.alert('Check-In Failed', msg);
      optimisticCheckInRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Perform Geo Check-Out (called AFTER daily report submission).
   * This does NOT navigate — it only calls the API and resets state.
   */
  const performCheckOut = async () => {
    setLoading(true);
    try {
      const location = await getCurrentLocation({ useCache: false });

      if (!location) {
        throw new Error('Unable to fetch location');
      }

      await AttendanceService.geoCheckOut({
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      });

      const now = new Date();
      setAttendanceStatus('CHECKED_OUT');
      setCheckOutTime(now);
      setRemainingSeconds(0);
      setShiftEndTime(null);
      stopTimer();

      await clearPersistedData();

      return { success: true };

    } catch (e) {
      const msg = e?.response?.data?.message || e.message || 'Check-out failed';
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };


  // ── Effects ─────────────────────────────────────────────
  useEffect(() => {
    if (userId) {
      bootstrapAsync().then(() => syncWithServer());
    } else {
      // User logged out – clear UI state but timer data persists in AsyncStorage
      setAttendanceStatus('NOT_CHECKED_IN');
      setCheckInTime(null);
      setShiftEndTime(null);
      setCheckOutTime(null);
      setRemainingSeconds(0);
      setTodayRecord(null);
      optimisticCheckInRef.current = false;
      hasLoggedWaitingRef.current = false;
    }
  }, [userId, bootstrapAsync, syncWithServer]);

  // Re-sync on app foreground (throttled inside syncWithServer)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && userId) syncWithServer();
    });
    return () => sub.remove();
  }, [userId, syncWithServer]);

  // ── Provider Value ──────────────────────────────────────
  const value = useMemo(
    () => ({
      attendanceStatus,
      checkInTime,
      shiftEndTime,
      checkOutTime,
      remainingSeconds,
      elapsedSeconds,
      loading,
      todayRecord,
      markCheckIn,
      performCheckOut,
      syncWithServer,
      stopTimer,
    }),
    [
      attendanceStatus,
      checkInTime,
      shiftEndTime,
      checkOutTime,
      remainingSeconds,
      elapsedSeconds,
      loading,
      todayRecord,
    ]
  );

  return (
    <AttendanceContext.Provider value={value}>
      {children}
    </AttendanceContext.Provider>
  );
};

export const useAttendance = () => useContext(AttendanceContext);