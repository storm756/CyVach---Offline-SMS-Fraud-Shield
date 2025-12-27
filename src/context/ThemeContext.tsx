import React, { createContext, useState, useContext, ReactNode } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeType = 'light' | 'dark';

interface ThemeColors {
    background: string;
    card: string;
    text: string;
    subText: string;
    primary: string;
    border: string;

    // Class colors
    ham: string;
    scam: string;
    promo: string;
    caution: string;
}

const LightColors: ThemeColors = {
    background: '#F7F7F7',
    card: '#FFFFFF',
    text: '#1F2937',
    subText: '#6B7280',
    primary: '#2563EB',
    border: '#E5E7EB',
    ham: '#4CAF50',
    scam: '#FF5252',
    promo: '#9C27B0',
    caution: '#FF9800',
};

const DarkColors: ThemeColors = {
    background: '#121212',
    card: '#1E1E1E',
    text: '#E0E0E0',
    subText: '#A0A0A0',
    primary: '#3B82F6', // Lighter blue for dark mode
    border: '#333333',
    ham: '#66BB6A',
    scam: '#FF5252',
    promo: '#BB86FC',
    caution: '#FFA726',
};

interface ThemeContextData {
    theme: ThemeType;
    colors: ThemeColors;
    toggleTheme: () => void;
    setTheme: (theme: ThemeType) => void;
}

const ThemeContext = createContext<ThemeContextData>({
    theme: 'light',
    colors: LightColors,
    toggleTheme: () => { },
    setTheme: () => { },
});

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const systemScheme = useColorScheme();
    const [theme, setTheme] = useState<ThemeType>(systemScheme === 'dark' ? 'dark' : 'light');

    const colors = theme === 'dark' ? DarkColors : LightColors;

    const toggleTheme = () => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    };

    return (
        <ThemeContext.Provider value={{ theme, colors, toggleTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
