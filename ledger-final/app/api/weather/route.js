export const runtime = "nodejs";

export async function GET() {
  try {
    const geoRes = await fetch("https://ipapi.co/json/");
    const geo = await geoRes.json();
    const { latitude, longitude, city, region } = geo;

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weathercode,windspeed_10m,relativehumidity_2m&timezone=auto`
    );
    const weather = await weatherRes.json();
    const current = weather.current;
    const code = current.weathercode;

    return Response.json({
      city: city || "Your location",
      region: region || "",
      temp: Math.round(current.temperature_2m),
      condition: getCondition(code),
      emoji: getEmoji(code),
      humidity: current.relativehumidity_2m,
      wind: Math.round(current.windspeed_10m),
    });
  } catch {
    return Response.json({
      city: "Kolkata", region: "West Bengal",
      temp: 32, condition: "Partly cloudy", emoji: "⛅",
      humidity: 75, wind: 12,
    });
  }
}

function getCondition(code) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 49) return "Foggy";
  if (code <= 69) return "Rainy";
  if (code <= 79) return "Snowy";
  if (code <= 84) return "Rain showers";
  return "Thunderstorm";
}
function getEmoji(code) {
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code <= 49) return "🌫️";
  if (code <= 69) return "🌧️";
  if (code <= 79) return "❄️";
  if (code <= 84) return "🌦️";
  return "⛈️";
}
