// tailwind.config.js
module.exports = {
    content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
    theme: {
        extend: {
            colors: {
                primary: "#0D9488", // Teal-600
                secondary: "#14B8A6", // Teal-500
                accent: "#F59E0B", // Amber-500
                background: "#F0FDFA", // Teal-50
                card: "#FFFFFF",
            },
            fontFamily: {
                sans: ['System'],
            },
        },
    },
    plugins: [],
}
