
let rotation = 0;
let animationFrame;
let hasJoinedChannel = localStorage.getItem('hasJoinedChannel') === 'true';
let pendingDownload = null;

const API_BASE = 'https://api-abztech.apps.mistral.run';

function initModal() {
    const whatsappModal = document.getElementById('whatsappModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const closeModal = document.getElementById('closeModal');

    if (!hasJoinedChannel) {
        setTimeout(() => {
            if (whatsappModal) whatsappModal.classList.add('active');
        }, 3000);
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            if (whatsappModal) whatsappModal.classList.remove('active');
        });
    }

    if (closeModal) {
        closeModal.addEventListener('click', () => {
            if (whatsappModal) whatsappModal.classList.remove('active');
        });
    }

    if (whatsappModal) {
        whatsappModal.addEventListener('click', (e) => {
            if (e.target === whatsappModal) {
                whatsappModal.classList.remove('active');
            }
        });
    }

    const joinButton = document.querySelector('.modal-button.join');

    if (joinButton) {
        joinButton.addEventListener('click', function(e) {
            e.preventDefault();
            joinChannel();
            window.open(this.href, '_blank');
        });
    }
}

function joinChannel() {
    localStorage.setItem('hasJoinedChannel', 'true');
    hasJoinedChannel = true;

    const whatsappModal = document.getElementById('whatsappModal');

    if (whatsappModal) {
        whatsappModal.classList.remove('active');
    }

    if (pendingDownload) {
        const { button, videoUrl, server } = pendingDownload;
        fetchDownloadLinks(button, videoUrl, server);
        pendingDownload = null;
    }
}

function handleDownloadClick(button, videoUrl, server) {
    if (!hasJoinedChannel) {
        pendingDownload = { button, videoUrl, server };

        const whatsappModal = document.getElementById('whatsappModal');

        if (whatsappModal) {
            whatsappModal.classList.add('active');
        }

        button.disabled = true;
        button.innerHTML =
            `<i class="fas fa-exclamation-circle"></i> Join Required`;

        setTimeout(() => {
            if (!hasJoinedChannel && button) {
                button.disabled = false;
                button.innerHTML =
                    `<i class="fas fa-download"></i> Server ${server}`;
            }
        }, 3000);
    } else {
        fetchDownloadLinks(button, videoUrl, server);
    }
}

function toggleLoader(show) {
    const loader = document.getElementById('loading');

    if (loader) {
        if (show) {
            loader.classList.remove('hidden');
            startSpinner();
        } else {
            loader.classList.add('hidden');
            stopSpinner();
        }
    }
}

function startSpinner() {
    const spinner = document.querySelector('.spinner');

    if (spinner) {
        function animate() {
            rotation += 6;
            spinner.style.transform = `rotate(${rotation}deg)`;
            animationFrame = requestAnimationFrame(animate);
        }

        animate();
    }
}

function stopSpinner() {
    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
    }

    rotation = 0;
}

function toWatchUrl(input) {
    const patterns = [
        /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
        /youtu\.be\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/(?:watch\?v=|embed\/|v\/)([a-zA-Z0-9_-]{11})/,
        /^([a-zA-Z0-9_-]{11})$/
    ];

    for (const p of patterns) {
        const m = input.match(p);

        if (m) {
            return `https://www.youtube.com/watch?v=${m[1]}`;
        }
    }

    return input;
}

function renderVideoCard(video) {
    const videoUrl = video.url;
    const title = video.title || 'YouTube Video';
    const thumbnail = video.thumbnail || '';
    const author = video.author || 'Unknown author';

    const views = typeof video.views === 'number'
        ? `${video.views.toLocaleString()} views`
        : (video.views || 'N/A');

    const duration = typeof video.duration === 'string'
        ? video.duration
        : (video.duration?.timestamp || '00:00');

    return `
        <div class="video-card">
            <img
                src="${thumbnail}"
                class="thumbnail"
                alt="${title}"
                loading="lazy"
            >

            <div class="video-content">

                <h3 class="video-title">
                    <a href="${videoUrl}" target="_blank" rel="noopener noreferrer">
                        ${title}
                    </a>
                </h3>

                <div class="video-meta">

                    <p>
                        <i class="fas fa-user"></i>
                        ${
                            typeof author === 'string'
                                ? author
                                : `<a href="${author.url || '#'}" target="_blank">
                                    ${author.name || 'Unknown author'}
                                   </a>`
                        }
                    </p>

                    <p>
                        <i class="fas fa-eye"></i>
                        ${views}
                    </p>

                    <p>
                        <i class="fas fa-clock"></i>
                        ${duration}
                    </p>

                </div>

                <div class="server-buttons">

                    <button
                        class="download-button server-1"
                        onclick="handleDownloadClick(this, '${videoUrl}', 1)"
                    >
                        <i class="fas fa-download"></i>
                        Server 1
                    </button>

                    <button
                        class="download-button server-2"
                        onclick="handleDownloadClick(this, '${videoUrl}', 2)"
                    >
                        <i class="fas fa-download"></i>
                        Server 2
                    </button>

                </div>

                <div
                    class="download-section"
                    id="download-${videoUrl}"
                ></div>

            </div>
        </div>
    `;
}

async function fetchVideos() {
    const searchQuery = document.getElementById("searchQuery");
    const resultsContainer = document.getElementById("results");

    if (!searchQuery || !resultsContainer) return;

    const query = searchQuery.value.trim();

    if (!query) return;

    try {
        resultsContainer.innerHTML = '';
        toggleLoader(true);

        const youtubeUrlPattern =
            /^(https?:\/\/)?(www\.)?(youtube\.com\/shorts\/|youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtube\.com\/v\/|youtu\.be\/)/i;

        if (youtubeUrlPattern.test(query)) {
            const infoResponse = await fetch(
                `${API_BASE}/search/yts2?info=${encodeURIComponent(query)}`
            );

            if (!infoResponse.ok) {
                throw new Error('Failed to get video information');
            }

            const infoData = await infoResponse.json();

            if (!infoData.status || !infoData.data) {
                throw new Error(
                    infoData.message || 'Video information unavailable'
                );
            }

            const video = infoData.data;

            resultsContainer.innerHTML = renderVideoCard({
                url: video.url,
                title: video.title,
                thumbnail: video.thumbnails?.[0]?.url || '',
                author: video.author,
                views: video.viewCount,
                duration: video.duration
            });

            return;
        }

        const apiUrl =
            `${API_BASE}/search/yts2?search=${encodeURIComponent(query)}`;

        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error('YouTube search request failed');
        }

        const data = await response.json();

        if (!data.status || !Array.isArray(data.data?.results)) {
            throw new Error('Invalid YouTube search response');
        }

        const videos = data.data.results.map(video => ({
            videoId: video.videoId,
            title: video.title,
            url: video.url ||
                `https://www.youtube.com/watch?v=${video.videoId}`,
            thumbnail:
                video.thumbnails?.find(t => t.width === 320)?.url ||
                video.thumbnails?.[0]?.url ||
                '',
            author: video.channel || 'Unknown author',
            views: video.viewCount || 'N/A',
            duration: video.duration || '00:00',
            publishedTime: video.publishedTime
        }));

        if (videos.length === 0) {
            resultsContainer.innerHTML =
                `<p class="error">No videos found. Try a different search.</p>`;
            return;
        }

        resultsContainer.innerHTML = videos
            .map(video => renderVideoCard(video))
            .join('');

    } catch (error) {
        console.error('YouTube search error:', error);

        resultsContainer.innerHTML =
            `<p class="error">Error loading videos. Please try again.</p>`;
    } finally {
        toggleLoader(false);
    }
}

async function fetchDownloadLinks(button, videoUrl, server) {
    const originalContent = button.innerHTML;

    button.innerHTML =
        `<i class="fas fa-spinner fa-spin"></i> Loading...`;

    button.disabled = true;

    let downloadSection =
        document.getElementById(`download-${videoUrl}`);

    if (!downloadSection) {
        downloadSection = document.createElement('div');
        downloadSection.className = 'download-section';
        button.parentElement.parentElement.appendChild(downloadSection);
    }

    downloadSection.innerHTML = '';

    try {
        const targetUrl = toWatchUrl(videoUrl);

        if (server === 1) {
            const response = await fetch(
                `${API_BASE}/download/ytmp3?url=${encodeURIComponent(targetUrl)}`
            );

            if (!response.ok) {
                throw new Error('Audio request failed');
            }

            const data = await response.json();

            const downloadUrl =
                data.downloadUrl ||
                data.url ||
                data.download?.downloadUrl;

            if (data.status && downloadUrl) {
                downloadSection.innerHTML = `
                    <a
                        href="${downloadUrl}"
                        class="download-button"
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                    >
                        <i class="fas fa-music"></i>
                        Download MP3 (${data.duration || 'Audio'})
                    </a>
                `;
            } else {
                downloadSection.innerHTML =
                    `<p class="error">${data.message || 'No MP3 available'}</p>`;
            }
        }

        if (server === 2) {
            const response = await fetch(
                `${API_BASE}/download/ytdl?url=${encodeURIComponent(targetUrl)}`
            );

            if (!response.ok) {
                throw new Error('Video request failed');
            }

            const data = await response.json();

            const downloadUrl =
                data.downloadUrl ||
                data.url ||
                data.video?.[0]?.url;

            if (data.status && downloadUrl) {
                downloadSection.innerHTML = `
                    <a
                        href="${downloadUrl}"
                        class="download-button"
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                    >
                        <i class="fas fa-video"></i>
                        Download MP4 (${data.quality || '720p'})
                    </a>
                `;
            } else {
                downloadSection.innerHTML =
                    `<p class="error">${data.message || 'No MP4 available'}</p>`;
            }
        }

        if (downloadSection.children.length === 0) {
            downloadSection.innerHTML =
                `<p class="error">No download options available</p>`;
        }

    } catch (error) {
        console.error(error);

        downloadSection.innerHTML =
            `<p class="error">Error loading download options: ${error.message}</p>`;
    } finally {
        button.innerHTML = originalContent;
        button.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', initModal);
