// Colours for tournaments that have no banner of their own: the card on the site and the picture in shared links.
const LOOK = {
  valorant: ["#5c0f1f", "#ff4655"], cs2: ["#4a2c05", "#f5a524"], bgmi: ["#4d3a06", "#ffcf3d"], freefire: ["#5a1c05", "#ff7a2f"],
  fc26: ["#06402c", "#34e39a"], fc25: ["#06402c", "#34e39a"], tekken8: ["#33106b", "#a879ff"], dota2: ["#4d0f0a", "#f0503c"], gta5: ["#0c3b52", "#48c6ff"],
};

/** [dark background, bright accent] */
export const gameLook = (slug) => LOOK[String(slug || "").toLowerCase()] || ["#4a0b3a", "#ff3d8b"];
