# YouTube Queue & Playlist Builder

###### :robot: Made by Clankers with Heavy Guidance :robot:
##### BTW I phoned it in and had the robots write the README before proof-reading and making my own modifications.  I promise more effort was made for the app itself.

---

&raquo; [LIVE LINK](https://ytpl.app) &laquo;<br>
&raquo; [BACKUP LINK](https://david-salyer.github.io/ytpl) &laquo;

A lightweight, minimalist, client-side web application for building, managing, and playing custom YouTube video queues from plain text files, nested directories, or pasted lists—with zero accounts, cookies, or backend dependencies.

---

## Features

* **Multiple Loading Methods:** Load a single `.txt` file, upload an entire folder of modular playlist files, or paste raw video IDs/URLs directly into the browser.
* **Modular Playlist Syntax (`@` Includes):** Combine multiple `.txt` files into a master `playlist.txt` queue using `@ Filename` directives, complete with `#` and `//` inline comment support.
* **Flexible Input Parsing:** Automatically extracts 11-character YouTube video IDs from standard URLs, `youtu.be` shortlinks, Shorts, Embeds, Live links, or raw IDs.
* **Interactive Queue Manager:** Click the top-right counter (`1/10`) at any time to drag-and-drop reorder videos, jump to a specific track, add/remove items, or export your modified queue back to a `.txt` file.
* **Distraction-Free Theater Mode:** Toggle UI overlays with `ESC` or expand the player viewport to fill the window.
* **Keyboard & Macropad Friendly:** Built-in global hotkeys for playback, seeking, volume, and track skipping with automatic iframe focus recovery.

---

## Getting Started

1. **Open the App:** Click anywhere on the player screen or click **Load ID List** in the bottom-left corner.
2. **Choose Your Source:**
   * **Upload Single `.txt`:** Select a single text file containing YouTube URLs or IDs.
   * **Upload Folder:** Select a directory containing a master `playlist.txt` file and any referenced sub-files (see *Playlist Formatting* below).
   * **Paste Plain Text:** Paste a list of links or IDs directly and optionally assign a custom display title.
3. **Download Example:** Click **Download Example** inside the Load modal to grab `example.zip` and test a pre-configured multi-file folder structure.

---

## Playlist File Formatting

Playlist files are standard `.txt` files with one entry per line. Blank lines and comments are ignored automatically.

### Supported Formats & Comments
You can mix raw video IDs, full YouTube URLs, and comments (`#` or `//`) freely:


```text
# You can add comments here like this...

umhKcl1Z52I    // ...or down here like this
https://www.youtu.be/q5-cZIpldFk
https://www.youtube.com/watch?v=K3tDinkpIrA
```

### Multi-File Folder Structure (`@` Includes)
When using **Upload Folder**, the app looks for a master file named `playlist.txt` (or the first `.txt` file containing `playlist` in its name) and resolves any `@` references recursively:

*You must upload the folder that contains both the playlist.txt file and the .txt files that are being referenced by the @ include.  Uploading playlist.txt as a standalone .txt will only play any video IDs referenced in that file directly, and will not be able to link to the included files.*

`playlist.txt` contents:
```text
# You can @ any .txt files in the same directory as the playlist.txt file

@ Video Games      // Includes "Video Games.txt"
@ Animations       // Includes "Animations.txt"
@ Music            // Includes "Music.txt"
```

*Note: File extensions (`.txt`) are optional in `@` directives, and circular references are safely ignored.*

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` or `K` | Play / Pause |
| `Left Arrow` / `Right Arrow` | Seek backward / forward 5 seconds |
| `J` / `L` | Seek backward / forward 10 seconds |
| `Up Arrow` / `Down Arrow` | Increase / Decrease volume by 5% |
| `[` or `Shift + P` | Previous video in queue |
| `]` or `Shift + N` | Next video in queue |
| `ESC` | Toggle UI overlays (or close open modals) |