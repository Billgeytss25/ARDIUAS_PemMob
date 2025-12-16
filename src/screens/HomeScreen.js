import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert, Modal } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera'; // Updated to CameraView for Expo SDK 50+
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { analyzeWasteImage } from '../services/gemini';
import { saveScanResult } from '../services/storage';

export default function HomeScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [cameraRef, setCameraRef] = useState(null);
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [location, setLocation] = useState(null);
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Izin lokasi diperlukan untuk Geo-Tagging.');
                return;
            }
            let location = await Location.getCurrentPositionAsync({});
            setLocation(location);
        })();
    }, []);

    const takePicture = async () => {
        if (cameraRef) {
            try {
                const photo = await cameraRef.takePictureAsync({ base64: true, quality: 0.5 });
                setImage(photo);
                setIsCameraOpen(false);
                // Refresh location when taking pic
                let loc = await Location.getCurrentPositionAsync({});
                setLocation(loc);
            } catch (error) {
                console.error(error);
            }
        }
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
            base64: true,
        });

        if (!result.canceled) {
            setImage(result.assets[0]);
            // Refresh location when picking pic
            let loc = await Location.getCurrentPositionAsync({});
            setLocation(loc);
        }
    };

    const handleAnalyze = async () => {
        if (!image) return;
        if (!image.base64) {
            Alert.alert("Error", "Gagal memproses gambar (Base64 Missing).");
            return;
        }

        setLoading(true);
        setResult(null);

        try {
            const data = await analyzeWasteImage(image.base64);
            setResult(data);

            // Save to History
            const scanItem = {
                id: Date.now().toString(),
                date: new Date().toISOString(),
                location: location ? {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                } : null,
                imageUri: image.uri,
                analysis: data
            };

            await saveScanResult(scanItem);
            Alert.alert("Sukses", "Analisis selesai dan disimpan!");
        } catch (error) {
            const isQuota = error.message.includes("429") || error.message.includes("quota");
            Alert.alert(
                isQuota ? "Limit Habis 🛑" : "Gagal",
                isQuota
                    ? "Kuota API Key gratisan lu udah abis bro. Tunggu bentar atau ganti API Key baru."
                    : `API Error: ${error.message || "Analyzed failed"}`
            );
        } finally {
            setLoading(false);
        }
    };

    const reset = () => {
        setImage(null);
        setResult(null);
        setIsCameraOpen(false);
    };

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        return (
            <View className="flex-1 justify-center items-center bg-background">
                <Text className="text-lg mb-4 text-center px-4">Kami membutuhkan izin kamera untuk memindai sampah</Text>
                <TouchableOpacity onPress={requestPermission} className="bg-primary px-6 py-3 rounded-full">
                    <Text className="text-white font-bold">Berikan Izin</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (isCameraOpen) {
        return (
            <View className="flex-1 bg-black">
                <CameraView style={{ flex: 1 }} ref={(ref) => setCameraRef(ref)} />
                {/* Overlay Controls */}
                <View className="absolute bottom-0 left-0 right-0 pb-10 flex-row justify-center items-end h-full pointer-events-none">
                    <TouchableOpacity onPress={takePicture} className="bg-white w-20 h-20 rounded-full border-4 border-gray-300 pointer-events-auto" />
                </View>
                <TouchableOpacity onPress={() => setIsCameraOpen(false)} className="absolute top-10 right-5 bg-black/50 p-2 rounded-full pointer-events-auto">
                    <Text className="text-white">Tutup</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-background px-4">
            <ScrollView showsVerticalScrollIndicator={false}>
                <Text className="text-3xl font-extrabold text-primary pt-6 text-center">EcoScan AI 🌿</Text>
                <Text className="text-gray-500 text-center mb-6">Deteksi sampah & selamatkan bumi</Text>

                {/* Image Preview Area */}
                <View className="items-center justify-center mb-6">
                    {image ? (
                        <View className="relative">
                            <Image source={{ uri: image.uri }} className="w-80 h-80 rounded-2xl shadow-lg border-2 border-secondary" />
                            <TouchableOpacity onPress={reset} className="absolute -top-2 -right-2 bg-red-500 p-2 rounded-full shadow">
                                <Text className="text-white font-bold px-2">X</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View className="w-80 h-80 bg-gray-200 rounded-2xl border-dashed border-4 border-gray-300 items-center justify-center">
                            <Text className="text-gray-400 font-bold">Foto belum dipilih</Text>
                        </View>
                    )}
                </View>

                {/* Action Buttons */}
                {!image && (
                    <View className="flex-row justify-center gap-4 mb-8">
                        <TouchableOpacity onPress={() => setIsCameraOpen(true)} className="bg-primary flex-1 py-4 rounded-xl shadow-md items-center">
                            <Text className="text-white text-lg font-semibold">📸 Kamera</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={pickImage} className="bg-accent flex-1 py-4 rounded-xl shadow-md items-center">
                            <Text className="text-white text-lg font-semibold">🖼️ Galeri</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Analyze Button */}
                {image && !result && (
                    <TouchableOpacity
                        onPress={handleAnalyze}
                        disabled={loading}
                        className={`py-4 rounded-xl shadow-md items-center mb-8 ${loading ? 'bg-gray-400' : 'bg-primary'}`}
                    >
                        {loading ? <ActivityIndicator color="white" /> : <Text className="text-white text-xl font-bold font-sans">🔍 Analisis Sekarang</Text>}
                    </TouchableOpacity>
                )}

                {/* Result Card */}
                {result && (
                    <View className="bg-white rounded-2xl p-6 shadow-xl border-l-8 border-primary mb-10">
                        <Text className="text-2xl font-bold text-gray-800 mb-2">{result.kategori}</Text>
                        <View className="flex-row items-center mb-4">
                            <Text className="text-accent font-bold text-lg mr-2">Estimasi:</Text>
                            <Text className="text-gray-700 text-lg">Rp {result.harga_estimasi_per_kg.toLocaleString('id-ID')} / kg</Text>
                        </View>
                        <View className="bg-blue-50 p-4 rounded-lg">
                            <Text className="text-blue-800 font-semibold mb-1">💡 Saran Pengolahan:</Text>
                            <Text className="text-blue-600 leading-5">{result.saran_pengolahan}</Text>
                        </View>
                    </View>
                )}

                {/* GeoTag Badge */}
                {location && (
                    <View className="items-center mb-4">
                        <Text className="text-xs text-gray-400">📍 Lokasi: {location.coords.latitude.toFixed(4)}, {location.coords.longitude.toFixed(4)}</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
