import { createClient } from '@supabase/supabase-js';

// Configuration Supabase - À configurer avec tes clés
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || localStorage.getItem('supabase_url') || 'https://your-project.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || localStorage.getItem('supabase_key') || 'your-anon-key';

class SupabaseManager {
    constructor() {
        this.client = createClient(SUPABASE_URL, SUPABASE_KEY);
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return true;
        
        try {
            // Test connection
            const { data, error } = await this.client.from('albums').select('count()').limit(1);
            if (error) {
                console.error('Supabase connection error:', error);
                return false;
            }
            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('Failed to initialize Supabase:', error);
            return false;
        }
    }

    // Configuration Supabase
    setConfig(url, key) {
        localStorage.setItem('supabase_url', url);
        localStorage.setItem('supabase_key', key);
        this.client = createClient(url, key);
    }

    // Albums - with flexible column mapping
    async getAlbums() {
        const { data, error } = await this.client
            .from('albums')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        // Auto-detect and normalize album data
        if (data && data.length > 0) {
            const first = data[0];
            console.log('Album structure detected:', Object.keys(first));

            return data.map(album => ({
                id: album.id,
                title: album.title || album.name || album.album_name || '',
                artist: album.artist || album.artist_name || album.artists || '',
                release_year: album.release_year || album.year || null,
                description: album.description || album.bio || '',
                cover_url: album.cover_url || album.cover || album.image_url || album.image || null,
                created_at: album.created_at || new Date().toISOString(),
                // Keep original data too
                ...album
            }));
        }

        return data || [];
    }

    async getAlbumById(id) {
        const { data, error } = await this.client
            .from('albums')
            .select('*')
            .eq('id', id)
            .single();
        
        if (error) throw error;
        return data;
    }

    async createAlbum(album) {
        const { data, error } = await this.client
            .from('albums')
            .insert([album])
            .select();
        
        if (error) throw error;
        return data[0];
    }

    async updateAlbum(id, updates) {
        const { data, error } = await this.client
            .from('albums')
            .update(updates)
            .eq('id', id)
            .select();
        
        if (error) throw error;
        return data[0];
    }

    async deleteAlbum(id) {
        const { error } = await this.client
            .from('albums')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
    }

    // Tracks
    async getTracks(albumId = null) {
        let query = this.client.from('tracks').select('*');
        
        if (albumId) {
            query = query.eq('album_id', albumId);
        }
        
        const { data, error } = await query.order('track_number', { ascending: true });
        
        if (error) throw error;
        return data || [];
    }

    async getTrackById(id) {
        const { data, error } = await this.client
            .from('tracks')
            .select('*')
            .eq('id', id)
            .single();
        
        if (error) throw error;
        return data;
    }

    async createTrack(track) {
        const { data, error } = await this.client
            .from('tracks')
            .insert([track])
            .select();
        
        if (error) throw error;
        return data[0];
    }

    async updateTrack(id, updates) {
        const { data, error } = await this.client
            .from('tracks')
            .update(updates)
            .eq('id', id)
            .select();
        
        if (error) throw error;
        return data[0];
    }

    async deleteTrack(id) {
        const { error } = await this.client
            .from('tracks')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
    }

    // Artists
    async getArtists() {
        const { data, error } = await this.client
            .from('artists')
            .select('*')
            .order('name', { ascending: true });
        
        if (error) throw error;
        return data || [];
    }

    async createArtist(artist) {
        const { data, error } = await this.client
            .from('artists')
            .insert([artist])
            .select();
        
        if (error) throw error;
        return data[0];
    }

    // File uploads
    async uploadTrackFile(file, albumId) {
        const fileName = `${Date.now()}_${file.name}`;
        const filePath = `albums/${albumId}/${fileName}`;

        const { data, error } = await this.client.storage
            .from('tracks')
            .upload(filePath, file);

        if (error) throw error;

        // Get public URL
        const { data: publicUrl } = this.client.storage
            .from('tracks')
            .getPublicUrl(filePath);

        return publicUrl.publicUrl;
    }

    async uploadCoverImage(file, albumId) {
        const fileName = `${Date.now()}_${file.name}`;
        const filePath = `covers/${albumId}/${fileName}`;

        const { data, error } = await this.client.storage
            .from('covers')
            .upload(filePath, file);

        if (error) throw error;

        const { data: publicUrl } = this.client.storage
            .from('covers')
            .getPublicUrl(filePath);

        return publicUrl.publicUrl;
    }

    // Favorites (sync with local DB)
    async syncFavorites(userId, favorites) {
        const { error } = await this.client
            .from('user_favorites')
            .upsert({
                user_id: userId,
                favorites: favorites,
                updated_at: new Date().toISOString()
            });

        if (error) throw error;
    }

    async getFavorites(userId) {
        const { data, error } = await this.client
            .from('user_favorites')
            .select('favorites')
            .eq('user_id', userId)
            .single();

        if (error && error.code !== 'PGRST116') throw error; // 404 is expected if no favorites yet
        return data?.favorites || {};
    }
}

export const supabaseManager = new SupabaseManager();
