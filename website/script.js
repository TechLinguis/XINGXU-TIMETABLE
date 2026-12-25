/* 星序课表官网交互脚本（纯本地运行，无外部请求） */
(function () {
	'use strict';

	// ---------- 1. 移动端导航菜单 ----------
	var menuToggle = document.getElementById('menuToggle');
	var mainNav = document.getElementById('mainNav');
	if (menuToggle && mainNav) {
		menuToggle.addEventListener('click', function () {
			var open = mainNav.classList.toggle('open');
			menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
		});
		mainNav.querySelectorAll('a').forEach(function (link) {
			link.addEventListener('click', function () {
				mainNav.classList.remove('open');
				menuToggle.setAttribute('aria-expanded', 'false');
			});
		});
	}

	// ---------- 2. 滚动入场动画 ----------
	var revealEls = document.querySelectorAll('.reveal');
	if ('IntersectionObserver' in window) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('visible');
					io.unobserve(entry.target);
				}
			});
		}, { threshold: 0.08 });
		revealEls.forEach(function (el) { io.observe(el); });
	} else {
		revealEls.forEach(function (el) { el.classList.add('visible'); });
	}

	// ---------- 3. Hero 手机样机切换 ----------
	var heroShot = document.getElementById('heroShot');
	var shotMap = {
		week: 'assets/screenshots/week.png',
		today: 'assets/screenshots/today.png',
		toolbox: 'assets/screenshots/toolbox.png',
		reminder: 'assets/screenshots/reminder.png'
	};
	document.querySelectorAll('.hs-btn').forEach(function (btn) {
		btn.addEventListener('click', function () {
			document.querySelectorAll('.hs-btn').forEach(function (b) {
				b.classList.remove('active');
				b.setAttribute('aria-selected', 'false');
			});
			btn.classList.add('active');
			btn.setAttribute('aria-selected', 'true');
			var key = btn.getAttribute('data-shot');
			if (heroShot && shotMap[key]) {
				heroShot.src = shotMap[key];
				heroShot.alt = '星序课表 - ' + btn.textContent.trim() + '界面';
			}
		});
	});

	// ---------- 4. 实拍画廊切换与灯箱 ----------
	var galleryData = {
		week: {
			img: 'assets/screenshots/week.png',
			title: '一眼看清整周安排',
			text: '左侧完整显示每节课的上课与下课时间，今日列高亮并带有当前时间指示线。非本周课程以浅色呈现，点一下表头星期就能切到那天看详情。',
			points: ['支持周次快速切换与「本周」定位', '按课程名、教师或教室精确搜索过滤', '右上角一键记一门新课']
		},
		today: {
			img: 'assets/screenshots/today.png',
			title: '今日节奏，尽在掌握',
			text: '钴蓝日程概览卡直观展示今日门数与节次进度，搭配假期倒数日和「学习待办」卡片，把今天要上的课和要交的作业放在同一个视线里。',
			points: ['正在上课 / 即将上课 / 已结束状态自动流转', '支持一键复制当日完整课表发给同学', '未完成任务自动在底部导航亮起小红点']
		},
		toolbox: {
			img: 'assets/screenshots/toolbox.png',
			title: '导入导出与实用工具箱',
			text: 'Excel 表格导入、模板下载、导出系统日历 (.ics)、1080×1920 课表海报、自习空档速查、出勤统计和冲突检测，全都收纳在这里。',
			points: ['支持合并追加、覆盖重叠或替换导入', '每次导入自动保留快照，支持一键撤销', '自习空档一键复制约同学一起自习']
		},
		reminder: {
			img: 'assets/screenshots/reminder.png',
			title: '准时提醒，从容进教室',
			text: '提醒直达手机系统通知栏，也可以一键导出带提前闹钟的 .ics 日历文件导入手机原生日历。全局提醒与单门课程提醒都能独立开关。',
			points: ['支持设置默认提前提醒分钟数', '内置测试通知按钮，一键验证权限与推送', '提供系统通知权限设置快捷入口']
		}
	};

	var galleryShot = document.getElementById('galleryShot');
	var galleryTitle = document.getElementById('galleryTitle');
	var galleryText = document.getElementById('galleryText');
	var galleryPoints = document.getElementById('galleryPoints');

	document.querySelectorAll('.g-tab').forEach(function (tab) {
		tab.addEventListener('click', function () {
			document.querySelectorAll('.g-tab').forEach(function (t) {
				t.classList.remove('active');
				t.setAttribute('aria-selected', 'false');
			});
			tab.classList.add('active');
			tab.setAttribute('aria-selected', 'true');
			var data = galleryData[tab.getAttribute('data-gallery')];
			if (!data) return;
			galleryShot.src = data.img;
			galleryTitle.textContent = data.title;
			galleryText.textContent = data.text;
			galleryPoints.innerHTML = '';
			data.points.forEach(function (p) {
				var li = document.createElement('li');
				li.textContent = p;
				galleryPoints.appendChild(li);
			});
		});
	});

	var lightbox = document.getElementById('lightbox');
	var lightboxImg = document.getElementById('lightboxImg');
	var lightboxClose = document.getElementById('lightboxClose');
	var galleryPhoneBtn = document.getElementById('galleryPhoneBtn');

	function openLightbox() {
		lightboxImg.src = galleryShot.src;
		lightbox.hidden = false;
		document.body.style.overflow = 'hidden';
	}
	function closeLightbox() {
		lightbox.hidden = true;
		document.body.style.overflow = '';
	}
	if (galleryPhoneBtn) {
		galleryPhoneBtn.addEventListener('click', openLightbox);
		galleryPhoneBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter') openLightbox(); });
	}
	if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
	if (lightbox) lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lightbox && !lightbox.hidden) closeLightbox(); });

	// ================= 5. 在线 Excel 解析体验 =================
	var DAY_LABELS = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
	var SECTION_TIMES = [
		['08:00', '08:45'], ['08:55', '09:40'], ['10:00', '10:45'], ['10:55', '11:40'],
		['14:00', '14:45'], ['14:55', '15:40'], ['16:00', '16:55'], ['16:55', '17:40'],
		['19:00', '19:45'], ['19:55', '20:40'], ['20:50', '21:35'], ['21:40', '22:25']
	];

	function cleanCell(v) {
		return String(v === null || v === undefined ? '' : v).replace(/[\r\n]+/g, ' ').trim();
	}

	function parseDay(text) {
		var s = cleanCell(text);
		if (!s) return 0;
		var m = s.match(/(?:星期|周|礼拜)\s*([一二三四五六日天1-7])/) || s.match(/^([一二三四五六日天1-7])$/);
		if (m) {
			var ch = m[1];
			var map = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7 };
			return map[ch] || Number(ch) || 0;
		}
		var lower = s.toLowerCase();
		var enMap = { mon: 1, monday: 1, tue: 2, tuesday: 2, wed: 3, wednesday: 3, thu: 4, thur: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6, sun: 7, sunday: 7 };
		for (var k in enMap) {
			if (lower.indexOf(k) !== -1) return enMap[k];
		}
		if (/^[1-7]$/.test(s)) return Number(s);
		return 0;
	}

	function toMinutes(hm) {
		var p = hm.split(':');
		return Number(p[0]) * 60 + Number(p[1]);
	}

	function parseSections(sectionsText, startCell, endCell, timeText) {
		if (startCell !== undefined && startCell !== '' && endCell !== undefined && endCell !== '') {
			var s0 = Number(String(startCell).match(/\d+/) || 0);
			var e0 = Number(String(endCell).match(/\d+/) || 0);
			if (s0 >= 1 && e0 >= s0) return { start: s0, end: Math.min(12, e0) };
		}
		var raw = cleanCell(sectionsText || timeText);
		if (!raw && (timeText || startCell)) raw = cleanCell(timeText || startCell);
		var tm = raw.match(/(\d{1,2}:\d{2})\s*[-~～—–至]\s*(\d{1,2}:\d{2})/);
		if (tm) {
			var t1 = toMinutes(tm[1]), t2 = toMinutes(tm[2]);
			var hitStart = 0, hitEnd = 0;
			for (var i = 0; i < SECTION_TIMES.length; i++) {
				var st = toMinutes(SECTION_TIMES[i][0]), et = toMinutes(SECTION_TIMES[i][1]);
				if (st < t2 && et > t1) {
					if (!hitStart) hitStart = i + 1;
					hitEnd = i + 1;
				}
			}
			if (hitStart) return { start: hitStart, end: hitEnd };
		}
		var rm = raw.match(/(\d{1,2})\s*[-~～—–至]\s*(\d{1,2})/);
		if (rm) {
			var a = Number(rm[1]), b = Number(rm[2]);
			if (a >= 1 && b >= a) return { start: a, end: Math.min(12, b) };
		}
		var single = raw.match(/(\d{1,2})/);
		if (single) {
			var n = Number(single[1]);
			if (n >= 1 && n <= 12) return { start: n, end: n };
		}
		return null;
	}

	function formatWeeks(text, parityText) {
		var raw = cleanCell(text) || '全学期';
		raw = raw.replace(/周$/g, '');
		var combined = raw + ' ' + cleanCell(parityText || '');
		var parity = '';
		if (/单周|奇周|odd/i.test(combined)) parity = '单周';
		else if (/双周|偶周|even/i.test(combined)) parity = '双周';
		if (/^1-(\d+)$/.test(raw) || /^第?\d+周?$/.test(raw)) {
			return (raw === '' ? '全学期' : raw.replace(/^第?/, '') + (raw === '' ? '' : '周')) + (parity ? ' · ' + parity : '');
		}
		return raw + (parity ? ' · ' + parity : '');
	}

	function findHeaderRow(rows) {
		var best = null;
		for (var r = 0; r < Math.min(rows.length, 25); r++) {
			var row = (rows[r] || []).map(cleanCell);
			var map = {};
			var dayCols = [];
			for (var c = 0; c < row.length; c++) {
				var t = row[c].replace(/\s+/g, '');
				if (!t) continue;
				if (/^(星期|周|礼拜)[一二三四五六日天1-7](上午|下午)?$/.test(t)) {
					dayCols.push({ col: c, day: parseDay(t) });
					continue;
				}
				if (map.name === undefined && /课程名|课程名称|科目|课程$|名称/.test(t) && !/教师|老师|教室|地点/.test(t)) map.name = c;
				else if (map.teacher === undefined && /教师|老师|授课人/.test(t)) map.teacher = c;
				else if (map.room === undefined && /教室|地点|场地|上课地点/.test(t)) map.room = c;
				else if (map.day === undefined && /^(星期|周几|周次星期|星期几|day)$/i.test(t)) map.day = c;
				else if (map.sections === undefined && /节次|上课节次|第几节|节数/.test(t) && !/开始|结束/.test(t)) map.sections = c;
				else if (map.startSec === undefined && /开始节次|起始节次|始节/.test(t)) map.startSec = c;
				else if (map.endSec === undefined && /结束节次|终止节次|末节/.test(t)) map.endSec = c;
				else if (map.time === undefined && /上课时间|时间|时段/.test(t) && !/节次|周次/.test(t)) map.time = c;
				else if (map.weeks === undefined && /上课周次|周次|周范围|开课周/.test(t)) map.weeks = c;
				else if (map.parity === undefined && /单双周|周别/.test(t)) map.parity = c;
			}
			if (map.name !== undefined && (map.day !== undefined || map.sections !== undefined || map.startSec !== undefined || map.time !== undefined) && dayCols.length < 3) {
				best = { rowIndex: r, map: map, type: 'list' };
				break;
			}
			if (dayCols.length >= 3 && !best) {
				best = { rowIndex: r, dayCols: dayCols, type: 'grid' };
			}
		}
		return best;
	}

	function expandMerges(rows, merges) {
		var grid = rows.map(function (row) { return row.slice(); });
		(merges || []).forEach(function (m) {
			var val = (grid[m.s.r] && grid[m.s.r][m.s.c] !== undefined) ? grid[m.s.r][m.s.c] : '';
			for (var r = m.s.r; r <= m.e.r; r++) {
				if (!grid[r]) grid[r] = [];
				for (var c = m.s.c; c <= m.e.c; c++) {
					grid[r][c] = val;
				}
			}
		});
		return grid;
	}

	function parseGridBlock(text) {
		var raw = String(text || '').trim();
		if (!raw || raw === '/' || raw === '-' || raw === '无') return null;
		var weekMatches = raw.match(/(\d{1,2}\s*[-~～—–至]\s*\d{1,2}\s*(?:单|双)?周|\d{1,2}\s*单周|\d{1,2}\s*双周|单周|双周|全周)/g) || [];
		var weekString = weekMatches.join(',');
		var body = raw;
		weekMatches.forEach(function (m) { body = body.split(m).join(' '); });
		var parts = body.split(/[\n|｜;；]+/).map(function (x) { return x.trim(); }).filter(Boolean);
		if (!parts.length) return null;
		var name = parts[0].replace(/^\d{1,2}\s*[-~～]\s*\d{1,2}\s*/, '').trim();
		if (!name) return null;
		var teacher = '', room = '';
		var roomRe = /(楼|室|馆|厅|场|区|中心|教[A-Z0-9]|[A-Z]?\d{2,4})$/i;
		for (var i = 1; i < parts.length; i++) {
			var p = parts[i].replace(/^(教室|地点|教师|老师)\s*[:：]\s*/, '');
			if (!room && roomRe.test(p)) room = p;
			else if (!teacher) teacher = p;
			else if (!room) room = p;
		}
		return { name: name, teacher: teacher, room: room || '待定教室', weekString: weekString || '全学期' };
	}

	function parseWorkbookArrayBuffer(buffer) {
		if (typeof XLSX === 'undefined') {
			throw new Error('表格解析组件未能加载，请确认 vendor/xlsx.full.min.js 与网页在同一目录下');
		}
		var wb = XLSX.read(buffer, { type: 'array' });
		var allResults = [];
		wb.SheetNames.forEach(function (sheetName) {
			var ws = wb.Sheets[sheetName];
			var rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
			var header = findHeaderRow(rawRows);
			if (!header) return;
			var items = [];
			var skipped = 0;

			if (header.type === 'list') {
				var m = header.map;
				for (var r = header.rowIndex + 1; r < rawRows.length; r++) {
					var row = rawRows[r] || [];
					var name = cleanCell(m.name !== undefined ? row[m.name] : '');
					if (!name) {
						if (row.some(function (c) { return cleanCell(c); })) skipped++;
						continue;
					}
					var day = parseDay(m.day !== undefined ? row[m.day] : '');
					if (!day && m.time !== undefined) day = parseDay(row[m.time]);
					var sec = parseSections(
						m.sections !== undefined ? row[m.sections] : '',
						m.startSec !== undefined ? row[m.startSec] : undefined,
						m.endSec !== undefined ? row[m.endSec] : undefined,
						m.time !== undefined ? row[m.time] : ''
					);
					if (!day || !sec || day > 7) {
						skipped++;
						items.push({ ok: false, name: name, reason: !day ? '星期未识别' : '节次未识别' });
						continue;
					}
					var weekLabel = formatWeeks(m.weeks !== undefined ? row[m.weeks] : '', m.parity !== undefined ? row[m.parity] : '');
					items.push({
						ok: true,
						name: name,
						day: day,
						sec: sec.start + '-' + sec.end,
						week: weekLabel,
						info: [m.teacher !== undefined ? cleanCell(row[m.teacher]) : '', m.room !== undefined ? cleanCell(row[m.room]) : ''].filter(Boolean).join(' / ') || '未填写'
					});
				}
			} else if (header.type === 'grid') {
				var grid = expandMerges(rawRows, ws['!merges']);
				// 建立节次行映射
				var rowSec = {};
				for (var gr = header.rowIndex + 1; gr < grid.length; gr++) {
					var label = cleanCell(grid[gr][0]);
					var m1 = label.match(/(\d{1,2})/);
					if (m1) rowSec[gr] = Number(m1[1]);
					else if (rowSec[gr - 1]) rowSec[gr] = rowSec[gr - 1] + 1;
				}
				// 按列收集课程块，相邻行同名合并
				header.dayCols.forEach(function (dc) {
					var mergedBlocks = [];
					for (var gr2 = header.rowIndex + 1; gr2 < grid.length; gr2++) {
						var val = grid[gr2] && grid[gr2][dc.col] !== undefined ? String(grid[gr2][dc.col]) : '';
						if (!val.trim()) continue;
						var blk = parseGridBlock(val);
						if (!blk) continue;
						var secNum = rowSec[gr2] || (gr2 - header.rowIndex);
						var last = mergedBlocks[mergedBlocks.length - 1];
						if (last && last.name === blk.name && last.endSec === secNum - 1) {
							last.endSec = secNum;
						} else {
							mergedBlocks.push({ name: blk.name, teacher: blk.teacher, room: blk.room, week: blk.weekString, startSec: secNum, endSec: secNum });
						}
					}
					mergedBlocks.forEach(function (b) {
						if (b.startSec > 12) return;
						items.push({
							ok: true,
							name: b.name,
							day: dc.day,
							sec: b.startSec + '-' + b.endSec,
							week: b.week.replace(/,/g, ','),
							info: [b.teacher, b.room].filter(Boolean).join(' / ')
						});
					});
				});
				// 按星期和节次排序
				items.sort(function (a, b) { return a.day - b.day || parseInt(a.sec, 10) - parseInt(b.sec, 10); });
			}

			if (items.length) {
				allResults.push({ sheetName: sheetName, items: items, skipped: skipped, type: header.type });
			}
		});

		if (!allResults.length) {
			throw new Error('未识别到有效课表。请确认表格包含「课程名称 + 星期/节次」清单表头，或「星期一～星期日」矩阵表头。');
		}
		allResults.sort(function (a, b) { return b.items.filter(function (i) { return i.ok; }).length - a.items.filter(function (i) { return i.ok; }).length; });
		return allResults[0];
	}

	// UI 渲染
	var dropZone = document.getElementById('dropZone');
	var excelInput = document.getElementById('excelInput');
	var dzTitle = document.getElementById('dzTitle');
	var lrPlaceholder = document.getElementById('lrPlaceholder');
	var lrContent = document.getElementById('lrContent');
	var lrFileName = document.getElementById('lrFileName');
	var lrSummary = document.getElementById('lrSummary');
	var lrTableBody = document.getElementById('lrTableBody');
	var lrHint = document.getElementById('lrHint');
	var clearLabBtn = document.getElementById('clearLabBtn');
	var sampleBtn = document.getElementById('sampleBtn');

	function showPreview(fileName, sheetResult) {
		var validItems = sheetResult.items.filter(function (i) { return i.ok; });
		var invalidItems = sheetResult.items.filter(function (i) { return !i.ok; });
		lrPlaceholder.hidden = true;
		lrContent.hidden = false;
		clearLabBtn.hidden = false;
		lrFileName.textContent = fileName;
		lrSummary.textContent = (sheetResult.type === 'grid' ? '矩阵周课表' : '课程清单') + ' · 工作表「' + sheetResult.sheetName + '」 · 识别有效 ' + validItems.length + ' 门' + (invalidItems.length + sheetResult.skipped ? ' · 跳过/待核对 ' + (invalidItems.length + sheetResult.skipped) + ' 行' : '');

		lrTableBody.innerHTML = '';
		var displayItems = sheetResult.items.slice(0, 60);
		displayItems.forEach(function (item) {
			var tr = document.createElement('tr');
			if (item.ok) {
				tr.innerHTML = '<td><span class="st-ok">可导入</span></td>';
				appendCell(tr, item.name);
				appendCell(tr, DAY_LABELS[item.day]);
				appendCell(tr, '第 ' + item.sec + ' 节');
				appendCell(tr, item.week);
				appendCell(tr, item.info);
			} else {
				tr.innerHTML = '<td><span class="st-bad">' + escapeHtml(item.reason || '跳过') + '</span></td>';
				appendCell(tr, item.name);
				appendCell(tr, '—');
				appendCell(tr, '—');
				appendCell(tr, '—');
				appendCell(tr, '请在导入预览中修正');
			}
			lrTableBody.appendChild(tr);
		});
		lrHint.textContent = (sheetResult.items.length > 60 ? '预览仅展示前 60 条，完整版 App 支持全部导入。' : '') + 'App 内导入还支持「重复跳过 / 覆盖重叠 / 替换学期」与一键撤销。';
	}

	function appendCell(tr, text) {
		var td = document.createElement('td');
		td.textContent = text || '';
		tr.appendChild(td);
	}
	function escapeHtml(s) {
		return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
	}

	function handleFile(file) {
		if (!file) return;
		if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
			alert('请选择 .xlsx、.xls 或 .csv 表格文件');
			return;
		}
		dzTitle.textContent = '正在解析：' + file.name;
		var reader = new FileReader();
		reader.onload = function (ev) {
			try {
				var result = parseWorkbookArrayBuffer(new Uint8Array(ev.target.result));
				dzTitle.textContent = file.name + '（点击可重新选择）';
				showPreview(file.name, result);
			} catch (err) {
				dzTitle.textContent = '点击重新选择 Excel 表格';
				alert('解析未成功：' + (err && err.message ? err.message : String(err)));
			}
		};
		reader.onerror = function () {
			dzTitle.textContent = '点击重新选择 Excel 表格';
			alert('读取文件失败，请重试');
		};
		reader.readAsArrayBuffer(file);
	}

	if (dropZone && excelInput) {
		dropZone.addEventListener('click', function () { excelInput.click(); });
		dropZone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); excelInput.click(); } });
		excelInput.addEventListener('change', function (e) {
			if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
			excelInput.value = '';
		});
		['dragenter', 'dragover'].forEach(function (type) {
			dropZone.addEventListener(type, function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
		});
		['dragleave', 'drop'].forEach(function (type) {
			dropZone.addEventListener(type, function (e) { e.preventDefault(); dropZone.classList.remove('dragover'); });
		});
		dropZone.addEventListener('drop', function (e) {
			if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
		});
	}

	if (sampleBtn) {
		sampleBtn.addEventListener('click', function () {
			try {
				var aoa = [
					['课程名称', '星期', '节次', '上课周次', '授课教师', '上课教室'],
					['高等数学（上）', '周一', '1-2', '1-16周', '林知远', '博学楼 B204'],
					['大学英语（四）', '周二', '08:00-09:40', '1-16单周', '周清言', '外语楼 302'],
					['数据结构与算法', '周三', '3-4', '1-8,10-16周', '陈默', '计算机楼 A301'],
					['大学物理实验', '周四', '第5-6节', '1-12双周', '叶青', '实验中心 204'],
					['羽毛球专项', '周五', '7-8节', '1-16周', '赵教练', '东区体育馆'],
					['示例异常行（星期填错）', '周八', '9-10', '1-5周', '', '']
				];
				var wb = XLSX.utils.book_new();
				XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), '示例课表');
				var out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
				var result = parseWorkbookArrayBuffer(new Uint8Array(out));
				dzTitle.textContent = '已载入内置示例（也可点我上传自己的表格）';
				showPreview('官网内置示例课表.xlsx', result);
			} catch (err) {
				alert('示例加载失败：' + err.message);
			}
		});
	}

	if (clearLabBtn) {
		clearLabBtn.addEventListener('click', function () {
			lrContent.hidden = true;
			lrPlaceholder.hidden = false;
			clearLabBtn.hidden = true;
			dzTitle.textContent = '点击选择或拖入 Excel 表格';
		});
	}
})();
