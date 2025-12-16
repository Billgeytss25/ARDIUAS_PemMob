import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, Image, Dimensions, TouchableOpacity } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { getScanHistory, clearHistory } from '../services/storage';

const { width } = Dimensions.get('window');

export default function HistoryScreen() {
    const [history, setHistory] = useState([]);

    const loadHistory = async () => {
        const data = await getScanHistory();
        setHistory(data);
    };

    useFocusEffect(
        useCallback(() => {
            loadHistory();
        }, [])
    );

    const renderItem = ({ item }) => (
        <View className="bg-white flex-row p-3 mb-3 rounded-xl shadow-sm mx-4 items-center">
            <Image source={{ uri: item.imageUri }} className="w-16 h-16 rounded-lg bg-gray-200" />
            <View className="flex-1 ml-3">
                <Text className="font-bold text-lg text-gray-800">{item.analysis.kategori}</Text>
                <Text className="text-gray-500 text-xs">{new Date(item.date).toLocaleDateString()} - {new Date(item.date).toLocaleTimeString()}</Text>
                <Text className="text-accent text-sm mt-1">Rp {item.analysis.harga_estimasi_per_kg} / kg</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1 bg-background">
            <View className="bg-white p-4 shadow-sm z-10">
                <Text className="text-2xl font-bold text-primary text-center">Riwayat & Peta 🗺️</Text>
            </View>

            {/* Interactive Map (Tugas 2) */}
            <View className="h-64 m-4 rounded-2xl overflow-hidden shadow-lg border-2 border-white">
                <MapView
                    style={{ flex: 1 }}
                    provider={PROVIDER_GOOGLE}
                    initialRegion={{
                        latitude: -6.200000,
                        longitude: 106.816666,
                        latitudeDelta: 0.0922,
                        longitudeDelta: 0.0421,
                    }}
                >
                    {history.map((item, index) => (
                        item.location && (
                            <Marker
                                key={index}
                                coordinate={{
                                    latitude: item.location.latitude,
                                    longitude: item.location.longitude,
                                }}
                                title={item.analysis.kategori}
                                description={`Rp ${item.analysis.harga_estimasi_per_kg}`}
                            />
                        )
                    ))}
                </MapView>
            </View>

            <View className="flex-1">
                <View className="flex-row justify-between items-center px-4 mb-2">
                    <Text className="font-bold text-gray-600">Daftar Scan Terakhir</Text>
                    <TouchableOpacity onPress={() => { clearHistory(); setHistory([]); }}>
                        <Text className="text-red-400 text-xs">Hapus Semua</Text>
                    </TouchableOpacity>
                </View>
                <FlatList
                    data={history}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    ListEmptyComponent={
                        <Text className="text-center text-gray-400 mt-10">Belum ada riwayat scan.</Text>
                    }
                />
            </View>
        </SafeAreaView>
    );
}
