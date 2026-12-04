    const txtFileInput = document.getElementById('txtFileInput');
    const folderFileInput = document.getElementById('folderFileInput');
    const openLoadModalBtn = document.getElementById('openLoadModalBtn');
    const choiceModal = document.getElementById('choiceModal');
    const pasteModal = document.getElementById('pasteModal');
    const chooseSingleFileBtn = document.getElementById('chooseSingleFileBtn');
    const chooseFolderBtn = document.getElementById('chooseFolderBtn');
    const choosePasteBtn = document.getElementById('choosePasteBtn');
    const closeChoiceModal = document.getElementById('closeChoiceModal');
    const cancelPasteModal = document.getElementById('cancelPasteModal');
    const submitPasteBtn = document.getElementById('submitPasteBtn');
    const pasteTitleInput = document.getElementById('pasteTitleInput');
    const pasteTextarea = document.getElementById('pasteTextarea');

    // Playlist Modal elements
    const playlistModal = document.getElementById('playlistModal');
    const playlistItemsList = document.getElementById('playlistItemsList');
    const cancelPlaylistBtn = document.getElementById('cancelPlaylistBtn');
    const savePlaylistBtn = document.getElementById('savePlaylistBtn');
    const exportPlaylistBtn = document.getElementById('exportPlaylistBtn');
    const addIdPlaylistBtn = document.getElementById('addIdPlaylistBtn');

    const placeholder = document.getElementById('placeholder');
    const currentBadge = document.getElementById('currentIdBadge');
    const currentIdText = document.getElementById('currentIdText');
    const fileNameBadge = document.getElementById('fileNameBadge');
    const activeVideoTitle = document.getElementById('activeVideoTitle');
    const counter = document.getElementById('playlistCounter');
    const nextBtn = document.getElementById('nextBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextThumb = document.getElementById('nextThumb');
    const nextIdLabel = document.getElementById('nextIdLabel');
    const escHint = document.getElementById('escHint');
    const expandBtn = document.getElementById('expandBtn');
    const expandIcon = document.getElementById('expandIcon');
    const playerWrapper = document.querySelector('.player-wrapper');
    
    let playerInstance = null;
    let isApiReady = false;
    let pendingVideoId = null;
    let videoList = []; // Array of { id, sourceFile }
    let modalWorkingList = []; // Array of { id, sourceFile }
    let currentVideoId = null;
    let localFileMap = new Map();
    const titleCache = new Map();

    const focusAnchor = document.getElementById('focusAnchor');

// Focus Helper: returns focus to document without breaking YouTube player
    function ensureWindowFocus() {
      const active = document.activeElement;
      const isTyping = active && (
        active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.isContentEditable
      );
      if (isTyping) return;

      if (active && active.tagName === 'IFRAME') {
        active.blur();
      }
      window.focus();
    }

    expandBtn.addEventListener('click', () => {
      const isExpanded = playerWrapper.classList.toggle('fs');
      expandIcon.textContent = isExpanded ? 'zoom_in_map' : 'zoom_out_map';
      expandBtn.title = isExpanded ? 'Reduce view' : 'Expand view';
    });
    
    // YouTube API Ready Callback
    function handleApiReady() {
      isApiReady = true;
      if (pendingVideoId) {
        const idToPlay = pendingVideoId;
        pendingVideoId = null;
        playVideo(idToPlay);
      }
    }

    window.onYouTubeIframeAPIReady = handleApiReady;

    if (window.YT && window.YT.loaded) {
      handleApiReady();
    }

    // UI Overlay Visibility Toggle
    function toggleUI() {
      const isHidden = document.body.classList.toggle('ui-hidden');
      escHint.textContent = isHidden ? 'ESC to show info' : 'ESC to hide info';
    }

    // Volume Control Helper (Increments/Decrements by step, default 5%)
    function adjustPlayerVolume(delta) {
      if (!playerInstance || typeof playerInstance.getVolume !== 'function') return;

      if (playerInstance.isMuted() && delta > 0) {
        playerInstance.unMute();
      }

      const currentVol = playerInstance.getVolume();
      const newVol = Math.min(100, Math.max(0, currentVol + delta));
      playerInstance.setVolume(newVol);
    }
    
    // Toggle Play / Pause via API
    function togglePlayPause() {
      if (!playerInstance || typeof playerInstance.getPlayerState !== 'function') return;
      const state = playerInstance.getPlayerState();
      // 1 = PLAYING, 3 = BUFFERING
      if (state === YT.PlayerState.PLAYING || state === YT.PlayerState.BUFFERING) {
        playerInstance.pauseVideo();
      } else {
        playerInstance.playVideo();
      }
    }

    // Relative Seeking (seconds delta: -5 or +5)
    function seekPlayer(deltaSeconds) {
      if (!playerInstance || typeof playerInstance.getCurrentTime !== 'function') return;
      const current = playerInstance.getCurrentTime();
      const target = Math.max(0, current + deltaSeconds);
      playerInstance.seekTo(target, true);
    }

    // Unified Global Hotkey Handler
    window.addEventListener('keydown', (e) => {

      // 1. ESC Key: Closes modals or toggles UI
      if (e.key === 'Escape') {
        if (choiceModal.style.display === 'flex' || pasteModal.style.display === 'flex' || playlistModal.style.display === 'flex') {
          closeModals();
          return;
        }
        toggleUI();
        return;
      }

      // 2. Active Typing Guard: Pass through when in inputs/textareas
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.isContentEditable
      );
      if (isTyping) return;

      // 3a. Previous Video Shortcut: Native Shift+P OR Dedicated '['
      if ((e.shiftKey && (e.key === 'P' || e.key === 'p')) || (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && e.key === '[')) {
        e.preventDefault();
        const prevId = getPrevVideoId();
        if (prevId) {
          playVideo(prevId);
        }
        return;
      }

      // 3b. Next Video Shortcut: Native Shift+N OR Dedicated ']'
      if ((e.shiftKey && (e.key === 'N' || e.key === 'n')) || (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && e.key === ']')) {
        e.preventDefault();
        const nextId = getNextVideoId();
        if (nextId) {
          playVideo(nextId);
        }
        return;
      }

      // 4. Modifier Guard: Do not intercept if Ctrl, Alt, Meta/Cmd, or Shift are pressed
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;

      // 5. ArrowUp & ArrowDown Volume Controls (5% increments)
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        adjustPlayerVolume(5);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        adjustPlayerVolume(-5);
      }
      
      // 5. Play / Pause (Space or 'k')
      if (e.key === ' ' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        togglePlayPause();
        return;
      }

      // 6. Seeking: Left/Right Arrows (5s) or j/l (10s like native YT)
      if (e.key === 'ArrowLeft' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        seekPlayer(e.key === 'ArrowLeft' ? -5 : -10);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        seekPlayer(e.key === 'ArrowRight' ? 5 : 10);
        return;
      }
      
    });

    // Reclaim focus when the mouse leaves the player wrapper
    const playerWrapperEl = document.querySelector('.player-wrapper');
    if (playerWrapperEl) {
      playerWrapperEl.addEventListener('mouseleave', () => {
        ensureWindowFocus();
      });
    }

    // Reclaim focus when clicking outside the player wrapper
    document.addEventListener('click', (e) => {
      const isInput = e.target && (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.isContentEditable
      );
      if (!isInput && (!playerWrapperEl || !playerWrapperEl.contains(e.target))) {
        ensureWindowFocus();
      }
    });

    escHint.addEventListener('click', toggleUI);

    // Modal Control Functions
    function openChoiceModal() {
      choiceModal.style.display = 'flex';
    }

    function closeModals() {
      choiceModal.style.display = 'none';
      pasteModal.style.display = 'none';
      playlistModal.style.display = 'none';
    }

    placeholder.addEventListener('click', openChoiceModal);
    openLoadModalBtn.addEventListener('click', openChoiceModal);
    closeChoiceModal.addEventListener('click', closeModals);
    cancelPasteModal.addEventListener('click', closeModals);
    cancelPlaylistBtn.addEventListener('click', closeModals);

    chooseSingleFileBtn.addEventListener('click', () => {
      closeModals();
      txtFileInput.value = '';
      txtFileInput.click();
    });

    chooseFolderBtn.addEventListener('click', () => {
      closeModals();
      folderFileInput.value = '';
      folderFileInput.click();
    });

// Track the active custom list title globally in your script scope
    let currentListTitle = '';

    choosePasteBtn.addEventListener('click', () => {
      choiceModal.style.display = 'none';
      pasteModal.style.display = 'flex';

      // Pre-fill input with the current title (leaving it blank if none was set)
      pasteTitleInput.value = currentListTitle;
      
      pasteTextarea.value = videoList.map(item => item.id).join('\n');
      pasteTextarea.focus();
    });

    submitPasteBtn.addEventListener('click', () => {
      const text = pasteTextarea.value;
      const customTitle = pasteTitleInput.value.trim();
      
      currentListTitle = customTitle; // Store the user's title choice
      const sourceIdentifier = customTitle || 'Pasted List'; // Internal reference fallback

      loadListFromText(text, currentListTitle, sourceIdentifier);
      closeModals();
    });

    // Standard / Single File / Direct Paste Loader
    function loadListFromText(rawText, displayTitle = '', sourceFileId = 'Pasted List') {
      const lines = rawText.split(/\r?\n/);
      videoList = lines
        .map(line => line.replace(/(^|\s)(#|\/\/).*$/, '').trim())
        .filter(line => line.length > 0)
        .map(line => extractYouTubeId(line))
        .filter(id => Boolean(id))
        .map(id => ({ id, sourceFile: sourceFileId }));

      currentListTitle = displayTitle;

      const fileNameBadge = document.getElementById('fileNameBadge');
      if (fileNameBadge) {
        fileNameBadge.textContent = displayTitle || '';
      }

      if (videoList.length > 0) {
        playVideo(videoList[0].id);
      } else {
        alert('No valid video IDs found.');
      }
    }

    submitPasteBtn.addEventListener('click', () => {
        const text = pasteTextarea.value;
        const customTitle = pasteTitleInput.value.trim();
      
        // If the user cleared the input, keep displayTitle completely empty
        const displayTitle = customTitle; 
        const sourceIdentifier = customTitle || 'Pasted List'; // Keep internal fallback for data tracking

        loadListFromText(text, displayTitle, sourceIdentifier);
        closeModals();
    });

    // Copy Current Video ID
    currentBadge.addEventListener('click', () => {
      if (currentVideoId) {
        navigator.clipboard.writeText(currentVideoId);
        const originalText = currentIdText.textContent;
        currentIdText.textContent = 'Copied!';
        setTimeout(() => {
          currentIdText.textContent = originalText;
        }, 1200);
      }
    });

    // Clean YouTube ID Extractor
    function extractYouTubeId(input) {
      if (!input) return null;
      const str = input.trim();
      if (/^[a-zA-Z0-9_-]{11}$/.test(str)) {
        return str;
      }
      const regExp = /(?:https?:\/\/)?(?:[a-zA-Z0-9-]+\.)?(?:youtube(?:-nocookie)?\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts|live)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
      const match = str.match(regExp);
      return match ? match[1] : null;
    }

    // Recursive In-Memory Resolver for Directory Trees
    function resolveIncludesFromMap(content, fileMap, currentFileName, visited = new Set()) {
      const lines = content.split(/\r?\n/);
      let output = [];
      const cleanSourceName = currentFileName.replace(/\.[^/.]+$/, "");

      for (let rawLine of lines) {
        // Strip comments without destroying 'https://'
        const cleanedLine = rawLine.replace(/(^|\s)(#|\/\/).*$/, '').trim();
        if (!cleanedLine) continue;

        const includeMatch = cleanedLine.match(/^@\s*(?:include\s+)?(.+)$/i);

        if (includeMatch) {
          let targetName = includeMatch[1].trim();
          if (!/\.[a-zA-Z0-9]+$/.test(targetName)) {
            targetName += '.txt';
          }

          if (visited.has(targetName)) {
            console.warn(`Circular include skipped: ${targetName}`);
            continue;
          }

          if (fileMap.has(targetName)) {
            visited.add(targetName);
            const childContent = fileMap.get(targetName);
            const childItems = resolveIncludesFromMap(childContent, fileMap, targetName, visited);
            output.push(...childItems);
          } else {
            console.error(`Referenced file "${targetName}" was not found in directory.`);
          }
          continue;
        }

        const id = extractYouTubeId(cleanedLine);
        if (id) {
          output.push({ id, sourceFile: cleanSourceName });
        }
      }

      return output;
    }

    // 1. Single File Input Change Handler
    txtFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const baseName = file.name.replace(/\.[^/.]+$/, "");
      const reader = new FileReader();

      reader.onload = (event) => {
        loadListFromText(event.target.result, baseName);
      };
      reader.readAsText(file);
      txtFileInput.value = '';
    });

    // 2. Folder Directory Selection Handler
    folderFileInput.addEventListener('change', (e) => {
      handleSelectedFolder(e.target.files);
      folderFileInput.value = '';
    });

    async function handleSelectedFolder(fileList) {
      if (!fileList || !fileList.length) return;

      // 1. Only process actual .txt files (ignores system/hidden files like .DS_Store)
      const txtFiles = Array.from(fileList).filter(f => f.name.toLowerCase().endsWith('.txt'));

      if (txtFiles.length === 0) {
        alert('No .txt playlist files found in the selected folder.');
        return;
      }

      localFileMap.clear();

      // 2. Read all .txt files into memory map
      const readPromises = txtFiles.map(file => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            localFileMap.set(file.name, e.target.result);
            resolve();
          };
          reader.onerror = () => resolve();
          reader.readAsText(file);
        });
      });

      await Promise.all(readPromises);

      // 3. Find primary master file: prefer playlist.txt or combined.txt, else use the first .txt file
      let masterFile = txtFiles.find(f => /^(playlist)\.txt$/i.test(f.name))
                    || txtFiles.find(f => /playlist/i.test(f.name))
                    || txtFiles[0];

      if (!masterFile || !localFileMap.has(masterFile.name)) {
        alert('Could not determine a master playlist file to load.');
        return;
      }

      const masterContent = localFileMap.get(masterFile.name) || '';
      videoList = resolveIncludesFromMap(masterContent, localFileMap, masterFile.name, new Set([masterFile.name]));

      if (videoList.length > 0) {
        playVideo(videoList[0].id);
      } else {
        alert(`No valid video IDs found in ${masterFile.name} or its referenced files.`);
      }
    }

    // Standard / Single File / Direct Paste Loader
    function loadListFromText(rawText, displayTitle = '', sourceFileId = 'Pasted List') {
        const lines = rawText.split(/\r?\n/);
        videoList = lines
        .map(line => {
            // Strip comments: matches '#' or '//' only when preceded by whitespace or at start of line
            return line.replace(/(^|\s)(#|\/\/).*$/, '').trim();
        })
        .filter(line => line.length > 0)
        .map(line => extractYouTubeId(line))
        .filter(id => Boolean(id))
        .map(id => ({ id, sourceFile: sourceFileId }));

        // Handle #fileNameBadge visibility and text content
        const fileNameBadge = document.getElementById('fileNameBadge');
        if (fileNameBadge) {
            if (displayTitle) {
                fileNameBadge.textContent = displayTitle;
                fileNameBadge.style.display = ''; // Show badge if a title was given
        } else {
                fileNameBadge.textContent = '';
                fileNameBadge.style.display = 'none'; // Hide badge completely if empty
            }
        }

        if (videoList.length > 0) {
            playVideo(videoList[0].id);
        } else {
            alert('No valid video IDs found.');
        }
    }

    function playVideo(id) {
      currentVideoId = id;
      placeholder.style.display = 'none';

      if (!isApiReady) {
        pendingVideoId = id;
        return;
      }

      initOrLoadPlayer(id);
      updateBadges();
      updateActiveTitle(id);
      updateNextButtonState();

      // Ensure macropad keys work as soon as playback starts
      ensureWindowFocus();
    }

    function initOrLoadPlayer(id) {
      if (!playerInstance) {
        playerInstance = new YT.Player('yt-player', {
          height: '100%',
          width: '100%',
          videoId: id,
          playerVars: {
            'autoplay': 1,
            'playsinline': 1
          },
          events: {
            'onReady': (e) => e.target.playVideo(),
            'onStateChange': onPlayerStateChange
          }
        });
      } else {
        playerInstance.loadVideoById(id);
      }
    }

    function onPlayerStateChange(event) {
      if (event.data === YT.PlayerState.ENDED) {
        const nextId = getNextVideoId();
        if (nextId) {
          playVideo(nextId);
        }
      }
    }

    async function fetchVideoTitle(id) {
      if (titleCache.has(id)) {
        return titleCache.get(id);
      }
      try {
        const res = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${encodeURIComponent(id)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.title) {
            titleCache.set(id, data.title);
            return data.title;
          }
        }
      } catch (err) {}
      return null;
    }

    async function updateActiveTitle(id) {
      activeVideoTitle.textContent = '';
      activeVideoTitle.style.display = 'none';

      const title = await fetchVideoTitle(id);
      if (title && currentVideoId === id) {
        activeVideoTitle.textContent = title;
        if (!playerWrapper.classList.contains('fs')) {
          activeVideoTitle.style.display = 'block';
        }
      }
    }

    function updateBadges() {
      if (!videoList.length || !currentVideoId) {
        currentBadge.style.display = 'none';
        counter.style.display = 'none';
        fileNameBadge.textContent = ''; // Emptying it triggers CSS :empty -> display: none
        return;
      }

      currentIdText.textContent = currentVideoId;
      currentBadge.style.display = 'inline-flex';

      const currentIndex = videoList.findIndex(item => item.id === currentVideoId);
      const currentNumber = currentIndex !== -1 ? currentIndex + 1 : 1;
      counter.textContent = `${currentNumber}/${videoList.length}`;
      counter.style.display = 'block';

      if (currentIndex !== -1) {
        const itemSource = videoList[currentIndex].sourceFile;
        const displayLabel = (currentListTitle !== undefined && currentListTitle !== '') 
          ? currentListTitle 
          : (itemSource && itemSource !== 'Pasted List' ? itemSource : '');

        // Just assign the text. If it's blank, CSS :empty hides it. If it has text, CSS shows it!
        fileNameBadge.textContent = displayLabel || '';
      }
    }

    function getNextVideoId() {
      if (!videoList.length) return null;
      const currentIndex = videoList.findIndex(item => item.id === currentVideoId);
      if (currentIndex !== -1 && currentIndex + 1 < videoList.length) {
        return videoList[currentIndex + 1].id;
      }
      return null;
    }
    
    function getPrevVideoId() {
      if (!videoList.length) return null;
      const currentIndex = videoList.findIndex(item => item.id === currentVideoId);
      if (currentIndex > 0) {
        return videoList[currentIndex - 1].id;
      }
      return null;
    }

    async function updateNextButtonState() {
      // 1. Manage Previous Button (show only if not on the first video)
      const prevId = getPrevVideoId();
      if (prevId) {
        prevBtn.style.display = 'inline-flex';
      } else {
        prevBtn.style.display = 'none';
      }

      // 2. Manage Next Button
      const nextId = getNextVideoId();
      if (!nextId) {
        nextBtn.style.display = 'none';
        return;
      }

      nextThumb.src = `https://img.youtube.com/vi/${nextId}/hqdefault.jpg`;
      nextIdLabel.textContent = nextId;
      nextIdLabel.setAttribute('data-id', nextId);
      nextBtn.style.display = 'inline-flex';

      const title = await fetchVideoTitle(nextId);
      if (title && nextIdLabel.getAttribute('data-id') === nextId) {
        nextIdLabel.textContent = title;
      }
    }

    nextBtn.addEventListener('click', () => {
      const nextId = getNextVideoId();
      if (nextId) {
        playVideo(nextId);
      }
    });
    
    prevBtn.addEventListener('click', () => {
      const prevId = getPrevVideoId();
      if (prevId) {
        playVideo(prevId);
      }
    });

    /* =========================================================
       Playlist Queue Modal, Reorder Drag-and-Drop, Jump, Delete, Add & Export
       ========================================================= */

    counter.addEventListener('click', () => {
      if (!videoList.length) return;
      modalWorkingList = videoList.map(item => ({ ...item }));
      renderPlaylistModal();
      playlistModal.style.display = 'flex';
    });

    function renderPlaylistModal() {
      playlistItemsList.innerHTML = '';

      if (modalWorkingList.length === 0) {
        playlistItemsList.innerHTML = '<div style="color:#717171; text-align:center; padding: 20px;">Queue is empty.</div>';
        return;
      }

      modalWorkingList.forEach((itemObj, index) => {
        const id = itemObj.id;
        const item = document.createElement('div');
        item.className = 'playlist-item';
        item.draggable = true;
        item.dataset.index = index;
        item.dataset.id = id;

        const isCurrent = id === currentVideoId;
        if (isCurrent) {
          item.classList.add('current-video');
        }

        // Determine the clean subtitle label (use custom title or item source, hide if 'Pasted List')
        const activeSourceLabel = (currentListTitle && currentListTitle.trim() !== '') 
          ? currentListTitle 
          : (itemObj.sourceFile && itemObj.sourceFile !== 'Pasted List' ? itemObj.sourceFile : '');

        const subtitleHtml = activeSourceLabel 
          ? `${id} &bull; <span style="opacity:0.7">${activeSourceLabel}</span>` 
          : id;

        item.innerHTML = `
          <span class="material-symbols-outlined drag-handle" title="Drag to reorder">drag_indicator</span>
          <div class="playlist-item-thumb">
            <img src="https://img.youtube.com/vi/${id}/hqdefault.jpg" alt="Thumbnail" loading="lazy">
          </div>
          <div class="playlist-item-details">
            <div class="playlist-item-title" id="itemTitle_${id}">${titleCache.get(id) || id}</div>
            <div class="playlist-item-id">${subtitleHtml}</div>
          </div>
          <div class="delete-item-btn" title="Remove from playlist">
            <span class="material-symbols-outlined">close</span>
          </div>
        `;

        if (!titleCache.has(id)) {
          fetchVideoTitle(id).then(t => {
            if (t) {
              const el = document.getElementById(`itemTitle_${id}`);
              if (el) el.textContent = t;
            }
          });
        }

        item.addEventListener('click', (e) => {
          if (e.target.closest('.drag-handle') || e.target.closest('.delete-item-btn')) return;
          if (isCurrent) return;

          videoList = modalWorkingList.map(x => ({ ...x }));
          closeModals();
          playVideo(id);
        });

        const delBtn = item.querySelector('.delete-item-btn');
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          modalWorkingList.splice(index, 1);
          renderPlaylistModal();
        });

        item.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', index);
          item.classList.add('dragging');
        });

        item.addEventListener('dragend', () => {
          item.classList.remove('dragging');
          document.querySelectorAll('.playlist-item').forEach(el => el.classList.remove('drag-over'));
        });

        item.addEventListener('dragover', (e) => {
          e.preventDefault();
          item.classList.add('drag-over');
        });

        item.addEventListener('dragleave', () => {
          item.classList.remove('drag-over');
        });

        item.addEventListener('drop', (e) => {
          e.preventDefault();
          item.classList.remove('drag-over');
          const sourceIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
          const targetIdx = index;

          if (sourceIdx !== targetIdx) {
            const movedItem = modalWorkingList.splice(sourceIdx, 1)[0];
            modalWorkingList.splice(targetIdx, 0, movedItem);
            renderPlaylistModal();
          }
        });

        playlistItemsList.appendChild(item);
      });
    }

    addIdPlaylistBtn.addEventListener('click', () => {
      const input = prompt('Enter a YouTube Video ID or URL:');
      if (!input) return;

      const cleanId = extractYouTubeId(input);
      if (cleanId) {
        const source = fileNameBadge.textContent.trim() || 'Custom';
        modalWorkingList.push({ id: cleanId, sourceFile: source });
        renderPlaylistModal();
      } else {
        alert('Could not parse a valid 11-character YouTube video ID.');
      }
    });

    savePlaylistBtn.addEventListener('click', () => {
      const prevVideoId = currentVideoId;
      const prevIndex = videoList.findIndex(item => item.id === prevVideoId);

      videoList = modalWorkingList.map(x => ({ ...x }));
      closeModals();

      const stillHasCurrent = videoList.some(item => item.id === prevVideoId);

      if (!stillHasCurrent) {
        if (videoList.length > 0) {
          const nextTarget = prevIndex < videoList.length ? videoList[prevIndex].id : videoList[0].id;
          playVideo(nextTarget);
        } else {
          currentVideoId = null;
          if (playerInstance) playerInstance.stopVideo();
          document.getElementById('yt-player').style.display = 'none';
          placeholder.style.display = 'flex';
          updateBadges();
          updateNextButtonState();
        }
      } else {
        updateBadges();
        updateNextButtonState();
      }
    });

    exportPlaylistBtn.addEventListener('click', () => {
      const content = modalWorkingList.map(item => item.id).join('\n');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const activeTitle = fileNameBadge.textContent.trim() || 'playlist';
      a.href = url;
      a.download = `${activeTitle}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });