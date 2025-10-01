class Solify {
    constructor() {
        this.currentTrack = null;
        this.isPlaying = false;
        this.currentPage = 'home';
        this.playlists = JSON.parse(localStorage.getItem('solify-playlists') || '[]');
        this.likedSongs = JSON.parse(localStorage.getItem('solify-liked-songs') || '[]');
        this.currentPlaylist = [];
        this.currentIndex = -1;
        this.isShuffled = false;
        this.repeatMode = 0; // 0: off, 1: all, 2: one
        this.volume = 0.7;
        
        this.audioPlayer = document.getElementById('audio-player');
        this.mockTracks = this.generateMockTracks();
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.setupAudioEvents();
        this.renderPlaylists();
        this.setVolume(70);
        this.updateUI();
    }
    
    generateMockTracks() {
        return [
            {
                id: '1',
                title: 'Blinding Lights',
                artist: 'The Weeknd',
                album: 'After Hours',
                duration: 200,
                image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
                audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav' // Demo audio
            },
            {
                id: '2',
                title: 'Watermelon Sugar',
                artist: 'Harry Styles',
                album: 'Fine Line',
                duration: 174,
                image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=300&h=300&fit=crop',
                audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav'
            },
            {
                id: '3',
                title: 'Good 4 U',
                artist: 'Olivia Rodrigo',
                album: 'SOUR',
                duration: 178,
                image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop',
                audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav'
            },
            {
                id: '4',
                title: 'Levitating',
                artist: 'Dua Lipa',
                album: 'Future Nostalgia',
                duration: 203,
                image: 'https://images.unsplash.com/photo-1520170350707-b2da59970118?w=300&h=300&fit=crop',
                audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav'
            },
            {
                id: '5',
                title: 'positions',
                artist: 'Ariana Grande',
                album: 'Positions',
                duration: 172,
                image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=300&fit=crop',
                audioUrl: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav'
            }
        ];
    }
    
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(link.dataset.page);
            });
        });
        
        // Player controls
        document.getElementById('main-play-btn').addEventListener('click', () => this.togglePlayPause());
        document.getElementById('next-btn').addEventListener('click', () => this.nextTrack());
        document.getElementById('prev-btn').addEventListener('click', () => this.previousTrack());
        document.getElementById('shuffle-btn').addEventListener('click', () => this.toggleShuffle());
        document.getElementById('repeat-btn').addEventListener('click', () => this.toggleRepeat());
        document.getElementById('heart-btn').addEventListener('click', () => this.toggleLike());
        
        // Volume control
        document.getElementById('volume-range').addEventListener('input', (e) => {
            this.setVolume(e.target.value);
        });
        
        // Progress bar
        document.getElementById('progress-bar').addEventListener('click', (e) => {
            this.handleProgressClick(e);
        });
        
        // Search
        document.getElementById('search-input').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });
        
        document.getElementById('search-clear').addEventListener('click', () => {
            document.getElementById('search-input').value = '';
            this.handleSearch('');
        });
        
        // Play buttons on cards
        document.querySelectorAll('.play-button, .quick-pick-card .play-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.playRandomTrack();
            });
        });
        
        // Playlist creation
        document.getElementById('create-playlist').addEventListener('click', () => {
            this.showCreatePlaylistModal();
        });
        
        document.getElementById('save-playlist').addEventListener('click', () => {
            this.createPlaylist();
        });
        
        document.getElementById('cancel-playlist').addEventListener('click', () => {
            this.hideCreatePlaylistModal();
        });
        
        document.getElementById('close-playlist-modal').addEventListener('click', () => {
            this.hideCreatePlaylistModal();
        });
        
        // Modal overlay
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.hideCreatePlaylistModal();
            }
        });
        
        // Context menu
        document.addEventListener('contextmenu', (e) => {
            const musicCard = e.target.closest('.music-card');
            if (musicCard) {
                e.preventDefault();
                this.showContextMenu(e, musicCard);
            }
        });
        
        document.addEventListener('click', () => {
            this.hideContextMenu();
        });
        
        // Library filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            
            switch(e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlayPause();
                    break;
                case 'ArrowRight':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        this.nextTrack();
                    }
                    break;
                case 'ArrowLeft':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        this.previousTrack();
                    }
                    break;
            }
        });
    }
    
    setupAudioEvents() {
        this.audioPlayer.addEventListener('loadedmetadata', () => {
            document.getElementById('total-time').textContent = this.formatTime(this.audioPlayer.duration);
        });
        
        this.audioPlayer.addEventListener('timeupdate', () => {
            if (this.audioPlayer.duration) {
                const progress = (this.audioPlayer.currentTime / this.audioPlayer.duration) * 100;
                document.getElementById('progress-fill').style.width = progress + '%';
                document.getElementById('current-time').textContent = this.formatTime(this.audioPlayer.currentTime);
            }
        });
        
        this.audioPlayer.addEventListener('ended', () => {
            this.handleTrackEnd();
        });
        
        this.audioPlayer.addEventListener('play', () => {
            this.isPlaying = true;
            this.updatePlayButton();
        });
        
        this.audioPlayer.addEventListener('pause', () => {
            this.isPlaying = false;
            this.updatePlayButton();
        });
    }
    
    navigateTo(page) {
        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });
        
        // Show/hide pages
        document.querySelectorAll('.page').forEach(pageEl => {
            pageEl.style.display = pageEl.id === `${page}-page` ? 'block' : 'none';
        });
        
        this.currentPage = page;
        
        // Update page-specific content
        if (page === 'search') {
            setTimeout(() => {
                document.getElementById('search-input').focus();
            }, 100);
        }
    }
    
    playTrack(track) {
        this.currentTrack = track;
        this.audioPlayer.src = track.audioUrl;
        this.audioPlayer.play().catch(console.error);
        
        this.updateNowPlaying();
        this.updatePlayButton();
    }
    
    playRandomTrack() {
        const randomTrack = this.mockTracks[Math.floor(Math.random() * this.mockTracks.length)];
        this.playTrack(randomTrack);
    }
    
    togglePlayPause() {
        if (!this.currentTrack) {
            this.playRandomTrack();
            return;
        }
        
        if (this.isPlaying) {
            this.audioPlayer.pause();
        } else {
            this.audioPlayer.play().catch(console.error);
        }
    }
    
    nextTrack() {
        if (this.currentPlaylist.length === 0) {
            this.playRandomTrack();
            return;
        }
        
        this.currentIndex = (this.currentIndex + 1) % this.currentPlaylist.length;
        this.playTrack(this.currentPlaylist[this.currentIndex]);
    }
    
    previousTrack() {
        if (this.currentPlaylist.length === 0) {
            this.playRandomTrack();
            return;
        }
        
        this.currentIndex = (this.currentIndex - 1 + this.currentPlaylist.length) % this.currentPlaylist.length;
        this.playTrack(this.currentPlaylist[this.currentIndex]);
    }
    
    toggleShuffle() {
        this.isShuffled = !this.isShuffled;
        document.getElementById('shuffle-btn').classList.toggle('active', this.isShuffled);
        
        if (this.isShuffled && this.currentPlaylist.length > 0) {
            this.currentPlaylist = [...this.currentPlaylist].sort(() => Math.random() - 0.5);
        }
    }
    
    toggleRepeat() {
        this.repeatMode = (this.repeatMode + 1) % 3;
        const repeatBtn = document.getElementById('repeat-btn');
        const icon = repeatBtn.querySelector('i');
        
        repeatBtn.classList.remove('active');
        
        switch(this.repeatMode) {
            case 1: // Repeat all
                repeatBtn.classList.add('active');
                icon.className = 'fas fa-redo';
                break;
            case 2: // Repeat one
                repeatBtn.classList.add('active');
                icon.className = 'fas fa-redo-alt';
                break;
            default: // No repeat
                icon.className = 'fas fa-redo';
                break;
        }
    }
    
    toggleLike() {
        if (!this.currentTrack) return;
        
        const trackId = this.currentTrack.id;
        const heartBtn = document.getElementById('heart-btn');
        
        if (this.likedSongs.includes(trackId)) {
            this.likedSongs = this.likedSongs.filter(id => id !== trackId);
            heartBtn.classList.remove('active');
        } else {
            this.likedSongs.push(trackId);
            heartBtn.classList.add('active');
        }
        
        localStorage.setItem('solify-liked-songs', JSON.stringify(this.likedSongs));
    }
    
    setVolume(value) {
        this.volume = value / 100;
        this.audioPlayer.volume = this.volume;
        
        const volumeBtn = document.getElementById('volume-btn');
        const icon = volumeBtn.querySelector('i');
        
        if (value == 0) {
            icon.className = 'fas fa-volume-mute';
        } else if (value < 50) {
            icon.className = 'fas fa-volume-down';
        } else {
            icon.className = 'fas fa-volume-up';
        }
    }
    
    handleProgressClick(e) {
        if (!this.audioPlayer.duration) return;
        
        const rect = e.currentTarget.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        this.audioPlayer.currentTime = this.audioPlayer.duration * percent;
    }
    
    handleSearch(query) {
        const searchResults = document.getElementById('search-results');
        const browseCategories = document.querySelector('.browse-categories');
        const searchClear = document.getElementById('search-clear');
        
        if (query.trim()) {
            searchResults.style.display = 'block';
            browseCategories.style.display = 'none';
            searchClear.style.display = 'block';
            
            // Mock search results
            this.displaySearchResults(query);
        } else {
            searchResults.style.display = 'none';
            browseCategories.style.display = 'block';
            searchClear.style.display = 'none';
        }
    }
    
    displaySearchResults(query) {
        const topResult = document.getElementById('top-result');
        const songsResults = document.getElementById('songs-results');
        
        // Filter mock tracks based on query
        const filteredTracks = this.mockTracks.filter(track =>
            track.title.toLowerCase().includes(query.toLowerCase()) ||
            track.artist.toLowerCase().includes(query.toLowerCase()) ||
            track.album.toLowerCase().includes(query.toLowerCase())
        );
        
        if (filteredTracks.length > 0) {
            const topTrack = filteredTracks[0];
            topResult.innerHTML = `
                <div style="display: flex; align-items: center; gap: 16px;">
                    <img src="${topTrack.image}" alt="${topTrack.title}" style="width: 92px; height: 92px; border-radius: 8px;">
                    <div>
                        <div style="font-size: 48px; font-weight: 700; margin-bottom: 8px;">${topTrack.title}</div>
                        <div style="color: var(--text-secondary);">Song • ${topTrack.artist}</div>
                    </div>
                </div>
            `;
            
            topResult.onclick = () => this.playTrack(topTrack);
        } else {
            topResult.innerHTML = '<div style="color: var(--text-secondary);">No results found</div>';
        }
        
        // Display song results
        songsResults.innerHTML = filteredTracks.map(track => `
            <div class="song-result" style="display: flex; align-items: center; gap: 12px; padding: 8px; border-radius: 4px; cursor: pointer; transition: background-color 0.2s ease;" onclick="window.solify.playTrack(window.solify.mockTracks.find(t => t.id === '${track.id}'))">
                <img src="${track.image}" alt="${track.title}" style="width: 40px; height: 40px; border-radius: 4px;">
                <div style="flex: 1;">
                    <div style="font-weight: 500;">${track.title}</div>
                    <div style="color: var(--text-secondary); font-size: 14px;">${track.artist}</div>
                </div>
                <div style="color: var(--text-secondary); font-size: 14px;">${this.formatTime(track.duration)}</div>
            </div>
        `).join('');
    }
    
    showCreatePlaylistModal() {
        document.getElementById('modal-overlay').classList.add('active');
        setTimeout(() => {
            document.getElementById('playlist-name-input').focus();
        }, 100);
    }
    
    hideCreatePlaylistModal() {
        document.getElementById('modal-overlay').classList.remove('active');
        document.getElementById('playlist-name-input').value = '';
        document.getElementById('playlist-description').value = '';
    }
    
    createPlaylist() {
        const name = document.getElementById('playlist-name-input').value.trim();
        const description = document.getElementById('playlist-description').value.trim();
        
        if (!name) return;
        
        const playlist = {
            id: Date.now().toString(),
            name: name,
            description: description,
            tracks: [],
            createdAt: new Date().toISOString()
        };
        
        this.playlists.push(playlist);
        localStorage.setItem('solify-playlists', JSON.stringify(this.playlists));
        
        this.renderPlaylists();
        this.hideCreatePlaylistModal();
    }
    
    renderPlaylists() {
        const playlistList = document.getElementById('playlist-list');
        playlistList.innerHTML = this.playlists.map(playlist => `
            <div class="playlist-item" data-playlist-id="${playlist.id}">
                ${playlist.name}
            </div>
        `).join('');
        
        // Add click listeners
        playlistList.querySelectorAll('.playlist-item').forEach(item => {
            item.addEventListener('click', () => {
                const playlistId = item.dataset.playlistId;
                this.openPlaylist(playlistId);
            });
        });
    }
    
    openPlaylist(playlistId) {
        const playlist = this.playlists.find(p => p.id === playlistId);
        if (playlist) {
            console.log('Opening playlist:', playlist.name);
            // Here you would implement playlist view
        }
    }
    
    showContextMenu(e, element) {
        const contextMenu = document.getElementById('context-menu');
        contextMenu.style.display = 'block';
        contextMenu.style.left = e.pageX + 'px';
        contextMenu.style.top = e.pageY + 'px';
        
        // Position menu within viewport
        const rect = contextMenu.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            contextMenu.style.left = (e.pageX - rect.width) + 'px';
        }
        if (rect.bottom > window.innerHeight) {
            contextMenu.style.top = (e.pageY - rect.height) + 'px';
        }
    }
    
    hideContextMenu() {
        document.getElementById('context-menu').style.display = 'none';
    }
    
    handleTrackEnd() {
        switch(this.repeatMode) {
            case 2: // Repeat one
                this.audioPlayer.currentTime = 0;
                this.audioPlayer.play();
                break;
            case 1: // Repeat all
                this.nextTrack();
                break;
            default: // No repeat
                if (this.currentIndex < this.currentPlaylist.length - 1) {
                    this.nextTrack();
                }
                break;
        }
    }
    
    updateNowPlaying() {
        if (!this.currentTrack) return;
        
        document.getElementById('current-track-image').src = this.currentTrack.image;
        document.getElementById('current-track-name').textContent = this.currentTrack.title;
        document.getElementById('current-track-artist').textContent = this.currentTrack.artist;
        
        // Update like button
        const heartBtn = document.getElementById('heart-btn');
        heartBtn.classList.toggle('active', this.likedSongs.includes(this.currentTrack.id));
        
        // Update page title
        document.title = `${this.currentTrack.title} • ${this.currentTrack.artist} - Solify`;
    }
    
    updatePlayButton() {
        const playBtn = document.getElementById('main-play-btn');
        const icon = playBtn.querySelector('i');
        icon.className = this.isPlaying ? 'fas fa-pause' : 'fas fa-play';
    }
    
    updateUI() {
        this.updatePlayButton();
        this.updateNowPlaying();
    }
    
    formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.solify = new Solify();
});

// Add some hover effects for better UX
document.addEventListener('DOMContentLoaded', () => {
    // Add hover effects to song results
    document.addEventListener('mouseover', (e) => {
        if (e.target.closest('.song-result')) {
            e.target.closest('.song-result').style.backgroundColor = 'var(--bg-tertiary)';
        }
    });
    
    document.addEventListener('mouseout', (e) => {
        if (e.target.closest('.song-result')) {
            e.target.closest('.song-result').style.backgroundColor = 'transparent';
        }
    });
});
