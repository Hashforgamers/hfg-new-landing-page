const UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/;

/** A Cloudinary photo no wider than `width`, as WebP or AVIF where the browser can show it. Other URLs come back unchanged. */
export function photo(url, width) {
  return typeof url === "string" ? url.replace(UPLOAD, `$1f_auto,q_auto,c_limit,w_${width}/$2`) : url;
}

/** onError for an <img> using photo(): shows the original file if the smaller one can't be loaded. */
export const originalPhoto = (url) => (event) => {
  if (url && event.currentTarget.src !== url && photo(url, 1) !== url) event.currentTarget.src = url;
};
