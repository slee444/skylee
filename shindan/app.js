// 無料クイック診断：画面の動き。質問と採点は core.js にある。
(function () {
  var C = window.SHINDAN_CONFIG || {}, S = window.SHINDAN, FORM = { u: 'https://docs.google.com/forms/d/e/1FAIpQLSfMiby-COBJGW9oxUuZwheDt9AeDwCkUzsb0rhaL6_G4_6diQ/formResponse', name: 'entry.1580010791', company: 'entry.1055432087', email: 'entry.1233671561', phone: 'entry.1227491963', message: 'entry.676322662' };
  var $ = function (i) { return document.getElementById(i); }, app = $('app'), lp = $('lp');
  var steps = S.PROFILE.map(function (q) { return [1, q]; }).concat(S.QUESTIONS.map(function (q) { return [2, q]; }), S.GOALS.map(function (q) { return [3, q]; }));
  var st = { url: '', rival: '', a: { worry: [] }, i: 0 }, scan = null, started = 0, timer = 0;
  var src = (location.search.match(/[?&]from=([\w-]{1,20})/) || [])[1] || '';
  function ev(n, p) { if (window.gtag) gtag('event', n, p || {}); }
  function h(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (m) { return '&#' + m.charCodeAt(0) + ';'; }); }
  function save() { try { sessionStorage.setItem('shindan', JSON.stringify(st)); } catch (e) {} }
  function view(html, focus) {
    lp.hidden = true; app.hidden = false; app.innerHTML = html;
    var y = app.getBoundingClientRect().top + window.pageYOffset - 100; if (window.pageYOffset > y || y - window.pageYOffset > 200) window.scrollTo(0, Math.max(0, y));
    var f = $(focus || 'ttl'); if (f) f.focus({ preventScroll: true });
  }
  function api(d) {
    if (C.demo) return new Promise(function (ok) { setTimeout(function () { ok(d.action === 'scan' ? { ok: true, site: C.demo.site, rival: d.rival ? C.demo.rival : null } : { ok: true, mail: false, demo: true }); }, d.action === 'scan' ? 5000 : 900); });
    if (!C.api) return Promise.reject(new Error('no api'));
    var ab = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ab) ab.abort(); }, 100000);
    return fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), signal: ab ? ab.signal : undefined }).then(function (r) { return r.json(); }).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function norm(v) { v = S.cleanUrl(v); if (!v) return ''; try { return S.cleanUrl(new URL(v).href); } catch (e) { return ''; } }
  function startScan() {
    scan = { done: false, r: null };
    if (!st.url) { scan.done = true; return; }
    var me = scan;
    api({ action: 'scan', url: st.url, rival: st.rival }).then(function (r) { me.r = r && r.ok ? r : null; me.done = true; }, function () { me.done = true; });
  }

  // 1. 入口
  $('start').addEventListener('submit', function (e) {
    e.preventDefault(); var u = norm($('url').value), v = $('rival').value.trim() ? norm($('rival').value) : '';
    if (/^[^\/\s]+[@＠][^\/]+$/.test($('url').value)) { bad('url', 'ここはホームページのURLを入れる欄です。メールアドレスは最後にうかがいます。ホームページがない場合は、下の「ホームページがない方はこちら」からお進みください。'); return; }
    if (/^[^\/\s]+[@＠][^\/]+$/.test($('rival').value)) { bad('rival', 'ここは比べたい会社のホームページのURLを入れる欄です。空欄でも進めます。'); return; }
    if (!u) { bad('url', 'ホームページのURLをご確認ください。例：https://example.co.jp'); return; }
    if ($('rival').value.trim() && !v) { bad('rival', '比べたい会社のURLをご確認ください。空欄でも進めます。'); return; }
    begin(u, v);
  });
  function bad(i, m) { $('startErr').textContent = m; $('startErr').hidden = false; $('url').removeAttribute('aria-invalid'); $('rival').removeAttribute('aria-invalid'); $(i).setAttribute('aria-invalid', 'true'); $(i).focus(); }
  $('nosite').addEventListener('click', function () { begin('', ''); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-top]'), function (b) { b.addEventListener('click', function () { window.scrollTo(0, 0); $('url').focus(); }); });
  function begin(u, v) { $('startErr').hidden = true; $('url').removeAttribute('aria-invalid'); $('rival').removeAttribute('aria-invalid'); if (C.demo && u) { u = 'https://' + C.demo.site.host + '/'; v = v && 'https://' + C.demo.rival.host + '/'; } st = { url: u, rival: v, a: { worry: [], nosite: !u }, i: 0 }; started = Date.now(); startScan(); ev('shindan_start', { has_site: u ? 1 : 0, from: src }); question(); }

  // 2. 質問（1画面に1問）
  function question() {
    save();
    var s = steps[st.i], q = s[1], v = st.a[q.id], multi = !!q.multi, pct = Math.round(st.i / steps.length * 100);
    view('<div class="card"><div class="prog"><span>' + ['', 'お悩みと会社のこと', 'いまの集客', 'これからのこと'][s[0]] + '</span><span>' + (st.i + 1) + '／' + steps.length + '問</span></div><div class="track"><i style="width:' + pct + '%"></i></div>'
      + '<fieldset><legend id="ttl" tabindex="-1">' + h(q.q) + '</legend>' + (q.h ? '<p class="hint">' + h(q.h) + '</p>' : '') + '<div class="ans' + (q.o.length > 12 ? ' many' : q.o.length > 5 ? ' two2' : '') + '">'
      + (q.s || q.o.map(function (o, i) { return i; })).map(function (i) { var o = q.o[i], on = multi ? v.indexOf(i) >= 0 : v === i; return '<button type="button" data-i="' + i + '" aria-pressed="' + on + '">' + h(o) + '</button>'; }).join('') + '</div></fieldset>'
      + '<div class="nav2"><button type="button" class="ghost" id="back">戻る</button>' + (multi ? '<button type="button" class="btn" id="next">次へ</button>' : v >= 0 ? '<button type="button" class="ghost" id="next">次へ</button>' : '') + '</div></div>');
    Array.prototype.forEach.call(app.querySelectorAll('[data-i]'), function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-i');
        if (multi) { var k = v.indexOf(i); if (k >= 0) v.splice(k, 1); else if (v.length < q.multi) v.push(i); else return; b.setAttribute('aria-pressed', k < 0); save(); return; }
        st.a[q.id] = i; Array.prototype.forEach.call(app.querySelectorAll('[data-i]'), function (x) { x.setAttribute('aria-pressed', x === b); x.disabled = true; }); setTimeout(go, 180);
      });
    });
    $('back').addEventListener('click', function () { if (st.i === 0) { app.hidden = true; lp.hidden = false; window.scrollTo(0, 0); $('url').focus(); } else { st.i--; question(); } });
    if ($('next')) $('next').addEventListener('click', go);
  }
  function go() { if (st.i < steps.length - 1) { st.i++; question(); } else { ev('shindan_complete'); wait(); } }

  // 3. 調査の完了待ち
  function wait() {
    var list = st.url ? ['ご回答を集計しています', '検索での見え方を確認しています', 'AIが読み取れるかを確認しています', 'スマホでの表示を確認しています', '優先順位を決めています'] : ['ご回答を集計しています', '優先順位を決めています'], t0 = Date.now(), n = 0;
    view('<div class="card mid"><p class="big" id="ttl" tabindex="-1">診断しています</p><ul class="check">' + list.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><p class="hint" role="status" id="slow"></p></div>');
    clearInterval(timer);
    timer = setInterval(function () {
      var li = app.querySelectorAll('.check li'), el = Date.now() - t0;
      if (n < li.length && el > (n + 1) * 500 && (n < li.length - 1 || scan.done)) li[n++].className = 'on';
      if (el > 12000 && !scan.done) $('slow').textContent = 'サイトの表示速度を測っています。1分ほどかかることがあります。';
      if ((n >= li.length && scan.done) || el > 75000) { clearInterval(timer); teaser(); }
    }, 200);
  }
  function siteOf() { return scan && scan.r ? scan.r.site : null; }

  // 4. 結果の一部と、連絡先の入力
  function teaser() {
    var r = S.evaluate(st.a, siteOf()); ev('shindan_score', { score: r.total }); 
    view('<div class="card"><div class="res"><div>' + gauge(r.total) + '</div><div><p class="stage" id="ttl" tabindex="-1">' + h(r.stage) + '</p><p>' + h(r.lead) + '</p><p class="pair"><span class="w">原因の候補</span>' + h(r.worst.n) + '</p><p class="pair"><span>強い所</span>' + h(r.best.n) + '</p></div></div>'
      + (st.url && !siteOf() ? '<p class="note">サイトを自動で確認できなかったため、ご回答だけで採点しています。</p>' : '')
      + (r.top[0] ? '<div class="one"><p><b>最初に直すこと</b>' + h(r.top[0].n) + '</p><p class="now">いまの状態　' + h(r.top[0].v) + '</p><p>' + h(r.top[0].why) + '</p></div>' : '') + '<div class="lock" aria-hidden="true">' + r.top.map(function (x, i) { return i === 0 ? '<div><b>1の直し方</b><span></span><span></span></div>' : '<div><b>直すこと ' + (i + 1) + '</b><span></span><span></span></div>'; }).join('') + '</div></div>'
      + '<form class="card" id="lead" novalidate><h2>直し方と、残りの結果を見る</h2><p>ご入力後すぐに画面で見られます。同じ内容をメールでもお送りします。</p><ul class="get"><li>最初に直すこと3つと、それぞれの直し方</li><li>全' + r.items.filter(function (x) { return x.r !== null; }).length + '項目の結果と直し方</li>' + (scan && scan.r && scan.r.rival ? '<li>比べたい会社との比較表</li>' : '') + '<li>90日の進め方</li><li>業種別のヒント</li></ul>'
      + '<div class="fields">' + [['co', '会社名・屋号', 'text', 'organization'], ['nm', 'お名前', 'text', 'name'], ['em', 'メールアドレス', 'email', 'email'], ['tl', '電話番号', 'tel', 'tel']].map(function (f) { return '<label for="' + f[0] + '"><span>' + f[1] + (f[0] === 'tl' ? ' <em id="tlr" class="opt">任意</em>' : ' <em>必須</em>') + '</span><input id="' + f[0] + '" name="' + f[0] + '" type="' + f[2] + '" autocomplete="' + f[3] + '"' + (f[0] === 'tl' ? '' : ' required') + ' maxlength="120"></label>'; }).join('') + '</div>'
      + '<div class="hp" aria-hidden="true"><label>この欄は空のままにしてください<input id="hp" tabindex="-1" autocomplete="off"></label></div>'
      + '<label class="ck"><input type="checkbox" id="talk"><span><b>30分の無料解説を希望する</b><small>オンラインで結果を一緒に見ながら、順番を決めます。日程のご連絡のため、電話番号もご入力ください。</small></span></label>'
      + (C.guide ? '<label class="ck"><input type="checkbox" id="ok"><span>集客に役立つ情報やサービスの案内メールを受け取る（任意）<small>いつでも停止できます。</small></span></label>' : '')
      + '<p id="err" class="err" role="alert" hidden></p><button class="btn wide" id="send">レポートを見る</button><p class="fine">入力内容は、診断結果のお届けとご連絡に使います。詳しくは<a href="/privacy/" target="_blank" rel="noopener">プライバシーポリシー</a>をご確認ください。</p></form>');
    $('talk').addEventListener('change', function () { $('tlr').textContent = this.checked ? '必須' : '任意'; $('tlr').className = this.checked ? '' : 'opt'; $('tl').required = this.checked; });
    $('lead').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  }
  var sending = false;
  function submit() {
    if (sending) return; var v = function (i) { return $(i).value.trim(); };
    var ng = [['co', '会社名・屋号'], ['nm', 'お名前'], ['em', 'メールアドレス'], ['tl', '電話番号']].filter(function (x) { var ok = (v(x[0]) || (x[0] === 'tl' && !$('talk').checked)) && (x[0] !== 'em' || /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(v('em'))) && (x[0] !== 'tl' || !v('tl') || /^\D*(\d\D*){10,15}$/.test(v('tl').normalize('NFKC'))); $(x[0]).setAttribute('aria-invalid', !ok); return !ok; });
    if (ng.length) { $('err').textContent = ng.map(function (x) { return x[1]; }).join('、') + 'をご確認ください。'; $('err').hidden = false; $(ng[0][0]).focus(); return; }
    var lead = { co: v('co'), nm: v('nm'), em: v('em'), tl: v('tl'), talk: $('talk').checked, ok: !!($('ok') && $('ok').checked) }, r = S.evaluate(st.a, siteOf());
    sending = true; $('send').disabled = true; $('send').textContent = '送信しています…'; $('err').hidden = true;
    api({ action: 'lead', url: st.url, rival: st.rival, answers: st.a, lead: lead, from: src, hp: $('hp').value }).then(function (x) {
      if (x && x.reason === 'input') throw { input: 1 };
      if (!x || (!x.ok && x.reason !== 'limit')) throw new Error('api');
      return { mail: x.mail, demo: x.demo, no: x.no };
    }).catch(function (e) {
      if (e && e.input) throw e;
      // 診断の仕組みにつながらないときは、相談フォームへ送ってリードを残す
      var p = new URLSearchParams(); p.append(FORM.name, lead.nm); p.append(FORM.company, lead.co); p.append(FORM.email, lead.em); if (lead.tl) p.append(FORM.phone, lead.tl);
      p.append(FORM.message, '【無料クイック診断】' + (st.url || 'サイトなし') + '\n総合' + r.total + '点／優先課題：' + r.top.map(function (x) { return x.n; }).join('、') + '\n無料解説：' + (lead.talk ? '希望' : '希望なし') + '／案内メール：' + (lead.ok ? '同意' : '同意なし') + '\n' + steps.map(function (s) { var a = st.a[s[1].id]; return s[1].q + '→' + (s[1].multi ? a.map(function (i) { return s[1].o[i]; }).join('、') : s[1].o[a]); }).join('\n'));
      return fetch(FORM.u, { method: 'POST', mode: 'no-cors', body: p }).then(function () { return { mail: false }; });
    }).then(function (x) {
      sending = false; ev('generate_lead', { form_name: 'shindan', method: 'shindan', from: src }); try { sessionStorage.removeItem('shindan'); } catch (e) {}
      report({ a: st.a, s: siteOf(), v: scan && scan.r ? scan.r.rival : null, h: S.host(st.url) }, x.demo ? 'プレビューのため、送信はしていません。' : x.mail ? lead.em + ' にも同じ内容をお送りしました。' : '受け付けました。このページを印刷またはPDFで保存してお使いください。', lead.talk, x.no);
    }).catch(function (e) { sending = false; $('send').disabled = false; $('send').textContent = 'レポートを見る'; $('err').innerHTML = e && e.input ? '入力内容をご確認ください。' : '送信に失敗しました。時間をおいて、もう一度お試しください。'; $('err').hidden = false; });
  }

  // 5. レポート
  function gauge(n) { var c = 2 * Math.PI * 52; return '<svg class="gauge" viewBox="0 0 120 120" role="img" aria-label="総合点 ' + n + '点"><circle cx="60" cy="60" r="52" fill="none" stroke="#DCE6F5" stroke-width="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="#2E6BE6" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * n / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font-size="36" font-weight="700" fill="#16283A">' + n + '</text><text x="60" y="86" text-anchor="middle" font-size="11" fill="#4C5F70">／100点</text></svg>'; }
  function mark(r) { return r === null ? '<span class="mk n">判定なし</span>' : r > 0.67 ? '<span class="mk g">良い</span>' : r >= 0.34 ? '<span class="mk y">惜しい</span>' : '<span class="mk r">要改善</span>'; }
  var LV = ['', '手軽', '数日', '1か月〜'], IM = ['', '小', '中', '大'];
  function report(d, msg, talk, no) {
    var r = S.evaluate(d.a, d.s), pl = ['1か月目：最初に直すこと3つに集中する', '2か月目：手軽に直せる所を片づける', '3か月目：時間のかかる所に着手する'];
    var P = S.PROFILE, prof = [P[1], P[2]].map(function (q) { return q.o[d.a[q.id]]; }).filter(Boolean).join('／');
    var line = C.line ? '<a class="btn lineb" target="_blank" rel="noopener" href="' + h(C.line) + '">LINEで質問する</a>' : '';
    var cmp = d.s && d.v ? '<section class="card"><h2>比べたい会社との比較</h2><p>両方のトップページを、同じ基準で自動確認した結果です。</p><table class="cmp"><thead><tr><th>項目</th><th>' + h(d.s.host || '自社') + '</th><th>' + h(d.v.host || '比べたい会社') + '</th></tr></thead><tbody>' + S.CHECKS.map(function (c) { return '<tr><td>' + h(c.n) + '</td><td>' + mark(c.f(d.s)) + '</td><td>' + mark(c.f(d.v)) + '</td></tr>'; }).join('') + '</tbody></table></section>' : '';
    view('<div class="rep">' + (msg ? '<p class="done" role="status">' + h(msg) + (no ? '（受付番号 ' + h(no) + '）' : '') + (talk ? '<br>無料解説の日程は、あらためてご連絡します。' : '') + '</p>' : '')
      + '<section class="card"><h1 id="ttl" tabindex="-1">集客クイック診断レポート</h1><p class="meta">' + h([d.h || 'サイトなし', prof].filter(Boolean).join('　')) + '</p><div class="res"><div>' + gauge(r.total) + '</div><div><p class="stage">' + h(r.stage) + '</p><p>' + h(r.lead) + '</p>' + (r.best.score > r.worst.score ? '<p>問い合わせが増えにくい原因は、「' + h(r.worst.n) + '」にありそうです。一方、「' + h(r.best.n) + '」は強みです。</p>' : '') + '</div></div>'
      + (d.h && !d.s ? '<p class="note">サイトを自動で確認できなかったため、ご回答だけで採点しています。</p>' : '')
      + '<div class="cats">' + r.cats.map(function (c) { return '<div><p><b>' + h(c.n) + '</b><small>' + h(c.s) + '</small></p><div class="br"><i style="width:' + (c.score || 0) + '%"></i></div><strong>' + (c.score === null ? '対象外' : c.score) + '</strong></div>'; }).join('') + '</div></section>'
      + '<section class="card"><h2>考えられる原因と、最初に直すこと3つ</h2><p>効果の大きさ、手間、気になっていることから順番を決めました。</p>' + (r.top.length ? '' : '<p>大きな課題は見つかりませんでした。いまの取り組みを続けながら、うまくいっている入口に時間を集めてください。</p>') + r.top.map(function (x, i) { return '<article class="top3"><h3><span>' + (i + 1) + '</span>' + h(x.n) + '</h3><p class="now">いまの状態　' + h(x.v) + '</p><p>' + h(x.why) + '</p><div class="todo"><b>まずやること</b>' + h(x.todo) + '</div><p class="tag"><span>効果 ' + IM[x.im] + '</span><span>手間 ' + LV[x.ef] + '</span></p></article>'; }).join('') + '</section>'
      + '<section class="card"><h2>90日の進め方</h2><ol class="plan">' + r.plan.map(function (p, i) { return p.length ? '<li><h3>' + pl[i] + '</h3><ul>' + p.map(function (x) { return '<li>' + h(x.n) + '</li>'; }).join('') + '</ul></li>' : ''; }).join('') + '</ol><p>月末に30分だけ、問い合わせ数・受注数・かけた費用を並べて見直します。</p></section>'
      + '<section class="card"><h2>全項目の結果</h2>' + r.cats.map(function (c) { var it = r.items.filter(function (x) { return x.cat === c.id; }); return it.length ? '<div class="det"><h3>' + h(c.n) + '<strong>' + (c.score === null ? '対象外' : c.score + '点') + '</strong></h3><p>' + h(c.cm) + '</p>' + it.map(function (x) { return '<div class="it"><div class="ih">' + mark(x.r) + '<b>' + h(x.n) + '</b></div><p class="now">' + h(x.v) + '</p>' + (x.r !== null && x.r <= 0.67 ? '<p>' + h(x.why) + '</p><p><b>直し方：</b>' + h(x.todo) + '</p>' : '') + '</div>'; }).join('') + '</div>' : ''; }).join('') + '</section>' + cmp
      + '<section class="card"><h2>業種別のヒント</h2><ul class="dots">' + r.ind.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul></section>'
      + '<section class="card ctc"><h2>結果を見ながら、順番を一緒に決めませんか</h2><p>創業50年を超える家業の町工場でマーケティングの責任者を務める代表が、30分の無料解説をいたします。オンラインで行います。</p><p>' + h(r.offer.t) + '<br><small>参考：' + h(r.offer.n) + '</small></p><div class="btns">' + (talk ? '' : '<a class="btn" href="/#consult">無料解説を申し込む</a>') + line + '<button type="button" class="ghost" id="print">印刷・PDFで保存</button></div>' + (line ? '<p class="fine">' + (no ? 'LINEでは、受付番号 ' + h(no) + ' をお送りください。診断結果を見ながらお答えします。' : 'LINEでは、会社名を添えてお送りください。') + 'パソコンで開くとQRコードが出ますので、スマホで読み取ってください。</p>' : '') + '</section>'
      + '<p class="fine">この診断は、トップページなど公開されている情報とご回答をもとに自動で採点しています。点数はスカイリー独自の基準です。検索順位、AIの回答への掲載、売上を保証するものではありません。画像の中の文字や、表示後に読み込まれる内容は確認できないことがあります。</p></div>');
    $('print').addEventListener('click', function () { if (C.demo) { this.textContent = '公開後に使えます'; return; } window.print(); });
  }

  // メールのリンクから開いたとき（#r=… にレポートの内容が入っている）
  function fromHash() {
    var m = location.hash.match(/^#r=([\w-]+)$/); if (!m) return false;
    try {
      var b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      var d = JSON.parse(new TextDecoder().decode(u)); d.a = S.cleanAnswers(d.a); report(d, '', false, ''); return true;
    } catch (e) { return false; }
  }
  if (!fromHash()) try {
    var old = JSON.parse(sessionStorage.getItem('shindan')); // 読み込み直しても続きから答えられる
    if (old && old.a && old.i >= 0 && old.i < steps.length) { st = old; startScan(); question(); }
  } catch (e) {}
  window.addEventListener('hashchange', fromHash);
})();
