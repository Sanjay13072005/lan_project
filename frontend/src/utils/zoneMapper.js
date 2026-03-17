// utils/zoneMapper.js
// Maps normalized gaze (x,y) to registered product zones

const zones = new Map()

/**
 * Register a DOM element as a named gaze zone.
 * Call this in useEffect after mounting product cards.
 *
 * @param {string} id        - unique zone id (e.g. 'product-1')
 * @param {HTMLElement} el   - the DOM element
 */
export function registerZone(id, el) {
  if (!el) return
  const rect = el.getBoundingClientRect()
  zones.set(id, {
    x: rect.left / window.innerWidth,
    y: rect.top / window.innerHeight,
    w: rect.width / window.innerWidth,
    h: rect.height / window.innerHeight,
    el,
  })
}

export function unregisterZone(id) {
  zones.delete(id)
}

export function updateAllZones() {
  for (const [id, zone] of zones.entries()) {
    if (zone.el) {
      const rect = zone.el.getBoundingClientRect()
      zones.set(id, {
        ...zone,
        x: rect.left / window.innerWidth,
        y: rect.top / window.innerHeight,
        w: rect.width / window.innerWidth,
        h: rect.height / window.innerHeight,
      })
    }
  }
}

/**
 * Returns the zone id that contains the given gaze point.
 * Returns null if gaze is not on any registered zone.
 */
export function getZoneAtGaze(gazeX, gazeY) {
  for (const [id, zone] of zones.entries()) {
    if (
      gazeX >= zone.x &&
      gazeX <= zone.x + zone.w &&
      gazeY >= zone.y &&
      gazeY <= zone.y + zone.h
    ) {
      return id
    }
  }
  return null
}

/**
 * Returns normalized rect for a zone (for dwell calculation).
 */
export function getZoneRect(id) {
  return zones.get(id) || null
}

export function getAllZones() {
  return Array.from(zones.entries()).map(([id, z]) => ({ id, ...z }))
}
