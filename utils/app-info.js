// 软件元信息唯一数据源：关于页面、设置页与版本展示均从这里读取
export const APP_INFO = {
	name: '星序课表',
	englishName: 'XINGXU TIMETABLE',
	slogan: '知时而行，星序井然。',
	version: '1.0.8',
	versionCode: '108',
	versionLabel: 'V1.0.8',
	developer: '科技语者',
	aiTool: 'WorkBuddy',
	releaseNotes: [
		'修复云端构建缺少 Linux Rollup 可选依赖导致的流水线报错，构建环境升级至 Node 22，新增推送 v* Tag 自动发布 CNB 发行版并附带网页版与官网成品包'
	],
	description:
		'星序课表是一款专为校园生活打造的移动端课表与学习助手。支持周课表与今日日程、单双周与不连续周次、自定义上下课时间、Excel 智能导入导出、系统日历提醒、作业考试 DDL 待办、课堂考勤打卡与高清课表海报，让每一堂课都有恰到好处的秩序。'
}
