import { GoogleGenerativeAI } from "@google/generative-ai";

// HARAP MENGISI API KEY DI SINI
// Cara dapat API Key: Buka https://aistudio.google.com/app/apikey
const API_KEY = "AIzaSyBBY6AJhm3ZiU9CaqoGytgq6cUxRuMMI90";

const genAI = new GoogleGenerativeAI(API_KEY);

// Ultimate Robust Gemini Client (Auto-Discovery + REST Fallback)
export const analyzeWasteImage = async (base64Image) => {
  try {
    console.log("🔍 Checking available Gemini models for this API Key...");

    // 1. Cek Model apa aja yang tersedia buat akun ini
    const listResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
    );

    let targetModel = "gemini-1.5-flash"; // Default optimistis

    if (listResponse.ok) {
      const listData = await listResponse.json();
      const models = listData.models || [];
      console.log(`✅ Found ${models.length} models available.`);

      // Cari model yang paling cocok (Flash > Pro > Vision)
      // Kita cari yang namanya mengandung string tersebut & support generateContent
      // Prioritaskan "flash"
      const bestMatch = models.find(m =>
        (m.name.includes("flash") && m.supportedGenerationMethods?.includes("generateContent"))
      ) || models.find(m =>
        (m.name.includes("vision") && m.supportedGenerationMethods?.includes("generateContent"))
      ) || models.find(m =>
        // Fallback terakhir: apa aja yg generateContent
        m.supportedGenerationMethods?.includes("generateContent")
      );

      if (bestMatch) {
        // Nama model biasanya "models/gemini-1.5-flash-001"
        // Kita bersihin prefix "models/" biar safe buat URL generateContent
        targetModel = bestMatch.name.replace("models/", "");
        console.log(`🎯 Auto-selected Model: ${targetModel}`);
      } else {
        console.warn("⚠️ No ideal model found, trying default: gemini-1.5-flash");
      }
    } else {
      console.warn(`⚠️ Failed to list models (${listResponse.status}), trying default...`);
    }

    // 2. Tembak langsung dengan model yang terpilih
    console.log(`🚀 Executing with: ${targetModel}`);
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: `
                Anda adalah ahli daur ulang. Analisis gambar sampah ini.
                Output HANYA JSON RAW:
                {
                  "kategori": "Organik/Plastik/Kertas/Logam/Kaca/B3/Residu",
                  "harga_estimasi_per_kg": 0,
                  "saran_pengolahan": "maks 2 kalimat"
                }
              `},
              { inline_data: { mime_type: "image/jpeg", data: base64Image } }
            ]
          }]
        })
      }
    );

    if (!r.ok) {
      const err = await r.text();
      // Kalau 404, berarti model auto-select tadi salah, coba last resort: gemini-1.5-flash-latest
      if (r.status === 404 && targetModel !== "gemini-1.5-flash-latest") {
        console.warn("Target model 404, retrying with gemini-1.5-flash-latest...");
        return await retryWithFallback(base64Image, "gemini-1.5-flash-latest");
      }
      throw new Error(`API Refused (${r.status}): ${err}`);
    }

    const json = await r.json();
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) throw new Error("AI returned empty response.");

    console.log("✅ AI Response Success!");
    const cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
    return JSON.parse(cleanText);

  } catch (error) {
    console.error("❌ Critical Error:", error);
    // Tampilkan pesan error yang membantu user
    throw new Error(error.message.includes("404") ?
      "Model AI tidak ditemukan. Cek Terminal untuk daftar model tersedia." :
      `Gagal: ${error.message}`
    );
  }
};

const retryWithFallback = async (base64Image, fallbackModel) => {
  console.log(`🚀 Retry Executing with: ${fallbackModel}`);
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${fallbackModel}:generateContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: "Identifikasi sampah ini: Kategori, Harga, Saran. JSON Format." },
            { inline_data: { mime_type: "image/jpeg", data: base64Image } }
          ]
        }]
      })
    }
  );
  if (!r.ok) {
    const err = await r.text();
    throw new Error(`Fallback failed (${r.status}): ${err}`);
  }
  const json = await r.json();
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  const cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(cleanText);
}
