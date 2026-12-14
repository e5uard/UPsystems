# UPsystems
a personal media place where you navigate connected files and folders into channels, preserving the context.

# UserPlace

A visual library for Mac files, links and notes. One original can have several uses. Each use gets its own explanation.

## Try this first

1. Open the **orange radio** in Industrial Design. The note is about the handle.
2. Select **Eyes-free controls** under *Also in*. Watch the note change while the photo stays still. Edit that note. Select **Color Studies**, then come back. Earlier wording is under *Earlier notes*.
3. Click the channel name below *Why here?* to see the radio beside the tuning sound, design question and reading that inform the interaction. Press Escape to return.
4. Type **ivory dial** into Search. Open the result. The matching connection explains the choice of color, even though neither word is in the filename.
5. In **Folders**, open Studio. Toggle **Subfolders** to switch between child folders and one continuous grid. Open the audio or video under Tests. Use the arrow keys to move between assets.
6. Select **My library** at the bottom left for a clean start. Turn **Include examples** back on whenever you like. This switch hides or shows sample items in the same library. User-created items remain visible.

## Get running

**Mac app** — Extract the zip and open UserPlace.app on macOS 13 or later. This experimental universal build has an ad hoc signature and has not been notarized by Apple. The OS may prevent it from launching. For a build compiled with your own Mac SDK, use the source archive. The app does not replace Finder or register as the default viewer for your files.

**Source build** — On macOS with Xcode Command Line Tools installed, run `bash Build.command` inside the extracted UserPlace directory. It compiles the AppKit host for your current Mac, copies the bundled interface and media, and ad hoc signs and verifies `build/UserPlace.app`. No package install, API key or account is required. The source targets macOS 13 or later.

**Browser version** — Open `web/index.html` in a recent browser or serve the web directory on localhost. A stable site origin provides more predictable browser storage. The hosted version includes downloads in Settings. Notes, file names and connections use local browser storage. Browser file inputs supply temporary read access, so reconnect your selections after a reload for previews. The Mac app has a separate library.

## Work with your collection

- Choose **Add** to reference files, a folder, a link or a note. Starting inside a channel connects new blocks there. For existing material, choose **Add → Connect existing**. A new channel created inside another is connected to that channel. A folder scan performed inside a channel connects the files present during that scan.
- A channel can be as broad as *Print*, as specific as *Bedside radio*, or as temporary as *Thursday critique*. It can reference another channel. A reference does not create copies or recursively inherit the other channel’s notes.
- Use **I** to see a selection's context. Edit *Why here?* in place. Earlier notes are captured per edit session. A disconnect removes only that relationship and its note history. The short-lived Undo button restores it.
- In the grid, use the sliders to choose the visible file types and caption detail. In the folder title menu, switch locations or refresh a Mac folder after moving or downloading files. The browser has a reconnect action instead.
- In the Mac context panel, **Copy file** places the original file URL on the pasteboard. **Reveal in Finder** selects the source. **Open** hands common media and document types to macOS. Other formats are revealed for you to choose the application in Finder.
- **Copy reference** takes a readable name, source or text, and the current reason, ready to paste into a brief. With a channel open, Settings offers a Markdown export of its direct members.
- **JSON export** contains names, locations, channel descriptions, current and earlier reasons, links and note bodies. It excludes original file bytes. Review private paths and earlier notes before sharing. Import merges by ID, keeping existing records and existing versions of the same connections. Importing JSON grants no file access. Files may need to be added again. Avoid treating the export as a backup of the originals.
- The example photos are generated studies. The posters, video, test sounds, code and notes were made for this demo. They are illustrative examples, with no claims about real product models or the user's own activity. Inter and Lucide licensing is included.

## Shortcuts

| Action | Key |
| --- | --- |
| Move selection | Arrow keys |
| Enter or go up a level | Return or ⌘↓, then ⌘↑ |
| Preview selection and return | Space |
| Context / Connect | I / C |
| Search | ⌘K or / |
| Back / Forward | ⌘[ / ⌘] |
| Channel rows / Grid / List | 1 / 2 / 3 |
| Grid size | – / + |
| Settings / Shortcut help | ⌘, / ? |
| Close a layer or go back | Esc |

## Storage and boundaries

The macOS host stores **library.json** and **locations.plist** inside `~/Library/Application Support/UserPlace/`. The latter maps native file IDs to explicit selections. These are local, readable files. Keep them private. Preferences and the most recent view may also be present in local WebKit storage. The app does not upload files, monitor unrelated apps, or take screenshots. Opening an external link hands the URL to the default browser. A requested iCloud download is handled by macOS.

The Mac index reads regular files and skips hidden entries, packages inside folders and symbolic links. Add a directory itself to browse its tree. Dropping several directories together groups them under Selected files. Refresh is manual. Identity uses the file number and birth time so a typical rename within an indexed folder can keep its connections after refresh. Replacements, moving between volumes, overlapping roots, re-saving by atomic replacement, or changing cloud-provider identity can require reconnection. Missing files retain their notes. This version has no automatic relinking across machines or ongoing bidirectional sync.

Cloud-only files are intended to show a placeholder until a download is requested. Provider behavior can vary. Images, PDFs and other supported files use Quick Look representations on the Mac. Code and text previews read up to 160,000 bytes. Audio and video above 32 MiB should be opened in the default application. Browser preview support depends on installed codecs. Notes and links you author in UserPlace are part of the library, so export them for use elsewhere.

## Verification

The shared interface was tested under headless Chromium and WebKit on Linux, including file selection, subfolders, search by connection, multiple meanings, persistence, keyboard navigation and JSON export. A 50,000-entry simulated library exercised the windowed grid. This did not measure cold Mac filesystem access or iCloud. The universal binary was cross-compiled. Its per-page and bundle resource hashes were checked. No Apple Developer ID is embedded. The macOS host, trackpad response, system dialogs, iCloud handling and install behavior still require on-device validation.

Read **Design.md** for the thinking behind the model and the next tests.
