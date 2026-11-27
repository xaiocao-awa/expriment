# 拾时笺

拾时笺是一款本地优先的 Windows 桌面日程便签。多个半透明纸笺可独立摆放在桌面，支持今日或固定日期视图、便签内直接编辑、工作日/自定义星期重复、到点提醒、开机自启动、图形化备份，以及带 Wallpaper Engine 本地工坊扫描的图片/视频壁纸库。

## 技术栈

- Electron：桌面窗口、托盘、提醒调度、开机自启动和本地文件
- React + TypeScript + Vite：界面与开发构建
- JSON：本地数据持久化，原子写入并保留一份备份
- Koffi + Win32 `SetWindowPos`：将便签沉到普通窗口下方的桌面层
- electron-builder：Windows x64 NSIS 安装包与单文件便携版

## 功能清单

- 今日日程新增、单击编辑、失焦自动保存、完成和删除
- 日期、开始/结束时间、标题、备注、提醒提前量
- 不重复、每天、工作日、自定义星期和重复截止日期
- 每日/重复日程的完成状态按 occurrence 日期独立记录
- 最多 12 个独立便签，每个便签可改名、隐藏、删除并显示“今日”或固定某一天
- 多便签共享同一份日程数据，各自记忆窗口位置与尺寸
- 无边框透明便签、拖动、八方向缩放和位置尺寸记忆
- **桌面层显示（默认）**：便签位于普通程序下方，打开任意软件覆盖便签区域时不会被便签遮挡
- 可选普通窗口层级与窗口置顶模式
- 系统托盘新建便签、逐个显示/隐藏、显示全部、设置和退出
- 自绘提醒弹窗、提示音、知道了、5/10/15/30 分钟稍后提醒
- 同一日程 occurrence 只提醒一次，提醒状态和稍后提醒持久化
- 当前用户开机自启动开关
- 便签与设置界面独立背景，支持 PNG/JPG/WebP/GIF/MP4/WebM
- 本地壁纸库：多文件导入、视频悬停预览、一键应用到便签或软件界面
- 自动发现 Steam 中的 Wallpaper Engine 工坊目录，读取本地项目并收录普通视频壁纸
- 背景不透明度、模糊、填充方式、字体大小和主题色
- 设置页图形化 JSON 备份导出，支持合并导入和覆盖导入
- 主进程及渲染进程异常日志

## 环境要求

- Windows 10/11 x64
- Node.js 22 LTS（建议 22.12 或更高）
- npm 10 或更高
- 首次安装依赖和打包需要网络连接

## 安装依赖

在项目目录执行：

```bash
npm install
```

如果 Electron 官方二进制下载受限，可在当前终端使用镜像后重新安装。PowerShell：

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

## 开发运行

```bash
npm run dev
```

该命令生成应用图标、编译主进程并启动 Vite 和 Electron。修改 `src` 下界面代码支持热更新；修改 `electron` 或 `shared` 后，请停止并重新执行 `npm run dev`。

## 检查与测试

```bash
npm run typecheck
npm test
npm run build
```

- `typecheck`：TypeScript 静态检查
- `test`：提醒时间、去重、每天/工作日/自定义重复、按日完成、多便签、旧数据迁移、备份导入及 Wallpaper Engine 工坊扫描测试
- `build`：生成 `dist` 与 `dist-electron`，验证生产构建

## 打包 Windows 安装程序

```bash
npm run dist
```

安装包输出到：

```text
release/ShiShiJian-Setup-1.2.0.exe
```

仅验证免安装目录构建：

```bash
npm run dist:dir
```

输出在 `release/win-unpacked`。

生成单文件便携版 exe（无需安装，双击运行）：

```bash
npm run dist:portable
```

输出为 `release-portable/ShiShiJian-Portable-1.2.0.exe`。便携版首次启动会解包到临时目录，启动略慢；日程和设置仍保存在 `%APPDATA%\拾时笺\`，不会跟随 exe 文件。

首版安装包未配置商业代码签名证书，Windows SmartScreen 可能显示未知发布者提示；正式发布时建议配置代码签名。

若打包机下载 electron-builder 二进制失败，可在 PowerShell 中设置：

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/"
npm run dist
```

## 数据与日志

默认保存在当前用户目录：

```text
%APPDATA%\拾时笺\
├─ data.json              # 日程、多便签布局、壁纸库元数据、设置、提醒记录
├─ data.json.backup       # 上一次成功保存的数据
├─ backgrounds\           # 旧版直接导入的背景文件
├─ wallpapers\            # 壁纸库复制保存的图片/视频
├─ wallpaper-cache\       # 工坊预览图缓存
└─ logs\main.log          # 运行异常日志
```

`window-state.json` 仅作为 v1.0 旧版窗口位置的迁移来源，v1.1 起位置尺寸保存在 `data.json` 的便签配置中。保存采用“临时文件写入后替换”的方式，避免写入中断直接破坏主数据文件。

设置页“备份与数据”可图形化导出 JSON，包含日程、便签布局和常规设置。备份不包含背景图片/视频本体，导入时保留本机现有壁纸库和背景，避免跨电脑路径失效。合并导入保留当前设置并合并数据，覆盖导入会替换日程、便签和常规设置。

## Wallpaper Engine 兼容说明

拾时笺的壁纸库参考了 AnimeLogon 的本地导入体验，但采用独立实现，不复制其代码，也不破解 Wallpaper Engine 的专有资源。

### 支持的合规导入方式

1. **本地壁纸文件**：在“设置 → 壁纸库”点击“导入壁纸文件”，可多选 PNG/JPG/WebP/GIF/MP4/WebM，复制到拾时笺自己的壁纸目录。
2. **本地工坊视频项目**：点击“扫描 Wallpaper Engine”。应用会从注册表与常见 Steam 路径发现 `steamapps/workshop/content/431960`，读取每个项目公开的 `project.json`、`preview` 和普通 `video` 文件。
3. 若自动发现失败，可点击“手动选择工坊目录”，选择 Steam 的 `431960` 目录、Steam 库目录或单个壁纸项目目录。
4. 对可导入视频点击“收录到壁纸库”，应用会复制该 MP4/WebM，之后可一键应用到便签或软件界面。

### 不支持的格式

- `.pkg`、`scene.json` 等 Wallpaper Engine 专有场景资源不会被解包、解密或渲染。
- 互动场景、网页壁纸、粒子效果及依赖 Wallpaper Engine 运行时的项目不能直接等价导入。
- 这类项目会显示“需导出”，并保留工坊预览图。请在 Wallpaper Engine 中合法导出视频或截图，再通过“导入壁纸文件”加入。

本功能只读取当前用户已经下载、且以普通媒体文件存在的本地内容，不调用 Wallpaper Engine 私有 API，不修改 Steam 文件，也不绕过任何授权或 DRM。视频壁纸静音循环播放，资源占用取决于分辨率和码率。

## 项目结构

```text
electron/
  main.ts             多窗口、托盘、IPC、壁纸导入、备份导入导出
  wallpaper-scanner.ts Steam 工坊发现与普通视频项目扫描
  desktop-layer.ts    Win32 桌面层 Z 序控制
  preload.ts          安全的渲染进程桥接 API
  store.ts            JSON 校验、迁移、持久化与备份
  scheduler.ts        纯函数提醒调度
  logger.ts           本地日志
shared/               前后端共享类型、日期与重复规则
src/
  components/         背景、壁纸库、开关、日程编辑器、多便签管理
  pages/              便签、设置、提醒窗口
  styles.css          应用视觉样式
scripts/              图标与便携版构建脚本
tests/                重复规则、多便签、迁移、壁纸扫描与持久化测试
```

## 桌面层说明

Electron 原生只提供“始终置顶”，没有 Windows “始终置底” API。v1.1 在 Windows 上通过 Koffi 调用 `user32.dll` 的 `SetWindowPos(HWND_BOTTOM)`，把便签沉到普通顶层窗口下方；便签仍可点击、拖动和编辑。

- 打开任意普通软件覆盖便签区域时，软件会显示在便签上方，不被便签遮挡。
- 点击桌面并显示便签后，可直接编辑；编辑完点击其他软件，便签会重新沉到底层。
- 若本地原生模块加载失败，应用自动降级为“普通非置顶窗口”，仍不会主动遮挡其他程序，并在 `logs/main.log` 记录原因。
- 任务栏、开始菜单等系统界面层级由 Windows 管理，本功能不修改系统文件或注入其他进程。

## 当前版本边界

支持单机、最多 12 个便签，所有便签共享日程数据；暂不提供按便签隔离的独立清单、云同步和背景媒体随备份迁移。壁纸库最多 100 项，支持普通图片和视频，不支持 Wallpaper Engine 专有场景运行时。应用退出后无法弹出提醒，需保持托盘运行；开机自启动可用于登录后自动恢复。
