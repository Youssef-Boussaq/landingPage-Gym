/**
 * Convert local static /images/*.png|jpg|jpeg paths to their optimized .webp sibling URLs
 * while preserving the original URL for fallback or non-local assets.
 */
export function toWebpUrl(src) {
    if (!src || typeof src !== 'string') {
        return null;
    }

    const match = src.match(/^((?:https?:\/\/[^/]+)?\/images\/.+)\.(png|jpe?g)(\?.*)?$/i);
    if (!match) {
        return null;
    }

    return `${match[1]}.webp${match[3] ?? ''}`;
}

export const PLACEHOLDER_IMAGE = '/images/placeholder.webp';
