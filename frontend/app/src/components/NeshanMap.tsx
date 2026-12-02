import React, { useEffect } from 'react';
import map from "../assets/map.png";

const NeshanMap = ({lat, long}) => {
  useEffect(() => {
    // Dynamically load the Neshan SDK scripts and CSS
    const script = document.createElement('script');
    script.src = 'https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.js';
    script.async = true;
    document.head.appendChild(script);

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://static.neshan.org/sdk/leaflet/v1.9.4/neshan-sdk/v1.0.8/index.css';
    document.head.appendChild(link);

    script.onload = () => {
      // Initialize the Neshan map after the SDK script is loaded
      const neshanMap = new L.Map('map', {
        key: 'web.c9ec48efbf6e4d999ba13a22cac3b0be', // Replace with your own API key
        maptype: 'neshan',
        poi: true,  
        traffic: true,
        center: [lat, long], // Initial center of the map
        zoom: 14,
      });



        var redIcon = new L.Icon({
            iconUrl: map,
            // shadowUrl: 'marker-shadow.png',
            iconSize: [41, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        // add custom marker
        var redMarker = L.marker([lat, long], { icon: redIcon, title: "توضیحات مد نظر شما" }).addTo(neshanMap);

        // create Pop up for marker
        // var popup = L.popup()
        //     .setContent('<p style="text-align:center;">سلام<br />با نگه داشتن موس می‌توانید من را جابه‌جا کنید</p>')

        // // add custom draggable marker
        // let greenMarker = L.marker([lat, long],
        //     { icon: greenIcon, draggable: true, title: "توضیحات مد نظر شما" , opacity:0.9})
        //     .bindPopup(popup)
        //     .addTo(neshanMap)
        //     .openPopup();
    };

    // Clean up the added script and link when the component is unmounted
    return () => {
      document.head.removeChild(script);
      document.head.removeChild(link);
    };
  }, []);

  return (
    <div
      id="map"
      style={{
        height: '500px',
        width: '500px',
        margin: 0,
      }}
    ></div>
  );
};

export default NeshanMap;
