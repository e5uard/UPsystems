# UPsystems · UserPlace 0.5

UserPlace is a local workspace for following an idea into the world. Find a reference where you left it. Compare it with something else, try a change, and come back with a result or another person's account. You decide what to do next.

## Studies

Open a file and press **S** or choose **Studies**. From the library you can also turn through pictures in your current view, choose a reference or write with no file attached. The overlapping leaves open the same workspace on a phone.

1. Choose **Compare** to put two things side by side. **Swap** reverses them. **Mark** places a point on a picture. Remove either with ×. All of this is temporary until you write and keep an entry. Click a caption for its source.
2. **I noticed** lets you write what happened. **I wonder** leaves a question open. **I want to** records an intention. **I’ll try** keeps an attempt, its expected result, what might change your mind and the circumstances. Only the main thought is required. The menu above your text offers other kinds, including a plain note.
3. Choose **Record result** on the attempt. You can replace the pictures with a new one from the library. Your original expectation stays visible. To add a correction, another interpretation or contrary evidence, choose **Respond** and change **Follows** to the relationship you mean. You can follow the link in either direction.
4. **Review** brings together the questions, claims, attempts, results, challenges, decisions and alternatives. Selecting an entry takes you back to its place. Set or revise an intention here when the purpose shifts. A decision can change direction, pause or stop. A **Next step** stays in view until later action. Leave it empty if you are just exploring.
5. The **Studies** menu searches across studies and lists unfinished drafts. Open a file’s **Context** to return to the studies that used it. **Esc** returns to the library. Closing a study keeps its text draft on that device. **New study** starts another. **…** saves the current study as readable text or deletes it from this device.

## Ask someone about one entry

Use **Ask someone**. Read and edit the excerpt, ask your question and optionally include one re-encoded preview, up to 800 pixels on its longest side. Check it for sensitive details. The full frame and its mark are visible. The invitation includes a random reply code. It omits filenames, paths, the rest of the study and your private notes unless you include them in the text or image.

Save **Invitation.html** and give it to the person yourself. They can open the file in a browser offline, write a perspective, and return **Reply.json**. As with other downloaded HTML files, only open invitations from trusted senders. Use **Exchange → Read a reply** on the original device and browser profile. Review the content before keeping it. Responses use the name the contributor supplies. The app cannot authenticate the name or establish that a statement is true. This is asynchronous exchange by file. There is no live server for collaboration, no remote access to your library and no recall of copies you give away.

## Files and channels

1. Unzip the download, move **UserPlace.app** to Applications and open it. The source build starts in **Folders**. Choose **Add → Add folder** or drop it from Finder. UserPlace reads the originals in place.
2. Select **Hide nested files** for a folder-by-folder view. Select **Include subfolders** for a single grid. Click a name in the path to go back to that level.
3. Open an image and use the arrow keys to browse. **I** hides or reveals context. **Connect →** lets you choose or create a channel. Write a reason or leave it blank.
4. Connect that same image to a second channel. Open **Context** and click either channel in **Connections** to switch between notes. Click the channel name above the note to visit it. Press **⌘K** to search for a phrase from a note.
5. The current folder name opens a switcher. Search stays in that folder until you choose **Entire library**. Click **Folders** at the bottom to return from a channel. **…** opens display settings and keyboard shortcuts.

## Personal edition

The personal build includes a private snapshot of public Are.na references with optimized previews. It works offline. Open **Context** to read the suggested reason, then **Origin** to return to the block or source online. **Kept with** shows other images from that channel in your current results. The short captions and draft questions are interpretations. The imported description remains in the channel editor. A draft can be edited locally without changing anything on Are.na. The browser and Mac app keep independent edits.

The public source starts with a blank library. It includes no personal snapshot or previews.

## Keep the context

- In a channel, click the sentence at the top or **… → Edit channel** to describe an observation, intention or proposal. One sentence is enough. Earlier versions remain available when you edit again. Each new connection records the purpose at the time.
- Open a connected image and click **Mark a detail**. Click the part you care about. **Edit title & note** names it for this channel. The original filename stays intact.
- In **Origin** add a source and creator. This credit follows the block into every channel. Set a signature in Settings to identify who saved future items. UserPlace records how you added a file, its available location and the time. A webpage behind a downloaded image needs to be supplied by you.
- Open **Connections** and click a shared count to filter to the intersection of two channels. Click again to return. Use **… → Filter and captions** to go from images to titles, reasons and origins. **Resume** reopens the last file viewed in this channel.
- Drag the grey separator, focus it and use the arrow keys, or double-click to reset. Sound and supported trackpad feedback have separate switches in Settings. Univers is used when installed. The app falls back to Helvetica Neue, Helvetica or Arial.

## Get running

**Mac app** — Extract the zip and open UserPlace.app on macOS 13 or later. This experimental universal build has an ad hoc signature and has not been notarized by Apple. The OS may prevent it from launching. For a build compiled with your own Mac SDK, use the source archive. The app does not replace Finder or register as the default viewer for your files.

**Source build** — On macOS with Xcode Command Line Tools installed, run `bash Build.command` at the root of this repository or inside the extracted UserPlace directory. It compiles the AppKit host for your current Mac, copies the bundled interface and media, and ad hoc signs and verifies `build/UserPlace.app`. No package install, API key or account is required. The source targets macOS 13 or later.

**Browser version** — Open `web/index.html` in a recent browser or serve the web directory on localhost. A stable site origin provides more predictable browser storage. The hosted version includes downloads in Settings. Notes, file names and connections use local browser storage. Browser file inputs supply temporary read access, so reconnect your selections after a reload for previews. The Mac app has a separate library.

## Work with your collection

- Choose **Add** to reference files, a folder, a link or a note. Starting inside a channel connects new blocks there. For existing material, choose **Add → Connect existing**. A new channel created inside another is connected to that channel. A folder scan performed inside a channel connects the files present during that scan.
- A channel can be as broad as *Print*, as specific as *Bedside radio*, or as temporary as *Thursday critique*. It can reference another channel. A reference does not create copies or recursively inherit the other channel’s notes.
- Use **I** to see a selection's context. Edit *Why here?* in place. Earlier notes are captured per edit session. A disconnect removes only that relationship and its note history. The short-lived Undo button restores it.
- In the grid, use **… → Filter and captions** to choose the visible file types and caption detail. Use the folder name to switch locations. Choose **…** to refresh a Mac folder after moving or downloading files. The browser has a reconnect action instead.
- In the Mac context panel, **… → Copy file** places the original file URL on the pasteboard. **Reveal in Finder** selects the source. **Open** hands common media and document types to macOS. Other formats are revealed for you to choose the application in Finder.
- **Copy reference** takes a readable name, source or text, and the current reason, ready to paste into a brief. With a channel open, Settings offers a Markdown export of its direct members.
- **JSON export** contains names, locations, channel descriptions, current and earlier reasons, links, notes and studies with accepted replies. Unfinished drafts and outstanding invitation records stay in local preferences. A merge extends matching study histories and keeps divergent histories separately. It excludes original file bytes. Review private paths and earlier notes before sharing. Import merges by ID, keeping existing records and existing versions of the same connections. Importing JSON grants no file access. Files may need to be added again. Avoid treating the export as a backup of the originals.
- Personal files are absent from this repository. The Lucide license is included.

## Shortcuts

| Action | Key |
| --- | --- |
| Move selection | Arrow keys |
| Enter or go up a level | Return or ⌘↓, then ⌘↑ |
| Preview selection and return | Space |
| Context / Connect | I / C |
| Open studies / Keep an entry | S / ⌘ Return |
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

The 0.5 interface was exercised under WebKit on Linux with a simulated Mac bridge. This did not measure cold Mac filesystem access or iCloud. The universal binary was cross-compiled. Its per-page and bundle resource hashes were checked. No Apple Developer ID is embedded. The macOS host, trackpad response, system dialogs, iCloud handling and install behavior still require on-device validation.

To run the context checks with Node and Playwright installed, run `node tests/context.cjs` and `node tests/studies.cjs` from the repository root. Set `WEBKIT=1` for WebKit or `TEST_URL` to test an HTTP server hosting `web/`. The checks use a temporary browser profile.

Read **Design.md** for the thinking behind the model and the next tests.
