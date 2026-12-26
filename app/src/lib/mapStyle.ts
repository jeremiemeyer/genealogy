import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl"
import type { Language } from "../i18n"

export const CITY_LAYER = "cities"
export const cityName = (language: Language): ExpressionSpecification => [
  "coalesce",
  ["get", `name:${language}`],
  ["get", "name:latin"],
  ["get", "name"],
]

/**
 * OpenFreeMap tiles (OpenStreetMap data): free, no key, no account.
 * Styled in the colors of the interface: paper, greyed water, thin borders, few cities.
 * The mandatory attribution comes with the source and stays visible.
 */
export const mapStyle = (places: string[], language: Language): StyleSpecification =>
  ({
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      ofm: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      reserve: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#f7f6f1" } },
      {
        id: "wood",
        type: "fill",
        source: "ofm",
        "source-layer": "landcover",
        filter: ["==", ["get", "class"], "wood"],
        paint: { "fill-color": "#e9ecdf", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.25, 10, 0.5] },
      },
      {
        id: "residential",
        type: "fill",
        source: "ofm",
        "source-layer": "landuse",
        minzoom: 7,
        filter: ["==", ["get", "class"], "residential"],
        paint: { "fill-color": "#efede5", "fill-opacity": 0.7 },
      },
      { id: "water", type: "fill", source: "ofm", "source-layer": "water", paint: { "fill-color": "#dbe6e5" } },
      {
        id: "rivers",
        type: "line",
        source: "ofm",
        "source-layer": "waterway",
        paint: { "line-color": "#d3e0e0", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.6, 12, 2] },
      },
      {
        id: "roads",
        type: "line",
        source: "ofm",
        "source-layer": "transportation",
        minzoom: 7,
        filter: ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false],
        paint: { "line-color": "#e8e5d9", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.6, 13, 4] },
      },
      {
        id: "streets",
        type: "line",
        source: "ofm",
        "source-layer": "transportation",
        minzoom: 11,
        filter: ["match", ["get", "class"], ["secondary", "tertiary", "minor"], true, false],
        paint: { "line-color": "#ebe8dd", "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.5, 14, 2.5] },
      },
      {
        id: "regions",
        type: "line",
        source: "ofm",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": "#dfdccf", "line-dasharray": [3, 3], "line-width": 0.8 },
      },
      {
        id: "countries",
        type: "line",
        source: "ofm",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": "#c4c1b1", "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8, 10, 1.5] },
      },
      {
        id: CITY_LAYER,
        type: "symbol",
        source: "ofm",
        "source-layer": "place",
        // Our places already have their label: the map doesn't repeat them.
        filter: [
          "all",
          ["match", ["get", "class"], ["city", "town"], true, false],
          ["!", ["in", ["get", "name"], ["literal", places]]],
          ["<=", ["get", "rank"], ["step", ["zoom"], 5, 6, 8, 8, 12, 10, 20]],
        ],
        layout: {
          "text-field": cityName(language),
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-padding": 14,
        },
        paint: { "text-color": "#a3a499", "text-halo-color": "#f7f6f1", "text-halo-width": 1.4 },
      },
      {
        // Invisible and placed first: keeps room for our labels.
        id: "reserve",
        type: "symbol",
        source: "reserve",
        layout: {
          "text-field": ["get", "text"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 14,
          "text-line-height": 1.6,
          "text-max-width": 99,
          "text-anchor": ["get", "anchor"],
          "text-radial-offset": 1.3,
          "text-allow-overlap": true,
        },
        paint: { "text-opacity": 0 },
      },
    ],
  }) as StyleSpecification
