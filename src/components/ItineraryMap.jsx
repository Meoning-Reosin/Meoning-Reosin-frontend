import RouteMap from './RouteMap.jsx'
import useWalkRoute from '../lib/useWalkRoute.js'

export default function ItineraryMap({ items }) {
  const walk = useWalkRoute(items.map((item) => item.place.place_id))

  return (
    <div className="itinerary-map-section">
      <div className="sw-map-wrap">
        <RouteMap items={items} walk={walk} />
      </div>
    </div>
  )
}
