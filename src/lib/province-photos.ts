import "server-only"; // ~0.5 MB of credits: never in a client bundle; pages and APIs pass on only the photos they show
import provincePhotos from "@/data/province-photos.json";
/** The other 80 provinces: Wikimedia Commons photo (free licence, author and licence for PhotoCredit), served from Wikimedia. */
export interface RemotePhoto { url: string; page: string; file: string; license: string; licenseUrl: string | null; author: string }
const remote = provincePhotos as Record<string, RemotePhoto>;
export const provincePhoto = (id: string): RemotePhoto | null => remote[id] ?? null;
