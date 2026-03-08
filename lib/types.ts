export interface RadarFrame {
  time: number;
  path: string;
}

export interface RainViewerData {
  host: string;
  radar?: {
    past: RadarFrame[];
    nowcast: RadarFrame[];
  };
  satellite?: {
    infrared: RadarFrame[];
  };
}

export interface WeatherCurrent {
  temperature_2m: number;
  relative_humidity_2m: number;
  precipitation: number;
  surface_pressure: number;
  wind_speed_10m: number;
  weather_code: number;
}

export interface ForecastDaily {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_sum: number[];
}

export interface City {
  name: string;
  lat: number;
  lng: number;
}
