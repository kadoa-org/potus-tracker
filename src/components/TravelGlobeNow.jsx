"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "../lib/basePath";
import { placeName } from "../lib/whereabouts";
import { TravelGlobe } from "./TravelGlobe.jsx";

// The travel map's page is rebuilt every six hours, so the marker for where he is now is asked for when it opens.
export function TravelGlobeNow(props) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    fetch(apiUrl("/api/location"))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(({ data }) => data && setNow({ lat: data.lat, lon: data.lon, label: placeName(data.locationName) }))
      .catch((error) => console.warn("Current location unavailable:", error));
  }, []);
  return <TravelGlobe {...props} now={now} />;
}
