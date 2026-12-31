# 星序课表（XINGXU TIMETABLE）

> 知时而行，星序井然。

一款基于 **uni-app（Vue 3）** 构建、移动端优先的校园课表与学习助手应用。采用原创「New Bauhaus · 包豪斯编辑室」视觉设计，暖纸底色、墨线描边与高饱和色砖，兼顾手机端触控体验与电脑端宽屏工作台体验。

| 项目信息 | 内容 |
| --- | --- |
| 软件名 | 星序课表 |
| 版本号 | V1.0.9（Build 109） |
| 软件开发者 | 科技语者 |
| 辅助 AI 工具 | WorkBuddy |
| 开源许可证 | [MIT License](./LICENSE) |
| 开源仓库 | https://cnb.cool/bugcool/XINGXU-TIMETABLE |

克隆并本地运行：

```bash
git clone https://cnb.cool/bugcool/XINGXU-TIMETABLE.git
cd XINGXU-TIMETABLE
npm ci
npm run dev:h5
```

仓库已配置 `.cnb.yml`，推送到 `main` 分支或提交 PR 时会自动在 CNB 云原生构建中安装依赖并执行 H5 生产构建验证。

---

> **版本号规范**：每次完成一个用户交代的功能或修复任务时，发布前将版本号末位递增一档（`V1.0.x` → `V1.0.(x+1)`），并同步更新 `utils/app-info.js`（含 `releaseNotes`）、`manifest.json`（`versionName` / `versionCode`）、`package.json` 与 `package-lock.json`、本文件版本表与更新日志。

## V1.0.9 更新日志（许可证合规复核）

- 复核 CNB 安全扫描提示的 `CC-BY-4.0` 中风险项：唯一来源为构建工具链的 `caniuse-lite@1.0.30001835`（`autoprefixer` / `browserslist` / `@babel` 的构建期兼容性数据），不随 App 或网页产物分发，不存在 GPL/AGPL 等传染性许可或真实许可证冲突。
- 新增根目录 `THIRD-PARTY-NOTICES.md`，完整保留 `caniuse-lite` 的 CC BY 4.0 署名、来源与未修改声明；其余 npm 依赖与字体/图标声明仍见本文件「版权声明与第三方许可说明」。

## V1.0.8 更新日志（修复云端构建 + 自动发布发行版）

- **修复 CNB 云端 `build-h5` 流水线报错**：lock 文件在 Windows 生成导致 Linux 容器 `npm ci` 漏装 `@rollup/rollup-linux-x64-gnu`（npm 可选依赖跨平台已知缺陷），现通过 `optionalDependencies` 显式声明该依赖并升级镜像为 `node:22`（匹配 DCloud 5.41 alpha 要求的 Node ≥ 22.12）。
- **新增 Tag 自动发布 Release 流水线**：在 `.cnb.yml` 配置 `"v*": tag_push`，推送形如 `v1.0.8` 的标签时自动构建 H5 与官网静态包，通过 `git:release` 与 `cnbcool/attachments` 创建/更新发行版并上传附件。

## V1.0.7 更新日志（官网 EdgeOne Pages 自动部署）

- `.cnb.yml` 新增独立流水线 `deploy-edgeone-pages`：推送 `main` 分支后自动将 `website/` 目录部署至腾讯云 EdgeOne Pages（加速区域默认 `overseas` 全球可用区-不含中国大陆，免 ICP 备案），与 H5 构建、GitHub 同步流水线相互独立。
- 清理官网 `body` 上残留的本机调试属性 `data-app-url="http://127.0.0.1:5173/"`，新增 `website/robots.txt`。

## V1.0.6 更新日志（安全扫描告警清零）

- `postcss` 升级至 `8.5.35`（修复 CVE-2026-69153），补全 `@intlify/*` 子包统一覆盖至 `9.1.10`（消除根目录残留的 9.1.9 子包实体）并同步锁文件中上游包 `dependencies` 声明字段为覆盖后的安全版本，消除安全扫描器误读旧声明字段导致的误报。

## V1.0.5 更新日志（打通 GitHub 自动同步）

- 更新密钥仓库中的 GitHub 写权限令牌后，打通 CNB → GitHub 自动同步链路；精简 `.cnb.yml` 同步流水线为干净的增量推送脚本。

## V1.0.4 更新日志（新增品牌官网）

- 新增官方品牌网站目录 `website/`（纯静态 HTML/CSS/JS，无外部 CDN 依赖）：包含包豪斯视觉 Hero、核心功能 Bento 网格、真机实拍画廊、在线 Excel 课表解析体验（纯本地解析不上传）、模板下载与开源/许可说明。

## V1.0.3 更新日志（安卓表格导入修复版）

- **修复真机导入提示「所选文件内容为空」**：Native.js 不支持向 Java 方法传递 JS 构造的 `byte[]` 参数，导致 `InputStream.read(byte[])` 匹配失败返回空。现改为四级原生读取降级方案（HTML5+ 原生 FileReader → DCloud 原生 `IOUtil.getBytes` → Java NIO `FileChannel.transferFrom` 复制至私有缓存后读取 → 无参单字节 `read()` 兜底），全程以 Base64 字符串跨桥返回，不依赖任何第三方插件与存储权限。
- 海报本地兜底保存同步改用原生 FileReader 读取临时图片，移除项目内所有 `Array.newInstance` 数组构造调用。

## V1.0.2 更新日志（交互与通知体验优化）

- **移除应用内顶部悬浮通知横幅**：系统通知栏已能稳定接收推送，上课与待办提醒统一只发系统通知，避免重复打扰；测试提醒按钮增加 1.5 秒防连点保护。
- **「关于软件」顶栏固定防晃动**：导航栏改为固定吸顶与不透明底色，关于页禁用 App 端 WebView 橡皮筋回弹与下拉刷新，浏览时顶栏纹丝不动。
- **底部弹层把手跟手下拉**：课程详情、课程编辑、待办编辑与学期弹层的顶部把手区域支持按住实时跟手拖动，下拉松手顺滑关闭、轻拉松手自动回弹（新增通用 `utils/sheet-drag.js`）。

## V1.0.1 更新日志（真机修复版）

- **修复安卓真机模板下载与 Excel/日历导出失败**：去除 App 逻辑层对 `Blob`/`FileReader` 的依赖，改用 `Uint8Array` 与原生 `FileOutputStream` 写入应用私有文档目录（无需存储权限），导出后可直接调起 WPS/日历打开。
- **修复安卓真机无法上传表格**：弃用 App 端不支持的 `<input type="file">` 路径，改用 Native.js 系统文件选择器（`ACTION_OPEN_DOCUMENT`）+ `ContentResolver` 读取真实文件字节（兼容 `content://` 路径与微信/云盘下载文件），完整保护系统 `onActivityResult` 回调。
- **修复课表海报无法保存**：App 端改用 `uni.createCanvasContext` 原生画布绘制并导出 1080×1920 PNG，通过 `uni.saveImageToPhotosAlbum` 一键存入相册（权限受限时自动兜底存文件）。
- **修复系统通知无法发送**：移除对未打包 Push 模块 `plus.push` 的依赖，改用 Android 原生 `NotificationManager` + 高优先级通知渠道发送本地通知，并在提醒页新增「系统通知权限设置」跳转入口。

## 软件官网（website/）

项目根目录的 `website/` 是「星序课表」的独立品牌官网：
- `index.html` / `styles.css` / `script.js`：官网页面与交互逻辑；
- `assets/`：App 图标、真机界面实拍图（`assets/screenshots/`）、官方 Excel 导入模板与字体 OFL 许可证；
- `vendor/xlsx.full.min.js`：本地打包的 SheetJS 库（Apache-2.0），用于官网访客在浏览器本地试用 Excel 解析。

本地预览：直接用浏览器打开 `website/index.html`（无需服务器），或在 `website/` 目录运行任意静态服务器。部署上线：把 `website/` 目录原样上传到任意静态托管（EdgeOne Pages、GitHub Pages、CNB Pages、对象存储或 Nginx）即可。注意更新 App 界面截图后需重新截取覆盖 `website/assets/screenshots/` 下的图片，软件版本升级时需同步修改 `website/index.html` 中的版本号文案。

### 自动发布发行版（Release）

每次发布新版本时，在推送 `main` 分支后打一个与版本号对应的 `v*` 标签并推送，即可自动触发发行版流水线：

```bash
git tag v1.0.8
git push origin v1.0.8
```

流水线会自动生成 Release 更新说明（提取自本文件对应版本的更新日志），并上传 H5 网页版成品压缩包、官网静态包与 Excel 导入模板。Android APK 安装包需通过 HBuilderX 云打包生成后，手动上传或在 Release 页面补充附件。

### 自动部署到 EdgeOne Pages（CNB 流水线）

`.cnb.yml` 中的 `deploy-edgeone-pages` 流水线会在每次推送 `main` 分支时自动执行 `edgeone makers deploy` 发布 `website/` 目录（CLI 版本锁定 `1.7.15`）。启用只需两步：

1. **准备 EdgeOne Pages 项目与 API Token**：登录 EdgeOne Pages 控制台 →「API Token」创建令牌；若需绑定已有项目，项目类型须为「直接上传」，加速区域选「全球可用区（不含中国大陆）」。流水线默认部署的项目名为 `xingxu-timetable`（项目不存在时自动创建；修改脚本中的 `EO_PAGES_PROJECT_NAME` 环境变量可改名）。
2. **配置密钥**：本仓库流水线通过 `imports` 读取密钥仓库文件 `https://cnb.cool/Numabyss/Key/-/blob/main/github.yml`（开源仓库不存放明文密钥）。在该密钥文件中新增一行：
   ```yaml
   EDGEONE_API_TOKEN: 你的EdgeOne令牌
   ```
   同时兼容变量名 `EDGEONE_PAGES_API_TOKEN`。未配置令牌时该流水线会打印提示并正常跳过（退出码 0），不影响 `build-h5` 和 `sync-to-github`。Fork 本仓库时，请把 `.cnb.yml` 中该流水线的 `imports` 地址改成你自己的密钥仓库文件地址，并确保密钥文件允许本仓库引用（如添加 `allow_slugs: ["你的组织/你的仓库"]`）。

> **免备案访问说明（加速区域 = 全球可用区（不含中国大陆））**：根据 EdgeOne 官方规则，此区域**无需 ICP 备案**；但平台默认分配的 `xxx.edgeone.app` 项目域名在中国大陆网络访问会返回 401（海外网络可直接访问）。若希望中国大陆访客也能直接打开，可在 Pages 项目「域名管理」中添加自定义子域名（例如 `xingxu.bugcool.cn`）并按提示配置 CNAME 记录——由于加速区域不含中国大陆节点，绑定自定义域名同样不要求 ICP 备案。

## 功能特性

- **周课表 / 今日课程**
  - 周一至周日网格视图，支持单双周与指定周课程浅色预览、重叠课程自动分栏、当前时间指示线。
  - 今日课程时间轴区分已结束、进行中、待上课状态，提供下一节课倒计时与假期倒数日。
  - 支持一键复制当日完整课表文字，方便分享给同学。
- **学期、周次与自定义时间**
  - 支持多学期切换与新建学期，周次步进器与滚轮选周；支持跨月假期倒数设置。
  - 支持每天总节数自定义（6–12 节，照顾每天 8 节或含晚自习节次的学校）、左侧节次栏显示上下课时间、全局节次作息时间表自定义，以及**单门课程独立自定义上下课时间**。
  - 课程模型支持不连续周次（如 `1-8,10-16周`）。
- **课程增删改查与搜索筛选**
  - 底部弹层查看课程详情、编辑课程（星期、节次、周次、单双周、色卡、提醒、备注）与删除课程。
  - 支持按全部范围 / 课程名 / 教师 / 教室过滤搜索，具备搜索无结果、某天无课、学期为空等完整空状态。
- **上课提醒与系统日历**
  - 应用内上课提醒开关、提前分钟数设置、测试提醒横幅，前台运行时定时触发通知。
  - 支持导出标准 `.ics` 日历文件（含 `VALARM` 提前闹钟），导入手机系统日历后锁屏也能准时提醒。
- **Excel 导入导出**
  - 支持 `.xlsx`、`.xls`、`.csv`（自动兼容 UTF-8 与 GBK 编码）。
  - 同时支持「课程清单表」与学校常见的「7 列周课表矩阵」，支持合并单元格识别与时间自动换算节次。
  - 导入前提供勾选预览、异常行提示、重复/重叠标记与三种合并策略；支持一键撤销上次导入。
  - 支持下载双格式示例模板与导出当前学期 `.xlsx` 备份。
- **学习待办与考试 DDL**
  - 作业、考试、报告、其他类型任务，可关联课程、设置优先级、截止时间与提前提醒。
  - 今日页待办卡片、完整待办看板、课程详情关联待办与到期通知横幅。
- **课堂考勤与自习空档**
  - 在课程详情按日期打卡「已出勤 / 请假 / 缺勤」，自动统计出勤率并在今日卡片与工具箱中展示。
  - 按周次与星期自动计算当天自习空档，标记连空推荐时段并支持一键复制分享文案。
- **分享海报与实用工具**
  - 生成 `1080 × 1920` 高清课表海报或今日课程卡片 PNG，支持智能中文断行与课程教师索引表。
  - 内置学期课程时间冲突检查、JSON 备份复制、课表清空与恢复默认示例。
- **关于软件**
  - 独立「关于星序课表」页面展示软件名、简介、版本号、开发者与辅助 AI 工具 WorkBuddy。

---

## 技术栈与依赖

- **框架**：uni-app（Vue 3 组合式/选项式运行时）、Vite 5
- **Excel 解析与生成**：`xlsx`（SheetJS Community Edition 0.18.5）
- **样式**：CSS / SCSS（包豪斯硬边编辑室设计体系，自绘多色 SVG 图标）
- **持久化**：`uni.setStorageSync` 本地存储（无后端服务器依赖）

> 源码为 HBuilderX 根目录结构（源码直接位于项目根目录而非 `src/`）。`scripts/uni-run.mjs` 会自动将 `UNI_INPUT_DIR` 指向项目根目录，因此既可直接用 HBuilderX 运行，也可用 npm 命令行构建。

---

## 目录结构

```text
.
├── pages/
│   ├── index/index.vue          # 主页面壳：周课表、今日、工具、提醒、设置五个标签与全局状态
│   └── about/about.vue          # 关于软件独立页面
├── components/                  # 课表、今日、工具箱、提醒、设置、课程/任务编辑与弹层组件
├── utils/
│   ├── app-info.js              # 软件元信息（名称、版本号、开发者、AI 工具、简介）
│   ├── timetable.js             # 学期、周次、课程时间、颜色主题与本地持久化
│   ├── excel-tools.js           # Excel 清单/矩阵解析、模板下载与导出
│   ├── ics-calendar.js          # .ics 系统日历生成
│   ├── poster.js                # 高清海报 SVG 生成与 PNG 转码
│   └── study-tools.js           # 待办、考勤、自习空档与文案格式化工具
├── scripts/
│   ├── uni-run.mjs              # uni-app CLI 根目录适配脚本
│   └── generate-icons.mjs       # SVG 图标批量生成脚本
├── static/
│   ├── app-logo.svg             # 本项目原创星形应用 Logo
│   └── icons/                   # 本地多色线性 SVG 图标
├── LICENSE                      # MIT 开源许可证
└── README.md                    # 项目说明文档
```

---

## 快速开始

### 环境要求
- Node.js `>= 18`（推荐 Node 20+）
- npm

### 安装依赖
```bash
npm install
```

### 启动 H5 开发预览
```bash
npm run dev:h5
```
默认访问地址为终端输出的本地地址（通常为 `http://localhost:5173`）。

### 构建生产包
```bash
# 构建 H5
npm run build:h5

# 构建微信小程序（需安装对应 uni-mp 平台编译依赖并在微信开发者工具中导入 dist/build/mp-weixin）
npm run build:mp-weixin
```
H5 构建产物位于 `dist/build/h5/`。

### 使用 HBuilderX
也可直接通过 HBuilderX「导入项目」选择本目录，在「运行」菜单中运行到浏览器或手机模拟器。

---

## Excel 导入格式说明

在应用内 **「工具」→「下载模板」** 可直接获取带说明页的示例 Excel。支持以下两种结构：

### 1. 课程清单表
| 课程名称（必填） | 星期 | 节次 | 上课周次 | 授课教师 | 上课教室 | 上课时间 | 提前提醒 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 高等数学 | 周一 | 1-2 | 1-16周 | 林知远 | 博学楼B204 | 08:00-09:40 | 15分钟 |
| 专题研讨 | 周三 | 第3-4节 | 1-8,10-16周 | 陈老师 | 明德楼203 | 13:20-14:05 | 30分钟 |

- 「节次」可写 `3-4`、`第3-4节` 或具体时间 `08:00-09:40`；若「上课时间」与节次默认作息不一致，会自动作为该课的自定义上下课时间保存。
- 「上课周次」支持 `1-16周`、`单周`、`双周` 与 `1-8,10-16周`。

### 2. 学校周课表矩阵
- 第一行包含「星期一～星期日」表头，左侧为节次列。
- 支持纵向合并单元格；单元格内换行分别填写课程名、周次、教师、教室，或用空格分隔。

---

## Android 自定义启动图

本项目已按 HBuilderX「Android 启动界面设置 → 自定义启动图」配置好三档标准启动图（位于 `unpackage/splash/`）：

- `splash-hdpi.png`（480×762）
- `splash-xhdpi.png`（720×1242）
- `splash-xxhdpi.png`（1080×1882）

`manifest.json` 中对应配置位于 `app-plus.distribute.splashscreen`：`androidStyle: "default"` 表示启用自定义启动图，并已关闭启动等待雪花（`waiting: false`）、将导航栏过渡色设为 `#F4F0E6` 以减少闪白。

启动图内所有中英文文字均使用思源黑体子集 `XingXu Sans SC`（SIL OFL 1.1 免费可商用，字体文件在 `static/fonts/`，生成时已 base64 内嵌渲染，跨电脑生成效果一致），未使用微软雅黑或 Consolas。

如需重新生成（修改品牌色或文字后），运行以下命令即可调用本机 Chrome / Edge 重新渲染三档精确尺寸 PNG（若新增了原生子集未包含的生僻汉字，需重新扩充字体子集或更换措辞）：

```bash
node scripts/generate-splash.mjs
```

> **生效方式**：自定义启动图属于原生打包配置，**提交 DCloud 云端打包（或制作自定义调试基座）后才会生效**，使用标准基座「真机运行」不会显示自定义启动图。本地原生打包需在原生工程中同步放置启动图资源。

## Android 权限说明（精简配置）

`manifest.json` 中 `app-plus.distribute.android` 已按最小必要原则配置权限（`custompermissions: true`）。注意：Excel 导入采用系统文档选择器（Storage Access Framework）读取 `content://` URI，**无需申请读取外部存储权限**；Excel 与日历导出写入应用私有 `_doc` 目录，同样**无需存储权限**。

**额外添加的权限（仅 2 项）**
| 权限 | 用途说明（可用于应用商店权限披露） |
| --- | --- |
| `android.permission.POST_NOTIFICATIONS` | 用于发送上课前提醒与作业/考试待办到期的系统通知栏提醒（Android 13 及以上首次开启提醒时弹窗申请） |
| `android.permission.VIBRATE` | 用于上课提醒与添加/删除课程时的轻微震动触感反馈（可在「设置 → 操作时轻微震动」关闭） |

**强制移除的权限（`excludePermissions`）**
- 强制移除云端基座默认注入或模板自带的 `READ_PHONE_STATE`（读取 IMEI 设备标识）、`CAMERA`（相机）、`FLASHLIGHT`（闪光灯）、`GET_ACCOUNTS`（账户列表）、`MOUNT_UNMOUNT_FILESYSTEMS`、`READ_LOGS`、`WRITE_SETTINGS`（修改系统设置）等无用权限。
- 同时配置 `permissionPhoneState.request = "none"` 与 `permissionExternalStorage.request = "none"`，应用启动时**不会主动弹窗索要**「电话/设备信息」或「存储空间」权限（App 导出 Excel 写入应用专属下载目录无需存储权限；浏览器式联网权限 `INTERNET` 由云端打包默认包含）。

## App 原生打包注意事项（HBuilderX）

- **编译器版本一致性**：项目根目录包含 `package.json` 与本地 `node_modules` 时，HBuilderX 会优先使用项目本地的 `@dcloudio/vite-plugin-uni` 与平台编译包。请务必保证 `@dcloudio/uni-app`、`@dcloudio/uni-h5`、`@dcloudio/vite-plugin-uni`、`@dcloudio/uni-app-plus` 四者版本号**完全一致（不加 `^`）**，修改后执行 `npm install`。
- **不要写动态 `import()`**：App 端服务层使用 Rollup `output.format: 'iife'` 单文件打包，代码里使用动态 `import('../utils/xxx.js')` 会触发代码分包并报错 `Invalid value "iife" for option "output.format" - UMD and IIFE output formats are not supported for code-splitting builds`。工具箱的 Excel、日历与海报模块均已采用**顶部静态导入**，请保持该写法。
- **命令行打包 App**：`npm run build:app`（产物输出到 `dist/build/app`）。
- **App 端 Excel 导入与文件导出**：App 内选择表格使用系统文件选择器；导出 Excel 模板、课程表和 `.ics` 日历文件会写入系统公共下载目录（`PUBLIC_DOWNLOADS`），并弹出「打开文件」按钮调起系统应用（如 WPS、日历）。

## 自定义软件信息

软件名称、版本号、开发者名称、辅助 AI 工具与软件简介集中定义在 `utils/app-info.js` 的 `APP_INFO` 常量中。修改该文件后，「设置 → 关于星序课表」入口与关于页面会自动同步。

---

## 数据存储与隐私

- 所有课程、学期、设置、学习待办、考勤记录与导入撤销快照均通过 `uni.setStorageSync` 保存在用户设备本地（浏览器 `localStorage` 或客户端沙盒存储）。
- 本地存储键沿用历史前缀 `shiguang_`，属于应用内部实现细节，与界面显示品牌名无关。
- 本项目自身代码不包含后端上传逻辑，不会把你的课程或个人日程上传到自建服务器。
- **框架层数据说明**：uni-app 官方框架会按其《uni-app 使用许可协议》收集编译/运行异常日志、版本升级检测信息及必要的身份校验数据；当 `manifest.json` 配置了有效 `appid` 时编译器也会默认开启 uni 统计。如希望关闭应用统计上报，可在 `manifest.json` 中配置 `"uniStatistics": { "enable": false }`，具体框架数据政策以 https://dcloud.io/license/uni-app.html 为准。

---

## 依赖安全加固说明（npm `overrides`）

部分 `@dcloudio` 编译子包在依赖声明中写死了存在安全告警的旧版精确版本号。为修复代码安全扫描（SCA）告警，`package.json` 中通过 npm `overrides` 强制统一了以下已修复版本（升级后 H5 与 App 生产构建均已实测通过）：

| 依赖包 | 原嵌套/锁定版本 | 加固后版本 | 对应安全修复 |
| --- | --- | --- | --- |
| `postcss` | `8.5.6`（`uni-nvue-styler` 嵌套） | `8.5.18` | CVE-2026-73646、CVE-2026-41305 |
| `@intlify/core-base` | `9.1.9`（`uni-cli-shared` 锁定） | `9.1.11`（配套 `@intlify/shared` `9.1.10`） | CVE-2025-27597（原型链污染） |
| `esbuild` | `0.20.2` | `0.25.0` | GHSA-67mh-4wv8-2f99 |
| `vite` | `5.2.8` | `5.4.20` | CVE-2025-58751（同主版本 v5 升级） |
| `@babel/core` | `7.25.2` | `7.29.6` | CVE-2026-49356 |

请勿删除 `package.json` 中的 `overrides` 字段，否则下次执行 `npm install` 时会重新回退到带漏洞的旧版本。

## 版权声明与第三方许可说明（Copyright & License Audit）

### 1. 本项目许可证
本项目源代码、界面样式与原创应用图标（`static/app-logo.svg`）以 **MIT License** 发布，版权归 **科技语者（Copyright © 2026 科技语者）** 所有，完整条款见根目录 [LICENSE](./LICENSE) 文件。

### 2. 字体与外部资源
- **界面字体**：App 界面仅通过系统字体族名称（`-apple-system`、`PingFang SC`、`Microsoft YaHei`、通用 `sans-serif / monospace` 等）调用用户设备自带的系统字体，不涉及字体文件分发。
- **启动图内嵌字体子集（免费可商用）**：为避免在启动图中使用微软雅黑（字库版权归方正所有，商业美术图场景存在授权风险）或 Consolas，启动图全部文字改用 **思源黑体（Noto Sans SC，Adobe / Google 开源）** 的子集版本：
  - 存放位置：`static/fonts/xingxu-sans-sc-{500,700,900}.woff2`（仅含启动图与常用品牌文字字形，每个约 35KB）。
  - 许可证：**SIL Open Font License 1.1（OFL-1.1）**，允许免费商业使用、印刷、嵌入软件及修改，完整许可证原文随包附于 `static/fonts/OFL-NotoSansSC.txt`。
  - OFL 合规处理：原字体版权声明为 `Copyright 2014-2021 Adobe, with Reserved Font Name 'Source'`。因保留名为 `Source`，子集（属于修改版）已按 OFL 第 3 条重命名家族名为 **`XingXu Sans SC`**（不含 `Source`），并在字体元数据 nameID 0/13/14 中完整保留 Adobe 原始版权与 OFL 许可声明。
- 项目源码不引用任何外部网络图片、外部脚本或远程样式资源；所有图标与 Logo 均为本地 SVG 文件。

### 3. 默认示例数据说明
- 内置默认课程中的教师姓名（如「林知远」「沈清禾」等）、课程备注与教室场景均为程序生成的**虚构示例数据**，不指向任何真实个人或机构；用户可自行修改或清空。

### 4. 第三方 npm 依赖许可证核查
本项目直接依赖及其传递依赖均经过许可证扫描，均为宽松型开源许可证（MIT、Apache-2.0、ISC、BSD-2/3-Clause、CC0-1.0 等），不存在 GPL/AGPL 强传染性许可证或禁止商用条款。主要依赖如下：

| 依赖包 | 用途 | 许可证 | 版权/维护方 |
| --- | --- | --- | --- |
| `vue` | 前端视图框架 | MIT | Copyright (c) 2018-present Yuxi (Evan) You and Vue contributors |
| `vue-i18n` | uni-app 运行时国际化支持 | MIT | Copyright (c) 2015 Kazuya Kawaguchi |
| `vite` | 构建工具 | MIT | Copyright (c) 2019-present Yuxi (Evan) You and Vite contributors |
| `sass` | CSS 预处理器（开发依赖） | MIT | Copyright (c) Google Inc. and contributors |
| `@dcloudio/uni-app` / `uni-h5` 等**开源编译与源码部分** | uni-app 跨端运行时与编译器 | Apache-2.0 | Copyright (c) DCloud 及 uni-app 贡献者 |
| uni-app 闭源 Runtime / 框架整体使用 | 应用打包与运行基座 | 《uni-app 使用许可协议》（见下方说明） | Copyright (c) 数字天堂（北京）网络技术有限公司（DCloud） |
| `xlsx`（SheetJS） | Excel 文件读写 | Apache-2.0 | Copyright (c) SheetJS LLC / SheetJS contributors |

> **关于 uni-app 的特别许可说明（已核对官方协议原文 https://dcloud.io/license/uni-app.html）**：
> - uni-app 开源源码部分遵循 **Apache-2.0**，闭源 Runtime 部分知识产权归 DCloud 所有，框架整体同时受《uni-app 使用许可协议》约束。
> - **可以免费开发商业应用**，使用框架开发的应用代码与输出物（网站、App、小程序）知识产权归开发者（科技语者）所有，因此本项目自有代码采用 MIT License 授权不存在冲突。
> - 使用该框架须遵守其官方义务，主要包括：不得破解、反编译或逆向框架闭源部分；未经书面许可不得利用 DCloud 框架文件或组件制作与其竞争开发者用户的同类开发框架；若打包原生 App，仅可使用 DCloud 官方云打包或官方离线打包 SDK，不能使用第三方 App 打包平台。
> - 使用 Apache-2.0 许可组件分发编译产物时，请保留其原始许可证说明（见 https://www.apache.org/licenses/LICENSE-2.0）。各依赖包在 `node_modules/<包名>/` 下均附有各自的许可证文件。

### 5. 线性 SVG 图标第三方参考声明
`static/icons/` 与 `scripts/generate-icons.mjs` 中的部分 24×24 几何线性图标造型参考了 Feather Icons / Lucide Icons 的通用图形路径设计。为避免任何版权归属疑问，在此完整保留其要求的版权与许可证声明：

#### Feather Icons 部分
- 来源：Feather Icons（https://feathericons.com）
- 许可证：MIT License
- 版权声明：Copyright (c) 2013-2017 Cole Bemis

MIT License（Feather Icons 部分适用）：
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

#### Lucide Icons 部分
- 来源：Lucide Icons（https://lucide.dev）
- 许可证：ISC License

ISC License（Lucide Icons 部分适用）：
> Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
>
> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

### 6. 构建链数据文件补充致谢
- 构建工具链使用的浏览器兼容性数据包 `caniuse-lite` 遵循 **CC BY 4.0** 许可（原始数据致谢 © Alexis Deveria 与 Browserslist 项目贡献者，https://creativecommons.org/licenses/by/4.0/）；该依赖仅作为构建期数据使用，不进入 App/H5 发布产物。完整署名与使用说明见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。
- 构建链中的文件系统工具包 `graceful-fs` 遵循 **Blue Oak Model License 1.0.0**（宽松型开源许可，无附加限制）。

---

## AI 辅助开发声明
本项目的代码编写与部分视觉方案整理过程中使用了 **WorkBuddy** 作为辅助 AI 工具。项目的软件著作权与 MIT 许可证授权主体为 **科技语者**。
