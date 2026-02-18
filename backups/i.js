import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Alert } from 'react-native';
import AttendanceService, { STORAGE_KEYS, getUserStorageKey } from '../services/AttendanceService';
import { useAuth } from './AuthContext';
import * as Location from 'expo-location';




const AttendanceContext = createContext(null);

// Constants
const SHIFT_DURATION_MON_FRI_SECONDS = 8.5 * 3600; // 30600
const SHIFT_DURATION_SAT_SECONDS = 7 * 3600; // 25200

const getShiftDurationForDate = (date) => {
    const day = date.getDay();
    return day === 6 ? SHIFT_DURATION_SAT_SECONDS : SHIFT_DURATION_MON_FRI_SECONDS;
};

const isoDateOnly = (d) => d.toISOString().slice(0, 10);
const addDays = (d, days) => {
    const x = new Date(d);
    x.setDate(x.getDate() + days);
    return x;
}

export const AttendanceProvide = ({ children }) => {

    const { user } = useAuth();
    // FIX , use employee id instead of id

    const userId = user?.employeeId;
    // state

    const [attendanceStatus, setAttendanceStatus] = useState("NOT_CHECKED_IN");
    const [checkInTime, setCheckInTime] = useState(null);
    const [shiftEndTime, setShiftEndTime] = useState(null);

    const [checkOutTime, setCheckOutTime] = useState(null);
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const [loading, setLoading] = useState(false);
    const timerRef = useRef(null);
    const syncInFlightRef = useRef(false);

    // per user storage keys - only valid when userid exists

    const keys = useMemo(() => {
        if (!userId) return null;
        return {
            checkIn: getUserStorageKey(STORAGE_KEYS.CHECK_IN_TIMESTAMP, userId),
            shiftEnd: getUserStorageKey(STORAGE_KEYS.SHIFT_END_TIMESTAMP, userId),
            duration: getUserStorageKey(STORAGE_KEYS.SHIFT_DURATION, userId),

        };
    }, [userId]);

    // helpers

    const computeRemainingSeconds = useCallback((endTime) => {
        if (!endTime) return 0;

        const diffMs = endTime.getTime() - Date.now();
        return Math.max(0, Math.floor(diffMs / 1000));

    }, []);

    const clearLocalState = useCallback(async () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        setAttendanceStatus("NOT_CHECKED_IN");
        setCheckInTime(null);
        setShiftEndTime(null);
        setCheckOutTime(null);
        setRemainingSeconds(0);

    }, [keys]);

    const persistState = useCallback(async (cInTime, sEndTime, duration) => {
        if (!keys) return;

        try {
            await AsyncStorage.multiSet([
                [keys.checkIn, String(cInTime.getTime())],
                [keys.shiftEnd, String(sEndTime.getTime())],
                [keys.duration, String(duration)]
            ]);

        } catch (e) {
            console.error('Failed to persist state', e);
        }
    }, [keys]);

    const startTimer = useCallback((endTime) => {
        if (timerRef.current) clearInterval(timerRef.current);
        setRemainingSeconds(computeRemainingSeconds(endTime));

        timerRef.current = setInterval(() => {
            const remaining = computeRemainingSeconds(endTime);
            setRemainingSeconds(remaining);
            if (remaining <= 0) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        }, 1000)


    }, [computeRemainingSeconds]);

    const bootstrapAsync = useCallback(async () => {
        if (!keys) return;
        try {
            const pairs = await AsyncStorage.multiGet([keys.checkIn, keys.shiftEnd]);
            const map = Object.fromEntries(pairs);

            const storedCheckIn = map[keys.checkIn];
            const storedShiftEnd = map[keys.shiftEnd];

            if (storedCheckIn && storedShiftEnd) {
                const cIn = new Date(parseInt(storedCheckIn));
                const sEnd = new Date(parseInt(storedShiftEnd));

                if (!isNaN(cIn.getTime()) && !isNaN(sEnd.getTime())) {
                    setCheckInTime(cIn);
                    setShiftEndTime(sEnd);
                    setAttendanceStatus("CHECKED_IN");
                    if (sEnd > new Date()) {
                        startTimer(sEnd);
                    } else {
                        setRemainingSeconds(0);
                    }

                }
            }

        } catch (error) {
            console.error('Bootstrap error', e);
        }
    });

    const syncWithServer = useCallback(async () => {
        if(!userId || syncInFlightRef.current) return;
        syncInFlightRef.current = true
        setLoading(true);

        try {
            const now = new Date() ;
            const fromDate = isoDateOnly(addDays(now , -2));
            const toDate= isoDateOnly(now) ;

            const summary = await AttendanceService.getMySummary({fromDate , toDate});
            const records = Array.isArray(summary?.records ? summary.records : []);
            let openRecord = null;
            let lastClosedRecord = null;
            records.sort(()=> new Date(b.date) - new Date(a.date));

            for(let r of records){
                if (let r of records) {
                    if (isoDateOnly(new Da)) {
                        
                    }
                }
            }

        } catch (error) {
            
        }
    })
}

//////////////////////////////////////////////////////////////////////////////////////


export const AttendanceProvider = ({ children }) => {
        try {

            records.sort((a, b) => new Date(b.date) - new Date(a.date));

            for (let r of records) {
                if (isoDateOnly(new Date(r.date)) === isoDateOnly(now)) {
                    if (r.inTime && r.outTime) {
                        lastClosedRecord = r;
                        break;
                    }
                }
                if (r.inTime && !r.outTime) {
                    openRecord = r;
                    break;
                }
            }

            if (openRecord) {
                const recordDate = new Date(openRecord.date);
                const timeParts = openRecord.inTime.split(':');
                if (timeParts.length >= 2) {
                    recordDate.setHours(
                        parseInt(timeParts[0]),
                        parseInt(timeParts[1]),
                        parseInt(timeParts[2] || 0)
                    );

                    const cIn = recordDate;
                    const duration = getShiftDurationForDate(cIn);
                    const sEnd = new Date(cIn.getTime() + duration * 1000);

                    setAttendanceStatus('CHECKED_IN');
                    setCheckInTime(cIn);
                    setShiftEndTime(sEnd);
                    setCheckOutTime(null);

                    await persistState(cIn, sEnd, duration);

                    if (sEnd > new Date()) {
                        startTimer(sEnd);
                    } else {
                        setRemainingSeconds(0);
                    }
                }
            } else if (lastClosedRecord) {
                setAttendanceStatus('CHECKED_OUT');
                setCheckInTime(null);
                setShiftEndTime(null);
                await clearLocalState();
            } else {
                await clearLocalState();
            }
        } catch (e) {
            console.error('Sync error', e);
        } finally {
            setLoading(false);
            syncInFlightRef.current = false;
        }
    }, [userId, persistState, clearLocalState, startTimer]);

    // Actions
    const markCheckIn = async () => { /* unchanged */ };
    const markCheckOut = async () => { /* unchanged */ };

    // Effects
    useEffect(() => {
        if (userId) {
            bootstrapAsync().then(() => {
                syncWithServer();
            });
        } else {
            clearLocalState();
        }
    }, [userId, bootstrapAsync, syncWithServer, clearLocalState]);

    useEffect(() => {
        const sub = AppState.addEventListener('change', (state) => {
            if (state === 'active' && userId) {
                syncWithServer();
            }
        });
        return () => sub.remove();
    }, [userId, syncWithServer]);

    return (
        <AttendanceContext.Provider
            value={{
                attendanceStatus,
                checkInTime,
                shiftEndTime,
                checkOutTime,
                remainingSeconds,
                loading,
                markCheckIn,
                markCheckOut,
                syncWithServer,
            }}
        >
            {children}
        </AttendanceContext.Provider>
    );
};

export const useAttendance = () => useContext(AttendanceContext);