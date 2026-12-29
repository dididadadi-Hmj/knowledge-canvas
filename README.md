<div align="center">

# Knowledge Canvas

**Map a research field. Follow a connection. Open a board to see how a method works.**

[Download ZIP](https://github.com/dididadadi-Hmj/knowledge-canvas/archive/refs/heads/main.zip) · [Quick start](#quick-start) · [Explore the demo](#explore-the-demo) · [User guide](docs/guide.md) · [Backups](#backups-and-migration)

![Classical Geometry expands, two neighboring nodes move down with their connections, and all three return to their original positions.](docs/motion.gif)

**Compact → Full → Compact**<br>
Nearby nodes make room as you read. Lines and labels follow them back into place.

Windows · PowerShell 5.1 · HTML, CSS & JavaScript · Local storage

</div>

Knowledge Canvas is a visual notebook that runs in your browser. Trace how ideas evolved, label each connection with the problem a method solved, and keep papers and figures next to your notes. Any node can lead to another infinite canvas.

## Quick start

1. [Download the ZIP](https://github.com/dididadadi-Hmj/knowledge-canvas/archive/refs/heads/main.zip) on Windows. Extract the entire archive to a folder you can write to.
2. Double-click **`Start.cmd`** in the project root. Keep the PowerShell window open while you work. Your browser opens [the local canvas](http://127.0.0.1:17836/).
3. Try the 3D Reconstruction demo. Double-click empty space to add a node or double-click existing text to edit it.
4. Wait for **Saved** before closing the tab and the PowerShell window. Start the app again to pick up where you left off.

No account, package installation, or build step is required. The canvas and your local attachments work offline. External links need an internet connection.

> [!TIP]
> To preview the example, open `app/index.template.html` directly from the extracted folder. In this mode, changes stay in the browser. Use **`Start.cmd`** to save edits to your working HTML file.

### Workspace

![The 3D Reconstruction board in Knowledge Canvas, with the board tree and favorites on the left, a canvas toolbar, and a minimap in the lower right.](docs/workspace.jpg)

Switch boards in the sidebar, or click the minimap to jump across a large board. To reproduce the animation, hover over **Classical Geometry** in the middle column. Choose **Compact**, then **Full**, then **Compact** again. Watch the two nodes below it and the **Antialiasing** and **Training speed** connections on the right.

The GIF slows down each transition for clarity. To disable motion, go to **Board settings → Animate node transitions**.

## Explore the demo

The example contains **4 boards, 17 nodes, 14 connections, and 3 illustrations**. Start with a question. Why did Mip-NeRF and Instant-NGP take different approaches to improving NeRF?

1. **Compare the branches.** Press <kbd>F</kbd> to fit the board. Follow the two lines from **Neural Radiance Fields**. Mip-NeRF addresses aliasing across scales. Instant-NGP speeds up training.
2. **Read the details.** Hover over a node and choose **Full** to reveal the notes. Switch back to **Preview** to restore the layout.
3. **Follow the process.** Open the child board for **Neural Radiance Fields** and follow **Ray Sampling → Field Queries → Volume Rendering**. Use the path at the top to return.
4. **Add a note.** Select a phrase and press <kbd>Ctrl</kbd> + <kbd>B</kbd> to emphasize it. Use **Paper** to attach a PDF.

<details>
<summary>View the static 3D reconstruction map</summary>

![Three approaches to 3D reconstruction and their connections to COLMAP, Mip-NeRF, Instant-NGP, and 2DGS](docs/overview.svg)

</details>

| Approach | Inside the child board | Related projects |
| --- | --- | --- |
| Classical Geometry | Feature Matching → Sparse SfM → Dense MVS | [COLMAP](https://colmap.github.io/) |
| Neural Radiance Fields | Ray Sampling → Field Queries → Volume Rendering | [NeRF](https://www.matthewtancik.com/nerf) · [Mip-NeRF](https://jonbarron.info/mipnerf/) · [Instant-NGP](https://nvlabs.github.io/instant-ngp/) |
| 3D Gaussian Splatting | Initialization → Projection and Blending ⇄ Density Control | [3DGS](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/) · [2DGS](https://surfsplatting.github.io/) |

## Features

| Task | How it works |
| --- | --- |
| Organize ideas | Nest boards in the sidebar, give individual nodes child boards, and reference the same note across boards. |
| Map relationships | Drag from a node’s edge to create as many connections as you need. Set labels, arrows, colors, line weight, dashes, and curvature. |
| Adjust reading depth | Switch between Compact, Preview, and Full. Show or hide the title, summary, and content independently. Cards and labels resize to fit their text. |
| Highlight a phrase | Style selected words with a different font, size, color, bold, italics, or underline. |
| Work with figures | Paste or drop images, click to enlarge, scroll to zoom, and drag to pan. Crop freely or use a fixed ratio. Restore the original or change the display width at any time. |
| Attach sources | Add URLs, files, folders, and papers. A linked PDF opens in a new tab from the local copy. |
| Find and recover work | Search across boards, star nodes, and navigate with the minimap. Undo or redo edits, export JSON backups, and get a warning if another tab saves first. |

### Shortcuts

| Keys | Action | Keys | Action |
| --- | --- | --- | --- |
| <kbd>Space</kbd> + drag | Pan | <kbd>F</kbd> | Fit to view |
| <kbd>N</kbd> | Add a node | <kbd>L</kbd> | Draw a connection |
| <kbd>I</kbd> | Insert an image | <kbd>Ctrl</kbd> + <kbd>K</kbd> | Search |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Ctrl</kbd> + <kbd>Y</kbd> | Undo / redo | <kbd>Ctrl</kbd> + <kbd>S</kbd> | Save now |

## Backups and migration

On first launch, the local service copies the demo template to `app/index.html`. Future edits go into this working file. **Copy the entire project folder when moving to another computer** so relative paths to images and papers keep working.

| File or folder | Purpose |
| --- | --- |
| `app/index.html` | Your boards, notes, positions, formatting, and attachment references |
| `app/figure/` | Original images, created on first import. Crop settings live in the board data. |
| `app/paper/` | Local PDF copies, created when you attach a paper |
| `app/index.template.html` | The original, editable 3D Reconstruction demo |
| `app/server.ps1` | The loopback service for saving, file selection, and attachment access |
| [`docs/guide.md`](docs/guide.md) | Editing instructions, file limits, and links to the example papers |

> [!IMPORTANT]
> JSON backups contain paths to local attachments. Keep the files alongside your backup. Absolute links to other files and folders may need updating after a move. Importing JSON replaces the current boards, so export a backup first.

Git ignores the working HTML file, imported images, PDFs, and JSON backups by default. The demo includes [links to seven papers](docs/guide.md#paper-sources). Download the PDFs you want and attach them from the corresponding nodes.

## Troubleshooting

<details>
<summary><strong>The launcher closes or no page opens</strong></summary>

Check that the whole ZIP was extracted, the folder is writable, and the service window shows no errors. If Windows blocks a downloaded script, verify the source and inspect the script before unblocking the ZIP in its Properties dialog and extracting it again.

</details>

<details>
<summary><strong>How can I use another port?</strong></summary>

Wait for your changes to save and close the service for this project. Open Windows PowerShell in the project root and run the following command.

```powershell
powershell.exe -NoProfile -STA -ExecutionPolicy RemoteSigned -File .\app\server.ps1 -Port 17840
```

</details>

<details>
<summary><strong>How can I start with a blank board?</strong></summary>

Click the plus button next to **My boards**. Your new top-level board starts empty, and the demo remains available in the sidebar.

</details>

<details>
<summary><strong>How can I restore the original demo?</strong></summary>

Extract a fresh copy of the project to a new folder. Close the running service after your work is saved, then launch the new copy. Your original notes stay in the first folder.

</details>
