import { supabaseManager } from './accounts/supabase.js';

class NewUIManager {
    constructor() {
        this.currentPage = 'albums';
        this.albums = [];
        this.tracks = [];
    }

    async initialize() {
        try {
            const isInitialized = await supabaseManager.initialize();
            if (!isInitialized) {
                console.warn('Supabase not initialized, using local data');
            }
            
            // Load initial data
            await this.loadAlbums();
            
            // Setup event listeners
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Failed to initialize NewUIManager:', error);
        }
    }

    setupEventListeners() {
        // Navigation links
        document.querySelectorAll('.new-sidebar-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.navigateTo(page);
            });
        });

        // Search
        const searchInput = document.querySelector('.new-grid-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterCards(e.target.value);
            });
        }
    }

    async navigateTo(page) {
        this.currentPage = page;
        
        // Update active link
        document.querySelectorAll('.new-sidebar-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === page) {
                link.classList.add('active');
            }
        });

        // Update title
        const titles = {
            albums: 'Albums',
            tracks: 'Tracks',
            artists: 'Artists',
            favorites: 'Favorites',
            playlists: 'Playlists',
            admin: 'Admin Panel'
        };
        
        const header = document.querySelector('.new-grid-header');
        if (header) {
            header.querySelector('.new-grid-title').textContent = titles[page] || 'Library';
        }

        // Load page content
        if (page === 'albums') {
            await this.loadAlbums();
        } else if (page === 'tracks') {
            await this.loadTracks();
        } else if (page === 'admin') {
            this.loadAdminPanel();
        }
    }

    async loadAlbums() {
        try {
            const content = document.querySelector('.new-grid-content');
            if (!content) return;

            content.innerHTML = '<div class="loading-grid">' +
                Array(8).fill('<div class="loading-card"></div>').join('') +
                '</div>';

            this.albums = await supabaseManager.getAlbums();

            // DEBUG: Log what we got
            console.log('Albums loaded:', this.albums);

            if (this.albums.length === 0) {
                this.renderEmptyState('No albums found. Check console for errors.');
                return;
            }

            this.renderAlbumGrid();
        } catch (error) {
            console.error('Failed to load albums:', error);
            this.renderError('Failed to load albums: ' + error.message);
        }
    }

    async loadTracks() {
        try {
            const content = document.querySelector('.new-grid-content');
            if (!content) return;

            content.innerHTML = '<div class="loading-grid">' + 
                Array(8).fill('<div class="loading-card"></div>').join('') + 
                '</div>';

            this.tracks = await supabaseManager.getTracks();
            
            if (this.tracks.length === 0) {
                this.renderEmptyState('No tracks found');
                return;
            }

            this.renderTrackGrid();
        } catch (error) {
            console.error('Failed to load tracks:', error);
            this.renderError('Failed to load tracks');
        }
    }

    renderAlbumGrid() {
        const content = document.querySelector('.new-grid-content');
        if (!content) return;

        const html = `
            <div class="new-grid-container">
                ${this.albums.map(album => `
                    <div class="grid-card" data-album-id="${album.id}">
                        <img src="${album.cover_url || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect fill=%22%23333%22 width=%22200%22 height=%22200%22/%3E%3C/svg%3E'}" alt="${album.title}" class="grid-card-image">
                        <div class="grid-card-content">
                            <h3 class="grid-card-title">${album.title}</h3>
                            <p class="grid-card-subtitle">${album.artist || 'Unknown Artist'}</p>
                            <div class="grid-card-actions">
                                <button class="grid-card-action-btn play-btn" data-album-id="${album.id}">▶ Play</button>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        content.innerHTML = html;

        // Add event listeners
        content.querySelectorAll('.grid-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.grid-card-action-btn')) {
                    this.openAlbumDetail(card.dataset.albumId);
                }
            });
        });

        content.querySelectorAll('.play-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.playAlbum(btn.dataset.albumId);
            });
        });
    }

    renderTrackGrid() {
        const content = document.querySelector('.new-grid-content');
        if (!content) return;

        const html = `
            <div class="new-grid-container">
                ${this.tracks.map(track => `
                    <div class="grid-card" data-track-id="${track.id}">
                        <div style="width:100%; aspect-ratio:1; background: linear-gradient(135deg, var(--accent), var(--primary)); display: flex; align-items: center; justify-content: center; color: white; font-size: 2rem;">
                            ♪
                        </div>
                        <div class="grid-card-content">
                            <h3 class="grid-card-title">${track.title}</h3>
                            <p class="grid-card-subtitle">${track.artist || 'Unknown'}</p>
                            <div class="grid-card-actions">
                                <button class="grid-card-action-btn play-btn" data-track-id="${track.id}">▶ Play</button>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        content.innerHTML = html;

        content.querySelectorAll('.play-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.playTrack(btn.dataset.trackId);
            });
        });
    }

    renderSupabaseConfig(content) {
        const html = `
            <div style="max-width: 600px; margin: 2rem auto;">
                <div class="admin-form">
                    <h2 class="admin-form-title">⚙️ Configure Supabase</h2>
                    <p style="color: var(--muted-foreground); margin-bottom: 1.5rem;">
                        Before uploading albums, you need to configure your Supabase project credentials.
                        <a href="https://supabase.com" target="_blank" style="color: var(--accent); text-decoration: none;">Create a free account here</a>
                    </p>

                    <form id="supabase-config-form">
                        <div class="form-group">
                            <label class="form-label">Supabase Project URL</label>
                            <input type="url" id="supabase-url" class="form-input" placeholder="https://your-project.supabase.co" required>
                            <small style="color: var(--muted-foreground); margin-top: 0.5rem; display: block;">
                                Find this in Settings → API → Project URL
                            </small>
                        </div>

                        <div class="form-group">
                            <label class="form-label">Supabase Anonymous Key (Anon Key)</label>
                            <input type="password" id="supabase-key" class="form-input" placeholder="eyJ..." required>
                            <small style="color: var(--muted-foreground); margin-top: 0.5rem; display: block;">
                                Find this in Settings → API → Anonymous Key (public)
                            </small>
                        </div>

                        <div style="background: var(--secondary); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem; margin-bottom: 1.5rem;">
                            <h4 style="color: var(--foreground); margin: 0 0 0.5rem 0;">📋 Setup Instructions:</h4>
                            <ol style="color: var(--muted-foreground); font-size: 0.9rem; padding-left: 1.5rem; margin: 0;">
                                <li>Go to <strong>Settings → API</strong> in your Supabase dashboard</li>
                                <li>Copy your <strong>Project URL</strong> and <strong>Anon Key</strong></li>
                                <li>Paste them here and click Save</li>
                                <li>Then create these SQL tables in your Supabase SQL Editor:
                                    <pre style="background: var(--card); padding: 1rem; border-radius: var(--radius); overflow-x: auto; margin-top: 0.5rem; font-size: 0.8rem;"><code>CREATE TABLE IF NOT EXISTS albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  artist TEXT,
  release_year INTEGER,
  description TEXT,
  cover_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID REFERENCES albums(id),
  title TEXT NOT NULL,
  artist TEXT,
  track_number INTEGER,
  audio_url TEXT,
  duration INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS artists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);</code></pre>
                                </li>
                                <li>Create Storage buckets named <strong>tracks</strong> and <strong>covers</strong></li>
                            </ol>
                        </div>

                        <button type="submit" class="form-button">Save Configuration</button>
                    </form>
                </div>
            </div>
        `;

        content.innerHTML = html;

        const form = document.getElementById('supabase-config-form');
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const url = document.getElementById('supabase-url').value;
            const key = document.getElementById('supabase-key').value;

            // Save to localStorage and Supabase manager
            localStorage.setItem('supabase_url', url);
            localStorage.setItem('supabase_key', key);

            supabaseManager.setConfig(url, key);

            // Show success message
            alert('✅ Supabase configuration saved! You can now upload albums.');

            // Reload admin panel
            this.loadAdminPanel();
        });
    }

    loadAdminPanel() {
        const content = document.querySelector('.new-grid-content');
        if (!content) return;

        // Check if we need to configure Supabase first
        const supabaseUrl = localStorage.getItem('supabase_url');
        const supabaseKey = localStorage.getItem('supabase_key');

        if (!supabaseUrl || !supabaseKey) {
            this.renderSupabaseConfig(content);
            return;
        }

        const html = `
            <div class="admin-container">
                <form class="admin-form" id="admin-form">
                    <h2 class="admin-form-title">Add Album</h2>
                    
                    <div class="form-group">
                        <label class="form-label">Album Title</label>
                        <input type="text" name="title" class="form-input" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Artist</label>
                        <input type="text" name="artist" class="form-input" required>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Release Year</label>
                        <input type="number" name="release_year" class="form-input" min="1900" max="2099">
                    </div>

                    <div class="form-group">
                        <label class="form-label">Cover Image</label>
                        <div class="file-upload" id="cover-upload">
                            <input type="file" name="cover" accept="image/*" class="cover-input">
                            <div class="file-upload-text">Click or drag to upload cover image</div>
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Description</label>
                        <textarea name="description" class="form-textarea" placeholder="Album description..."></textarea>
                    </div>

                    <h3 style="margin-top: 2rem; margin-bottom: 1rem; color: var(--foreground);">Add Tracks</h3>

                    <div id="tracks-container">
                        <div class="form-group track-form">
                            <div style="display: grid; gap: 1rem;">
                                <input type="text" class="form-input track-title" placeholder="Track Title" required>
                                <input type="text" class="form-input track-artist" placeholder="Track Artist">
                                <input type="number" class="form-input track-number" placeholder="Track Number" min="1">
                                <div class="file-upload track-upload">
                                    <input type="file" accept="audio/*" class="track-file">
                                    <div class="file-upload-text">Click or drag to upload track</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button type="button" class="form-button" id="add-track-btn" style="margin-top: 1rem; background: var(--secondary); color: var(--foreground);">+ Add Another Track</button>

                    <button type="submit" class="form-button" style="margin-top: 2rem;">Upload Album</button>
                </form>

                <div class="admin-preview">
                    <h3 class="preview-title">Albums</h3>
                    <div class="preview-list" id="albums-list"></div>
                </div>
            </div>
        `;

        content.innerHTML = html;
        this.setupAdminListeners();
        this.loadAdminPreview();
    }

    setupAdminListeners() {
        const form = document.getElementById('admin-form');
        const coverUpload = document.getElementById('cover-upload');
        const addTrackBtn = document.getElementById('add-track-btn');

        // Cover image upload
        coverUpload.addEventListener('click', () => {
            coverUpload.querySelector('input[type="file"]').click();
        });

        coverUpload.addEventListener('dragover', (e) => {
            e.preventDefault();
            coverUpload.style.borderColor = 'var(--accent)';
        });

        coverUpload.addEventListener('dragleave', () => {
            coverUpload.style.borderColor = 'var(--border)';
        });

        // Add track button
        addTrackBtn.addEventListener('click', () => {
            this.addTrackForm();
        });

        // Form submission
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitAlbum();
        });
    }

    addTrackForm() {
        const container = document.getElementById('tracks-container');
        const trackForm = document.createElement('div');
        trackForm.className = 'form-group track-form';
        trackForm.innerHTML = `
            <div style="display: grid; gap: 1rem; padding: 1rem; background: var(--secondary); border-radius: var(--radius); position: relative;">
                <input type="text" class="form-input track-title" placeholder="Track Title" required>
                <input type="text" class="form-input track-artist" placeholder="Track Artist">
                <input type="number" class="form-input track-number" placeholder="Track Number" min="1">
                <div class="file-upload track-upload">
                    <input type="file" accept="audio/*" class="track-file">
                    <div class="file-upload-text">Click or drag to upload track</div>
                </div>
                <button type="button" class="form-button" style="background: var(--color-danger); position: absolute; right: 1rem; top: 1rem; width: auto; padding: 0.5rem 1rem;">×</button>
            </div>
        `;
        
        container.appendChild(trackForm);

        // Remove button listener
        trackForm.querySelector('.form-button').addEventListener('click', (e) => {
            e.preventDefault();
            trackForm.remove();
        });
    }

    async submitAlbum() {
        const form = document.getElementById('admin-form');
        const formData = new FormData(form);

        try {
            // Upload cover if exists
            let coverUrl = null;
            const coverFile = form.querySelector('input[name="cover"]').files[0];
            if (coverFile) {
                const albumTitle = form.querySelector('input[name="title"]').value;
                coverUrl = await supabaseManager.uploadCoverImage(coverFile, albumTitle);
            }

            // Create album
            const album = await supabaseManager.createAlbum({
                title: formData.get('title'),
                artist: formData.get('artist'),
                release_year: formData.get('release_year') ? parseInt(formData.get('release_year')) : null,
                description: formData.get('description'),
                cover_url: coverUrl,
                created_at: new Date().toISOString()
            });

            // Upload tracks
            const trackForms = document.querySelectorAll('.track-form');
            for (let i = 0; i < trackForms.length; i++) {
                const trackForm = trackForms[i];
                const title = trackForm.querySelector('.track-title').value;
                const artist = trackForm.querySelector('.track-artist').value;
                const trackNumber = trackForm.querySelector('.track-number').value;
                const audioFile = trackForm.querySelector('.track-file').files[0];

                if (title && audioFile) {
                    const audioUrl = await supabaseManager.uploadTrackFile(audioFile, album.id);
                    
                    await supabaseManager.createTrack({
                        album_id: album.id,
                        title,
                        artist: artist || album.artist,
                        track_number: trackNumber ? parseInt(trackNumber) : i + 1,
                        audio_url: audioUrl,
                        duration: 0, // Will be calculated on server
                        created_at: new Date().toISOString()
                    });
                }
            }

            // Reset form
            form.reset();
            
            // Reload preview
            await this.loadAdminPreview();
            
            // Show success message
            alert('Album uploaded successfully!');

        } catch (error) {
            console.error('Failed to upload album:', error);
            alert('Failed to upload album: ' + error.message);
        }
    }

    async loadAdminPreview() {
        try {
            const list = document.getElementById('albums-list');
            if (!list) return;

            const albums = await supabaseManager.getAlbums();
            
            if (albums.length === 0) {
                list.innerHTML = '<div class="empty-state"><div class="empty-state-title">No albums yet</div></div>';
                return;
            }

            list.innerHTML = albums.map(album => `
                <div class="preview-item">
                    ${album.cover_url ? `<img src="${album.cover_url}" alt="${album.title}" class="preview-item-image">` : `<div class="preview-item-image" style="display: flex; align-items: center; justify-content: center; background: var(--secondary);">📀</div>`}
                    <div class="preview-item-content">
                        <h4 class="preview-item-title">${album.title}</h4>
                        <p class="preview-item-subtitle">${album.artist || 'Unknown'}</p>
                    </div>
                </div>
            `).join('');

        } catch (error) {
            console.error('Failed to load admin preview:', error);
        }
    }

    renderEmptyState(message) {
        const content = document.querySelector('.new-grid-content');
        if (!content) return;

        content.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <div class="empty-state-title">${message}</div>
                <div class="empty-state-text">Your library is empty. Add some albums to get started.</div>
            </div>
        `;
    }

    renderError(message) {
        const content = document.querySelector('.new-grid-content');
        if (!content) return;

        content.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">❌</div>
                <div class="empty-state-title">Error</div>
                <div class="empty-state-text">${message}</div>
            </div>
        `;
    }

    filterCards(query) {
        const cards = document.querySelectorAll('.grid-card');
        const lowerQuery = query.toLowerCase();

        cards.forEach(card => {
            const title = card.querySelector('.grid-card-title')?.textContent.toLowerCase() || '';
            const subtitle = card.querySelector('.grid-card-subtitle')?.textContent.toLowerCase() || '';

            if (title.includes(lowerQuery) || subtitle.includes(lowerQuery)) {
                card.style.display = '';
            } else {
                card.style.display = 'none';
            }
        });
    }

    async playAlbum(albumId) {
        console.log('Playing album:', albumId);
        // TODO: Integrate with player
    }

    async playTrack(trackId) {
        console.log('Playing track:', trackId);
        // TODO: Integrate with player
    }

    openAlbumDetail(albumId) {
        console.log('Opening album detail:', albumId);
        // TODO: Implement album detail view
    }
}

export const newUIManager = new NewUIManager();
