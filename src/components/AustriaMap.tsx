import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Box, Typography, Paper, IconButton, CircularProgress, Alert } from '@mui/material'
import ZoomInIcon from '@mui/icons-material/ZoomIn'
import ZoomOutIcon from '@mui/icons-material/ZoomOut'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import 'ol/ol.css'
import Map from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import OSM from 'ol/source/OSM'
import { fromLonLat } from 'ol/proj'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import Polygon from 'ol/geom/Polygon'
import MultiPolygon from 'ol/geom/MultiPolygon'
import { Style, Circle, Fill, Stroke, Text } from 'ol/style'
import { API_BASE_URL } from '../constants'
import { selectToken } from '../store/authSlice'

export default function AustriaMap() {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const [selectedBundesland, setSelectedBundesland] = useState(null)
  const [bundeslaender, setBundeslaender] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const token = useSelector(selectToken)

  // Fetch real boundary data from backend
  useEffect(() => {
    const fetchBundeslaender = async () => {
      try {
        setLoading(true)
        setError(null)
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const response = await fetch(`${API_BASE_URL}/api/bundeslaender`, { headers })
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        const data = await response.json()
        console.log('Fetched Bundesländer:', data.length)
        setBundeslaender(data)
      } catch (err) {
        console.error('Failed to fetch Bundesländer:', err)
        setError('Bundesländer-Daten konnten nicht geladen werden. Bitte Datenbank überprüfen.')
      } finally {
        setLoading(false)
      }
    }

    fetchBundeslaender()
  }, [])

  // Initialize map when bundeslaender data is loaded
  useEffect(() => {
    if (!mapRef.current || bundeslaender.length === 0) return

    // Parse GeoJSON boundary and convert to OpenLayers format
    const parseBoundary = (bundesland, boundary) => {
      try {
        if (boundary.type === 'Polygon') {
          // Polygon: coordinates = [outerRing, hole1, hole2, ...]
          const rings = boundary.coordinates.map(ring => 
            ring.map(coord => fromLonLat(coord))
          )
          console.log(`${bundesland.name}: Polygon with ${rings.length} rings, outer ring has ${rings[0].length} points`)
          return new Polygon(rings)
        } else if (boundary.type === 'MultiPolygon') {
          // MultiPolygon: coordinates = [ [[ring]], [[ring]], ... ]
          // Each polygon is an array of rings
          const polygons = boundary.coordinates.map(polygon =>
            polygon.map(ring => ring.map(coord => fromLonLat(coord)))
          )
          const totalPoints = polygons.reduce((sum, p) => sum + p[0].length, 0)
          console.log(`${bundesland.name}: MultiPolygon with ${polygons.length} parts, total ${totalPoints} points`)
          return new MultiPolygon(polygons)
        }
        console.warn(`${bundesland.name}: Unknown boundary type:`, boundary.type)
        return null
      } catch (err) {
        console.error(`${bundesland.name}: Failed to parse boundary:`, err, boundary)
        return null
      }
    }

    // Create boundary polygons for each Bundesland
    const boundaryFeatures = bundeslaender
      .filter(bl => bl.boundary) // Only process if boundary exists
      .map(bundesland => {
        const geometry = parseBoundary(bundesland, bundesland.boundary)
        if (!geometry) return null
        
        const feature = new Feature({
          geometry: geometry,
          bundesland: bundesland
        })
        feature.setStyle(new Style({
          fill: new Fill({
            color: bundesland.color + '30' // 30 = ~20% opacity in hex
          }),
          stroke: new Stroke({
            color: bundesland.color,
            width: 4
          })
        }))
        return feature
      })
      .filter(f => f !== null) // Remove null features

    const boundarySource = new VectorSource({ features: boundaryFeatures })
    const boundaryLayer = new VectorLayer({ 
      source: boundarySource,
      zIndex: 1
    })

    // Create marker style function
    const createMarkerStyle = (bundesland, isSelected) => {
      return new Style({
        image: new Circle({
          radius: isSelected ? 10 : 8,
          fill: new Fill({ color: bundesland.color }),
          stroke: new Stroke({
            color: isSelected ? '#ffffff' : '#1e293b',
            width: isSelected ? 3 : 2
          })
        }),
        text: new Text({
          text: bundesland.capital,
          offsetY: isSelected ? -20 : -18,
          font: isSelected ? 'bold 13px sans-serif' : '12px sans-serif',
          fill: new Fill({ color: '#ffffff' }),
          stroke: new Stroke({ color: '#000000', width: 3 }),
          backgroundFill: new Fill({ color: 'rgba(0, 0, 0, 0.7)' }),
          padding: [3, 6, 2, 6]
        })
      })
    }

    // Create features for each capital
    const features = bundeslaender
      .filter(bl => bl.coordinates && bl.coordinates.length === 2)
      .map(bundesland => {
        const feature = new Feature({
          geometry: new Point(fromLonLat(bundesland.coordinates)),
          bundesland: bundesland
        })
        feature.setStyle(createMarkerStyle(bundesland, false))
        return feature
      })

    // Create vector source and layer for markers
    const vectorSource = new VectorSource({ features })
    const vectorLayer = new VectorLayer({ 
      source: vectorSource,
      zIndex: 2
    })

    // Create map
    const map = new Map({
      target: mapRef.current,
      layers: [
        new TileLayer({
          source: new OSM()
        }),
        boundaryLayer,
        vectorLayer
      ],
      view: new View({
        center: fromLonLat([13.5, 47.5]), // Center of Austria
        zoom: 7,
        minZoom: 6,
        maxZoom: 18
      })
    })

    mapInstanceRef.current = map

    // Add click handler for markers AND boundaries
    map.on('click', (evt) => {
      const feature = map.forEachFeatureAtPixel(evt.pixel, (feature) => feature, {
        layerFilter: (layer) => layer === vectorLayer || layer === boundaryLayer
      })
      if (feature) {
        const bundesland = feature.get('bundesland')
        setSelectedBundesland(prev => 
          prev?.id === bundesland.id ? null : bundesland
        )
        
        // Update all feature styles
        features.forEach(f => {
          const bl = f.get('bundesland')
          f.setStyle(createMarkerStyle(bl, bl.id === bundesland.id))
        })
        
        // Update boundary styles
        boundaryFeatures.forEach(bf => {
          const bl = bf.get('bundesland')
          const isSelected = bl.id === bundesland.id
          bf.setStyle(new Style({
            fill: new Fill({
              color: bl.color + (isSelected ? '60' : '30') // More opaque when selected
            }),
            stroke: new Stroke({
              color: bl.color,
              width: isSelected ? 8 : 4
            })
          }))
        })
      } else {
        setSelectedBundesland(null)
        features.forEach(f => {
          const bl = f.get('bundesland')
          f.setStyle(createMarkerStyle(bl, false))
        })
        boundaryFeatures.forEach(bf => {
          const bl = bf.get('bundesland')
          bf.setStyle(new Style({
            fill: new Fill({
              color: bl.color + '30'
            }),
            stroke: new Stroke({
              color: bl.color,
              width: 4
            })
          }))
        })
      }
    })

    // Add pointer cursor on hover (markers AND boundaries)
    map.on('pointermove', (evt) => {
      const pixel = map.getEventPixel(evt.originalEvent)
      const hit = map.hasFeatureAtPixel(pixel, {
        layerFilter: (layer) => layer === vectorLayer || layer === boundaryLayer
      })
      map.getTargetElement().style.cursor = hit ? 'pointer' : ''
    })

    return () => map.setTarget(null)
  }, [bundeslaender]) // Re-initialize map when bundeslaender data loads

  const handleBundeslandClick = (bundesland) => {
    if (!mapInstanceRef.current) return

    setSelectedBundesland(prev => 
      prev?.id === bundesland.id ? null : bundesland
    )

    // Fly to location
    const view = mapInstanceRef.current.getView()
    view.animate({
      center: fromLonLat(bundesland.coordinates),
      zoom: 10,
      duration: 1000
    })

    // Get both layers
    const layers = mapInstanceRef.current.getLayers().getArray()
    const boundaryLayer = layers[1]
    const markerLayer = layers[2]
    
    // Update marker styles
    const markerFeatures = markerLayer.getSource().getFeatures()
    markerFeatures.forEach(f => {
      const bl = f.get('bundesland')
      const isSelected = bl.id === bundesland.id
      f.setStyle(new Style({
        image: new Circle({
          radius: isSelected ? 10 : 8,
          fill: new Fill({ color: bl.color }),
          stroke: new Stroke({
            color: isSelected ? '#ffffff' : '#1e293b',
            width: isSelected ? 3 : 2
          })
        }),
        text: new Text({
          text: bl.capital,
          offsetY: isSelected ? -20 : -18,
          font: isSelected ? 'bold 13px sans-serif' : '12px sans-serif',
          fill: new Fill({ color: '#ffffff' }),
          stroke: new Stroke({ color: '#000000', width: 3 }),
          backgroundFill: new Fill({ color: 'rgba(0, 0, 0, 0.7)' }),
          padding: [3, 6, 2, 6]
        })
      }))
    })
    
    // Update boundary styles
    const boundaryFeatures = boundaryLayer.getSource().getFeatures()
    boundaryFeatures.forEach(bf => {
      const bl = bf.get('bundesland')
      const isSelected = bl.id === bundesland.id
      bf.setStyle(new Style({
        fill: new Fill({
          color: bl.color + (isSelected ? '60' : '30')
        }),
        stroke: new Stroke({
          color: bl.color,
          width: isSelected ? 8 : 4
        })
      }))
    })
  }

  const handleZoomIn = () => {
    if (!mapInstanceRef.current) return
    const view = mapInstanceRef.current.getView()
    view.animate({ zoom: view.getZoom() + 1, duration: 300 })
  }

  const handleZoomOut = () => {
    if (!mapInstanceRef.current) return
    const view = mapInstanceRef.current.getView()
    view.animate({ zoom: view.getZoom() - 1, duration: 300 })
  }

  const handleResetView = () => {
    if (!mapInstanceRef.current) return
    const view = mapInstanceRef.current.getView()
    view.animate({
      center: fromLonLat([13.5, 47.5]),
      zoom: 7,
      duration: 1000
    })
    setSelectedBundesland(null)
    
    // Get both layers
    const layers = mapInstanceRef.current.getLayers().getArray()
    const boundaryLayer = layers[1]
    const markerLayer = layers[2]
    
    // Reset all marker styles
    const markerFeatures = markerLayer.getSource().getFeatures()
    markerFeatures.forEach(f => {
      const bl = f.get('bundesland')
      f.setStyle(new Style({
        image: new Circle({
          radius: 8,
          fill: new Fill({ color: bl.color }),
          stroke: new Stroke({ color: '#1e293b', width: 2 })
        }),
        text: new Text({
          text: bl.capital,
          offsetY: -18,
          font: '12px sans-serif',
          fill: new Fill({ color: '#ffffff' }),
          stroke: new Stroke({ color: '#000000', width: 3 }),
          backgroundFill: new Fill({ color: 'rgba(0, 0, 0, 0.7)' }),
          padding: [3, 6, 2, 6]
        })
      }))
    })
    
    // Reset all boundary styles
    const boundaryFeatures = boundaryLayer.getSource().getFeatures()
    boundaryFeatures.forEach(bf => {
      const bl = bf.get('bundesland')
      bf.setStyle(new Style({
        fill: new Fill({
          color: bl.color + '30'
        }),
        stroke: new Stroke({
          color: bl.color,
          width: 4
        })
      }))
    })
  }

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        overflow: 'hidden'
      }}
    >
      {/* Loading/Error States */}
      {loading && (
        <Box sx={{ 
          flex: 1, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          gap: 2
        }}>
          <CircularProgress />
          <Typography>Lade Bundesländer-Daten...</Typography>
        </Box>
      )}

      {error && (
        <Box sx={{ flex: 1, p: 3 }}>
          <Alert severity="warning">
            {error}
            <br />
            <br />
            <Typography variant="body2">
              Bitte führen Sie folgende Schritte aus:
              <br />
              1. <code>psql -U admin -d aidb -f backend-spring/bundeslaender_schema.sql</code>
              <br />
              2. <code>python backend-spring/fetch_bundeslaender.py</code>
              <br />
              3. Backend neu starten
            </Typography>
          </Alert>
        </Box>
      )}

      {/* Map and Info Container */}
      {!loading && !error && bundeslaender.length > 0 && (
        <Box sx={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: { xs: 'column', md: 'row' },
          overflow: 'hidden' 
        }}>
          {/* Map Container */}
          <Box sx={{ 
            flex: 1, 
            position: 'relative', 
            p: { xs: 1, sm: 1.5, md: 2 },
            minHeight: { xs: '50vh', md: 'auto' }
          }}>
          <Box
            ref={mapRef}
            sx={{
              width: '100%',
              height: '100%',
              border: { xs: 2, md: 3 },
              borderColor: 'primary.main',
              borderRadius: { xs: 1, md: 2 },
              boxShadow: 3,
              '& .ol-control': {
                display: 'none'
              }
            }}
          />
          
          {/* Custom Zoom Controls */}
          <Box
            sx={{
              position: 'absolute',
              top: { xs: 12, sm: 16, md: 24 },
              right: { xs: 12, sm: 16, md: 24 },
              display: 'flex',
              flexDirection: 'column',
              gap: { xs: 0.5, md: 1 },
              bgcolor: 'background.paper',
              borderRadius: 1,
              boxShadow: 3,
              overflow: 'hidden',
              zIndex: 1000
            }}
          >
            <IconButton
              size="small"
              onClick={handleZoomIn}
              sx={{
                borderRadius: 0,
                p: { xs: 1.5, md: 1 },
                '&:hover': { bgcolor: 'action.hover' }
              }}
            >
              <ZoomInIcon fontSize="small" />
            </IconButton>
            <Box sx={{ borderTop: 1, borderColor: 'divider' }} />
            <IconButton
              size="small"
              onClick={handleZoomOut}
              sx={{
                borderRadius: 0,
                p: { xs: 1.5, md: 1 },
                '&:hover': { bgcolor: 'action.hover' }
              }}
            >
              <ZoomOutIcon fontSize="small" />
            </IconButton>
            <Box sx={{ borderTop: 1, borderColor: 'divider' }} />
            <IconButton
              size="small"
              onClick={handleResetView}
              sx={{
                borderRadius: 0,
                p: { xs: 1.5, md: 1 },
                '&:hover': { bgcolor: 'action.hover' }
              }}
            >
              <MyLocationIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* Attribution */}
          <Box
            sx={{
              position: 'absolute',
              bottom: { xs: 8, md: 16 },
              left: { xs: 8, md: 16 },
              bgcolor: 'rgba(255, 255, 255, 0.8)',
              px: 1,
              py: 0.5,
              borderRadius: 0.5,
              fontSize: { xs: 9, sm: 10, md: 11 },
              zIndex: 1000
            }}
          >
            © OpenStreetMap contributors
          </Box>
        </Box>

        {/* Info Sidebar */}
        <Box
          sx={{
            width: { xs: '100%', md: 240 },
            maxHeight: { xs: '40vh', md: 'none' },
            display: 'flex',
            flexDirection: 'column',
            gap: { xs: 1, md: 2 },
            p: { xs: 1, sm: 1.5, md: 2 },
            borderLeft: { xs: 0, md: 1 },
            borderTop: { xs: 1, md: 0 },
            borderColor: 'divider',
            bgcolor: 'background.paper',
            overflowY: 'auto'
          }}
        >
          {/* Bundesländer Liste */}
          <Paper sx={{ p: { xs: 1.5, md: 2 }, bgcolor: 'background.default' }}>
            <Typography variant="subtitle2" sx={{ mb: { xs: 1, md: 2 }, fontWeight: 600, fontSize: { xs: '0.875rem', md: '0.875rem' } }}>
              Bundesländer
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 0.5, md: 1 } }}>
              {bundeslaender.map((bundesland) => (
                <Box
                  key={bundesland.id}
                  onClick={() => handleBundeslandClick(bundesland)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: { xs: 1, md: 1.5 },
                    p: { xs: 1, md: 1.5 },
                    borderRadius: 1,
                    cursor: 'pointer',
                    bgcolor: selectedBundesland?.id === bundesland.id 
                      ? 'action.selected' 
                      : 'transparent',
                    '&:hover': {
                      bgcolor: 'action.hover'
                    },
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Box
                    sx={{
                      width: { xs: 12, md: 16 },
                      height: { xs: 12, md: 16 },
                      borderRadius: '50%',
                      bgcolor: bundesland.color,
                      flexShrink: 0,
                      boxShadow: selectedBundesland?.id === bundesland.id 
                        ? `0 0 0 2px ${bundesland.color}40`
                        : 'none'
                    }}
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: { xs: '0.8rem', md: '0.875rem' },
                      fontWeight: selectedBundesland?.id === bundesland.id ? 600 : 400,
                      color: selectedBundesland?.id === bundesland.id 
                        ? bundesland.color 
                        : 'text.primary'
                    }}
                  >
                    {bundesland.name}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Box>
        </Box>
      )}
    </Box>
  )
}
