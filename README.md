<div align="center">

# 知识画布 · Knowledge Canvas

**在一张图里看清技术路线，进入每个节点读懂细节。**

[下载 ZIP](https://github.com/dididadadi-Hmj/knowledge-canvas/archive/refs/heads/main.zip)　·　[快速开始](#快速开始)　·　[体验示例](#体验示例)　·　[使用指南](docs/guide.md)　·　[备份与迁移](#备份与迁移)

![三维重建示例路线图，从传统几何重建、神经辐射场和高斯泼溅延伸到 COLMAP、Mip-NeRF、Instant-NGP 和 2DGS](docs/overview.svg)

Windows　 ·　 PowerShell 5.1　 ·　 HTML / CSS / JavaScript　 ·　 本地保存

</div>

知识画布是一款在浏览器中编辑的个人知识图谱工具。你可以把一条研究路线画成流程图，在连线上写下方法解决的问题，再把论文、插图和阅读笔记放进节点。每个节点都可以继续展开为独立的无限画布。

## 快速开始

1. 在 Windows 上[下载项目](https://github.com/dididadadi-Hmj/knowledge-canvas/archive/refs/heads/main.zip)，将 ZIP **完整解压**到可写目录。
2. 双击根目录的 **`启动知识画布.cmd`**。保留服务窗口，浏览器会打开 [本机画布](http://127.0.0.1:17836/)。
3. 第一次打开即可编辑三维重建示例。双击空白处创建节点，双击文字修改内容。下次启动会继续上次的进度。
4. 等右上角显示 **已保存** 后再关闭页面和服务窗口。

无需安装依赖或注册账号。启动器通过 Windows PowerShell 在本机运行，浏览器可用 Edge 或 Chrome。画布和本地附件可离线使用，访问外部网址需要网络。

> [!TIP]
> 如果只想浏览示例，可以直接打开 [模板文件](app/index.template.html) 的本地副本。双击 HTML 时，编辑暂存在当前浏览器中。**需要自动写回 HTML 时，请用启动器。**

## 体验示例

示例已写入模板，包含 **4 张画布、17 个节点、14 条连线和 3 张示意图**。试着从一个问题开始，看看「为什么 NeRF 之后又出现了不同的改进路线」。

1. **看分支**　按 <kbd>F</kbd> 查看全图。从「神经辐射场」沿两条线往右读，Mip-NeRF 关注多尺度混叠，Instant-NGP 关注训练速度。
2. **读细节**　悬停在「神经辐射场」上，选择「完整」。相邻节点平滑让开，连线和标签同步移动。切回「预览」即可复位。
3. **进子图**　点击节点的「子画布」，沿着「沿射线采样 → 查询辐射场 → 体渲染」阅读。点击顶部路径回到主图。
4. **留笔记**　给节点补上一句话，选中关键词按 <kbd>Ctrl</kbd> + <kbd>B</kbd> 加粗。也可以按「论文」添加自己的 PDF。

| 研究路线 | 子画布中的步骤 | 主图中的代表工作 |
| :--- | :--- | :--- |
| 传统几何重建 | 特征匹配 → 稀疏重建 → 稠密重建 | [COLMAP](https://colmap.github.io/) |
| 神经辐射场 | 沿射线采样 → 查询辐射场 → 体渲染 | [NeRF](https://www.matthewtancik.com/nerf) · [Mip-NeRF](https://jonbarron.info/mipnerf/) · [Instant-NGP](https://nvlabs.github.io/instant-ngp/) |
| 3D 高斯泼溅 | 初始化 → 投影与合成 ⇄ 优化与密度控制 | [3DGS](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/) · [2DGS](https://surfsplatting.github.io/) |

## 功能一览

| 想做的事 | 操作方法 |
| :--- | :--- |
| 组织多层知识 | 在左侧目录新建或拖动子画布，按需要给任意节点添加下一级画布。可跨画布引用同一份内容。 |
| 描述方法演进 | 从节点边缘拖出任意多条连线，分别设置标签、箭头、颜色、粗细、虚线和弯曲程度。 |
| 切换阅读密度 | 悬停选择精简、预览或完整。标题、摘要、内容也可分别显示或隐藏。节点和连线标签随文字自动调整。 |
| 标记重点 | 选中文字，局部调整字体、字号、颜色、粗体、斜体和下划线。 |
| 整理插图 | 拖入或粘贴图片，点击放大，滚轮缩放，拖动查看。支持自由裁剪和固定比例裁剪，可恢复原图并单独调整卡片中的图片宽度。 |
| 关联资料 | 添加网址、本地文件、文件夹或 PDF。点击关联的论文即可在新标签页打开本地文件。 |
| 定位与恢复 | 用全局搜索、收藏或小地图找到节点。支持撤销、重做、JSON 导入导出，以及多页面写入冲突提示。 |

### 常用快捷键

| 快捷键 | 操作 | 快捷键 | 操作 |
| --- | --- | --- | --- |
| <kbd>空格</kbd> + 拖动 | 平移画布 | <kbd>F</kbd> | 适应画布 |
| <kbd>N</kbd> | 添加节点 | <kbd>L</kbd> | 自由连线 |
| <kbd>I</kbd> | 插入图片 | <kbd>Ctrl</kbd> + <kbd>K</kbd> | 全局搜索 |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Y</kbd> | 撤销 / 重做 | <kbd>Ctrl</kbd> + <kbd>S</kbd> | 立即保存 |

## 备份与迁移

首次启动时，服务从 `app/index.template.html` 创建个人工作文件 `app/index.html`。后续编辑只写入工作文件。**更换电脑时请复制整个项目目录**，这样相对路径指向的附件也会一起带走。

| 文件或目录 | 用途 |
| --- | --- |
| `app/index.html` | 自动生成，保存画布结构、文字、位置、样式和附件引用 |
| `app/figure/` | 添加图片时创建，保留原图，裁剪范围单独记录在画布中 |
| `app/paper/` | 添加论文时创建，存放本地 PDF |
| `app/index.template.html` | 内置完整的三维重建 Demo，供首次启动使用 |
| `app/server.ps1` | 提供本机读写、文件选择和附件访问 |
| [`docs/guide.md`](docs/guide.md) | 详细操作、附件限制和示例论文出处 |

> [!IMPORTANT]
> JSON 备份只记录本地附件的相对路径。通过「文件」或「文件夹」添加的外部绝对路径在换电脑后可能需要重新关联。导入 JSON 会替换当前画布，请先导出备份。

仓库只包含示例、源码和文档。个人工作文件、附件和 JSON 备份默认由 Git 忽略。示例提供[七篇论文的获取入口](docs/guide.md#示例论文来源)，PDF 由使用者按需添加。

<details>
<summary><strong>常见问题</strong></summary>

**双击启动器后没有打开页面怎么办？**

确认 ZIP 已完整解压，且文件夹可写。查看服务窗口提示。如果 Windows 提示下载的脚本被阻止，请先核对下载来源和脚本内容，再通过 ZIP 的属性解除锁定并重新解压。

**如何换一个端口？**

在项目根目录打开 Windows PowerShell，执行以下命令。若该项目已在运行，请先等保存完成并关闭原服务窗口。

```powershell
powershell.exe -NoProfile -STA -ExecutionPolicy RemoteSigned -File .\app\server.ps1 -Port 17840
```

**怎样从空白画布开始？**

点「我的画布」旁的加号，新建顶层画布。示例会留在目录里，随时可以返回参考。

**如何找回原始示例？**

将项目重新解压到一个新文件夹，先关闭原项目的服务，再启动新副本。原文件夹中的笔记仍然保留。

</details>
