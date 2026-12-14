# What UserPlace should remember

Imagine a small museum with a storeroom and a changing exhibition program. A radio has an accession number and a shelf. In a show about portability its label explains the handle. In a show about accessibility the same radio sits beside an audio recording and a question about tuning by touch. The museum keeps both labels after the shows close.

That is the closest parallel for UserPlace. A filename helps someone locate the radio. An exhibition label helps them carry a specific thought forward. The distance between finding a file and remembering what to do with it is the problem worth solving.

## Three questions that look like one

**Where is it?** A file has a location and a lifecycle. Finder and the file provider already manage those. A contact sheet can make an unfamiliar folder legible by showing its contents, including across nested folders. Leave naming, editing and storage to the applications that already do them.

**Why did I keep it?** A block can be an original file, a URL or a written observation. Preserve the source and time of capture automatically when available. A person may be in a hurry, unable to explain their interest, or wrong about what will matter. A blank explanation is useful. It leaves space for later interpretation.

**Why is it here, today?** Save a note on the connection between a channel and a block. This lets two interpretations coexist, including contradictory ones. A reference for one proposal may be a counterexample for another. When the thinking changes within one project, keep the old wording and its date. That is a different event from making a new connection elsewhere.

## A small model

| Record | What it owns | Example |
| --- | --- | --- |
| Source | Physical location, file identity, availability | Objects/Audio/Portable radio.jpg |
| Block | One addressable item and its provenance | The radio photograph |
| Channel | A purpose and a selection of blocks or other channels | Can I use this in the dark? |
| Connection | The specific use, when it was made and changes to the explanation | The two knob sizes are distinguishable by feel. |
| View | How a person got here and what they were looking at | A search, a selected block, the active note and scroll position |

A project is a channel with an outcome. A topic can start as a filter and earn a channel when someone has a reason to arrange things together. For example, *3D* may describe a file format, a technique or the subject of a photograph. A required category would force a decision too early. If *How do we show depth without shadows?* becomes a real investigation, give it a channel and let a photograph, a shader and a motion study sit together.

There is no compulsory organization or project above channels. In a future team edition an organization would control ownership, access and retention. A connection would have an author and visibility. Access to a public channel should never reveal another person's private label on the same file. This build is single-user.

A channel inside another channel is a reference. Its own description stays the same, and the parent can say why it belongs. Local notes never cascade through the graph. That rule prevents unexpected edits, infinite expansion and accidental mixing of contexts.

## The useful loop

**Save.** Add a file to a channel from the project you are working on. Its path, time and channel are already known. Ask for the one thing the computer cannot infer, optionally. “Why here?” is enough.

**Return.** Search for a phrase you remember, such as *ivory dial*. Open the matching block with the relevant note. Switch to another interpretation without replacing the image. Follow the channel title to see what was beside it. Back should restore where you came from.

**Use.** Copy the original to another app, paste a reference into a brief, or export the channel as a reading list. A meaningful next step would be a reverse link from the finished artifact to the references that changed it. That would make it possible to distinguish “I collected this” from “this influenced the work.”

**Revise.** Edit the current reason when your understanding changes. Connect a second time when a different project calls for it. Keep the two actions separate. In a later version, allow precise anchors such as 0:12 in a clip, a page in a PDF or a line range and revision in code. These are future features.

## What the references contribute

- [Are.na](https://www.are.na/about) lets existing content participate in new contexts. Its channel rows make the surroundings available at a glance. UserPlace makes the reason for a particular placement independently editable. Following one relevant connection at a time is enough for the first version.
- [Noah Oh’s Palit](https://noaoh.com/work/palette) is a strong starting model for capture. A color retains evidence of where it was found. Generalize that relationship, and let people move from an uncluttered grid to names and explanations. Each medium needs its own useful preview. A hue ranking has no universal equivalent for a mixture of sound, code and documents.
- [Benji Taylor’s Family Values](https://benji.org/family-values) describes gradual disclosure, continuous transitions and delight. In UserPlace the context panel changes alongside the object. Add and Connect are brief, dismissible actions. Returning from a preview brings back the selection.
- [Jordan Golson’s account of the Ferrari Luce](https://www.prndlcars.com/p/what-they-copied-ferrari-luce-jony-ive) asks which actions people should be able to operate by feel. Spatial navigation, preview and connection have stable keys. The interface should still work with sound disabled.
- The supplied Artifacts and Mercury OS frames suggest keeping the working thought and its materials together across time. The supplied FFFinder video stills motivate folder switching, browsing through nested folders, a large isolated preview and a route back to Finder. The [linked video](https://www.youtube.com/watch?v=sMUVKn9jMQ0) itself was inaccessible here, so there is no claim about its audio or timing.

## Folder in focus

A click isolates a file. Arrow keys move through that folder and Escape returns to the selected item. Context opens on request. The number under each image is its position in this view. The orange dot identifies the current collection or connection. The grey divider turns blue during interaction.

A channel begins with a sentence in a different voice from its controls. An empty or generic description can have a proposed question, explicitly marked as a draft. The editor keeps the source wording. A draft reason belongs to the connection. When the same file serves two purposes, each note remains independent. Kept with lets a person follow visual neighbours from that channel while staying inside the current results.

## Browsing and listening

The route across the top is the navigation. Each earlier name opens that level. Search, Add and the menu sit on the same line. A channel shows its first few blocks at their own proportions. The grid keeps the original proportions on a neutral canvas. The small number at the right of a caption matches the position shown in the viewer. The resource and its notes share one viewer. Changing the selected connection leaves the image still while the title, explanation and marked detail change.

The spacing and tonal scale draw on the public [Are.na channel](https://www.are.na/gustav-bodin/cleana-items) and [profile](https://www.are.na/gustav-bodin) layouts. UserPlace looks for Univers locally and falls back to Helvetica Neue, Helvetica or Arial. Connections stay personal. Their notes and dates take the place of public comments and social metadata.

The tick between images is the reference sound. Shorter impacts acknowledge selection, scrolling and resizing. Connecting a block gives a double contact. Settings controls sound and Mac trackpad feedback separately.

A channel can start with one sentence. When the proposal changes, the original question stays in the purpose history. Each new connection remembers the purpose at the time. The shared count lets someone ask which files link two investigations and switch between their different reasons for keeping a file. A point on a photo belongs to that connection. Its position follows the photo when the window changes size.

## How to decide whether to keep building

1. **Delayed recall.** Ask someone to collect 20 mixed references for two real projects. A week later give them only a remembered reason. Compare the time to find the original *and explain its intended use* against their existing workflow.
2. **Conflicting interpretations.** Have them reuse one source for opposite purposes. Can they edit one label with confidence and recover the other without copying a file?
3. **Resumption.** Interrupt work, then ask them to pick up the exact decision in progress. Count how many folders or apps they reopen just to reconstruct context.
4. **Exit.** Remove UserPlace from the workflow. Can they open their original files and understand an exported brief without it?
5. **Performance.** Test cold and warm starts on 1,000, 10,000 and 100,000 real files on local SSD, external disk and partly evicted iCloud Drive. Measure time to first useful content, input latency, frame times, memory, accidental downloads and recovery offline. Keep the expensive work cancellable and prioritize the visible selection. The target is a responsive interface even when a particular file is slow.

The current prototype has bounded rendering, background folder enumeration on the Mac and a small thumbnail cache. A production version needs an incremental indexed store, reliable identity reconciliation, provider-aware change tracking, cancellable thumbnail requests, full media streaming and real hardware measurements. A graph visualization or automatic classification can wait until the tests show a need.
