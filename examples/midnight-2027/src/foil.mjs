// Draw the whole star in one transform. Skia's Node canvas applies the
// final transform to the whole path if we rotate between the arms.
export function glint(c, x, y, r, fill, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r, r);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-1, 0);
  c.quadraticCurveTo(-0.07, -0.05, 0, -1);
  c.quadraticCurveTo(0.07, -0.05, 1, 0);
  c.quadraticCurveTo(0.07, 0.05, 0, 1);
  c.quadraticCurveTo(-0.07, 0.05, -1, 0);
  c.fill();
  c.restore();
}
