/**
 * Valida si una URL es una URL válida de YouTube
 * Soporta formatos:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - https://youtube.com/watch?v=VIDEO_ID
 */
export function validateYouTubeUrl(url: string): boolean {
  if (!url || typeof url !== 'string') {
    return false;
  }

  const youtubeRegex = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}(&.*)?$/;
  return youtubeRegex.test(url);
}

/**
 * Extrae el videoId de una URL de YouTube
 * Retorna null si no se puede extraer
 */
export function extractVideoId(url: string): string | null {
  if (!url || typeof url !== 'string') {
    return null;
  }

  // Patrón para youtube.com/watch?v=VIDEO_ID
  const watchPattern = /[?&]v=([^&]+)/;
  const watchMatch = url.match(watchPattern);
  if (watchMatch && watchMatch[1]) {
    return watchMatch[1];
  }

  // Patrón para youtu.be/VIDEO_ID
  const shortPattern = /youtu\.be\/([^?&]+)/;
  const shortMatch = url.match(shortPattern);
  if (shortMatch && shortMatch[1]) {
    return shortMatch[1];
  }

  return null;
}

/**
 * Información del video obtenida de YouTube
 */
export interface VideoInfo {
  title: string;
  duration: number; // en segundos
  thumbnailUrl: string;
}

/**
 * Obtiene información de un video de YouTube usando la API
 * En un entorno de producción, esto usaría la YouTube Data API v3
 * Para desarrollo/testing, retorna datos simulados o usa oEmbed API
 */
export async function fetchVideoInfo(videoId: string): Promise<VideoInfo | null> {
  try {
    // Usar oEmbed API de YouTube (no requiere API key)
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    
    const response = await fetch(oembedUrl);
    
    if (!response.ok) {
      console.error(`Failed to fetch video info: ${response.status}`);
      return null;
    }

    const data = await response.json() as { title?: string; thumbnail_url?: string };

    // oEmbed no proporciona duración, así que usamos un valor por defecto
    // En producción, se debería usar YouTube Data API v3 para obtener la duración real
    return {
      title: data.title || 'Video sin título',
      duration: 0, // oEmbed no proporciona duración
      thumbnailUrl: data.thumbnail_url || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
    };
  } catch (error) {
    console.error('Error fetching video info:', error);
    return null;
  }
}

/**
 * Obtiene información de un video usando YouTube Data API v3
 * Requiere una API key configurada en las variables de entorno
 */
export async function fetchVideoInfoWithAPI(videoId: string): Promise<VideoInfo | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  
  if (!apiKey) {
    console.warn('YOUTUBE_API_KEY not configured, using oEmbed fallback');
    return fetchVideoInfo(videoId);
  }

  try {
    const apiUrl = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&key=${apiKey}&part=snippet,contentDetails`;
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      console.error(`YouTube API error: ${response.status}`);
      return null;
    }

    const data = await response.json() as {
      items?: Array<{
        snippet: {
          title: string;
          thumbnails: {
            high?: { url: string };
            default?: { url: string };
          };
        };
        contentDetails: {
          duration: string;
        };
      }>;
    };

    if (!data.items || data.items.length === 0) {
      return null;
    }

    const video = data.items[0];
    
    // Parsear duración ISO 8601 (PT1H2M10S) a segundos
    const duration = parseDuration(video.contentDetails.duration);

    return {
      title: video.snippet.title,
      duration,
      thumbnailUrl: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.default?.url || ''
    };
  } catch (error) {
    console.error('Error fetching video info from YouTube API:', error);
    return null;
  }
}

/**
 * Parsea una duración ISO 8601 (formato de YouTube) a segundos
 * Ejemplo: PT1H2M10S = 1 hora, 2 minutos, 10 segundos = 3730 segundos
 */
function parseDuration(isoDuration: string): number {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  
  if (!match) {
    return 0;
  }

  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);

  return hours * 3600 + minutes * 60 + seconds;
}
