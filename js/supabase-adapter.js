// js/supabase-adapter.js
import { supabaseManager } from './supabase-manager.js'; // adapte le chemin si besoin

/**
 * Convertit un album Supabase au format attendu par MonochromeMusic
 */
function normalizeAlbum(row) {
  return {
    id: row.id,
    title: row.title,
    artist: {
      id: row.artist_id || row.artist,
      name: row.artist,
    },
    cover: row.cover_url || null,
    coverUrl: row.cover_url || null,
    releaseDate: row.year ? `${row.year}-01-01` : null,
    numberOfTracks: row.total_tracks || null,
    genre: row.genre || null,
    type: row.type || 'ALBUM',
    explicit: row.explicit || false,
    _source: 'supabase', // flag pour identifier l'origine
  };
}

/**
 * Convertit un track Supabase au format attendu par MonochromeMusic
 */
function normalizeTrack(row) {
  // duration : Supabase stocke "3:32" → on convertit en secondes
  let durationSeconds = 0;
  if (typeof row.duration === 'string' && row.duration.includes(':')) {
    const [min, sec] = row.duration.split(':').map(Number);
    durationSeconds = (min * 60) + sec;
  } else if (typeof row.duration === 'number') {
    durationSeconds = row.duration;
  }

  return {
    id: row.id,
    title: row.title,
    artist: {
      id: row.artist || null,
      name: row.artist,
    },
    album: {
      id: row.album_id,
      title: row.album_title || null,
      cover: row.cover_url || null,
    },
    duration: durationSeconds,
    trackNumber: row.track_number || null,
    explicit: row.explicit || false,
    audioQuality: 'HIGH', // tes mp3
    streamUrl: row.mp3_url || null,
    _source: 'supabase',
  };
}

/**
 * Adaptateur principal — remplace les appels Tidal pour tes albums persos
 */
export class SupabaseAdapter {
  constructor() {
    this._albumCache = new Map();
  }

  async getAlbums() {
    const rows = await supabaseManager.getAlbums();
    return rows.map(normalizeAlbum);
  }

  async getAlbum(id) {
    if (this._albumCache.has(id)) return this._albumCache.get(id);

    const albumRow = await supabaseManager.getAlbumById(id);
    if (!albumRow) throw new Error(`Album not found in Supabase: ${id}`);

    const trackRows = await supabaseManager.getTracks(id);

    const album = normalizeAlbum(albumRow);
    const tracks = trackRows.map(normalizeTrack);

    // Met à jour le nombre de tracks maintenant qu'on les a
    album.numberOfTracks = tracks.length;

    const result = { album, tracks };
    this._albumCache.set(id, result);
    return result;
  }

  async getStreamUrl(trackId) {
    const trackRow = await supabaseManager.getTrackById(trackId);
    if (!trackRow?.mp3_url) throw new Error(`No stream URL for track: ${trackId}`);
    return trackRow.mp3_url;
  }

  /**
   * Vérifie si un ID appartient à un album Supabase
   */
  async isSupabaseAlbum(id) {
    try {
      const row = await supabaseManager.getAlbumById(id);
      return !!row;
    } catch {
      return false;
    }
  }
}

export const supabaseAdapter = new SupabaseAdapter();