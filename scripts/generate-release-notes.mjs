import fs from 'node:fs'
import path from 'node:path'

const tag = process.argv[2] || 'v1.0.8'
const outFile = process.argv[3] || 'release-notes.md'
const version = tag.replace(/^v/i, '')

const readme = fs.readFileSync(path.resolve('README.md'), 'utf8')
const heading = `## V${version} 更新日志`
let changelog = ''
const startIdx = readme.indexOf(heading)
if (startIdx !== -1) {
	const rest = readme.slice(startIdx + heading.length)
	const nextIdx = rest.search(/\n##\s/)
	changelog = (nextIdx === -1 ? rest : rest.slice(0, nextIdx)).replace(/^[：:（(][^\n]*[）)]\n/, '\n').trim()
	// 去掉标题行里括号说明后的残留，仅保留列表项
	const lines = changelog.split('\n').filter(l => l.trim().startsWith('-') || l.trim() === '')
	changelog = lines.join('\n').trim()
}

if (!changelog) {
	changelog = '- 详见仓库提交记录与 README 版本日志。'
}

const body = `## 星序课表 ${tag} 正式版

> 知时而行，星序井然。本发行版由 CNB 云原生构建流水线自动打包发布。

### 本次更新
${changelog}

### 附件说明
| 附件 | 用途 |
| --- | --- |
| \`xingxu-timetable-h5-${tag}.zip\` | 网页版（H5）成品包，解压后放到任意静态服务器或 Nginx 目录即可访问 |
| \`xingxu-website-${tag}.zip\` | 星序课表品牌官网静态文件包 |
| \`星序课表-Excel导入模板.xlsx\` | 官方标准课表导入模板，可直接在 App 内导入 |
| Source code (zip / tar.gz) | 平台自动生成的完整源代码（MIT License） |

### Android 安装包（APK）说明
云原生构建环境不含 Android 原生离线打包 SDK，APK 安装包需通过 HBuilderX「发行 → 原生 App-云打包」生成。作者打包完成后会将对应版本的 APK 补充上传到本页面的附件列表中；你也可以拉取当前 Tag 源码自行云打包。

- 开源许可证：MIT License（第三方组件遵循其各自开源许可）
- 开发者：科技语者 ｜ 辅助 AI 工具：WorkBuddy
`

fs.writeFileSync(path.resolve(outFile), body, 'utf8')
console.log('Release notes written to', outFile)
