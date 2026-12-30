# Knowledge Canvas user guide

[Getting started](#getting-started) · [Nodes](#editing-nodes) · [Attachments](#images-papers-and-links) · [Boards](#organizing-boards) · [Connections](#connecting-nodes) · [Shortcuts](#keyboard-shortcuts) · [Paper sources](#paper-sources)

## Getting started

1. Extract the entire project to a writable folder on Windows. Double-click **`Start.cmd`** in the project root. Your default browser opens [Knowledge Canvas](http://127.0.0.1:17836/). No additional packages are required.
2. Keep the PowerShell window open while you work. The first launch creates `app/index.html` from the bundled template. Each save updates the `graph-data` section of that file.
3. Wait for **Saved** in the upper-right corner before closing the browser tab and the PowerShell window.

### Saving and recovering changes

Opening an HTML file directly keeps edits in browser storage. To move those edits into your project, export a JSON backup from the **…** menu, run `Start.cmd`, then import the backup. You can also export JSON from **Board settings**.

> [!IMPORTANT]
> Importing a backup replaces all boards in the current project. Export a copy of any work you want to keep first.

Use one editing tab at a time. If you see a version conflict, export the current tab as JSON before refreshing. After you refresh, you can compare the saved version with your export. Check backups for private notes and local file paths before sharing them.

## Editing nodes

Double-click an empty area to create a node. Double-click text to edit that field. Drag a node to move it, drag its lower-right corner to resize it, or right-click it for more actions.

**Independent node titles must be unique across boards.** The check ignores capitalization and surrounding whitespace. If you enter a duplicate, the editor identifies the other board. Keep typing to make the title unique. Leaving the field with a duplicate restores the previous title. Blank titles are allowed. References share their source title, and board names are separate.

Generated titles and independent copies get a number such as `(2)` or `(3)` when needed. Existing duplicates in older projects are preserved. Importing a backup that introduces a new duplicate stops before replacing the current boards.

When you delete a node or board, or remove an image or paper, the local service checks all boards before deleting unused project files. See [Removing attachments](#removing-attachments) for recovery options.

### Choosing how much to show

With the selection tool active, hover over a node. The toolbar appears above the card or, when space is tight, below it. You can also choose a mode in the editor.

| Mode | What the card shows |
| --- | --- |
| **Compact** | Title |
| **Preview** | Title and summary |
| **Full** | Title, summary, content, and attachments |

For a custom layout, toggle **Title**, **Summary**, and **Content** independently. Hide all three to make an image or attachment card. Choosing a preset resets the visibility switches. Your text and formatting stay intact.

Cards grow to fit larger type and additional lines. As the text shrinks, the card can shrink back to the minimum size you set by hand. Press **F** to fit the board in the window.

### Making space for an expanded node

When you expand a node, nearby nodes move aside as needed. The connections, labels, and minimap move with them. Switch back to the original mode to restore the layout, even after reloading the page. If several nodes are open, collapsing one leaves enough room for the others.

- You can choose another mode while the transition is running. Turn off node animations in **Board settings** if you prefer instant changes. Knowledge Canvas also respects your system's reduced-motion preference.
- If you drag a displaced node, its new position becomes its home position.
- Locked nodes stay in place. If two locked nodes overlap, unlock one of them.

### Formatting text

**Format a selection.** Double-click a node and select text in the editor. When the toolbar shows the selection count, choose a font, size, or color. Use **Ctrl+B** for bold, **Ctrl+I** for italics, and **Ctrl+U** for underline. Repeat a shortcut to toggle it off. Clear the selection's formatting to restore the field defaults.

**Format a field.** Click the text on a card and choose the field in the toolbar. Set its font, size, weight, style, color, or alignment. The stacked-layers button applies the style to the same field across the current board. Fonts must be installed on your computer.

The canvas displays sizes from 8 to 120 px. The editor caps its preview at 40 px so you can still see the surrounding text.

**Summary** and **Content** support `**bold**`, backticks for inline code, and simple formulas such as `$x_i^2$`, `$\frac{a}{b}$`, and `$\sqrt{x}$`. The browser renders common symbols, subscripts, superscripts, fractions, and roots with MathML.

## Images, papers, and links

| Attachment | How to add it | Local storage |
| --- | --- | --- |
| Image | Use the image control in the editor, drop an image on a node, or paste it. | `app/figure/`, up to 24 MB per image |
| PDF | Click **Paper** or drop a PDF on the node. | `app/paper/`, up to 95 MB per file |
| Website | Enter the web address in the editor. | URL |
| File or folder | Enter an absolute path or browse for the item. | Path to the original item |

### How copies are named

Images and PDFs follow the node title. For a node called **NeRF**, two images might become `figure/NeRF.png` and `figure/NeRF (2).jpg`. PDFs use a separate sequence, starting with `paper/NeRF.pdf` and `paper/NeRF (2).pdf`.

If the node has no title, the first filename supplies the name for the batch. A mixed batch uses the first PDF. Characters that Windows disallows in filenames become underscores. Existing files are never overwritten. Importing the same file under the same title reuses the copy.

### Renaming a node

Launch the app with **Start.cmd**, edit the title and wait for **Saved**. The app renames existing project attachments and updates their relative paths. Undo and redo also synchronize on save. Clearing a title keeps the current filenames. Image order, widths, crops and custom PDF labels stay intact. Default PDF labels follow the new filenames. Web links and manually linked paths stay as entered.

When multiple nodes share a file, each title can have its own filename. Where possible, the app creates hard links to share disk space. Editing the underlying file affects all its hard links. Otherwise the app makes a separate copy. Reference nodes still share their source node's attachments.

The local server uses a map in `index.html` to resolve earlier media URLs. Windows shortcuts outside the app do not use this map. Leave file renaming to the app. If a file is locked, close the program holding it and retry the save.

### Removing attachments

Run **Start.cmd** to enable file management. After a removal, the next save deletes the imported file from `app/figure/` or `app/paper/` only when no node on any board still uses that path. With hard links, removing one filename leaves the other filenames usable. A message reports how many files were deleted or kept.

Removing a manual link leaves its target alone. The service never deletes the original file you imported from outside the project. Importing a backup does not clean up unrelated files.

Press **Ctrl Z** to restore the attachment and its file, or **Ctrl Y** to redo the removal. Undo is available during the current editing session. Use it before reloading, stopping the service or exceeding the undo history. The hidden `app/.canvas-undo/` folder holds files temporarily until the next save after their history expires or the service shuts down normally. A JSON export does not contain attachment data.

### Viewing and cropping images

The first image serves as the cover. Switch to **Full** to see all images.

- Click the cover or a thumbnail to open the viewer. Scroll or use the zoom buttons, drag to pan, and double-click to switch between actual size and fit to window.
- Choose **Magnifier** and point at small print or an equation to inspect it while keeping the whole image in sight. The lens samples the original image and turns off when you start cropping.
- To resize the image on the card, use the width slider in the editor. The adjacent reset button restores automatic sizing. Zooming in the viewer leaves the card unchanged.
- Choose **Crop** and move or resize the selection. Use a freeform crop or choose 1:1, 4:3, or 16:9. Apply the crop to save the selection. The original image stays intact, so you can adjust the crop or restore the original later.

### Opening papers and other files

Hover over a node and click its PDF button, or click the paper's name in **Full** mode. By default, the browser opens the local copy in a new tab.

To use WPS Office, launch **Start.cmd** and turn on **Prefer WPS for local PDFs** in **Board settings**. This applies to papers and linked local PDFs opened from cards or the editor. If WPS cannot start, the app uses the Windows default reader. Web links and Windows file associations stay unchanged. To open one paper in the browser, hold **Ctrl** while clicking the PDF button or paper name on its card. Opening `index.html` directly always uses the browser for papers.

Open a linked file or folder from the editor or the expanded card. Windows uses its default application for common images, Office files, and linked PDFs unless you enable the WPS option for PDFs. Other file types appear in File Explorer. Update any absolute paths when you move the original files.

### Moving a project

Copy the **entire project folder**, including the program files, `app/index.html`, and any `app/figure/` and `app/paper/` folders. HTML and JSON backups store relative paths to imported images and PDFs. You need the files themselves to open them on another computer.

## Organizing boards

- Use **+** beside **My boards** to create a top-level board. Use **+** beside a board name to create a child. Boards created in the sidebar start without a linking card.
- Click the arrow beside a board to expand or collapse its children. The double arrows in the heading expand or collapse the entire tree.
- Use the up and down arrows to move through the tree. Left and right collapse or expand branches and move between parents and children. Press **Enter** to open the selected board.
- Drag the sidebar's right edge to resize it. Double-click the edge to restore the default width.
- Drop a board onto another board's name to move the whole branch under it. Drop between rows to reorder boards or onto **My boards** to return a branch to the top level. The right-click and **…** menus offer the same operations.
- Right-click a board name and choose **Delete board**, or right-click blank space on the canvas and choose **Delete current board**. Check the name and counts before confirming. Child boards move to the top level. Deleting another board leaves your current view in place. Press **Ctrl+Z** to undo. At least one board must remain.

Moving a board preserves existing links from cards. Breadcrumbs, search results, and the board switcher follow the new hierarchy. Use **Ctrl+Z** to undo a move.

### Child boards and references

Right-click a node to create a child board. Repeat at any depth. Use **Child board** on the card to enter it, then return through the breadcrumbs or sidebar. The editor can also link an existing board or detach a child into a top-level board.

Use the upper-right **…** menu to reference an existing node. References share text, inline formatting, images, and links. Each instance has its own position, size, field visibility, field styles, and connections.

## Connecting nodes

Hold **Space** and drag to pan, scroll to zoom, or click the minimap to jump to a location. If the sidebar is collapsed, reopen it with the upper-left button.

### Read the whole map

Press **F** to fit the existing layout in the editor. Below 63% zoom, cards prioritize readable titles. Zoom back in to see the original text formatting and media.

Press **G** or click **Overview** beside the zoom controls to use the whole window. The overview spaces titles apart and includes images and summaries when space permits. Hover over a node to highlight its connections and preview its contents. Click to focus that node in the editor, or press **Esc** to return to your previous view. Opening the overview leaves saved positions and font sizes unchanged.

1. Drag from a dot on a node's edge to another node. Alternatively, press **L**, then click the source and destination. You can add multiple connections to the same node.
2. Click a line or label to edit the text, color, thickness, dash pattern, arrowheads, endpoints, and curvature.
3. Labels grow with the font size and preserve manual line breaks. If a large label crowds a node, bend the line or move the nodes farther apart. **F** fits both nodes and labels in the window.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| **Ctrl+K** | Search all boards |
| **Ctrl+S** | Save immediately |
| **Ctrl+Z** / **Ctrl+Y** | Undo / redo in the current page session |
| **F** | Fit the board in the window |
| **G** | Open the overview. Press **Esc** to return. |
| **L** | Connect nodes |
| **Space** + drag | Pan the board |
| **Esc** | Exit the current tool |

## 3D Reconstruction example

The main board connects three approaches to representative projects. Open each child board to explore its steps. The example uses illustrations drawn by the app.

| Approach | Project links |
| --- | --- |
| Classical Geometry | [COLMAP documentation](https://colmap.github.io/) |
| Neural Radiance Fields | [NeRF](https://www.matthewtancik.com/nerf), [Mip-NeRF](https://jonbarron.info/mipnerf/), [Instant-NGP](https://nvlabs.github.io/instant-ngp/) |
| 3D Gaussian Splatting | [3DGS](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/), [2DGS](https://surfsplatting.github.io/) |

### Paper sources

The example includes web links. To add a local copy, download a paper from the table, open the corresponding node, and click **Paper** to select the PDF. The filenames below are suggestions.

| File in `app/paper/` | Paper | Source |
| --- | --- | --- |
| `COLMAP-SfM.pdf` | Structure-from-Motion Revisited | [Author's website](https://demuc.de/papers/schoenberger2016sfm.pdf) |
| `COLMAP-MVS.pdf` | Pixelwise View Selection for Unstructured Multi-View Stereo | [Academic mirror with a ResearchGate cover page](https://wyinggui.github.io/files/16Pixelwise_View_Selection_for_Unstructured.pdf) |
| `NeRF.pdf` | NeRF: Representing Scenes as Neural Radiance Fields for View Synthesis | [arXiv](https://arxiv.org/pdf/2003.08934) |
| `Mip-NeRF.pdf` | Mip-NeRF: A Multiscale Representation for Anti-Aliasing Neural Radiance Fields | [arXiv](https://arxiv.org/pdf/2103.13415) |
| `Instant-NGP.pdf` | Instant Neural Graphics Primitives with a Multiresolution Hash Encoding | [Project website](https://nvlabs.github.io/instant-ngp/assets/mueller2022instant.pdf) |
| `3DGS.pdf` | 3D Gaussian Splatting for Real-Time Radiance Field Rendering | [arXiv](https://arxiv.org/pdf/2308.04079) |
| `2DGS.pdf` | 2D Gaussian Splatting for Geometrically Accurate Radiance Fields | [arXiv](https://arxiv.org/pdf/2403.17888) |
