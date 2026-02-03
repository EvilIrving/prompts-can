# somebash

Personal collection of useful scripts - Bash / Python / JavaScript

## Project Structure

```
somebash/
├── mac/                    # macOS setup
├── media/                  # Audio/video tools
├── scraper/                # Scraping scripts
├── file-utils/             # File utilities
├── podcast-summarizer/     # AI summarization tool
├── python.md               # Python quick reference
├── whisper.md              # Whisper deployment guide
├── ytdlp.md                # yt-dlp guide
└── .gitignore              # Git ignore rules
```

---

## mac/ - macOS Setup

| File | Description |
|------|------|
| `init.sh` | Interactive one-click initialization |
| `macos-setup-guide.md` | Detailed setup guide |
| `Brewfile` | Homebrew package manifest |
| `vscode-extensions.txt` | VSCode extensions list |

```bash
cd mac
chmod +x init.sh
./init.sh
```

---

## media/ - Media Processing

| File | Description |
|------|------|
| `batch-fix-metadata.sh` | Batch fix video metadata (FFmpeg) |
| `merge-video-guide.md` | Video merge & compression commands |
| `xiaoyuzhou-downloader.js` | Xiaoyuzhou podcast downloader (Tampermonkey) |

```bash
cd media
chmod +x batch-fix-metadata.sh
./batch-fix-metadata.sh
```

---

## scraper/ - Data Scraping

| File | Description |
|------|------|
| `zhipin-job-scraper.py` | Boss Zhipin job scraper |
| `json-writer.py` | JSON writer utility |

```bash
cd scraper
python zhipin-job-scraper.py
```

---

## file-utils/ - File Utilities

| File | Description |
|------|------|
| `batch-rename-ext.sh` | Batch rename file extensions |

```bash
cd file-utils
chmod +x batch-rename-ext.sh

# Rename all files in current directory to .png
./batch-rename-ext.sh png
```

---

## podcast-summarizer/ - AI Summarization

Podcast and video summarization using Whisper + Claude API.

| File | Description |
|------|------|
| `smart_podcast.py` | CLI entry point |
| `summarizer/` | Python package |

**Features:**
- 4 input modes: URL, local file, stdin pipe, inline text
- 3-stage pipeline: Download → Transcribe → Summarize
- Auto language detection

**Dependencies:**
- yt-dlp, FFmpeg, Whisper, ANTHROPIC_API_KEY

---

## Documentation

| File | Description |
|------|------|
| `python.md` | Python environment quick reference |
| `whisper.md` | Whisper local deployment guide |
| `ytdlp.md` | yt-dlp subtitle & audio extraction |

---

## Dependencies

- **Shell**: Bash / Zsh
- **Python**: Python 3.x, requests
- **Video**: FFmpeg
- **Browser**: Tampermonkey

## License

MIT
