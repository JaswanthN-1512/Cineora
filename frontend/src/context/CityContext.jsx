import { createContext, useContext, useState, useEffect } from 'react';

export const CITIES = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Bengaluru',
  'Hyderabad',
  'Mumbai',
];

const CityContext = createContext(null);

export function CityProvider({ children }) {
  const [selectedCity, setSelectedCity] = useState(() => {
    try {
      const saved = localStorage.getItem('cineora_city');
      return saved && CITIES.includes(saved) ? saved : 'Chennai';
    } catch {
      return 'Chennai';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('cineora_city', selectedCity);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [selectedCity]);

  return (
    <CityContext.Provider value={{ selectedCity, setSelectedCity, cities: CITIES }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const ctx = useContext(CityContext);
  if (!ctx) {
    throw new Error('useCity must be used within a CityProvider');
  }
  return ctx;
}
