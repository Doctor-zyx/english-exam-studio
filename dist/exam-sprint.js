/* ExamSprint — Targeted PhD English Final Exam Workspace (Parts I–V, 100 pts).
 * All state persists in S.drafts / S.results / S.tasks / S.mistakes using StudyCloud-compatible schemas. */
(() => {
  'use strict';

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtInline = v => esc(v).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code class="rc-code">$1</code>');
  const TODAY = () => new Date().toLocaleDateString('sv-SE');
  const wordCount = t => (String(t || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []).length;
  const normSpace = s => String(s || '').replace(/\s+/g, ' ').trim();

  function renderVocabList(vocab) {
    if (!Array.isArray(vocab) || !vocab.length) return '';
    return `<div class="sp-vocab-grid">${vocab.map(entry => {
      const parts = String(entry).split('—');
      const w = (parts[0] || '').trim();
      const m = (parts.slice(1).join('—') || '').trim();
      return `<span class="sp-vocab-chip"><strong>${esc(w)}</strong>${m ? `<span>${esc(m)}</span>` : ''}</span>`;
    }).join('')}</div>`;
  }

  function renderVocabHint(vocab) {
    if (!Array.isArray(vocab) || !vocab.length) return '';
    return `<details class="sp-vocab-hint"><summary>生词卡（点此查难词，不剧透答案 · ${vocab.length} 词）</summary>${renderVocabList(vocab)}</details>`;
  }

  function renderVocabFeedback(vocab) {
    if (!Array.isArray(vocab) || !vocab.length) return '';
    return `<div class="sp-zh-box sp-vocab-box"><span>重点词汇 / 难词速查</span>${renderVocabList(vocab)}</div>`;
  }

  function wrongChoiceHint(partId, picked, answer) {
    if (!picked || picked === answer) return '';
    if (partId === 'part1') {
      if (picked === 'IC') return '为什么不是 IC：这句话主语和谓语动词齐全，语法完整（IC 专指缺主语或缺谓语动词的残缺片段句）。';
      if (picked === 'TG') return '为什么不是 TG：这句话已经把话题收窄到了具体方向，不是大而空的宽泛帽子。';
      if (picked === 'TS') return '为什么不是 TS：这句话并没有局限于一条孤立的数据或小例子，不是过窄句。';
      if (picked === 'BT') return '为什么不能选 BT：最佳主题句必须同时满足“主谓完整 + 范围适中 + 有可展开的控制思想”，这句刚好缺了一环。';
    }
    if (partId === 'part2') {
      if (picked === 'O') return '为什么不是 O：这句话没有“好/坏/错/应该/容易”等主观价值判断词，是在陈述客观情况或数据。';
      if (picked === 'SSD') return '为什么不是 SSD：SSD 必须包含具体硬核证据（精确数字、年份、金额、权威机构或具名案例/直接引语），这句里没有。';
      if (picked === 'F-NP' && answer === 'O') return '为什么不是 F-NP：这句话带有明显个人立场或评价词，无法靠客观统计直接证真，属于主观观点 O。';
      if (picked === 'F-NP' && answer === 'SSD') return '为什么不是 F-NP：这句话已经自带了具体数字/年份/机构或具名案例证据，不需要再额外证明，直接算 SSD。';
    }
    if (partId === 'part5a') {
      if (picked === 'D') return '为什么不能选 D：最佳改写必须同时做到“句式重组 + 原意分毫不差 + 带规范引用”，这句踩了下面这个坑。';
      if (picked === 'C') return '为什么不是 C：注意句末其实已经带了括号引用，问题出在改写内容或句式结构本身。';
      if (picked === 'A' && answer === 'B') return '为什么不是 A：这句的核心毛病不是照抄句式，而是把原文的意思、程度词或范围改歪了。';
      if (picked === 'B' && answer === 'A') return '为什么不是 B：这句大意基本没歪，主要毛病是原样照搬了原句的词序和语法骨架。';
    }
    return '';
  }

  function daysUntil(dateStr) {
    const target = new Date(dateStr + 'T09:00:00');
    const now = new Date();
    const diff = Math.ceil((target.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)) / 86400000);
    return diff;
  }

  function readDraftJSON(state, key, fallback) {
    try {
      const raw = state.drafts[key];
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeDraftJSON(state, key, value) {
    state.drafts[key] = JSON.stringify(value);
  }

  // Diagnostic checks for Part V Summary (150–200 words + citation + own words + objective tone)
  function diagnoseSummary(text, task) {
    const trimmed = String(text || '').trim();
    const wc = wordCount(trimmed);
    const [minW, maxW] = task.wordRange || [150, 200];

    // 1. Word count
    let wordState = 'err', wordMsg = `当前 ${wc} 词（要求 ${minW}–${maxW} 词）`;
    if (wc >= minW && wc <= maxW) {
      wordState = 'ok';
      wordMsg = `${wc} 词 ✓（符合 ${minW}–${maxW} 词要求）`;
    } else if (wc > 0 && wc < minW) {
      wordState = 'warn';
      wordMsg = `${wc} 词 · 还差 ${minW - wc} 词达到下限`;
    } else if (wc > maxW) {
      wordState = 'warn';
      wordMsg = `${wc} 词 · 超出上限 ${wc - maxW} 词，建议删去次要细节`;
    }

    // 2. End-of-summary in-text citation check
    let citState = 'warn', citMsg = task.citationHint;
    if (trimmed) {
      const tailMatch = trimmed.match(/\(([^()]{2,80})\)\s*([.!?])?\s*$/);
      const insidePeriod = /\([^()]*[.!?]\)\s*$/.test(trimmed);
      if (insidePeriod) {
        citState = 'warn';
        citMsg = '检测到括号内带了句号。学术文内引用句号应放在右括号外面，如 ("Why We Struggle").';
      } else if (!tailMatch) {
        if (/\([^()]+\)/.test(trimmed)) {
          citState = 'warn';
          citMsg = '检测到文中括号，但题干明确要求 add an in-text citation at the end of the summary（放在摘要最末尾句号前）。';
        } else {
          citState = 'err';
          citMsg = '尚未检测到文末括号引用！' + task.citationHint;
        }
      } else {
        const inner = tailMatch[1].trim();
        const endPunct = tailMatch[2];
        const normInner = inner.replace(/[“”']/g, '"').toLowerCase();
        const expected = (task.expectedCitations || []).map(x => x.replace(/[()“”']/g, m => (m === '(' || m === ')' ? '' : '"')).toLowerCase());
        const hasQuotes = /^["“].+["”]$/.test(inner);
        if (!endPunct) {
          citState = 'warn';
          citMsg = `已检测到 (${inner})，别忘了在右括号外面补上句末句号 "."！`;
        } else if (task.citationType === 'no-author' && !hasQuotes) {
          citState = 'warn';
          citMsg = `本文未给作者姓名，括号内缩短标题需加英文双引号，例如 ${task.expectedCitations?.[0] || '("Title")'}.`;
        } else if (expected.length && !expected.some(e => normInner.includes(e.replace(/"/g, '')))) {
          citState = 'warn';
          citMsg = `引用内容 (${inner}) 与本文标题/作者可能不匹配，建议用 (${task.expectedCitations?.[0]?.replace(/^[()]+|[()]+$/g, '')}).`;
        } else {
          citState = 'ok';
          citMsg = `文末引用格式规范：(${inner})${endPunct} ✓`;
        }
      }
    }

    // 3. Verbatim copying (5+ consecutive words matching original passage)
    const cleanTokens = s => (String(s || '').toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) || []);
    const srcTokens = cleanTokens(task.passage);
    const srcNgrams = new Set();
    for (let i = 0; i <= srcTokens.length - 5; i++) {
      srcNgrams.add(srcTokens.slice(i, i + 5).join(' '));
    }
    const sumTokens = cleanTokens(trimmed);
    const copied = [];
    for (let i = 0; i <= sumTokens.length - 5; i++) {
      const gram = sumTokens.slice(i, i + 5).join(' ');
      if (srcNgrams.has(gram) && !copied.includes(gram)) copied.push(gram);
    }
    let ownState = 'ok', ownMsg = '未发现连续照抄原文 5 词以上的片段 ✓';
    if (!trimmed) {
      ownState = 'warn';
      ownMsg = '动笔后将自动检测是否连续照搬原句词串';
    } else if (copied.length) {
      ownState = 'warn';
      ownMsg = `发现 ${copied.length} 处与原文连续 5 词相同（如 “${copied[0]}…”），建议换词或调整句式`;
    }

    // 4. Objective tone check
    const subjective = trimmed.match(/\b(?:I think|I believe|I agree|I disagree|in my opinion|from my perspective|we must|we should)\b/i);
    let toneState = 'ok', toneMsg = '客观第三人称转述 ✓';
    if (!trimmed) {
      toneState = 'warn';
      toneMsg = '摘要须保持中立转述，不加个人观点';
    } else if (subjective) {
      toneState = 'warn';
      toneMsg = `检测到 “${subjective[0]}”：纯 Summary 应客观转述文章观点（如 The article argues that...），避免第一人称主张`;
    }

    return {
      wc,
      words: { state: wordState, msg: wordMsg },
      citation: { state: citState, msg: citMsg },
      ownWords: { state: ownState, msg: ownMsg },
      tone: { state: toneState, msg: toneMsg }
    };
  }

  function highlightAnchor(text, anchor) {
    const src = String(text || '');
    if (!anchor) return esc(src);
    const cleaned = String(anchor).replace(/（[^）]*）/g, '').trim();
    const chunks = cleaned.split(/\s*(?:\.\.\.|…)\s*/).map(s => s.trim()).filter(s => s.length >= 2);
    if (!chunks.length) return esc(src);
    const lower = src.toLowerCase();
    const spans = [];
    let cursor = 0;
    for (const ch of chunks) {
      const idx = lower.indexOf(ch.toLowerCase(), cursor);
      if (idx >= 0) {
        spans.push([idx, idx + ch.length]);
        cursor = idx + ch.length;
      }
    }
    if (!spans.length) return esc(src);
    let out = '', pos = 0;
    for (const [s, e] of spans) {
      if (s > pos) out += esc(src.slice(pos, s));
      out += `<mark class="rc-mark">${esc(src.slice(s, e))}</mark>`;
      pos = e;
    }
    if (pos < src.length) out += esc(src.slice(pos));
    return out;
  }

  function ansBadgeMeta(partId, answer) {
    if (partId === 'part1') {
      const map = {
        BT: { tone: 'good', label: 'BT · 最佳主题句' },
        TG: { tone: 'warn', label: 'TG · 过于宽泛' },
        TS: { tone: '', label: 'TS · 过于具体细节' },
        IC: { tone: 'bad', label: 'IC · 语法不完整句' }
      };
      return map[answer] || { tone: '', label: answer };
    }
    if (partId === 'part2') {
      const map = {
        SSD: { tone: 'good', label: 'SSD · 具体支撑细节' },
        'F-NP': { tone: 'warn', label: 'F-NP · 需证据的事实' },
        O: { tone: 'bad', label: 'O · 主观观点判断' }
      };
      return map[answer] || { tone: '', label: answer };
    }
    if (partId === 'part5a') {
      const map = {
        D: { tone: 'good', label: 'D · 最佳改写 Best' },
        C: { tone: 'bad', label: 'C · 缺文内引用 No cit.' },
        B: { tone: 'warn', label: 'B · 信息失真/不全' },
        A: { tone: '', label: 'A · 句式过于相似' }
      };
      return map[answer] || { tone: '', label: answer };
    }
    return { tone: '', label: answer };
  }

  function isItemMemorized(state, prefix, id) {
    return state.tasks?.[`learn:recite:${prefix}:${id}`] === true;
  }

  function summaryStats(state, sprint) {
    if (!sprint?.parts?.length) return { done: 0, reciteDone: 0, total: 0, days: daysUntil('2027-01-03') };
    const [p1, p2, p3, p4, p5] = sprint.parts;
    const p1Done = p1.items.filter(it => state.results['sprint:p1:' + it.id]?.score === 1).length;
    const p2Done = p2.items.filter(it => state.results['sprint:p2:' + it.id]?.score === 1).length;
    const p3Done = p3.passages.filter(p => {
      const r = state.results['sprint:p3:' + p.id];
      return r && r.total > 0 && r.score === r.total;
    }).length;
    const p4Done = p4.paragraphs.filter(p => state.results['sprint:p4:' + p.id]?.score === 1).length;
    const p5aItems = p5.paraphraseSets.flatMap(s => s.questions);
    const p5aDone = p5aItems.filter(q => state.results['sprint:p5a:' + q.id]?.score === 1).length;
    const p5bDone = p5.summaryTasks.filter(t => state.results['sprint:p5b:' + t.id]?.score === 1).length;

    const r1 = p1.items.filter(it => isItemMemorized(state, 'p1', it.id)).length;
    const r2 = p2.items.filter(it => isItemMemorized(state, 'p2', it.id)).length;
    const r3 = p3.passages.filter(p => isItemMemorized(state, 'p3', p.id)).length;
    const r4 = p4.paragraphs.filter(p => isItemMemorized(state, 'p4', p.id)).length;
    const r5a = p5aItems.filter(q => isItemMemorized(state, 'p5a', q.id)).length;
    const r5b = p5.summaryTasks.filter(t => isItemMemorized(state, 'p5b', t.id)).length;

    const done = p1Done + p2Done + p3Done + p4Done + p5aDone + p5bDone;
    const reciteDone = r1 + r2 + r3 + r4 + r5a + r5b;
    const total = p1.items.length + p2.items.length + p3.passages.length + p4.paragraphs.length + p5aItems.length + p5.summaryTasks.length;
    return {
      done,
      reciteDone,
      total,
      days: daysUntil(sprint.examDate || '2027-01-03'),
      parts: {
        part1: { done: p1Done, recite: r1, total: p1.items.length },
        part2: { done: p2Done, recite: r2, total: p2.items.length },
        part3: { done: p3Done, recite: r3, total: p3.passages.length },
        part4: { done: p4Done, recite: r4, total: p4.paragraphs.length },
        part5a: { done: p5aDone, recite: r5a, total: p5aItems.length },
        part5b: { done: p5bDone, recite: r5b, total: p5.summaryTasks.length }
      }
    };
  }

  function render(host, ctx) {
    const { state: S, sprint, save, reward, toast } = ctx;
    if (!sprint?.parts?.length) {
      host.innerHTML = `<div class="panel"><h2>期末冲刺题库尚未就绪</h2><p class="hint">请刷新页面后重试。</p></div>`;
      return;
    }

    const [P1, P2, P3, P4, P5] = sprint.parts;
    const navState = readDraftJSON(S, 'sprint:ui', {
      view: 'hub',
      i1: 0,
      i2: 0,
      i3: 0,
      i4: 0,
      i5a: 0,
      i5b: 0,
      onlyTodo: false,
      peekZh: false,
      reciteTab: 'all',
      reciteMode: 'full',
      reciteFilter: 'all',
      reciteQuery: ''
    });
    if (!navState.reciteTab) navState.reciteTab = 'all';
    if (!navState.reciteMode) navState.reciteMode = 'full';
    if (!navState.reciteFilter) navState.reciteFilter = 'all';
    if (typeof navState.reciteQuery !== 'string') navState.reciteQuery = '';
    let activeBlank = 1, lastEditedBlank = 1;
    let mockTimer = null;
    const revealedSet = new Set();

    function saveUI(patch = {}, persistNow = false) {
      Object.assign(navState, patch);
      writeDraftJSON(S, 'sprint:ui', navState);
      if (persistNow) save(false);
    }

    function clearMockTimer() {
      if (mockTimer) {
        clearInterval(mockTimer);
        mockTimer = null;
      }
    }

    function renderPreAnswerTools(vocab, cleanZhText) {
      if (!vocab?.length && !cleanZhText) return '';
      return `
        <div class="sp-peek-row">
          <div style="flex:1;min-width:220px">${renderVocabHint(vocab)}</div>
          ${cleanZhText ? `<button type="button" class="secondary small" id="sp-toggle-peek-zh">${navState.peekZh ? '隐藏中文句意' : '译 · 先看中文句意'}</button>` : ''}
        </div>
        ${cleanZhText && navState.peekZh ? `<div class="sp-peek-zh"><strong>中文导读（不剧透答案）</strong>${esc(cleanZhText)}</div>` : ''}
      `;
    }

    function bindPreAnswerTools(partTab) {
      const peekBtn = host.querySelector('#sp-toggle-peek-zh');
      if (peekBtn) {
        peekBtn.onclick = () => {
          saveUI({ peekZh: !navState.peekZh }, true);
          draw();
        };
      }
      const toRecite = host.querySelector('[data-sp-to-recite]');
      if (toRecite) {
        toRecite.onclick = () => {
          revealedSet.clear();
          saveUI({ view: 'recite', reciteTab: partTab || toRecite.dataset.spToRecite }, true);
          draw();
          window.scrollTo(0, 0);
        };
      }
    }

    function recordMistake(id, prompt, answer, yourAnswer, explanation, isCorrect) {
      const key = 'sprint:' + id;
      if (!isCorrect) {
        S.mistakes[key] = {
          id: key,
          type: 'sprint',
          prompt,
          answer,
          yourAnswer: String(yourAnswer || '未填写'),
          explanation,
          date: TODAY()
        };
      } else if (S.mistakes[key]) {
        delete S.mistakes[key];
      }
    }

    function drawHub() {
      clearMockTimer();
      const st = summaryStats(S, sprint);
      const dayBadge = st.days > 0 ? `距 1月3日 闭卷考试还有 ${st.days} 天` : st.days === 0 ? '今天考试 · 沉着应考' : '1月3日博士期末考纲题库';
      const rows = [
        { view: 'part1', code: 'Part I', pts: '15 分', title: '识别主题句 · Recognizing Topic Sentences', desc: '填 BT / TG / TS / IC · 含2026样卷原题 + 教材正文例句 + Practice 1A 全集', prog: st.parts.part1, unit: '句' },
        { view: 'part2', code: 'Part II', pts: '15 分', title: '具体支撑细节 · Specific Supporting Details', desc: '填 O / F-NP / SSD · 含2026样卷原题 + 教材 p.39–41 全部 25 句原题', prog: st.parts.part2, unit: '句' },
        { view: 'part3', code: 'Part III', pts: '10 分', title: '过渡词方框选词 · Transition Words & Phrases', desc: '5选5方框填空（严格检查句首大写）· 含样卷基因工程段等 8 篇教材原段', prog: st.parts.part3, unit: '篇' },
        { view: 'part4', code: 'Part IV', pts: '20 分', title: '引言段逻辑排序 · Introductory Paragraphs', desc: '每题 5 分重头戏 · 覆盖教材 Four Introductions 4段范例 + Practice 1 等全部 10 段引言', prog: st.parts.part4, unit: '段' },
        { view: 'part5a', code: 'Part V-1', pts: '10 分', title: '改写类型判别 · Choosing the Best Paraphrase', desc: '选 A / B / C / D（字母可重复）· 教材 Practice 1 全部12题 + 2025真题5题仿真', prog: st.parts.part5a, unit: '题' },
        { view: 'part5b', code: 'Part V-2', pts: '30 分', title: '150–200词科普摘要 · Summary Workbench', desc: '2025博士真题 Sustainability + 3篇教材文章 · 实时检测词数、文末引用与原句照搬', prog: st.parts.part5b, unit: '篇' }
      ];

      host.innerHTML = `
        <div class="sp-wrap">
          <section class="sp-hero">
            <div>
              <div class="sp-countdown-row">
                <span class="sp-pill accent">⚑ ${esc(dayBadge)}</span>
                <span class="sp-pill">闭卷 · 100 分全覆盖</span>
                <span class="sp-pill good">新增：看中文直接背答案 + 题眼口诀模式</span>
              </div>
              <h1>博士英语期末考纲冲刺专练</h1>
              <p>${esc(sprint.scopeSummary)}</p>
              <div class="button-row" style="margin-top:0">
                <button class="primary" id="sp-open-recite">📖 中文背诵速记手册（看中文背答案 + 口诀）</button>
                <button class="secondary" id="sp-open-mock">全真 100 分抽题模拟 →</button>
                <button class="secondary" id="sp-start-first">按题号顺序开刷</button>
              </div>
            </div>
            <div class="sp-hero-stat">
              <span>做题掌握 / 背诵勾选</span>
              <strong>${st.done}<small> / ${st.total}</small></strong>
              <progress max="${Math.max(1, st.total)}" value="${st.done}" aria-label="考纲题池总掌握度"></progress>
              <p>背诵已勾选 <strong>${st.reciteDone}</strong> / ${st.total} · 跨端自动同步</p>
            </div>
          </section>

          <section class="sp-part-list" aria-label="五大考纲题型专练">
            ${rows.map(r => `
              <article class="sp-part-row">
                <div class="sp-part-weight">
                  <span>${esc(r.code)}</span>
                  <strong>${esc(r.pts)}</strong>
                </div>
                <div class="sp-part-info">
                  <h3>${esc(r.title)}</h3>
                  <p>${esc(r.desc)}</p>
                </div>
                <div class="sp-part-prog">
                  <span>刷题 ${r.prog.done}/${r.prog.total} · 背熟 ${r.prog.recite}/${r.prog.total} ${r.unit}</span>
                  <progress max="${Math.max(1, r.prog.total)}" value="${Math.max(r.prog.done, r.prog.recite)}" aria-label="${esc(r.title)}进度"></progress>
                </div>
                <div class="sp-part-actions">
                  <button class="secondary small" data-sp-recite="${r.view}">背诵速记</button>
                  <button class="secondary small" data-sp-open="${r.view}">进入专练 →</button>
                </div>
              </article>
            `).join('')}
          </section>

          <div class="sp-exclude-note">
            <strong>高效冲刺建议：</strong>先用<strong>「中文背诵速记手册」</strong>直接看中文句意、英文高亮题眼词和秒背口诀过一遍全题池（可随时切换“遮住答案”默背自测），再进<strong>「专练 / 100 分模拟卷」</strong>实战检验，复习效率翻倍！
          </div>
        </div>
      `;

      host.querySelectorAll('[data-sp-open]').forEach(b => {
        b.onclick = () => {
          saveUI({ view: b.dataset.spOpen }, true);
          draw();
          window.scrollTo(0, 0);
        };
      });
      host.querySelectorAll('[data-sp-recite]').forEach(b => {
        b.onclick = () => {
          revealedSet.clear();
          saveUI({ view: 'recite', reciteTab: b.dataset.spRecite }, true);
          draw();
          window.scrollTo(0, 0);
        };
      });
      host.querySelector('#sp-open-recite').onclick = () => {
        revealedSet.clear();
        saveUI({ view: 'recite', reciteTab: 'all' }, true);
        draw();
        window.scrollTo(0, 0);
      };
      host.querySelector('#sp-start-first').onclick = () => {
        saveUI({ view: 'part1' }, true);
        draw();
      };
      host.querySelector('#sp-open-mock').onclick = () => {
        saveUI({ view: 'mock' }, true);
        draw();
        window.scrollTo(0, 0);
      };
    }

    // Shared single-choice drill for Part I (BT/TG/TS/IC) & Part II (O/F-NP/SSD)
    function drawCodeDrill(part, prefix, idxKey) {
      clearMockTimer();
      const allItems = part.items;
      const list = navState.onlyTodo
        ? allItems.filter(it => S.results[`sprint:${prefix}:${it.id}`]?.score !== 1)
        : allItems;

      if (!list.length) {
        host.innerHTML = `
          <div class="sp-wrap">
            <div class="sp-topbar">
              <button class="sp-back" id="sp-back-hub">← 返回考纲冲刺总览</button>
            </div>
            <div class="sp-card" style="text-align:center">
              <h2>本部分 ${allItems.length} 道教材原句已全部掌握！</h2>
              <p class="hint">可以切回“显示全部原句”二刷巩固，或进入下一大题。</p>
              <div class="button-row" style="justify-content:center">
                <button class="primary" id="sp-show-all">查看全部 ${allItems.length} 题</button>
                <button class="secondary" id="sp-go-hub">返回冲刺总览</button>
              </div>
            </div>
          </div>`;
        host.querySelector('#sp-back-hub').onclick = host.querySelector('#sp-go-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
        host.querySelector('#sp-show-all').onclick = () => { saveUI({ onlyTodo: false, [idxKey]: 0 }, true); draw(); };
        return;
      }

      const idx = Math.max(0, Math.min(list.length - 1, Number(navState[idxKey]) || 0));
      navState[idxKey] = idx;
      const item = list[idx];
      const resKey = `sprint:${prefix}:${item.id}`;
      const draftKey = `sprint:${prefix}:ans:${item.id}`;
      const res = S.results[resKey];
      const picked = S.drafts[draftKey] || '';
      const masteredCount = allItems.filter(it => S.results[`sprint:${prefix}:${it.id}`]?.score === 1).length;

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <span class="sp-pill accent">${esc(part.code)} · ${esc(part.weight)}</span>
              <span class="sp-pill">已掌握 ${masteredCount} / ${allItems.length}</span>
              <button class="secondary small" id="sp-toggle-todo">${navState.onlyTodo ? '显示全部原句' : '只看未掌握'}</button>
              <button class="secondary small" data-sp-to-recite="${esc(part.id)}">📖 本章背诵清单</button>
            </div>
          </div>

          <div class="sp-card">
            <div class="sp-nav-steps" aria-label="题号导航">
              ${list.map((it, i) => {
                const r = S.results[`sprint:${prefix}:${it.id}`];
                const cls = i === idx ? 'active' : r ? (r.score === 1 ? 'done' : 'missed') : '';
                return `<button class="sp-step-dot ${cls}" data-sp-jump="${i}" aria-label="第 ${i + 1} 题">${i + 1}</button>`;
              }).join('')}
            </div>

            <div class="sp-directions"><strong>Directions (${esc(part.examSpec)}):</strong> ${esc(part.directions)}</div>
            <details class="sp-tips">
              <summary>展开考场秒判口诀</summary>
              <ul>${part.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            </details>

            <div class="row-between">
              <span class="sp-pill">${esc(item.tag)}</span>
              <span class="subtle">第 ${idx + 1} / ${list.length} 题</span>
            </div>

            <p class="sp-sentence" id="sp-question-text">${esc(item.prompt)}</p>
            ${!res ? renderPreAnswerTools(item.vocab, item.cleanZh || item.translation) : ''}

            <div class="sp-code-grid" role="group" aria-label="选择代码答案">
              ${part.options.map(opt => {
                let cls = picked === opt.value ? 'selected' : '';
                if (res) {
                  if (opt.value === item.answer) cls = 'correct';
                  else if (picked === opt.value) cls = 'wrong';
                }
                const labelText = opt.label.split('—')[1]?.trim() || opt.label;
                return `<button type="button" class="sp-code-btn ${cls}" data-sp-choice="${esc(opt.value)}">
                  <span class="sp-code-tag">${esc(opt.value)}</span>
                  <span>${esc(labelText)}</span>
                </button>`;
              }).join('')}
            </div>

            ${res ? `
              <div class="sp-feedback ${res.score === 1 ? 'good' : 'bad'}" role="status">
                <strong>${res.score === 1 ? `✓ 回答正确（${item.answer}）` : `✕ 本题标准答案：${item.answer}（你选了 ${picked || '未选'}）`}</strong>
                ${res.score !== 1 && wrongChoiceHint(part.id, picked, item.answer) ? `<p class="sp-wrong-why"><strong>纠偏：</strong>${esc(wrongChoiceHint(part.id, picked, item.answer))}</p>` : ''}
                ${item.cue ? `<p><strong>💡 秒背口诀：</strong>${esc(item.cue)}</p>` : ''}
                ${item.translation ? `<div class="sp-zh-box"><span>中文译文</span><p>${esc(item.translation)}</p></div>` : ''}
                <p><strong>详细解析：</strong>${esc(item.explanation)}</p>
                ${renderVocabFeedback(item.vocab)}
              </div>
            ` : ''}

            <div class="button-row" style="justify-content:space-between">
              <button class="secondary" id="sp-prev" ${idx === 0 ? 'disabled' : ''}>← 上一题</button>
              <div style="display:flex;gap:10px;flex-wrap:wrap">
                ${res ? `<button class="quiet" id="sp-redo">重做本题</button>` : ''}
                <button class="primary" id="sp-next">${idx < list.length - 1 ? '下一题 →' : '返回总览 ✓'}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
      host.querySelector('#sp-toggle-todo').onclick = () => { saveUI({ onlyTodo: !navState.onlyTodo, [idxKey]: 0 }, true); draw(); };
      bindPreAnswerTools(part.id);
      host.querySelectorAll('[data-sp-jump]').forEach(b => {
        b.onclick = () => { saveUI({ [idxKey]: Number(b.dataset.spJump) }, true); draw(); };
      });
      host.querySelectorAll('[data-sp-choice]').forEach(b => {
        b.onclick = () => {
          const val = b.dataset.spChoice;
          S.drafts[draftKey] = val;
          const ok = val === item.answer;
          S.results[resKey] = { score: ok ? 1 : 0, total: 1, date: TODAY() };
          if (ok && !S.tasks[resKey]) {
            S.tasks[resKey] = true;
            reward?.();
          }
          recordMistake(`${prefix}:${item.id}`, `[${part.code}] ${item.prompt}`, item.answer, val, (item.translation ? `译文：${item.translation}\n解析：` : '') + item.explanation, ok);
          save(true);
          draw();
        };
      });
      if (host.querySelector('#sp-redo')) {
        host.querySelector('#sp-redo').onclick = () => {
          delete S.results[resKey];
          S.drafts[draftKey] = '';
          save(false);
          draw();
        };
      }
      host.querySelector('#sp-prev').onclick = () => { saveUI({ [idxKey]: idx - 1 }, true); draw(); };
      host.querySelector('#sp-next').onclick = () => {
        if (idx < list.length - 1) saveUI({ [idxKey]: idx + 1 }, true);
        else saveUI({ view: 'hub' }, true);
        draw();
      };
    }

    // Part III: Banked Cloze Transition Words (strict capitalization feedback)
    function drawPart3() {
      clearMockTimer();
      const passages = P3.passages;
      const idx = Math.max(0, Math.min(passages.length - 1, Number(navState.i3) || 0));
      navState.i3 = idx;
      const p = passages[idx];
      const blanks = p.segments.filter(s => typeof s === 'object');
      const draftKey = 'sprint:p3:ans:' + p.id;
      const resKey = 'sprint:p3:' + p.id;
      const answers = readDraftJSON(S, draftKey, {});
      const res = S.results[resKey];
      if (activeBlank > blanks.length) activeBlank = 1;

      const usedLower = new Set(Object.values(answers).map(v => normSpace(v).toLowerCase()).filter(Boolean));
      const donePassages = passages.filter(x => {
        const r = S.results['sprint:p3:' + x.id];
        return r && r.total > 0 && r.score === r.total;
      }).length;

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <span class="sp-pill accent">Part III · 10%（每空 1 分）</span>
              <span class="sp-pill">已满分 ${donePassages} / ${passages.length} 篇</span>
              <button class="secondary small" data-sp-to-recite="part3">📖 本章背诵清单</button>
            </div>
          </div>

          <div class="sp-card">
            <div class="sp-nav-steps" aria-label="段落切换">
              ${passages.map((x, i) => {
                const r = S.results['sprint:p3:' + x.id];
                const cls = i === idx ? 'active' : r ? (r.score === r.total ? 'done' : 'missed') : '';
                return `<button class="sp-step-dot ${cls}" data-p3-jump="${i}">Passage ${i + 1}</button>`;
              }).join('')}
            </div>

            <div class="sp-directions"><strong>Directions:</strong> ${esc(P3.directions)}</div>
            <details class="sp-tips">
              <summary>展开标点与大小写防扣分技巧</summary>
              <ul>${P3.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            </details>

            <div class="row-between">
              <h3>${esc(p.title)}</h3>
              <span class="sp-pill">${esc(p.tag)}</span>
            </div>

            <div class="sp-word-box" aria-label="备选过渡词方框">
              ${p.box.map(w => `
                <button type="button" class="sp-word-chip ${usedLower.has(w.toLowerCase()) ? 'used' : ''}" data-p3-word="${esc(w)}">${esc(w)}</button>
              `).join('')}
              <button type="button" class="secondary small" id="p3-cap-toggle" style="margin-left:auto" title="切换当前空格首字母大小写">Aa 首字母大写切换</button>
            </div>
            <p class="hint" style="margin-top:-10px;margin-bottom:14px">点击上方方框词汇可填入当前光标空格（当前选中第 <strong id="p3-active-num">${activeBlank}</strong> 空），也可直接打字输入。句首词请切换为首字母大写！</p>
            ${!res ? renderPreAnswerTools(p.vocab, p.cleanZh) : ''}

            <div class="sp-cloze-passage">
              ${p.segments.map(seg => {
                if (typeof seg === 'string') return esc(seg);
                const val = answers[seg.blank] || '';
                let cls = seg.blank === activeBlank ? 'focused' : '';
                if (res) {
                  const exact = normSpace(val) === seg.answer;
                  const caseOnly = !exact && normSpace(val).toLowerCase() === seg.answer.toLowerCase();
                  cls = exact ? 'good' : caseOnly ? 'case-warn' : 'bad';
                }
                return `<span class="sp-blank-slot"><span class="sp-blank-num">(${seg.blank})</span><input type="text" class="sp-blank-input ${cls}" data-p3-blank="${seg.blank}" aria-label="第 ${seg.blank} 空" autocomplete="off" spellcheck="false" value="${esc(val)}"></span>`;
              }).join('')}
            </div>

            ${res ? `
              <div class="sp-feedback ${res.score === res.total ? 'good' : 'warn'}" role="status">
                <strong>核对得分：${res.score} / ${res.total} 分 ${res.score === res.total ? '✓ 全部准确（含大小写）' : '· 请核对下方逐空解析'}</strong>
                ${p.storyChain ? `<p><strong>💡 五空剧情顺口溜：</strong>${esc(p.storyChain)}</p>` : ''}
                ${p.caseRule ? `<p><strong>⚠ 大小写速记：</strong>${esc(p.caseRule)}</p>` : ''}
                <ul style="margin:10px 0 0;padding-left:18px">
                  ${blanks.map(b => {
                    const v = normSpace(answers[b.blank] || '');
                    const exact = v === b.answer;
                    const caseOnly = !exact && v.toLowerCase() === b.answer.toLowerCase();
                    return `<li><strong>(${b.blank}) ${esc(b.answer)}</strong> — ${exact ? '✓ 正确' : caseOnly ? `⚠ 选词对但大小写有误（你填了 “${esc(v)}”）` : `✕ 你填了 “${esc(v || '未填')}”`} · ${esc(b.note)}</li>`;
                  }).join('')}
                </ul>
                ${p.translation ? `<div class="sp-zh-box"><span>整段中文译文</span><p>${esc(p.translation)}</p></div>` : ''}
                ${renderVocabFeedback(p.vocab)}
              </div>
            ` : ''}

            <div class="button-row" style="justify-content:space-between">
              <div style="display:flex;gap:10px;flex-wrap:wrap">
                <button class="primary" id="p3-submit">提交核对（含大小写检查）</button>
                <button class="secondary" id="p3-clear">清空本篇重填</button>
              </div>
              <div style="display:flex;gap:10px">
                <button class="secondary" id="p3-prev" ${idx === 0 ? 'disabled' : ''}>← 上一篇</button>
                <button class="secondary" id="p3-next">${idx < passages.length - 1 ? '下一篇 →' : '返回总览'}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
      bindPreAnswerTools('part3');
      host.querySelectorAll('[data-p3-jump]').forEach(b => {
        b.onclick = () => { activeBlank = 1; saveUI({ i3: Number(b.dataset.p3Jump) }, true); draw(); };
      });

      const inputs = [...host.querySelectorAll('[data-p3-blank]')];
      inputs.forEach(inp => {
        inp.onfocus = () => {
          activeBlank = Number(inp.dataset.p3Blank);
          inputs.forEach(x => x.classList.toggle('focused', x === inp));
          const badge = host.querySelector('#p3-active-num');
          if (badge) badge.textContent = String(activeBlank);
        };
        inp.oninput = () => {
          answers[inp.dataset.p3Blank] = inp.value;
          writeDraftJSON(S, draftKey, answers);
          if (S.results[resKey]) delete S.results[resKey];
          save(false);
        };
      });

      host.querySelectorAll('[data-p3-word]').forEach(chip => {
        chip.onclick = () => {
          const word = chip.dataset.p3Word;
          answers[activeBlank] = word;
          lastEditedBlank = activeBlank;
          writeDraftJSON(S, draftKey, answers);
          if (S.results[resKey]) delete S.results[resKey];
          const nextEmpty = blanks.find(b => b.blank > activeBlank && !normSpace(answers[b.blank])) || blanks.find(b => !normSpace(answers[b.blank]));
          if (nextEmpty) activeBlank = nextEmpty.blank;
          save(false);
          draw();
        };
      });

      host.querySelector('#p3-cap-toggle').onclick = () => {
        const targetBlank = normSpace(answers[activeBlank] || '') ? activeBlank : lastEditedBlank;
        const cur = normSpace(answers[targetBlank] || '');
        if (!cur) { toast?.('请先为当前空格选词或输入'); return; }
        const toggled = cur[0] === cur[0].toUpperCase()
          ? cur[0].toLowerCase() + cur.slice(1)
          : cur[0].toUpperCase() + cur.slice(1);
        answers[targetBlank] = toggled;
        writeDraftJSON(S, draftKey, answers);
        if (S.results[resKey]) delete S.results[resKey];
        save(false);
        draw();
      };

      host.querySelector('#p3-submit').onclick = () => {
        if (!blanks.some(b => normSpace(answers[b.blank]))) {
          toast?.('请至少填写一个空后再提交核对');
          return;
        }
        let score = 0;
        blanks.forEach(b => {
          const v = normSpace(answers[b.blank] || '');
          const ok = v === b.answer;
          if (ok) score++;
          recordMistake(`p3:${p.id}:${b.blank}`, `[Part III · ${p.title}] 第 (${b.blank}) 空`, b.answer, v, b.note, ok);
        });
        S.results[resKey] = { score, total: blanks.length, date: TODAY() };
        if (score === blanks.length && !S.tasks[resKey]) {
          S.tasks[resKey] = true;
          reward?.();
        }
        save(true);
        draw();
      };

      host.querySelector('#p3-clear').onclick = () => {
        writeDraftJSON(S, draftKey, {});
        delete S.results[resKey];
        activeBlank = 1;
        save(false);
        draw();
      };
      host.querySelector('#p3-prev').onclick = () => { activeBlank = 1; saveUI({ i3: idx - 1 }, true); draw(); };
      host.querySelector('#p3-next').onclick = () => {
        activeBlank = 1;
        if (idx < passages.length - 1) saveUI({ i3: idx + 1 }, true);
        else saveUI({ view: 'hub' }, true);
        draw();
      };
    }

    // Part IV: Introductory Paragraph Ordering (tap-to-order + shuffle numbers)
    function drawPart4() {
      clearMockTimer();
      const paras = P4.paragraphs;
      const idx = Math.max(0, Math.min(paras.length - 1, Number(navState.i4) || 0));
      navState.i4 = idx;
      const para = paras[idx];
      const permKey = 'sprint:p4:perm:' + para.id;
      const ansKey = 'sprint:p4:ans:' + para.id;
      const resKey = 'sprint:p4:' + para.id;

      // perm maps displayed number (1..N) -> original sentence num
      const defaultPerm = para.sentences.map(s => s.num);
      let perm = readDraftJSON(S, permKey, defaultPerm);
      if (!Array.isArray(perm) || perm.length !== para.sentences.length) perm = defaultPerm;

      const byOrigNum = Object.fromEntries(para.sentences.map(s => [s.num, s.text]));
      const zhByOrigNum = Object.fromEntries(para.sentences.map(s => [s.num, String(s.zh || '').replace(/^【末句 Thesis】/, '')]));
      const displaySentences = perm.map((origNum, i) => ({ dispNum: i + 1, origNum, text: byOrigNum[origNum], zh: zhByOrigNum[origNum] }));
      // Expected answer in terms of current displayed numbers
      const expectedOrder = para.answerOrder.map(origNum => perm.indexOf(origNum) + 1);

      let chosen = readDraftJSON(S, ansKey, []);
      if (!Array.isArray(chosen)) chosen = [];
      const res = S.results[resKey];
      const doneCount = paras.filter(x => S.results['sprint:p4:' + x.id]?.score === 1).length;

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <span class="sp-pill accent">Part IV · 20%（每段 5 分）</span>
              <span class="sp-pill">已掌握 ${doneCount} / ${paras.length} 段</span>
              <button class="secondary small" data-sp-to-recite="part4">📖 本章背诵清单</button>
            </div>
          </div>

          <div class="sp-card">
            <div class="sp-nav-steps" aria-label="引言段落切换">
              ${paras.map((x, i) => {
                const r = S.results['sprint:p4:' + x.id];
                const cls = i === idx ? 'active' : r ? (r.score === 1 ? 'done' : 'missed') : '';
                return `<button class="sp-step-dot ${cls}" data-p4-jump="${i}">${i < 7 ? '核心' : '扩展'} ${i + 1}</button>`;
              }).join('')}
            </div>

            <div class="sp-directions"><strong>Directions (${esc(P4.examSpec)}):</strong> ${esc(P4.directions)}</div>
            <details class="sp-tips">
              <summary>展开引言段排序三大铁律</summary>
              <ul>${P4.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            </details>

            <div class="row-between" style="flex-wrap:wrap">
              <h3>${esc(para.title)}</h3>
              <span class="sp-pill ${para.priority === 'core' ? 'accent' : ''}">${esc(para.tag)}</span>
            </div>

            <div class="sp-order-bar" aria-label="当前排序结果">
              <span class="sp-order-label">Order:</span>
              ${chosen.length ? chosen.map((num, pos) => {
                let cls = '';
                if (res) cls = expectedOrder[pos] === num ? 'good' : 'bad';
                return `<button type="button" class="sp-order-token ${cls}" data-p4-remove="${pos}" title="点击移除此句">${num}</button>${pos < chosen.length - 1 ? '<span class="subtle">→</span>' : ''}`;
              }).join('') : '<span class="subtle">按逻辑顺序依次点击下方句子卡片（末句放 Thesis Statement）…</span>'}
            </div>

            ${!res ? `
              <div class="sp-peek-row">
                <div style="flex:1;min-width:220px">${renderVocabHint(para.vocab)}</div>
                <button type="button" class="secondary small" id="sp-toggle-peek-zh">${navState.peekZh ? '隐藏逐句中文' : '译 · 显示逐句中文'}</button>
              </div>
            ` : ''}
            <div class="sp-sent-list">
              ${displaySentences.map(s => {
                const pos = chosen.indexOf(s.dispNum);
                return `
                  <button type="button" class="sp-sent-card ${pos >= 0 ? 'picked' : ''}" data-p4-pick="${s.dispNum}">
                    <span class="sp-sent-num">${s.dispNum}</span>
                    <span>
                      ${esc(s.text)}
                      ${!res && navState.peekZh && s.zh ? `<small style="display:block;margin-top:4px;color:#0b4f99;font-size:13px">${esc(s.zh)}</small>` : ''}
                    </span>
                    ${pos >= 0 ? `<span class="sp-sent-pos">${pos === displaySentences.length - 1 ? `第 ${pos + 1} 句 (Thesis)` : `第 ${pos + 1} 句`}</span>` : '<span></span>'}
                  </button>
                `;
              }).join('')}
            </div>

            ${res ? `
              <div class="sp-feedback ${res.score === 1 ? 'good' : 'bad'}" role="status">
                <strong>${res.score === 1 ? `✓ 排序完全正确（${expectedOrder.join(' → ')}）！稳拿 5 分` : `✕ 标准顺序：${expectedOrder.join(' → ')}（你排的是：${chosen.join(' → ')}）`}</strong>
                ${para.mnemonic ? `<p><strong>💡 中文故事顺口溜：</strong>${esc(para.mnemonic)}</p>` : ''}
                <p><strong>引言类型：</strong>${esc(para.introType)}</p>
                <p><strong>衔接链解析：</strong>${esc(para.explanation)}</p>
                ${para.translation ? `<div class="sp-zh-box"><span>排好序的中文译文</span><p>${esc(para.translation)}</p></div>` : ''}
                ${renderVocabFeedback(para.vocab)}
                <details style="margin-top:10px">
                  <summary style="cursor:pointer;color:var(--accent);font-weight:550">查看排好序的完整引言原文（末句粗体为 Thesis Statement）</summary>
                  <p style="margin-top:10px;line-height:1.9">${para.answerOrder.map((origNum, i) => i === para.answerOrder.length - 1 ? `<strong>${esc(byOrigNum[origNum])}</strong>` : esc(byOrigNum[origNum])).join(' ')}</p>
                </details>
              </div>
            ` : ''}

            <div class="button-row" style="justify-content:space-between">
              <div style="display:flex;gap:10px;flex-wrap:wrap">
                <button class="primary" id="p4-submit" ${chosen.length !== displaySentences.length ? 'disabled' : ''}>提交核对顺序（${chosen.length}/${displaySentences.length}）</button>
                <button class="secondary" id="p4-undo" ${!chosen.length ? 'disabled' : ''}>撤销上一句</button>
                <button class="secondary" id="p4-clear" ${!chosen.length ? 'disabled' : ''}>清空重排</button>
                <button class="quiet" id="p4-shuffle">重新随机打乱题号（防背数字）</button>
              </div>
              <div style="display:flex;gap:10px">
                <button class="secondary" id="p4-prev" ${idx === 0 ? 'disabled' : ''}>← 上一段</button>
                <button class="secondary" id="p4-next">${idx < paras.length - 1 ? '下一段 →' : '返回总览'}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
      bindPreAnswerTools('part4');
      host.querySelectorAll('[data-p4-jump]').forEach(b => {
        b.onclick = () => { saveUI({ i4: Number(b.dataset.p4Jump) }, true); draw(); };
      });
      host.querySelectorAll('[data-p4-pick]').forEach(card => {
        card.onclick = () => {
          const n = Number(card.dataset.p4Pick);
          const pos = chosen.indexOf(n);
          if (pos >= 0) chosen.splice(pos, 1);
          else chosen.push(n);
          writeDraftJSON(S, ansKey, chosen);
          if (S.results[resKey]) delete S.results[resKey];
          save(false);
          draw();
        };
      });
      host.querySelectorAll('[data-p4-remove]').forEach(tok => {
        tok.onclick = () => {
          chosen.splice(Number(tok.dataset.p4Remove), 1);
          writeDraftJSON(S, ansKey, chosen);
          if (S.results[resKey]) delete S.results[resKey];
          save(false);
          draw();
        };
      });
      host.querySelector('#p4-undo').onclick = () => {
        chosen.pop();
        writeDraftJSON(S, ansKey, chosen);
        if (S.results[resKey]) delete S.results[resKey];
        save(false);
        draw();
      };
      host.querySelector('#p4-clear').onclick = () => {
        writeDraftJSON(S, ansKey, []);
        delete S.results[resKey];
        save(false);
        draw();
      };
      host.querySelector('#p4-shuffle').onclick = () => {
        const shuffled = [...defaultPerm];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        writeDraftJSON(S, permKey, shuffled);
        writeDraftJSON(S, ansKey, []);
        delete S.results[resKey];
        save(false);
        toast?.('已重新随机打乱句子编号，请根据逻辑重新排序');
        draw();
      };
      host.querySelector('#p4-submit').onclick = () => {
        const ok = chosen.length === expectedOrder.length && chosen.every((v, i) => v === expectedOrder[i]);
        S.results[resKey] = { score: ok ? 1 : 0, total: 1, date: TODAY() };
        if (ok && !S.tasks[resKey]) {
          S.tasks[resKey] = true;
          reward?.();
        }
        recordMistake(`p4:${para.id}`, `[Part IV] ${para.title}`, expectedOrder.join(', '), chosen.join(', '), para.explanation, ok);
        save(true);
        draw();
      };
      host.querySelector('#p4-prev').onclick = () => { saveUI({ i4: idx - 1 }, true); draw(); };
      host.querySelector('#p4-next').onclick = () => {
        if (idx < paras.length - 1) saveUI({ i4: idx + 1 }, true);
        else saveUI({ view: 'hub' }, true);
        draw();
      };
    }

    // Part V-1: Paraphrase A/B/C/D Classification
    function drawPart5A() {
      clearMockTimer();
      const flat = P5.paraphraseSets.flatMap(set => set.questions.map(q => ({ set, q })));
      const idx = Math.max(0, Math.min(flat.length - 1, Number(navState.i5a) || 0));
      navState.i5a = idx;
      const { set, q } = flat[idx];
      const resKey = 'sprint:p5a:' + q.id;
      const draftKey = 'sprint:p5a:ans:' + q.id;
      const picked = S.drafts[draftKey] || '';
      const res = S.results[resKey];
      const doneCount = flat.filter(x => S.results['sprint:p5a:' + x.q.id]?.score === 1).length;

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <span class="sp-pill accent">Part V · 第 1 小题（改写判别 A–D）</span>
              <span class="sp-pill">已掌握 ${doneCount} / ${flat.length} 题</span>
              <button class="secondary small" data-sp-to-recite="part5a">📖 本章背诵清单</button>
            </div>
          </div>

          <div class="sp-card">
            <div class="sp-nav-steps" aria-label="改写题导航">
              ${flat.map((x, i) => {
                const r = S.results['sprint:p5a:' + x.q.id];
                const cls = i === idx ? 'active' : r ? (r.score === 1 ? 'done' : 'missed') : '';
                return `<button class="sp-step-dot ${cls}" data-p5a-jump="${i}">${esc(x.q.number)}</button>`;
              }).join('')}
            </div>

            <div class="sp-directions"><strong>Directions:</strong> ${esc(P5.directions1)}</div>
            <details class="sp-tips">
              <summary>展开三步排除秒杀法</summary>
              <ul><li>${esc(P5.tips[0])}</li></ul>
            </details>

            <div class="row-between" style="flex-wrap:wrap">
              <strong>${esc(set.title)}</strong>
              <span class="sp-pill accent">${esc(set.badge)}</span>
            </div>

            <div class="sp-reading-box" style="max-height:230px">${esc(q.originalSentence ? `Original Sentence (${q.number}):\n${q.originalSentence}` : set.original)}</div>

            <span class="sp-pill">Candidate Paraphrase ${esc(q.number)}</span>
            <p class="sp-sentence" style="font-size:18px;margin-top:10px">${esc(q.paraphrase)}</p>
            ${!res ? renderPreAnswerTools(q.vocab, q.cleanZh ? `${set.originalZh ? set.originalZh + ' ｜ ' : ''}改写句意：${q.cleanZh}` : '') : ''}

            <div class="sp-code-grid">
              ${P5.options.map(opt => {
                let cls = picked === opt.value ? 'selected' : '';
                if (res) {
                  if (opt.value === q.answer) cls = 'correct';
                  else if (picked === opt.value) cls = 'wrong';
                }
                return `<button type="button" class="sp-code-btn ${cls}" data-p5a-choice="${esc(opt.value)}">
                  <span class="sp-code-tag">${esc(opt.value)}</span>
                  <span>${esc(opt.label.slice(3))}</span>
                </button>`;
              }).join('')}
            </div>

            ${res ? `
              <div class="sp-feedback ${res.score === 1 ? 'good' : 'bad'}" role="status">
                <strong>${res.score === 1 ? `✓ 判断正确（${q.answer}）` : `✕ 标准答案：${q.answer}（你选了 ${picked}）`}</strong>
                ${res.score !== 1 && wrongChoiceHint('part5a', picked, q.answer) ? `<p class="sp-wrong-why"><strong>纠偏：</strong>${esc(wrongChoiceHint('part5a', picked, q.answer))}</p>` : ''}
                ${q.cue ? `<p><strong>💡 秒背口诀：</strong>${esc(q.cue)}</p>` : ''}
                ${q.translation ? `<div class="sp-zh-box"><span>改写句译文</span><p>${esc(q.translation)}</p>${set.originalZh ? `<p class="subtle" style="margin-top:6px">${esc(set.originalZh)}</p>` : ''}</div>` : ''}
                <p><strong>详细解析：</strong>${esc(q.explanation)}</p>
                ${renderVocabFeedback(q.vocab)}
              </div>
            ` : ''}

            <div class="button-row" style="justify-content:space-between">
              <button class="secondary" id="p5a-prev" ${idx === 0 ? 'disabled' : ''}>← 上一题</button>
              <button class="primary" id="p5a-next">${idx < flat.length - 1 ? '下一题 →' : '进入 150–200 词摘要工作台 →'}</button>
            </div>
          </div>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
      bindPreAnswerTools('part5a');
      host.querySelectorAll('[data-p5a-jump]').forEach(b => {
        b.onclick = () => { saveUI({ i5a: Number(b.dataset.p5aJump) }, true); draw(); };
      });
      host.querySelectorAll('[data-p5a-choice]').forEach(b => {
        b.onclick = () => {
          const val = b.dataset.p5aChoice;
          S.drafts[draftKey] = val;
          const ok = val === q.answer;
          S.results[resKey] = { score: ok ? 1 : 0, total: 1, date: TODAY() };
          if (ok && !S.tasks[resKey]) {
            S.tasks[resKey] = true;
            reward?.();
          }
          recordMistake(`p5a:${q.id}`, `[Part V-1 · ${set.title}] ${q.paraphrase.slice(0, 90)}…`, q.answer, val, (q.translation ? `译文：${q.translation}\n解析：` : '') + q.explanation, ok);
          save(true);
          draw();
        };
      });
      host.querySelector('#p5a-prev').onclick = () => { saveUI({ i5a: idx - 1 }, true); draw(); };
      host.querySelector('#p5a-next').onclick = () => {
        if (idx < flat.length - 1) saveUI({ i5a: idx + 1 }, true);
        else saveUI({ view: 'part5b' }, true);
        draw();
      };
    }

    // Part V-2: 150-200 Word Summary Workbench
    function drawPart5B() {
      clearMockTimer();
      const tasks = P5.summaryTasks;
      const idx = Math.max(0, Math.min(tasks.length - 1, Number(navState.i5b) || 0));
      navState.i5b = idx;
      const task = tasks[idx];
      const draftKey = 'sprint:p5b:draft:' + task.id;
      const checkKey = 'sprint:p5b:checks:' + task.id;
      const resKey = 'sprint:p5b:' + task.id;
      const text = S.drafts[draftKey] || '';
      const checks = readDraftJSON(S, checkKey, {});
      const res = S.results[resKey];
      const diag = diagnoseSummary(text, task);

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <span class="sp-pill accent">Part V · 第 2 小题（30 分大题 · Summary 写作）</span>
              <button class="secondary small" data-sp-to-recite="part5b">📖 摘要模板 &amp; 逐句范文背诵</button>
            </div>
          </div>

          <div class="sp-card" style="max-width:920px">
            <div class="sp-nav-steps" aria-label="摘要文章切换">
              ${tasks.map((t, i) => {
                const r = S.results['sprint:p5b:' + t.id];
                const cls = i === idx ? 'active' : r ? (r.score === 1 ? 'done' : 'missed') : '';
                return `<button class="sp-step-dot ${cls}" data-p5b-jump="${i}">${i === 0 ? '★ 2025真题' : `篇目 ${i + 1}`}</button>`;
              }).join('')}
            </div>

            <div class="sp-directions"><strong>Directions (30 pts):</strong> ${esc(P5.directions2)}</div>
            <details class="sp-tips">
              <summary>展开 30 分 Summary 写作模板与无作者引用规范</summary>
              <ul>
                <li>${esc(P5.tips[1])}</li>
                <li>${esc(P5.tips[2])}</li>
              </ul>
            </details>

            <div class="row-between" style="flex-wrap:wrap">
              <h3>${esc(task.title)}</h3>
              <span class="sp-pill accent">${esc(task.badge)}</span>
            </div>

            <div class="sp-reading-box">${esc(task.passage)}</div>
            ${renderVocabHint(task.vocab)}

            <label for="p5b-editor" style="display:block;font-weight:600;margin-bottom:8px">你的 Summary 作答（自动保存草稿，目标 ${task.wordRange[0]}–${task.wordRange[1]} words）</label>
            <textarea id="p5b-editor" rows="9" spellcheck="true" placeholder="Write a single-paragraph summary in your own words, and end with an in-text citation before the final period…">${esc(text)}</textarea>

            <div class="sp-meters" id="p5b-meters" aria-live="polite">
              ${renderMetersHTML(diag)}
            </div>

            <div class="button-row">
              <button class="primary" id="p5b-submit">提交自查并展开满分参考范文</button>
              <button class="secondary" id="p5b-copy">复制我的摘要</button>
            </div>

            ${res ? `
              <div class="sp-feedback ${res.score === 1 ? 'good' : 'warn'}" style="margin-top:24px">
                <strong>对照下列 ${task.keyPoints.length} 个核心段落要点与参考范文完成自评：</strong>
                <div class="checklist" style="margin:12px 0">
                  ${task.keyPoints.map((kp, i) => `
                    <label style="display:flex;gap:10px;align-items:flex-start;margin:8px 0">
                      <input type="checkbox" data-p5b-kp="${i}" ${checks[i] ? 'checked' : ''}>
                      <span>${esc(kp)}</span>
                    </label>
                  `).join('')}
                </div>
                <div style="background:#fff;border:1px solid #dce4f2;border-radius:11px;padding:16px 18px;margin-top:14px">
                  <span class="sp-pill accent">参考满分范文（${wordCount(task.modelSummary)} words · 含规范文末引用）</span>
                  <p style="margin-top:10px;line-height:1.9;color:#22252e">${esc(task.modelSummary)}</p>
                  ${task.modelSummaryZh ? `<p class="hint" style="margin-top:10px;padding-top:10px;border-top:1px dashed #dce4f2">${esc(task.modelSummaryZh)}</p>` : ''}
                </div>
                <div class="button-row">
                  <button class="primary" data-p5b-grade="1">已达标（150–200词 + 覆盖主旨 + 引用正确）✓</button>
                  <button class="secondary" data-p5b-grade="0">还需重写巩固</button>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
      bindPreAnswerTools('part5b');
      host.querySelectorAll('[data-p5b-jump]').forEach(b => {
        b.onclick = () => { saveUI({ i5b: Number(b.dataset.p5bJump) }, true); draw(); };
      });
      const editor = host.querySelector('#p5b-editor');
      editor.oninput = () => {
        S.drafts[draftKey] = editor.value;
        const d = diagnoseSummary(editor.value, task);
        host.querySelector('#p5b-meters').innerHTML = renderMetersHTML(d);
        save(false);
      };
      host.querySelector('#p5b-submit').onclick = () => {
        if (wordCount(S.drafts[draftKey]) < 30) {
          toast?.('请先独立写出至少 30 词摘要草稿，再对照参考范文');
          return;
        }
        S.results[resKey] = S.results[resKey] || { score: 0, total: 1, submitted: true, date: TODAY() };
        save(true);
        draw();
      };
      host.querySelector('#p5b-copy').onclick = async () => {
        const content = `${task.title}\n(${wordCount(S.drafts[draftKey])} words)\n\n${S.drafts[draftKey] || ''}`;
        try {
          await navigator.clipboard.writeText(content);
          toast?.('已复制摘要文本');
        } catch {
          toast?.('当前环境不支持剪贴板复制，请手动全选复制');
        }
      };
      host.querySelectorAll('[data-p5b-kp]').forEach(cb => {
        cb.onchange = () => {
          checks[cb.dataset.p5bKp] = cb.checked;
          writeDraftJSON(S, checkKey, checks);
          save(false);
        };
      });
      host.querySelectorAll('[data-p5b-grade]').forEach(b => {
        b.onclick = () => {
          const ok = b.dataset.p5bGrade === '1';
          S.results[resKey] = { score: ok ? 1 : 0, total: 1, submitted: true, date: TODAY() };
          if (ok && !S.tasks[resKey]) {
            S.tasks[resKey] = true;
            reward?.();
          }
          save(true);
          toast?.(ok ? '已标记掌握本篇 Summary' : '已加入待复习');
          draw();
        };
      });
    }

    function renderMetersHTML(diag) {
      return `
        <div class="sp-meter ${diag.words.state}">
          <strong>① 字数硬指标</strong>
          <span>${esc(diag.words.msg)}</span>
        </div>
        <div class="sp-meter ${diag.citation.state}">
          <strong>② 文末文内引用（In-text Citation）</strong>
          <span>${esc(diag.citation.msg)}</span>
        </div>
        <div class="sp-meter ${diag.ownWords.state}">
          <strong>③ 自己的话（防原句照抄）</strong>
          <span>${esc(diag.ownWords.msg)}</span>
        </div>
        <div class="sp-meter ${diag.tone.state}">
          <strong>④ 客观学术语气</strong>
          <span>${esc(diag.tone.msg)}</span>
        </div>
      `;
    }

    // 100-Point Full Closed-Book Exam Simulator
    function buildMockPaper() {
      const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
      const fiveBlankPassages = P3.passages.filter(p => p.segments.filter(s => typeof s === 'object').length === 5);
      const p3Chosen = pick(fiveBlankPassages.length >= 2 ? fiveBlankPassages : P3.passages, 2);
      const p4Core = P4.paragraphs.filter(p => p.priority === 'core');
      const p4Chosen = pick(p4Core.length >= 4 ? p4Core : P4.paragraphs, 4);
      const p5AllQ = P5.paraphraseSets.flatMap(set => set.questions.map(q => ({ setId: set.id, qId: q.id })));
      // Prefer the 5-question 2025 Sustainability set or 5 random textbook items
      const useSus = Math.random() < 0.5;
      const susSet = P5.paraphraseSets.find(s => s.id === 'sustainability-2025-paraphrase');
      const p5Chosen = useSus && susSet
        ? susSet.questions.map(q => ({ setId: susSet.id, qId: q.id }))
        : pick(p5AllQ, 5);
      const sumTask = pick(P5.summaryTasks.slice(0, 2), 1)[0];

      return {
        createdAt: Date.now(),
        startedAt: null,
        submitted: false,
        selfSummaryPts: 25,
        p1Ids: pick(P1.items, 10).map(x => x.id),
        p2Ids: pick(P2.items, 10).map(x => x.id),
        p3Ids: p3Chosen.map(x => x.id),
        p4Ids: p4Chosen.map(x => x.id),
        p5aRefs: p5Chosen,
        p5bId: sumTask.id,
        answers: {}
      };
    }

    function drawMock() {
      clearMockTimer();
      let paper = readDraftJSON(S, 'sprint:mock:paper', null);
      if (!paper || !Array.isArray(paper.p1Ids)) {
        paper = buildMockPaper();
        writeDraftJSON(S, 'sprint:mock:paper', paper);
        save(false);
      }
      const p1List = paper.p1Ids.map(id => P1.items.find(x => x.id === id)).filter(Boolean);
      const p2List = paper.p2Ids.map(id => P2.items.find(x => x.id === id)).filter(Boolean);
      const p3List = paper.p3Ids.map(id => P3.passages.find(x => x.id === id)).filter(Boolean);
      const p4List = paper.p4Ids.map(id => P4.paragraphs.find(x => x.id === id)).filter(Boolean);
      const p5aList = paper.p5aRefs.map(ref => {
        const set = P5.paraphraseSets.find(s => s.id === ref.setId);
        const q = set?.questions.find(x => x.id === ref.qId);
        return set && q ? { set, q } : null;
      }).filter(Boolean);
      const sumTask = P5.summaryTasks.find(t => t.id === paper.p5bId) || P5.summaryTasks[0];

      // Compute objective score (out of 70) when submitted
      let s1 = 0, s2 = 0, s3 = 0, s4 = 0, s5a = 0;
      if (paper.submitted) {
        p1List.forEach(it => { if (paper.answers['p1:' + it.id] === it.answer) s1 += 1.5; });
        p2List.forEach(it => { if (paper.answers['p2:' + it.id] === it.answer) s2 += 1.5; });
        p3List.forEach(p => {
          p.segments.filter(s => typeof s === 'object').forEach(b => {
            if (normSpace(paper.answers[`p3:${p.id}:${b.blank}`]) === b.answer) s3 += 1;
          });
        });
        p4List.forEach(para => {
          const userNums = (String(paper.answers['p4:' + para.id] || '').match(/\d+/g) || []).map(Number);
          if (userNums.length === para.answerOrder.length && userNums.every((v, i) => v === para.answerOrder[i])) s4 += 5;
        });
        p5aList.forEach(({ q }) => { if (paper.answers['p5a:' + q.id] === q.answer) s5a += 2; });
      }
      const objScore = s1 + s2 + s3 + s4 + s5a;
      const totalScore = objScore + (Number(paper.selfSummaryPts) || 0);
      const diag = diagnoseSummary(paper.answers['p5b:' + sumTask.id] || '', sumTask);

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 返回考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <button class="secondary small" id="sp-mock-regenerate">重新随机抽一套 100 分新卷</button>
            </div>
          </div>

          <div class="sp-mock-header">
            <div>
              <strong>暨南大学博士《第一外语》闭卷仿真卷（100 分）</strong>
              <span class="subtle" id="sp-mock-timer" style="margin-left:12px">${paper.submitted ? '已交卷核对' : paper.startedAt ? '计时中…' : '建议限时 90 分钟'}</span>
            </div>
            <div style="display:flex;gap:10px">
              ${!paper.startedAt && !paper.submitted ? `<button class="secondary small" id="sp-mock-start">开始 90 分钟倒计时</button>` : ''}
              <button class="primary small" id="sp-mock-submit">${paper.submitted ? '隐藏答案继续修改' : '交卷并自动批改 70 分客观题'}</button>
            </div>
          </div>

          ${paper.submitted ? `
            <div class="sp-feedback good" style="margin-bottom:22px">
              <strong style="font-size:17px">本卷总评：${totalScore.toFixed(1)} / 100 分（客观题精确得分 ${objScore.toFixed(1)} / 70 分 + Summary 自评 ${Number(paper.selfSummaryPts) || 0} / 30 分）</strong>
              <p>分项得分：Part I 主题句 <strong>${s1.toFixed(1)}/15</strong> · Part II 支撑细节 <strong>${s2.toFixed(1)}/15</strong> · Part III 过渡词 <strong>${s3}/10</strong> · Part IV 引言排序 <strong>${s4}/20</strong> · Part V-1 改写判别 <strong>${s5a}/10</strong></p>
            </div>
          ` : ''}

          <section class="sp-mock-section">
            <h2>Part I Recognizing Topic Sentences (15% · 10 × 1.5 分)</h2>
            <p class="hint">Write BT (best topic sentence), TG (too general), TS (too specific), or IC (incomplete sentence).</p>
            ${p1List.map((it, i) => {
              const cur = paper.answers['p1:' + it.id] || '';
              return `<div class="sp-mock-item">
                <div><strong>${i + 1}.</strong> ${esc(it.prompt)}</div>
                <div class="sp-inline-choices">
                  ${['BT', 'TG', 'TS', 'IC'].map(code => {
                    let cls = cur === code ? 'primary' : 'secondary';
                    return `<button type="button" class="${cls} small" data-mk-ans="p1:${esc(it.id)}" data-mk-val="${code}" ${paper.submitted ? 'disabled' : ''}>${code}</button>`;
                  }).join('')}
                </div>
                ${paper.submitted ? `<p class="hint" style="color:${cur === it.answer ? '#176849' : '#a33124'};margin:8px 0 0">${cur === it.answer ? '✓ 正确' : `✕ 正确答案：${it.answer}`}${it.translation ? ` · 译文：${esc(it.translation)}` : ''} · ${esc(it.explanation)}</p>` : ''}
              </div>`;
            }).join('')}
          </section>

          <section class="sp-mock-section">
            <h2>Part II Specific Supporting Details (15% · 10 × 1.5 分)</h2>
            <p class="hint">Decide whether each statement is O (opinion), F-NP (fact that needs proof), or SSD (specific supporting detail).</p>
            ${p2List.map((it, i) => {
              const cur = paper.answers['p2:' + it.id] || '';
              return `<div class="sp-mock-item">
                <div><strong>${i + 1}.</strong> ${esc(it.prompt)}</div>
                <div class="sp-inline-choices">
                  ${['O', 'F-NP', 'SSD'].map(code => {
                    let cls = cur === code ? 'primary' : 'secondary';
                    return `<button type="button" class="${cls} small" data-mk-ans="p2:${esc(it.id)}" data-mk-val="${code}" ${paper.submitted ? 'disabled' : ''}>${code}</button>`;
                  }).join('')}
                </div>
                ${paper.submitted ? `<p class="hint" style="color:${cur === it.answer ? '#176849' : '#a33124'};margin:8px 0 0">${cur === it.answer ? '✓ 正确' : `✕ 正确答案：${it.answer}`}${it.translation ? ` · 译文：${esc(it.translation)}` : ''} · ${esc(it.explanation)}</p>` : ''}
              </div>`;
            }).join('')}
          </section>

          <section class="sp-mock-section">
            <h2>Part III Transition Words and Phrases (10% · 2 篇共 10 分)</h2>
            <p class="hint">Fill in each blank from the box. Use each once. Capitalize the initial letter if necessary!</p>
            ${p3List.map((p, pi) => `
              <div class="sp-mock-item">
                <h3>Passage ${pi + 1}</h3>
                <div class="sp-word-box">${p.box.map(w => `<span class="sp-pill">${esc(w)}</span>`).join('')}</div>
                <div class="sp-cloze-passage">
                  ${p.segments.map(seg => {
                    if (typeof seg === 'string') return esc(seg);
                    const k = `p3:${p.id}:${seg.blank}`;
                    const val = paper.answers[k] || '';
                    const ok = normSpace(val) === seg.answer;
                    return `<span class="sp-blank-slot"><span class="sp-blank-num">(${seg.blank})</span><input type="text" class="sp-blank-input ${paper.submitted ? (ok ? 'good' : 'bad') : ''}" data-mk-input="${esc(k)}" value="${esc(val)}" ${paper.submitted ? 'readonly' : ''} autocomplete="off" spellcheck="false" aria-label="Passage ${pi + 1} 第 ${seg.blank} 空"></span>`;
                  }).join('')}
                </div>
                ${paper.submitted ? `<p class="hint" style="margin-top:8px">标准答案：${p.segments.filter(s => typeof s === 'object').map(b => `(${b.blank}) ${b.answer}`).join(' · ')}</p>${p.translation ? `<p class="hint" style="margin-top:6px">译文：${esc(p.translation)}</p>` : ''}` : ''}
              </div>
            `).join('')}
          </section>

          <section class="sp-mock-section">
            <h2>Part IV Introductory Paragraphs (20% · 4 × 5 分)</h2>
            <p class="hint">Put each set of sentences in logical order (e.g. 3, 6, 1, 4, 7, 2, 5).</p>
            ${p4List.map((para, pi) => {
              const k = 'p4:' + para.id;
              const cur = paper.answers[k] || '';
              const userNums = (cur.match(/\d+/g) || []).map(Number);
              const ok = userNums.length === para.answerOrder.length && userNums.every((v, i) => v === para.answerOrder[i]);
              return `<div class="sp-mock-item">
                <h3>Paragraph ${pi + 1}</h3>
                <ol style="padding-left:20px;line-height:1.85">
                  ${para.sentences.map(s => `<li value="${s.num}">${esc(s.text)}</li>`).join('')}
                </ol>
                <label class="hint" for="mk-p4-${pi}">Order（用逗号或空格分隔题号，共 ${para.sentences.length} 个数字）：</label>
                <input id="mk-p4-${pi}" type="text" style="width:280px;margin-left:8px" data-mk-input="${esc(k)}" value="${esc(cur)}" ${paper.submitted ? 'readonly' : ''} placeholder="如：3, 6, 1, 4, 7, 2, 5">
                ${paper.submitted ? `<p class="hint" style="color:${ok ? '#176849' : '#a33124'};margin-top:8px">${ok ? '✓ 5 分到手' : `✕ 标准顺序：${para.answerOrder.join(', ')}`} · ${esc(para.explanation)}</p>${para.translation ? `<p class="hint" style="margin-top:4px">译文：${esc(para.translation)}</p>` : ''}` : ''}
              </div>`;
            }).join('')}
          </section>

          <section class="sp-mock-section">
            <h2>Part V Paraphrasing (10 分) &amp; Summarizing (30 分)</h2>
            <p class="hint">1. Decide which type (A: Too similar · B: Inaccurate/incomplete · C: No in-text citation · D: Best paraphrase) best describes each paraphrase.</p>
            ${p5aList.map(({ set, q }, i) => {
              const k = 'p5a:' + q.id;
              const cur = paper.answers[k] || '';
              return `<div class="sp-mock-item">
                <div class="subtle" style="margin-bottom:6px">${esc(q.originalSentence || set.original.slice(0, 260) + '…')}</div>
                <div><strong>${i + 1}.</strong> ${esc(q.paraphrase)}</div>
                <div class="sp-inline-choices">
                  ${['A', 'B', 'C', 'D'].map(code => `<button type="button" class="${cur === code ? 'primary' : 'secondary'} small" data-mk-ans="${esc(k)}" data-mk-val="${code}" ${paper.submitted ? 'disabled' : ''}>${code}</button>`).join('')}
                </div>
                ${paper.submitted ? `<p class="hint" style="color:${cur === q.answer ? '#176849' : '#a33124'};margin-top:8px">${cur === q.answer ? '✓ 正确' : `✕ 标准答案：${q.answer}`}${q.translation ? ` · 译文：${esc(q.translation)}` : ''} · ${esc(q.explanation)}</p>` : ''}
              </div>`;
            }).join('')}

            <hr>
            <h3>2. Summary Writing (150–200 words + end in-text citation · 30 分)</h3>
            <div class="sp-reading-box">${esc(sumTask.passage)}</div>
            <textarea id="mk-sum-editor" data-mk-input="p5b:${esc(sumTask.id)}" rows="8" ${paper.submitted ? 'readonly' : ''} placeholder="Write your 150–200 word summary here, ending with an in-text citation…">${esc(paper.answers['p5b:' + sumTask.id] || '')}</textarea>
            <div class="sp-meters" id="mk-sum-meters">${renderMetersHTML(diag)}</div>
            ${paper.submitted ? `
              <div class="sp-feedback warn" style="margin-top:16px">
                <strong>对照参考范文为你的 Summary 估分（0–30 分）：</strong>
                <input type="number" id="mk-self-pts" min="0" max="30" value="${Number(paper.selfSummaryPts) || 25}" style="width:90px;margin-left:10px"> 分
                <p style="margin-top:10px"><strong>参考范文（${wordCount(sumTask.modelSummary)} words）：</strong>${esc(sumTask.modelSummary)}</p>
                ${sumTask.modelSummaryZh ? `<p class="hint" style="margin-top:8px">${esc(sumTask.modelSummaryZh)}</p>` : ''}
              </div>
            ` : ''}
          </section>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { clearMockTimer(); saveUI({ view: 'hub' }, true); draw(); };
      host.querySelector('#sp-mock-regenerate').onclick = () => {
        if (!window.confirm('重新抽卷将清空当前模拟卷作答，确定换一套新卷吗？')) return;
        writeDraftJSON(S, 'sprint:mock:paper', buildMockPaper());
        save(true);
        draw();
        window.scrollTo(0, 0);
      };
      if (host.querySelector('#sp-mock-start')) {
        host.querySelector('#sp-mock-start').onclick = () => {
          paper.startedAt = Date.now();
          writeDraftJSON(S, 'sprint:mock:paper', paper);
          save(false);
          draw();
        };
      }
      if (paper.startedAt && !paper.submitted) {
        const tick = () => {
          const el = host.querySelector('#sp-mock-timer');
          if (!el) { clearMockTimer(); return; }
          const rem = Math.max(0, 90 * 60 - Math.floor((Date.now() - paper.startedAt) / 1000));
          el.textContent = `剩余时间 ${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
        };
        tick();
        mockTimer = setInterval(tick, 1000);
      }
      host.querySelector('#sp-mock-submit').onclick = () => {
        paper.submitted = !paper.submitted;
        writeDraftJSON(S, 'sprint:mock:paper', paper);
        if (paper.submitted) {
          S.results['sprint:mock:latest'] = { score: Math.round(totalScore), total: 100, date: TODAY() };
          reward?.();
        }
        save(true);
        draw();
        if (paper.submitted) window.scrollTo(0, 0);
      };
      host.querySelectorAll('[data-mk-ans]').forEach(b => {
        b.onclick = () => {
          paper.answers[b.dataset.mkAns] = b.dataset.mkVal;
          writeDraftJSON(S, 'sprint:mock:paper', paper);
          save(false);
          draw();
        };
      });
      host.querySelectorAll('[data-mk-input]').forEach(inp => {
        inp.oninput = () => {
          paper.answers[inp.dataset.mkInput] = inp.value;
          writeDraftJSON(S, 'sprint:mock:paper', paper);
          if (inp.id === 'mk-sum-editor') {
            const m = host.querySelector('#mk-sum-meters');
            if (m) m.innerHTML = renderMetersHTML(diagnoseSummary(inp.value, sumTask));
          }
          save(false);
        };
      });
      const selfPts = host.querySelector('#mk-self-pts');
      if (selfPts) {
        selfPts.onchange = () => {
          paper.selfSummaryPts = Math.max(0, Math.min(30, Number(selfPts.value) || 0));
          writeDraftJSON(S, 'sprint:mock:paper', paper);
          S.results['sprint:mock:latest'] = { score: Math.round(objScore + paper.selfSummaryPts), total: 100, date: TODAY() };
          save(true);
          draw();
        };
      }
    }

    function drawRecite() {
      clearMockTimer();
      const guides = sprint.reciteGuides || {};
      const overview = sprint.reciteOverview || [];
      const tab = navState.reciteTab || 'all';
      const mode = navState.reciteMode || 'full';
      const filter = navState.reciteFilter || 'all';
      const st = summaryStats(S, sprint);
      const p5aTotal = P5.paraphraseSets.reduce((n, s) => n + s.questions.length, 0);

      const tabs = [
        { id: 'all', label: `总览秘籍 + 全部 (${st.total})` },
        { id: 'part1', label: `Part I 主题句 (${P1.items.length})` },
        { id: 'part2', label: `Part II 支撑细节 (${P2.items.length})` },
        { id: 'part3', label: `Part III 过渡词 (${P3.passages.length}篇)` },
        { id: 'part4', label: `Part IV 引言排序 (${P4.paragraphs.length}段)` },
        { id: 'part5a', label: `Part V-1 改写判别 (${p5aTotal})` },
        { id: 'part5b', label: `Part V-2 摘要模板&范文 (${P5.summaryTasks.length}篇)` }
      ];

      function matchItem(prefix, id, star, texts) {
        const mem = isItemMemorized(S, prefix, id);
        if (filter === 'todo' && mem) return false;
        if (filter === 'star' && !star) return false;
        const q = (navState.reciteQuery || '').trim().toLowerCase();
        if (!q) return true;
        return texts.some(t => String(t || '').toLowerCase().includes(q));
      }

      function renderMemBtn(prefix, id) {
        const mem = isItemMemorized(S, prefix, id);
        return `<button type="button" class="rc-mem-btn ${mem ? 'done' : ''}" data-rc-mem="${esc(prefix + ':' + id)}">${mem ? '✓ 已背熟' : '标记已背熟'}</button>`;
      }

      function renderGuideBox(partKey, drillView) {
        const g = guides[partKey];
        if (!g) return '';
        return `
          <div class="rc-guide-box">
            <div class="rc-guide-head">
              <h2>${esc(g.headline)}</h2>
              <button type="button" class="secondary small" data-rc-drill="${esc(drillView)}">✍️ 去刷本章真题 →</button>
            </div>
            ${g.formula ? `<div class="rc-formula">${esc(g.formula)}</div>` : ''}
            ${Array.isArray(g.tricks) ? `<ul>${g.tricks.map(t => `<li>${fmtInline(t)}</li>`).join('')}</ul>` : ''}
          </div>
        `;
      }

      function renderCodeSection(part, prefix, partKey) {
        const matched = part.items.map((it, i) => ({ it, num: i + 1 })).filter(({ it }) =>
          matchItem(prefix, it.id, it.star, [it.cleanZh, it.translation, it.prompt, it.answer, it.cue, it.tag, it.group])
        );
        if (!matched.length && (navState.reciteQuery || filter !== 'all')) return '';

        const groups = [];
        const byGroup = new Map();
        matched.forEach(entry => {
          const gName = entry.it.group || part.zhTitle;
          if (!byGroup.has(gName)) {
            byGroup.set(gName, []);
            groups.push(gName);
          }
          byGroup.get(gName).push(entry);
        });

        return `
          <section class="rc-section" data-rc-sec="${esc(partKey)}">
            ${renderGuideBox(partKey, partKey)}
            ${groups.map(gName => `
              <div class="rc-group-title">
                <span>${esc(gName)}</span>
                <span class="subtle">同组对比看中文，秒记差异</span>
              </div>
              <div class="rc-list">
                ${byGroup.get(gName).map(({ it, num }) => {
                  const mem = isItemMemorized(S, prefix, it.id);
                  const meta = ansBadgeMeta(partKey, it.answer);
                  const revAns = `ans:${prefix}:${it.id}`;
                  const revEn = `en:${prefix}:${it.id}`;
                  const showAns = mode !== 'mask-ans' || revealedSet.has(revAns);
                  const showEn = mode !== 'mask-en' || revealedSet.has(revEn);
                  return `
                    <article class="rc-card ${mem ? 'memorized' : ''}">
                      <div class="rc-card-head">
                        <div class="rc-meta">
                          <span class="rc-num">#${num}</span>
                          <span class="sp-pill">${esc(it.tag)}</span>
                          ${it.star ? `<span class="rc-star">★ 高频必背 / 老师重点</span>` : ''}
                        </div>
                        ${renderMemBtn(prefix, it.id)}
                      </div>
                      <p class="rc-zh-main">${esc(it.cleanZh || it.translation)}</p>
                      ${showEn
                        ? `<p class="rc-en-sub">${highlightAnchor(it.prompt, it.anchor)}</p>`
                        : `<div style="margin-bottom:12px"><button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revEn)}">👁 看着中文想出英文题眼词了吗？点此显示英文原句</button></div>`}
                      ${showAns
                        ? `
                          <div class="rc-ans-bar">
                            <span class="rc-ans-badge ${meta.tone}">${esc(it.answer)}</span>
                            <div class="rc-ans-copy">
                              <strong>${esc(meta.label)}</strong> · ${esc(it.cue || it.explanation)}
                            </div>
                          </div>
                          <details class="rc-more">
                            <summary>展开完整解析${it.vocab?.length ? `与难词卡（${it.vocab.length} 词）` : ''}</summary>
                            <div class="rc-more-body">
                              <p style="margin:0 0 8px">${esc(it.explanation)}</p>
                              ${renderVocabList(it.vocab)}
                            </div>
                          </details>
                        `
                        : `<button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revAns)}">👁 看完中文想好选哪个代码了吗？点此揭晓答案与秒背口诀</button>`}
                    </article>
                  `;
                }).join('')}
              </div>
            `).join('')}
          </section>
        `;
      }

      function renderPart3Section() {
        const matched = P3.passages.map((p, i) => ({ p, num: i + 1 })).filter(({ p }) => {
          const blanks = p.segments.filter(s => typeof s === 'object').map(b => b.answer).join(' ');
          return matchItem('p3', p.id, p.star, [p.title, p.tag, p.translation, p.cleanZh, p.storyChain, p.caseRule, blanks]);
        });
        if (!matched.length && (navState.reciteQuery || filter !== 'all')) return '';

        return `
          <section class="rc-section" data-rc-sec="part3">
            ${renderGuideBox('part3', 'part3')}
            <div class="rc-list">
              ${matched.map(({ p, num }) => {
                const mem = isItemMemorized(S, 'p3', p.id);
                const blanks = p.segments.filter(s => typeof s === 'object');
                const revAns = `ans:p3:${p.id}`;
                const revEn = `en:p3:${p.id}`;
                const showAns = mode !== 'mask-ans' || revealedSet.has(revAns);
                const showEn = mode !== 'mask-en' || revealedSet.has(revEn);
                return `
                  <article class="rc-card ${mem ? 'memorized' : ''}">
                    <div class="rc-card-head">
                      <div class="rc-meta">
                        <span class="rc-num">第 ${num} 篇</span>
                        <strong>${esc(p.title)}</strong>
                        <span class="sp-pill">${esc(p.tag)}</span>
                        ${p.star ? `<span class="rc-star">★ 高频原段</span>` : ''}
                      </div>
                      ${renderMemBtn('p3', p.id)}
                    </div>

                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
                      <span class="subtle" style="font-size:12px">方框备选词：</span>
                      ${p.box.map(w => `<span class="sp-pill">${esc(w)}</span>`).join('')}
                    </div>

                    ${showAns ? `
                      <div class="rc-story-box">
                        <div><strong>💡 中文剧情五空顺口溜：</strong>${esc(p.storyChain)}</div>
                        <div style="margin-top:4px"><strong>⚠ 大小写防丢分：</strong>${fmtInline(p.caseRule)}</div>
                      </div>
                      <p class="rc-zh-main" style="font-size:15px;font-weight:530">${esc(p.translation)}</p>
                    ` : `
                      <p class="rc-zh-main" style="font-size:15px">${esc(p.cleanZh || p.translation)}</p>
                      <div style="margin-bottom:12px">
                        <button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revAns)}">👁 读完中文故事想好 5 个过渡词与大小写了吗？点此一键揭晓顺口溜与全部答案</button>
                      </div>
                    `}

                    ${showEn ? `
                      <div class="sp-cloze-passage" style="font-size:15px;line-height:2.05;padding:14px 18px">
                        ${p.segments.map(seg => {
                          if (typeof seg === 'string') return esc(seg);
                          const blankKey = `ans:p3:${p.id}:${seg.blank}`;
                          const blankOpen = showAns || revealedSet.has(blankKey);
                          if (!blankOpen) {
                            return `<button type="button" class="sp-pill accent" style="cursor:pointer;margin:0 3px" data-rc-reveal="${esc(blankKey)}">(${seg.blank}) 点看此空</button>`;
                          }
                          const isUpper = seg.answer[0] === seg.answer[0].toUpperCase();
                          return `<span class="rc-inline-ans">(${seg.blank}) ${esc(seg.answer)}${isUpper ? '<span class="rc-cap-tag">大写</span>' : ''}</span>`;
                        }).join('')}
                      </div>
                    ` : `<button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revEn)}">👁 点此展开英文原段嵌空对照</button>`}

                    <details class="rc-more">
                      <summary>展开逐空语法理由与难词速查</summary>
                      <div class="rc-more-body">
                        <ul style="margin:0 0 10px;padding-left:18px">
                          ${blanks.map(b => `<li><strong>(${b.blank}) ${esc(b.answer)}</strong> — ${esc(b.note)}</li>`).join('')}
                        </ul>
                        ${renderVocabList(p.vocab)}
                      </div>
                    </details>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }

      function renderPart4Section() {
        const matched = P4.paragraphs.map((para, i) => ({ para, num: i + 1 })).filter(({ para }) => {
          const sText = para.sentences.map(s => `${s.text} ${s.zh || ''}`).join(' ');
          return matchItem('p4', para.id, para.star, [para.title, para.tag, para.introType, para.mnemonic, para.translation, sText]);
        });
        if (!matched.length && (navState.reciteQuery || filter !== 'all')) return '';

        return `
          <section class="rc-section" data-rc-sec="part4">
            ${renderGuideBox('part4', 'part4')}
            <div class="rc-list">
              ${matched.map(({ para, num }) => {
                const mem = isItemMemorized(S, 'p4', para.id);
                const byNum = Object.fromEntries(para.sentences.map(s => [s.num, s]));
                const revAns = `ans:p4:${para.id}`;
                const revEn = `en:p4:${para.id}`;
                const showAns = mode !== 'mask-ans' || revealedSet.has(revAns);
                const showEn = mode !== 'mask-en' || revealedSet.has(revEn);

                return `
                  <article class="rc-card ${mem ? 'memorized' : ''}">
                    <div class="rc-card-head">
                      <div class="rc-meta">
                        <span class="rc-num">第 ${num} 段</span>
                        <strong>${esc(para.title)}</strong>
                        <span class="sp-pill ${para.priority === 'core' ? 'accent' : ''}">${esc(para.tag)}</span>
                        ${para.star ? `<span class="rc-star">★ 核心必背 5分题</span>` : ''}
                      </div>
                      ${renderMemBtn('p4', para.id)}
                    </div>

                    ${showAns ? `
                      <div class="rc-story-box">
                        <strong>💡 中文故事记忆链（防打乱题号）：</strong>${esc(para.mnemonic)}
                      </div>
                      <div class="rc-hooks-grid">
                        <div class="rc-hook-cell"><span>① 首句 Hook 怎么认</span>${esc(para.hookTip)}</div>
                        <div class="rc-hook-cell"><span>② 末句 Thesis 怎么认（必放最后）</span>${esc(para.thesisTip)}</div>
                        <div class="rc-hook-cell"><span>③ 中间咬合顶针词</span>${esc(para.chainTip)}</div>
                        <div class="rc-hook-cell"><span>④ 原书标准题号顺序（考场双核对）</span><strong>${esc(para.answerOrder.join(' → '))}</strong></div>
                      </div>
                      <div class="rc-step-list">
                        ${para.answerOrder.map((origNum, pos) => {
                          const s = byNum[origNum];
                          const isThesis = pos === para.answerOrder.length - 1;
                          return `
                            <div class="rc-step-row ${isThesis ? 'thesis' : ''}">
                              <span class="rc-step-tag">${isThesis ? `末句 Thesis` : `第 ${pos + 1} 步`} · 原#${origNum}</span>
                              <div>
                                <div class="rc-step-zh">${esc(s.zh || '')}</div>
                                ${showEn ? `<div class="rc-step-en">${highlightAnchor(s.text, s.anchor)}</div>` : ''}
                              </div>
                            </div>
                          `;
                        }).join('')}
                      </div>
                      ${!showEn ? `<div style="margin-top:10px"><button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revEn)}">👁 点此展开逐句英文原句与高亮题眼词</button></div>` : ''}
                    ` : `
                      <p class="hint" style="margin:0 0 10px">下方为未排顺序的原题各句中文大意，试着在脑海里排出故事顺序并找出末句 Thesis：</p>
                      <div class="rc-step-list" style="margin-bottom:12px">
                        ${para.sentences.map(s => `
                          <div class="rc-step-row">
                            <span class="rc-step-tag">原句 #${s.num}</span>
                            <div>
                              <div class="rc-step-zh">${esc(String(s.zh || '').replace(/^【末句 Thesis】/, ''))}</div>
                              <div class="rc-step-en">${esc(s.text)}</div>
                            </div>
                          </div>
                        `).join('')}
                      </div>
                      <button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revAns)}">👁 想好顺序了吗？点此揭晓中文故事顺口溜与正确排好序的双语链</button>
                    `}

                    <details class="rc-more">
                      <summary>展开完整衔接解析与本段生词（${para.vocab?.length || 0} 词）</summary>
                      <div class="rc-more-body">
                        <p style="margin:0 0 8px"><strong>引言类型：</strong>${esc(para.introType)}</p>
                        <p style="margin:0 0 10px">${esc(para.explanation)}</p>
                        ${renderVocabList(para.vocab)}
                      </div>
                    </details>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }

      function renderPart5ASection() {
        const setsHTML = P5.paraphraseSets.map(set => {
          const qs = set.questions.filter(q =>
            matchItem('p5a', q.id, q.star, [set.title, set.originalZh, q.cleanZh, q.translation, q.paraphrase, q.answer, q.cue])
          );
          if (!qs.length) return '';
          return `
            <div class="rc-group-title" style="margin-top:20px">
              <span>${esc(set.title)}</span>
              <span class="sp-pill accent">${esc(set.badge)}</span>
            </div>
            ${set.originalZh ? `<div class="sp-peek-zh" style="margin-bottom:10px"><strong>原文中文底本</strong>${esc(set.originalZh)}</div>` : ''}
            <div class="rc-list">
              ${qs.map(q => {
                const mem = isItemMemorized(S, 'p5a', q.id);
                const meta = ansBadgeMeta('part5a', q.answer);
                const revAns = `ans:p5a:${q.id}`;
                const revEn = `en:p5a:${q.id}`;
                const showAns = mode !== 'mask-ans' || revealedSet.has(revAns);
                const showEn = mode !== 'mask-en' || revealedSet.has(revEn);
                return `
                  <article class="rc-card ${mem ? 'memorized' : ''}">
                    <div class="rc-card-head">
                      <div class="rc-meta">
                        <span class="rc-num">题 ${esc(q.number)}</span>
                        ${q.star ? `<span class="rc-star">★ 真题同源 / 最佳范例</span>` : ''}
                      </div>
                      ${renderMemBtn('p5a', q.id)}
                    </div>
                    <p class="rc-zh-main">${esc(q.cleanZh || q.translation)}</p>
                    ${showEn
                      ? `<p class="rc-en-sub">${highlightAnchor(q.paraphrase, q.anchor)}</p>`
                      : `<div style="margin-bottom:12px"><button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revEn)}">👁 点此显示英文改写句与题眼</button></div>`}
                    ${showAns
                      ? `
                        <div class="rc-ans-bar">
                          <span class="rc-ans-badge ${meta.tone}">${esc(q.answer)}</span>
                          <div class="rc-ans-copy">
                            <strong>${esc(meta.label)}</strong> · ${esc(q.cue || q.explanation)}
                          </div>
                        </div>
                        <details class="rc-more">
                          <summary>展开原文对照与详细错因解析</summary>
                          <div class="rc-more-body">
                            <p style="margin:0 0 8px;color:#4a5060"><strong>对应原文：</strong>${esc(q.originalSentence || set.original)}</p>
                            <p style="margin:0 0 8px">${esc(q.explanation)}</p>
                            ${renderVocabList(q.vocab)}
                          </div>
                        </details>
                      `
                      : `<button type="button" class="rc-mask-btn" data-rc-reveal="${esc(revAns)}">👁 对比原文大意想好选 A/B/C/D 了吗？点此揭晓答案与秒判理由</button>`}
                  </article>
                `;
              }).join('')}
            </div>
          `;
        }).filter(Boolean).join('');

        if (!setsHTML && (navState.reciteQuery || filter !== 'all')) return '';
        return `
          <section class="rc-section" data-rc-sec="part5a">
            ${renderGuideBox('part5a', 'part5a')}
            ${setsHTML}
          </section>
        `;
      }

      function renderPart5BSection() {
        const g5b = guides.part5b || {};
        const templates = g5b.templates || [];
        const matched = P5.summaryTasks.map((t, idx) => ({ t, idx })).filter(({ t }) => {
          const pairsText = (t.sentencePairs || []).map(p => `${p.zh} ${p.en}`).join(' ');
          return matchItem('p5b', t.id, t.star, [t.title, t.badge, t.structureFormula, t.modelSummary, t.modelSummaryZh, pairsText]);
        });
        if (!matched.length && (navState.reciteQuery || filter !== 'all')) return '';

        return `
          <section class="rc-section" data-rc-sec="part5b">
            ${renderGuideBox('part5b', 'part5b')}

            ${templates.length && !navState.reciteQuery ? `
              <article class="rc-card" style="margin-bottom:16px;border-color:#c6daf5">
                <div class="rc-card-head">
                  <div class="rc-meta">
                    <span class="rc-star">🌟 考场保底必背 · 任何科普新文章都能套用</span>
                    <strong>170 词“五句万能科普摘要”中英背诵骨架</strong>
                  </div>
                  <button type="button" class="secondary small" id="rc-copy-template">复制万能英文骨架</button>
                </div>
                <div class="rc-step-list">
                  ${templates.map((tp, i) => {
                    const tplKey = `tpl:${i}`;
                    const showTplEn = mode === 'full' || revealedSet.has(tplKey);
                    return `
                      <div class="rc-step-row ${i === templates.length - 1 ? 'thesis' : ''}">
                        <span class="rc-step-tag">${esc(tp.step.split('·')[0].trim())}</span>
                        <div>
                          <div class="rc-step-zh"><strong>${esc(tp.step)}：</strong>${esc(tp.zh)}</div>
                          ${showTplEn
                            ? `<div class="rc-step-en" style="color:#0b4a8c;font-weight:550">${esc(tp.en)}</div>`
                            : `<div style="margin-top:6px"><button type="button" class="rc-mask-btn" data-rc-reveal="${esc(tplKey)}">👁 看着中文功能默背万能句型 · 点此核对英文句框</button></div>`}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </article>
            ` : ''}

            <div class="rc-list">
              ${matched.map(({ t, idx }) => {
                const mem = isItemMemorized(S, 'p5b', t.id);
                return `
                  <article class="rc-card ${mem ? 'memorized' : ''}">
                    <div class="rc-card-head">
                      <div class="rc-meta">
                        <span class="rc-num">范文 ${idx + 1}</span>
                        <strong>${esc(t.title)}</strong>
                        <span class="sp-pill accent">${esc(t.badge)}</span>
                        ${t.star ? `<span class="rc-star">★ 重点必背</span>` : ''}
                      </div>
                      ${renderMemBtn('p5b', t.id)}
                    </div>

                    ${t.structureFormula ? `
                      <div class="rc-story-box">
                        <div><strong>💡 全文中文逻辑骨架：</strong>${esc(t.structureFormula)}</div>
                        <div style="margin-top:4px"><strong>📌 句末引用必写格式：</strong>${esc(t.citationHint)}</div>
                      </div>
                    ` : ''}

                    <div class="rc-step-list">
                      ${(t.sentencePairs || []).map((pair, pi) => {
                        const pairKey = `sumpair:${t.id}:${pi}`;
                        const showPairEn = mode === 'full' || revealedSet.has(pairKey);
                        const isLast = pi === (t.sentencePairs.length - 1);
                        return `
                          <div class="rc-step-row ${isLast ? 'thesis' : ''}">
                            <span class="rc-step-tag">${esc(pair.role.split('·')[0].trim())}</span>
                            <div>
                              <div class="rc-step-zh"><strong>[${esc(pair.role.split('·')[1]?.trim() || pair.role)}]</strong> ${esc(pair.zh)}</div>
                              ${showPairEn
                                ? `<div class="rc-step-en">${esc(pair.en)}</div>`
                                : `<div style="margin-top:6px"><button type="button" class="rc-mask-btn" data-rc-reveal="${esc(pairKey)}">👁 看着中文试着默说英文 · 点此揭晓本句满分表达</button></div>`}
                            </div>
                          </div>
                        `;
                      }).join('')}
                    </div>

                    <div class="button-row" style="margin-top:14px">
                      <button type="button" class="secondary small" data-rc-open-sum="${idx}">✍️ 去摘要工作台独立默写自测 →</button>
                      <button type="button" class="quiet" data-rc-copy-sum="${esc(t.id)}">复制本篇满分英文范文（${wordCount(t.modelSummary)} 词）</button>
                    </div>

                    <details class="rc-more">
                      <summary>展开本文重点学术词汇（${t.vocab?.length || 0} 词）</summary>
                      <div class="rc-more-body">${renderVocabList(t.vocab)}</div>
                    </details>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `;
      }

      function buildReciteBodyHTML() {
        const showOverview = tab === 'all' && !navState.reciteQuery.trim() && filter === 'all' && overview.length;
        const overviewHTML = showOverview ? `
          <section class="rc-overview-grid" aria-label="考前高效背诵总策略">
            ${overview.map(c => `
              <article class="rc-overview-card">
                <span class="sp-pill accent">${esc(c.badge)}</span>
                <h3>${esc(c.title)}</h3>
                <p>${esc(c.body)}</p>
              </article>
            `).join('')}
          </section>
        ` : '';

        const sections = [];
        if (tab === 'all' || tab === 'part1') sections.push(renderCodeSection(P1, 'p1', 'part1'));
        if (tab === 'all' || tab === 'part2') sections.push(renderCodeSection(P2, 'p2', 'part2'));
        if (tab === 'all' || tab === 'part3') sections.push(renderPart3Section());
        if (tab === 'all' || tab === 'part4') sections.push(renderPart4Section());
        if (tab === 'all' || tab === 'part5a') sections.push(renderPart5ASection());
        if (tab === 'all' || tab === 'part5b') sections.push(renderPart5BSection());

        const joined = sections.filter(Boolean).join('');
        if (!joined) {
          return overviewHTML + `
            <div class="sp-card" style="text-align:center">
              <h3>当前筛选下没有匹配的背诵条目</h3>
              <p class="hint">可以清空搜索词或切换回“全部”查看完整背诵清单。</p>
              <div class="button-row" style="justify-content:center">
                <button type="button" class="primary" id="rc-clear-filter">重置筛选与搜索</button>
              </div>
            </div>
          `;
        }
        return overviewHTML + joined;
      }

      function bindBodyEvents() {
        const body = host.querySelector('#rc-body');
        if (!body) return;

        body.querySelectorAll('[data-rc-reveal]').forEach(btn => {
          btn.onclick = () => {
            revealedSet.add(btn.dataset.rcReveal);
            refreshBody();
          };
        });

        body.querySelectorAll('[data-rc-mem]').forEach(btn => {
          btn.onclick = () => {
            const key = 'learn:recite:' + btn.dataset.rcMem;
            const nextVal = !S.tasks[key];
            if (nextVal) {
              S.tasks[key] = true;
              reward?.();
            } else {
              delete S.tasks[key];
            }
            save(true);
            refreshBody();
          };
        });

        body.querySelectorAll('[data-rc-drill]').forEach(btn => {
          btn.onclick = () => {
            saveUI({ view: btn.dataset.rcDrill }, true);
            draw();
            window.scrollTo(0, 0);
          };
        });

        body.querySelectorAll('[data-rc-open-sum]').forEach(btn => {
          btn.onclick = () => {
            saveUI({ view: 'part5b', i5b: Number(btn.dataset.rcOpenSum) || 0 }, true);
            draw();
            window.scrollTo(0, 0);
          };
        });

        body.querySelectorAll('[data-rc-copy-sum]').forEach(btn => {
          btn.onclick = async () => {
            const task = P5.summaryTasks.find(x => x.id === btn.dataset.rcCopySum);
            if (!task) return;
            try {
              await navigator.clipboard.writeText(task.modelSummary);
              toast?.('已复制满分参考范文');
            } catch {
              toast?.('当前浏览器不支持自动复制，请长按或选中文本复制');
            }
          };
        });

        const copyTpl = body.querySelector('#rc-copy-template');
        if (copyTpl) {
          copyTpl.onclick = async () => {
            const lines = (guides.part5b?.templates || []).map(t => t.en).join(' ');
            try {
              await navigator.clipboard.writeText(lines);
              toast?.('已复制五句万能摘要英文骨架');
            } catch {
              toast?.('当前浏览器不支持自动复制，请手动选中文本复制');
            }
          };
        }

        const clearBtn = body.querySelector('#rc-clear-filter');
        if (clearBtn) {
          clearBtn.onclick = () => {
            saveUI({ reciteFilter: 'all', reciteQuery: '' }, true);
            draw();
          };
        }
      }

      function refreshBody() {
        const body = host.querySelector('#rc-body');
        if (body) {
          body.innerHTML = buildReciteBodyHTML();
          bindBodyEvents();
        }
        const curStats = summaryStats(S, sprint);
        const statEl = host.querySelector('#rc-stat-pill');
        if (statEl) statEl.textContent = `已背熟 ${curStats.reciteDone} / ${curStats.total}`;
        const resetMaskBtn = host.querySelector('#rc-reset-masks');
        if (resetMaskBtn) resetMaskBtn.hidden = mode === 'full' || revealedSet.size === 0;
      }

      host.innerHTML = `
        <div class="sp-wrap">
          <div class="sp-topbar">
            <button class="sp-back" id="sp-back-hub">← 返回考纲冲刺总览</button>
            <div class="sp-topbar-right">
              <span class="sp-pill accent">📖 中文背诵速记手册</span>
              <span class="sp-pill good" id="rc-stat-pill">已背熟 ${st.reciteDone} / ${st.total}</span>
              ${tab !== 'all' ? `<button type="button" class="secondary small" id="rc-top-drill">✍️ 去刷本章真题 →</button>` : ''}
              <button type="button" class="secondary small" id="sp-recite-print">🖨 打印 / 存 PDF</button>
            </div>
          </div>

          <div class="rc-toolbar-card" aria-label="背诵题型与遮罩控制">
            <div class="rc-tabs" role="tablist" aria-label="选择题型背诵">
              ${tabs.map(t => `<button type="button" class="rc-tab ${tab === t.id ? 'active' : ''}" data-rc-tab="${t.id}">${esc(t.label)}</button>`).join('')}
            </div>
            <div class="rc-controls">
              <div class="rc-seg" role="group" aria-label="背诵展示模式">
                <button type="button" class="${mode === 'full' ? 'active' : ''}" data-rc-mode="full">直接背诵（中文+答案+口诀）</button>
                <button type="button" class="${mode === 'mask-ans' ? 'active' : ''}" data-rc-mode="mask-ans">看中文默背答案</button>
                <button type="button" class="${mode === 'mask-en' ? 'active' : ''}" data-rc-mode="mask-en">看中文想英文题眼</button>
              </div>
              <div class="rc-seg" role="group" aria-label="题目范围筛选">
                <button type="button" class="${filter === 'all' ? 'active' : ''}" data-rc-filter="all">全部</button>
                <button type="button" class="${filter === 'todo' ? 'active' : ''}" data-rc-filter="todo">只看未背熟</button>
                <button type="button" class="${filter === 'star' ? 'active' : ''}" data-rc-filter="star">★ 重点&amp;订正</button>
              </div>
              <input type="search" id="sp-recite-search" class="rc-search" placeholder="搜中文关键词、英文题眼或代码…" aria-label="搜索背诵题库" value="${esc(navState.reciteQuery || '')}">
              <button type="button" class="quiet" id="rc-reset-masks" ${mode === 'full' || revealedSet.size === 0 ? 'hidden' : ''}>重新遮住答案</button>
            </div>
          </div>

          <div id="rc-body">${buildReciteBodyHTML()}</div>
        </div>
      `;

      host.querySelector('#sp-back-hub').onclick = () => { saveUI({ view: 'hub' }, true); draw(); };
      const topDrill = host.querySelector('#rc-top-drill');
      if (topDrill) {
        topDrill.onclick = () => {
          saveUI({ view: tab }, true);
          draw();
          window.scrollTo(0, 0);
        };
      }
      host.querySelector('#sp-recite-print').onclick = () => {
        if (navState.reciteMode !== 'full') {
          saveUI({ reciteMode: 'full' }, false);
          draw();
        }
        window.print?.();
      };
      host.querySelectorAll('[data-rc-tab]').forEach(b => {
        b.onclick = () => {
          revealedSet.clear();
          saveUI({ reciteTab: b.dataset.rcTab }, true);
          draw();
        };
      });
      host.querySelectorAll('[data-rc-mode]').forEach(b => {
        b.onclick = () => {
          revealedSet.clear();
          saveUI({ reciteMode: b.dataset.rcMode }, true);
          draw();
        };
      });
      host.querySelectorAll('[data-rc-filter]').forEach(b => {
        b.onclick = () => {
          saveUI({ reciteFilter: b.dataset.rcFilter }, true);
          draw();
        };
      });
      const searchInput = host.querySelector('#sp-recite-search');
      searchInput.oninput = () => {
        saveUI({ reciteQuery: searchInput.value }, false);
        refreshBody();
      };
      const resetMasks = host.querySelector('#rc-reset-masks');
      if (resetMasks) {
        resetMasks.onclick = () => {
          revealedSet.clear();
          refreshBody();
        };
      }
      bindBodyEvents();
    }

    function draw() {
      switch (navState.view) {
        case 'recite': return drawRecite();
        case 'part1': return drawCodeDrill(P1, 'p1', 'i1');
        case 'part2': return drawCodeDrill(P2, 'p2', 'i2');
        case 'part3': return drawPart3();
        case 'part4': return drawPart4();
        case 'part5a': return drawPart5A();
        case 'part5b': return drawPart5B();
        case 'mock': return drawMock();
        default: return drawHub();
      }
    }

    draw();
  }

  window.ExamSprint = { render, summaryStats, diagnoseSummary };
})();
