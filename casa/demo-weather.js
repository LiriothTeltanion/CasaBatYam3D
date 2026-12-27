// demo-weather.js · illustrative values per calendar month, so the sky has something to draw without any network request.
// They are not measurements. ?weather=rain shows the wet version of the same scene.
const MONTHS = [[17, 45, 17], [18, 40, 17], [20, 35, 16], [23, 25, 15], [25, 15, 14], [28, 8, 14], [30, 8, 14], [31, 8, 13], [29, 12, 13], [27, 22, 12], [23, 32, 13], [19, 42, 16]];

export function demoWeather(date = new Date()) {
  const [temp, cloud, wind] = MONTHS[date.getMonth()], rain = new URLSearchParams(location.search).get('weather') === 'rain';
  return rain ? { temp: 15, cloud: 88, wind: 26, weatherCode: 63, windDirection: 270 } : { temp, cloud, wind, weatherCode: cloud > 30 ? 2 : 1, windDirection: 290 };
}
