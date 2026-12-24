// 软件元信息唯一数据源：关于页面、设置页与版本展示均从这里读取
export const APP_INFO = {
	name: '星序课表',
	englishName: 'XINGXU TIMETABLE',
	slogan: '知时而行，星序井然。',
	version: '1.0.3',
	versionCode: '103',
	versionLabel: 'V1.0.3',
	developer: '科技语者',
	aiTool: 'WorkBuddy',
	releaseNotes: [
		'修复安卓真机导入 Excel 提示「所选文件内容为空」的问题：绕开 Native.js 不支持传递字节数组参数的限制，改用四重原生流读取方案兼容 content:// 与各类文件来源',
		'优化海报保存到相册失败时的本地兜底读取方式，移除不稳定的字节缓冲区调用'
	],
	description:
		'星序课表是一款专为校园生活打造的移动端课表与学习助手。支持周课表与今日日程、单双周与不连续周次、自定义上下课时间、Excel 智能导入导出、系统日历提醒、作业考试 DDL 待办、课堂考勤打卡与高清课表海报，让每一堂课都有恰到好处的秩序。'
}
