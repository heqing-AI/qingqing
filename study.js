'use strict';
(() => {
  const bank = [
    {
      tag: '图形推理', title: '找规律，问号处应选哪一幅？',
      diagrams: [0, 1, 2, 3, null], options: [3, 0, 2, 1], answer: 1,
      lead: '先看哪里在变', prompt: '试着用手指比一比，第一幅到第二幅发生了什么？',
      hint: '把图形当作钟表的指针。每次转过几个小时？',
      reason: '箭头每次顺时针旋转 90°，依次朝上、右、下、左。再转一次，就回到正上方。'
    },
    {
      tag: '逻辑判断', title: '所有参加晨读的人都领了书签。小林没有领书签，小周领了书签。可以确定的是？',
      options: ['小周参加了晨读', '小林参加了晨读', '小林没有参加晨读', '小周没有参加晨读'], answer: 2,
      lead: '只选必然成立的一项', prompt: '把“可能发生”和“一定发生”分开看。',
      hint: '假如小林参加了晨读，会和哪条已知信息矛盾？',
      reason: '参加晨读就一定领了书签。小林没领，所以没参加。题目没有说只有参加者才能领书签，小周是否参加还不能确定。'
    },
    {
      tag: '资料分析', title: '市图书馆今年 4 月借出图书 3,600 册，比去年同期增长 20%。去年 4 月借出多少册？',
      options: ['2,880 册', '3,200 册', '4,320 册', '3,000 册'], answer: 3,
      lead: '找准比较的起点', prompt: '读到“比去年同期增长”，想一想这里的 20% 是以哪一年的数量为基准。',
      hint: '今年的数量等于去年数量的 120%，可以用除法倒推。',
      reason: '去年同期是基期。用今年的数量除以 1 加增长率，得到 3,600 ÷ 1.2 = 3,000 册。'
    }
  ];
  const get = id => document.getElementById(id);
  const options = get('qOptions'), graphic = get('qGraphic'), title = get('qText');
  const feedback = get('answerCopy'), actions = get('quizActions');
  const letters = 'ABCD';
  let round, answers, cursor;
  function element(tag, text, style) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (style) item.className = style;
    return item;
  }
  function diagram(direction) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'diagram');
    svg.setAttribute('viewBox', '0 0 72 72');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', direction === null ? '问号' : '箭头朝' + '上右下左'[direction]);
    // Only local numeric rotations and fixed paths are used for these diagrams.
    svg.innerHTML = direction === null
      ? '<rect x="2" y="2" width="68" height="68" rx="17" fill="#fff5f8" stroke="#dc5c88" stroke-width="2" stroke-dasharray="5 4"/><path d="M27 28a9 9 0 1 1 14 7c-4 2-5 4-5 7M36 51v.2" fill="none" stroke="#bc2959" stroke-width="5" stroke-linecap="round"/>'
      : '<rect x="1" y="1" width="70" height="70" rx="18" fill="#f6f2ff"/><g transform="rotate(' + (90 * direction) + ' 36 36)"><path d="M36 12 57 37H43V57H29V37H15Z" fill="#7454b4" stroke="#7454b4" stroke-linejoin="round" stroke-width="3"/><circle cx="36" cy="48" r="3.8" fill="#fff"/></g>';
    return svg;
  }
  function report(label, text, style) {
    const box = element('div');
    box.append(element('h4', label, style), element('p', text));
    feedback.replaceChildren(box);
  }
  function button(text, style, handler) {
    const item = element('button', text, style);
    item.type = 'button';
    item.addEventListener('click', handler);
    return item;
  }
  function progress() {
    const counter = get('qProgress');
    counter.replaceChildren(element('span', Math.min(cursor + 1, round.length) + ' / ' + round.length));
    round.forEach((q, i) => {
      const state = i < answers.length ? (answers[i] === q.answer ? 'right' : 'wrong') : i === cursor ? 'active' : '';
      counter.append(element('i', undefined, state));
    });
  }
  function moveTo(item) {
    item.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'nearest' });
  }
  function grade(choice) {
    if (answers.length !== cursor) return;
    const q = round[cursor], correct = choice === q.answer;
    answers.push(choice);
    [...options.children].forEach((item, i) => {
      item.disabled = true;
      if (i === q.answer) item.classList.add('right');
      else if (i === choice) item.classList.add('wrong');
    });
    progress();
    report(correct ? '答对了，选 ' + letters[choice] : '你选了 ' + letters[choice] + '，正确答案是 ' + letters[q.answer],
      q.reason, correct ? 'right' : 'wrong');
    const last = cursor + 1 === round.length;
    const next = button(last ? '查看结果' : '下一题 →', 'button primary', () => {
      cursor++;
      if (last) summary();
      else draw();
    });
    actions.replaceChildren(next);
    moveTo(next);
  }
  function draw(initial = false) {
    const q = round[cursor];
    progress();
    get('qTag').textContent = q.tag;
    title.textContent = q.title;
    graphic.replaceChildren(...(q.diagrams || []).map(diagram));
    options.className = q.diagrams ? 'draw' : '';
    options.replaceChildren(...q.options.map((value, index) => {
      const item = button(undefined, 'q-choice', () => grade(index));
      item.append(element('b', letters[index]), q.diagrams ? diagram(value) : element('span', value));
      return item;
    }));
    report(q.lead, q.prompt);
    const hint = button('给我提示', 'quiet', () => {
      report('试试这个思路', q.hint);
      hint.textContent = '已显示提示';
      hint.disabled = true;
      moveTo(options.firstElementChild);
    });
    actions.replaceChildren(hint);
    if (!initial) moveTo(title);
  }
  function summary() {
    const missed = round.filter((q, i) => answers[i] !== q.answer);
    get('qTag').textContent = '本轮复盘';
    title.textContent = '答对 ' + (round.length - missed.length) + ' 道，共 ' + round.length + ' 道';
    graphic.replaceChildren();
    options.className = 'review';
    options.replaceChildren(...round.map((q, index) => {
      const wrong = answers[index] !== q.answer;
      const line = element('p');
      line.append(element('strong', q.tag + (wrong ? ' · 你选了 ' + letters[answers[index]] + '，应选 ' : ' · 答对了，选 ') + letters[q.answer],
        wrong ? 'missed' : ''), q.reason);
      return line;
    }));
    report(missed.length ? '再想一遍，记得更牢' : '这一轮全答对了！',
      missed.length ? '还有 ' + missed.length + ' 道题值得回看。试着不看提示再做一次。' : '说出每一道题的解题思路，再看看申论示例，练一练归纳概括。');
    actions.replaceChildren();
    if (missed.length) actions.append(button('只重练错题', 'button primary', () => start(missed)));
    else {
      const essay = element('a', '看申论示例 →', 'button primary');
      essay.href = '#essay';
      actions.append(essay);
    }
    actions.append(button('重新挑战三题', 'quiet', () => start(bank)));
    moveTo(title);
  }
  function start(questions, initial = false) {
    round = questions;
    answers = [];
    cursor = 0;
    draw(initial);
  }
  start(bank, true);
  get('quiz').hidden = false;
})();
