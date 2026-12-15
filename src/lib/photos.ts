import credits from "@/data/photos.json";

// Freely licensed Wikimedia Commons photos, resized copies in public/photos. Credit is required (CC BY / BY-SA).
export interface Photo { src: string; file: string; page: string; license: string; licenseUrl: string; author: string }
const all = credits as Record<string, Omit<Photo, "src">>;
export const photo = (id: string): Photo | null => (all[id] ? { src: `/photos/${id}.jpg`, ...all[id] } : null);
export const allPhotos = () => Object.keys(all).map((id) => ({ id, ...photo(id)! }));
