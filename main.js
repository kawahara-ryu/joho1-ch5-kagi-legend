/**
 * カギ伝説 〜一匹狼の公開鍵とデジタル署名オープンワールド〜 (main.js)
 */
const sound = new LegoSoundEngine();
const SHRINES = [
    { name: '公開鍵の祠', desc: '誰でも配れる鍵。相手へ暗号化して送るときに使う！', x: 100, y: 70 },
    { name: '秘密鍵の祠', desc: '本人だけ厳重管理。復号とデジタル署名作成に使う！', x: 225, y: 120 },
    { name: 'ハッシュの祠', desc: '一方向計算で要約値を生成。改ざん検知で大活躍！', x: 350, y: 68 },
    { name: '認証局の祠', desc: '公開鍵が本当に本人のものか証明書で保証する！', x: 465, y: 122 }
];
let isNight = false;
let wolfPos = { x: 48, y: 125 };
const visited = [false, false, false, false];
const s2Ok = { 1: false, 2: false, 3: false };
const s3Ok = { 1: false, 2: false };
const clearedStages = { 1: false, 2: false, 3: false, 4: false };

function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById(id)?.classList.add('active'); }
function toggleAudio() { const btn = document.getElementById('btn-audio'); if (btn) sound.toggleMute(btn, 'main'); }
function startApp() { sound.playClick(); showScreen('screen-play'); switchStage(1); }
function startAtStage(n) { sound.playClick(); showScreen('screen-play'); switchStage(n); }
function restartApp() { sound.playClick(); showScreen('screen-title'); }

function switchStage(num) {
    sound.playClick();
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.st) === num));
    document.querySelectorAll('.stage-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`stage-${num}`)?.classList.add('active');
    if (num === 1) drawWorld();
}

function toggleDayNight() {
    isNight = !isNight;
    document.body.classList.toggle('night-mode', isNight);
    document.getElementById('hud-time') && (document.getElementById('hud-time').textContent = isNight ? '夜 🌙' : '昼 ☀️');
    document.getElementById('btn-daynight') && (document.getElementById('btn-daynight').textContent = isNight ? '☀️ 昼に切替' : '🌙 夜に切替');
    sound.playClick();
    drawWorld();
}

function updateHud() {
    const kCnt = visited.filter(Boolean).length;
    const sCnt = Object.values(s2Ok).filter(Boolean).length;
    document.getElementById('hud-keys') && (document.getElementById('hud-keys').textContent = `${kCnt}/4`);
    document.getElementById('hud-seals') && (document.getElementById('hud-seals').textContent = `${sCnt}/3`);
    document.getElementById('clear-keys') && (document.getElementById('clear-keys').textContent = `${kCnt}/4`);
    document.getElementById('clear-seals') && (document.getElementById('clear-seals').textContent = `${sCnt}/3`);
    for (let i = 1; i <= 4; i++) document.querySelector(`.st-tab[data-st="${i}"]`)?.classList.toggle('done', clearedStages[i]);
}

function drawWorld() {
    const cv = document.getElementById('world-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    // 空と草原（昼☀️ / 夜🌙切替）
    ctx.fillStyle = isNight ? '#0F172A' : '#15803D';
    ctx.fillRect(0, 0, cv.width, cv.height);
    // 空の帯
    ctx.fillStyle = isNight ? '#1E1B4B' : '#38BDF8';
    ctx.fillRect(0, 0, cv.width, 40);
    // 太陽 or 月
    ctx.fillStyle = isNight ? '#FEF08A' : '#FACC15';
    ctx.beginPath(); ctx.arc(isNight ? 490 : 75, 20, 12, 0, Math.PI * 2); ctx.fill();
    // 道
    ctx.strokeStyle = isNight ? '#475569' : '#D97706';
    ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(48, 130); ctx.lineTo(100, 82); ctx.lineTo(225, 130); ctx.lineTo(350, 80); ctx.lineTo(465, 130);
    ctx.stroke();
    // 4つの祠
    SHRINES.forEach((sh, i) => {
        if (window.LegoPixelWorld) {
            window.LegoPixelWorld.drawSprite(ctx, visited[i] ? 'chest_open' : 'torii', sh.x - 18, sh.y - 16, 2.2, 0);
        }
        const label = visited[i] ? `✓ ${sh.name}` : sh.name;
        ctx.fillStyle = 'rgba(2,6,23,0.72)';
        ctx.fillRect(sh.x - 42, sh.y + 22, 84, 17);
        ctx.fillStyle = visited[i] ? '#6EE7B7' : '#FEF08A';
        ctx.font = 'bold 11px Meiryo'; ctx.textAlign = 'center';
        ctx.fillText(label, sh.x, sh.y + 34);
    });
    // ホエホエ一匹狼
    if (window.LegoPixelWorld) {
        window.LegoPixelWorld.drawSprite(ctx, 'wolf', wolfPos.x - 48, wolfPos.y - 30, 2.1, 0, { mood: visited.every(Boolean) ? 'doya' : 'kyomu' });
    }
}

function renderShrines() {
    const row = document.getElementById('shrine-row'); if (!row) return;
    row.innerHTML = SHRINES.map((sh, i) => `<button type="button" class="shrine-btn ${visited[i] ? 'done' : ''}" onclick="visitShrine(${i})">${visited[i] ? '✓ ' : '⛩️ '}${sh.name}</button>`).join('');
}

function visitShrine(i) {
    visited[i] = true;
    wolfPos = { x: SHRINES[i].x, y: SHRINES[i].y };
    sound.playSuccess();
    document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = `🔑 【${SHRINES[i].name}】${SHRINES[i].desc}`);
    const kCnt = visited.filter(Boolean).length;
    const b1 = document.getElementById('badge-s1');
    if (b1) { b1.textContent = `祠 ${kCnt}/4`; if (kCnt === 4) { b1.classList.add('ok'); clearedStages[1] = true; } }
    renderShrines(); drawWorld(); updateHud();
}

function renderS2() {
    const w = document.getElementById('s2-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s2Ok[1] ? 'ok' : ''}"><strong>封印1（暗号化）：</strong>相手へ秘密の文章を送るときに暗号化へ使う鍵は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(1,true,this)">相手の公開鍵</button><button type="button" class="opt-btn" onclick="chkS2(1,false,this)">相手の秘密鍵</button></div></div>
        <div class="chk-card ${s2Ok[2] ? 'ok' : ''}"><strong>封印2（署名作成）：</strong>送信者本人と証明するデジタル署名を作るときに使う鍵は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(2,false,this)">受信者の公開鍵</button><button type="button" class="opt-btn" onclick="chkS2(2,true,this)">自分の秘密鍵</button></div></div>
        <div class="chk-card ${s2Ok[3] ? 'ok' : ''}"><strong>封印3（改ざん検知）：</strong>通信途中で1文字でも書き換えられたか見抜く値は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(3,true,this)">ハッシュ値</button><button type="button" class="opt-btn" onclick="chkS2(3,false,this)">ポート番号</button></div></div>`;
}
function chkS2(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) {
        sound.playSuccess(); s2Ok[id] = true;
        const cnt = Object.values(s2Ok).filter(Boolean).length;
        const b = document.getElementById('badge-s2');
        if (b) { b.textContent = `封印 ${cnt}/3`; if (cnt === 3) { b.classList.add('ok'); clearedStages[2] = true; } }
        updateHud();
    } else sound.playAlert();
}

function renderS3() {
    const w = document.getElementById('s3-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s3Ok[1] ? 'ok' : ''}"><strong>問1：</strong>ハイブリッド暗号で、長い本文の高速暗号化に使う鍵は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(1,true,this)">共通鍵</button><button type="button" class="opt-btn" onclick="chkS3(1,false,this)">公開鍵</button></div></div>
        <div class="chk-card ${s3Ok[2] ? 'ok' : ''}"><strong>問2：</strong>偽サイトになりすまされないよう公開鍵の持ち主を証明する機関は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(2,true,this)">認証局(CA)</button><button type="button" class="opt-btn" onclick="chkS3(2,false,this)">DNSサーバ</button></div></div>`;
}
function chkS3(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s3Ok[id] = true; if (s3Ok[1] && s3Ok[2]) { clearedStages[3] = true; const b = document.getElementById('badge-s3'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：公開鍵暗号・署名・CA', soundEngine: sound,
    tabs: [
        { label: '1. 公開鍵暗号', html: '<p><strong>暗号化＝相手の公開鍵</strong>／<strong>復号＝相手の秘密鍵</strong>。鍵の配送が安全だが計算は少し遅い。</p>' },
        { label: '2. デジタル署名', html: '<p><strong>署名作成＝自分の秘密鍵</strong>／<strong>署名検証＝自分の公開鍵</strong>。改ざん検知にはハッシュ値を使う。</p>' },
        { label: '3. ハイブリッド', html: '<p>HTTPSでは本文を高速な<strong>共通鍵</strong>で暗号化し、その共通鍵を<strong>公開鍵暗号</strong>で安全に共有。本人確認は<strong>CA</strong>が担保。</p>' },
    ]
});

/* S4: 共通テスト実戦演習（6問・中立SVG・バイアス0/6） */
const quizDataRaw = [
    {
        title: 'Q1. 公開鍵暗号の送信側の鍵',
        text: '図のように Aさんが Bさんへ秘密のメッセージを送るとき、暗号化に使う鍵はどれか。',
        svg: '<svg viewBox="0 0 400 58" width="100%" style="max-width:400px;"><rect x="16" y="14" width="76" height="30" rx="6" fill="#1E3A8A" stroke="#38BDF8"/><text x="54" y="33" fill="#FFF" font-size="11" text-anchor="middle">Aさん(送信)</text><line x1="92" y1="29" x2="300" y2="29" stroke="#FACC15" stroke-width="2"/><text x="196" y="21" fill="#FEF08A" font-size="10" text-anchor="middle">暗号化 [ ? ] でロック</text><rect x="302" y="14" width="76" height="30" rx="6" fill="#065F46" stroke="#34D399"/><text x="340" y="33" fill="#FFF" font-size="11" text-anchor="middle">Bさん(受信)</text></svg>',
        opts: ['Aさんの公開鍵', 'Aさんの秘密鍵', 'Bさんの公開鍵', 'Bさんの秘密鍵'],
        ans: 2, exp: '復号できるのはBさんの秘密鍵だけなので、送信するAさんは「Bさんの公開鍵」で暗号化します。',
        elimReasons: { 'Aさんの公開鍵': 'Aさんの秘密鍵で復号する向きになりBさんが開けません。', 'Aさんの秘密鍵': 'それは暗号化ではなくAさんのデジタル署名です。', 'Bさんの秘密鍵': '秘密鍵はBさん本人しか持っていないため使えません。' }
    },
    {
        title: 'Q2. デジタル署名の検証に使う鍵',
        text: '図のように Aさんが署名した文書を Bさんが受け取ったとき、正当性の検証に使う鍵はどれか。',
        svg: '<svg viewBox="0 0 400 58" width="100%" style="max-width:400px;"><rect x="16" y="14" width="84" height="30" rx="6" fill="#581C87" stroke="#E879F9"/><text x="58" y="33" fill="#FFF" font-size="10.5" text-anchor="middle">A(秘密鍵署名)</text><line x1="100" y1="29" x2="298" y2="29" stroke="#FACC15" stroke-width="2"/><text x="199" y="21" fill="#FEF08A" font-size="10" text-anchor="middle">検証 [ ? ] で確認</text><rect x="300" y="14" width="82" height="30" rx="6" fill="#065F46" stroke="#34D399"/><text x="341" y="33" fill="#FFF" font-size="10.5" text-anchor="middle">Bさん(検証)</text></svg>',
        opts: ['Aさんの公開鍵', 'Aさんの秘密鍵', 'Bさんの公開鍵', 'Bさんの秘密鍵'],
        ans: 0, exp: 'Aさんの秘密鍵で作られた署名は、ペアになる「Aさんの公開鍵」で誰でも検証できます。',
        elimReasons: { 'Aさんの秘密鍵': '秘密鍵は他人に渡さないため検証側では使えません。', 'Bさんの公開鍵': '受信者の鍵では送信者の署名は検証できません。', 'Bさんの秘密鍵': 'Aさんの署名とはペアが一致しません。' }
    },
    {
        title: 'Q3. ハッシュ関数の性質',
        text: '図のハッシュ関数について、一般的な暗号方式との違いとして正しい性質はどれか。',
        svg: '<svg viewBox="0 0 400 54" width="100%" style="max-width:400px;"><text x="200" y="24" fill="#7DD3FC" font-size="11" font-family="Consolas" text-anchor="middle">任意のデータ → [ ハッシュ関数 ] → 固定長ハッシュ値</text><text x="200" y="42" fill="#CBD5E1" font-size="10" text-anchor="middle">逆算の可否と出力長のルール</text></svg>',
        opts: ['元の文へ復号可', '元の文へ復元不可', '出力長が常に増加', '同じ入力で別出力'],
        ans: 1, exp: 'ハッシュ関数は一方向性のためハッシュ値から元の文へ復元できず、固定長で出力され、少しの変更でも全く別の値になります。',
        elimReasons: { '元の文へ復号可': 'ハッシュは暗号ではなく一方向要約のため復号できません。', '出力長が常に増加': '入力が長くても出力は固定長です。', '同じ入力で別出力': '同じ入力からは必ず同じハッシュ値が出ます。' }
    },
    {
        title: 'Q4. ハイブリッド暗号の目的',
        text: '図のように HTTPS通信で共通鍵と公開鍵を併用するハイブリッド暗号の主な利点はどれか。',
        svg: '<svg viewBox="0 0 400 54" width="100%" style="max-width:400px;"><text x="200" y="24" fill="#FEF08A" font-size="11" text-anchor="middle">本文 → 共通鍵暗号 ／ 共通鍵の共有 → 公開鍵暗号</text><text x="200" y="42" fill="#6EE7B7" font-size="10" text-anchor="middle">2方式の長所を組み合わせる設計</text></svg>',
        opts: ['安全と高速の両立', 'パスワードの廃止', 'IPアドレスの節約', 'DNS通信の省略'],
        ans: 0, exp: '鍵配送の安全性（公開鍵）と大容量データの処理速度（共通鍵）を両立させるのが目的です。',
        elimReasons: { 'パスワードの廃止': '認証のパスワードを無くす仕組みではありません。', 'IPアドレスの節約': 'それはNATなどの役割です。', 'DNS通信の省略': '名前解決は別途必要です。' }
    },
    {
        title: 'Q5. 認証局(CA)の役割',
        text: '図のようにWebサイト接続時にブラウザが公開鍵の正当性を確かめる仕組みで、CAが行うことはどれか。',
        svg: '<svg viewBox="0 0 400 54" width="100%" style="max-width:400px;"><text x="200" y="24" fill="#F5D0FE" font-size="11" text-anchor="middle">サーバの公開鍵 ＋ [ 認証局(CA) ] → デジタル証明書</text><text x="200" y="42" fill="#CBD5E1" font-size="10" text-anchor="middle">なりすましサイトを見抜く第三者保証</text></svg>',
        opts: ['回線速度の高速化', '公開鍵の本人保証', 'ウイルスの自動駆除', '検索順位の決定'],
        ans: 1, exp: '信頼された第三者機関である認証局(CA)が、公開鍵が正当な運営者のものかをデジタル証明書で保証します。',
        elimReasons: { '回線速度の高速化': '通信帯域の制御はCAの役割ではありません。', 'ウイルスの自動駆除': 'セキュリティソフトの役割です。', '検索順位の決定': '検索エンジンの役割です。' }
    },
    {
        title: 'Q6. 共通鍵暗号の鍵の総数',
        text: '図のように4人が互いに1対1で秘密通信をするとき、共通鍵暗号で必要になる鍵の組数はいくつか。',
        svg: '<svg viewBox="0 0 380 56" width="100%" style="max-width:380px;"><text x="190" y="24" fill="#FEF08A" font-size="11" font-family="Consolas" text-anchor="middle">n = 4 人の場合 ： n × (n - 1) ÷ 2</text><text x="190" y="42" fill="#CBD5E1" font-size="10" text-anchor="middle">A-B, A-C, A-D, B-C, B-D, C-D</text></svg>',
        opts: ['4本', '6本', '8本', '12本'],
        ans: 1, exp: '4 × (4 - 1) ÷ 2 = 6 本です。人数が増えると急に増えるのが共通鍵の課題です。',
        elimReasons: { '4本': '4×3÷2の割り算またはペア数が合っていません。', '8本': '2n（公開鍵ペア数）と混同しています。', '12本': '÷2 を忘れて双方向を二重に数えています。' }
    },
];

let quizData = [], quizAnswers = {};
function prepareQuiz() { quizData = quizDataRaw.map(q => { const ord = [0, 1, 2, 3].sort(() => Math.random() - 0.5); return { ...q, opts: ord.map(i => q.opts[i]), ans: ord.indexOf(q.ans) }; }); }
function renderQuiz() {
    const wrap = document.getElementById('quiz-list'); if (!wrap) return;
    wrap.innerHTML = quizData.map((q, qi) => `<div class="quiz-card" id="qcard-${qi}">
        <div class="q-head"><span>${q.title}</span><span>未解答</span></div>
        <div class="q-text">${q.text}</div>
        <div class="quiz-visual">${q.svg}</div>
        <button type="button" class="guide-cut-btn" onclick="applyGuideCut(${qi})">💡 絞込ガイド（誤答カット＆理由）</button>
        <div class="guide-cut-box" id="qguide-${qi}"></div>
        <div class="quiz-opts">${q.opts.map((o, oi) => `<div class="quiz-opt-row" id="qrow-${qi}-${oi}">
            <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${o}</button>
            <button type="button" class="quiz-elim-btn" onclick="toggleElim(${qi},${oi},this)">✂️</button>
        </div>`).join('')}</div>
        <div class="quiz-exp" id="qexp-${qi}"></div></div>`).join('');
}
function applyGuideCut(qi) {
    const q = quizData[qi]; if (!q) return;
    const cuts = []; q.opts.forEach((o, oi) => { if (oi !== q.ans && cuts.length < 2) cuts.push({ o, oi }); });
    cuts.forEach(c => document.getElementById(`qrow-${qi}-${c.oi}`)?.classList.add('elim'));
    const box = document.getElementById(`qguide-${qi}`);
    if (box) { box.innerHTML = cuts.map(c => `<div>✂️ 「${c.o}」→ ${(q.elimReasons && q.elimReasons[c.o]) || '条件と不一致のため除外！'}</div>`).join(''); box.classList.add('show'); }
    sound.playClick();
}
function toggleElim(qi, oi, btn) { document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim'); btn.classList.toggle('active'); sound.playClick(); }
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi], card = document.getElementById(`qcard-${qi}`); if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    if (oi === q.ans) sound.playSuccess(); else sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) { expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解ガル！</strong>' : '❌ <strong>不正解ガル！</strong>'} ${q.exp}`; expEl.classList.add('show'); }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) { b4.classList.add('ok'); clearedStages[4] = true; updateHud(); } }
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${correct}/6`);
    updateHud();
}
function showClear() {
    sound.playFanfare(); showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${qCnt}/6`);
    updateHud();
    LegoUI.mountPasscodeBox('passcode-slot', '暗号化は相手の公開鍵で署名は自分の秘密鍵で封印を解くガル', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [{ icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 }, { icon: '👑', label: '4祠＆封印完全制覇', earned: qCnt === 6 }]
    });
}

prepareQuiz(); renderQuiz(); renderShrines(); renderS2(); renderS3(); drawWorld(); updateHud();
