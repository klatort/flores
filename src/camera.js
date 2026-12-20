// Spherical orbit camera math. Pure, no DOM.

export const ELEVATION_LIMIT = 1.2;

export function createCamera(target, radius) {
  return { azimuth: 0.9, elevation: 0.5, radius, target: [target[0], target[1], target[2]] };
}

export function eyeOf(cam) {
  const ce = Math.cos(cam.elevation);
  return [
    cam.target[0] + cam.radius * ce * Math.sin(cam.azimuth),
    cam.target[1] + cam.radius * Math.sin(cam.elevation),
    cam.target[2] + cam.radius * ce * Math.cos(cam.azimuth),
  ];
}

export function clampElevation(e) {
  return Math.max(-ELEVATION_LIMIT, Math.min(ELEVATION_LIMIT, e));
}

export function orbit(cam, dAz, dEl) {
  cam.azimuth += dAz;
  cam.elevation = clampElevation(cam.elevation + dEl);
}

export function zoom(cam, factor, minR, maxR) {
  cam.radius = Math.max(minR, Math.min(maxR, cam.radius * factor));
}

export function toRenderCamera(cam, fov = 0.9) {
  return { eye: eyeOf(cam), target: cam.target, fov };
}
