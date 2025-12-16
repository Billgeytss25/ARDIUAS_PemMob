import AsyncStorage from '@react-native-async-storage/async-storage';

const HISTORY_KEY = 'ECOSCAN_HISTORY_V1';

export const saveScanResult = async (scanData) => {
    try {
        // scanData should include: { id, date, location, category, imageUri, analysisResult }
        const existingHistory = await getScanHistory();
        const newHistory = [scanData, ...existingHistory];
        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
        return newHistory;
    } catch (error) {
        console.error('Error saving history:', error);
        throw error;
    }
};

export const getScanHistory = async () => {
    try {
        const jsonValue = await AsyncStorage.getItem(HISTORY_KEY);
        return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (error) {
        console.error('Error reading history:', error);
        return [];
    }
};

export const clearHistory = async () => {
    try {
        await AsyncStorage.removeItem(HISTORY_KEY);
    } catch (error) {
        console.error('Error clearing history:', error);
    }
};
