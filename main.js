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
let caVerifyOn = false;
let keyGraphN = 10;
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

function miniHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}
let activeShrineIdx = 2;
function renderShrineLab() {
    const el = document.getElementById('s1-shrine-lab'); if (!el) return;
    if (activeShrineIdx === 2) {
        const val = document.getElementById('hash-demo-input')?.value || 'カギ伝説';
        el.innerHTML = `<div class="lab-mini-title">🧪 ハッシュの祠・1文字改ざん実験（逆算不可・固定長）</div>
            <div class="hash-row"><input id="hash-demo-input" type="text" class="hash-inp" value="${val.replace(/"/g, '&quot;')}" oninput="updateHashDemo(this.value)" placeholder="1文字だけ変えてみよう"><span class="hash-out" id="hash-demo-out">0x${miniHash(val)}</span></div>
            <div class="lab-note">1文字変えただけで要約値が別物に激変するぞ！だから改ざんが一瞬でバレるガル！</div>`;
    } else {
        const sh = SHRINES[activeShrineIdx];
        el.innerHTML = `<div class="lab-mini-title">⛩️ ${sh.name}のメモ</div><div class="lab-note">${sh.desc}（ハッシュの祠を選ぶとリアルタイム改ざん実験も試せるぞ！）</div>`;
    }
}
function updateHashDemo(v) {
    const out = document.getElementById('hash-demo-out');
    if (out) out.textContent = `0x${miniHash(v || '')}`;
}

function visitShrine(i) {
    visited[i] = true;
    activeShrineIdx = i;
    wolfPos = { x: SHRINES[i].x, y: SHRINES[i].y };
    sound.playSuccess();
    document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = `🔑 【${SHRINES[i].name}】${SHRINES[i].desc}`);
    const kCnt = visited.filter(Boolean).length;
    if (window.LegoDeepLearn) LegoDeepLearn.markTodo(1, 0);
    const b1 = document.getElementById('badge-s1');
    if (b1) { b1.textContent = `祠 ${kCnt}/4`; if (kCnt === 4) { b1.classList.add('ok'); clearedStages[1] = true; if (window.LegoDeepLearn) LegoDeepLearn.markTodo(1, 1); } }
    renderShrines(); renderShrineLab(); drawWorld(); updateHud();
}

let keyLabMode = 'enc';
function setKeyLabMode(m) { keyLabMode = m; sound.playClick(); renderKeyLab(''); }
function testKeyChoice(keyName) {
    const ok = (keyLabMode === 'enc' && keyName === 'Bの公開鍵') || (keyLabMode === 'sig' && keyName === 'Aの秘密鍵');
    sound[ok ? 'playSuccess' : 'playAlert']();
    let msg = '';
    if (ok) {
        msg = keyLabMode === 'enc'
            ? '⭕ 大正解！Bの公開鍵でロック → B本人の秘密鍵だけで開錠できるから盗聴されないガル！'
            : '⭕ 大正解！Aの秘密鍵でハンコ（署名）→ 誰でもAの公開鍵で本人証明を検証できるガル！';
    } else if (keyLabMode === 'enc') {
        msg = `❌ 「${keyName}」ではNG！A→Bの秘密通信は受信者Bしか開けられないよう <strong>Bの公開鍵</strong> を使うぞ！`;
    } else {
        msg = `❌ 「${keyName}」ではNG！本人しか作れない署名にするため送信者 <strong>Aの秘密鍵</strong> を使うぞ！`;
    }
    renderKeyLab(msg, ok);
}
function renderKeyLab(fbMsg = '', fbOk = false) {
    const el = document.getElementById('s2-key-lab'); if (!el) return;
    const title = keyLabMode === 'enc' ? 'ミッション：Aさん → Bさんへ「秘密の手紙」を暗号化せよ！' : 'ミッション：Aさんが「本人発行のデジタル署名」を作成せよ！';
    const keys = ['Aの公開鍵', 'Aの秘密鍵', 'Bの公開鍵', 'Bの秘密鍵'];
    el.innerHTML = `<div class="lab-mini-title">🔑 体験型・鍵マッチング道場</div>
        <div class="lab-pills">
            <button type="button" class="lab-pill ${keyLabMode === 'enc' ? 'on' : ''}" onclick="setKeyLabMode('enc')">🔒 暗号化モード</button>
            <button type="button" class="lab-pill ${keyLabMode === 'sig' ? 'on' : ''}" onclick="setKeyLabMode('sig')">✒️ デジタル署名モード</button>
        </div>
        <div class="lab-note" style="margin:4px 0;"><strong>${title}</strong></div>
        <div class="lab-pills">${keys.map(k => `<button type="button" class="lab-act-btn" onclick="testKeyChoice('${k}')">🗝 ${k}</button>`).join('')}</div>
        ${fbMsg ? `<div class="chk-fb show ${fbOk ? 'ok' : 'ng'}" style="text-align:left;">${fbMsg}</div>` : ''}`;
}

function toggleCaVerify() { caVerifyOn = !caVerifyOn; sound.playClick(); renderMitmLab(''); }
function runMitmAttack() {
    if (caVerifyOn) {
        sound.playSuccess();
        if (window.LegoDeepLearn) LegoDeepLearn.markTodo(2, 0);
        renderMitmLab('🛡️ CA証明書チェックが偽の公開鍵を見抜いてブロック！正規サイトへ安全に届いたガル！', true);
    } else {
        sound.playAlert();
        renderMitmLab('🚨 偽の公開鍵にすり替えられたまま送信！途中の怪盗に内容を盗聴されたぞ！（危険！）', false);
    }
}
function renderMitmLab(msg, ok = false) {
    const el = document.getElementById('s2-mitm-lab'); if (!el) return;
    el.innerHTML = `<div class="lab-mini-title">🕵️ 中間者攻撃（偽公開鍵）vs CA証明書ブロック体験</div>
        <div class="lab-pills">
            <button type="button" class="lab-pill ${caVerifyOn ? 'on' : ''}" onclick="toggleCaVerify()">CA証明書検証：${caVerifyOn ? 'ON（安全）' : 'OFF（無防備）'}</button>
            <button type="button" class="lab-act-btn" onclick="runMitmAttack()">📨 秘密の手紙を送る</button>
        </div>
        ${msg ? `<div class="chk-fb show ${ok ? 'ok' : 'ng'}" style="text-align:left;">${msg}</div>` : '<div class="lab-note">まずCA検証OFFで送って危険さを体感し、次にONにして防ごう！</div>'}`;
}

function renderS2() {
    renderKeyLab();
    renderMitmLab('');
    const w = document.getElementById('s2-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s2Ok[1] ? 'ok' : ''}" id="chk-s2-1"><strong>封印1（暗号化）：</strong>相手へ秘密の文章を送るときに暗号化へ使う鍵は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(1,true,this)">相手の公開鍵</button><button type="button" class="opt-btn" onclick="chkS2(1,false,this)">相手の秘密鍵</button></div>
            <div class="chk-fb" id="chk-s2-fb-1"></div></div>
        <div class="chk-card ${s2Ok[2] ? 'ok' : ''}" id="chk-s2-2"><strong>封印2（署名作成）：</strong>送信者本人と証明するデジタル署名を作るときに使う鍵は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(2,false,this)">受信者の公開鍵</button><button type="button" class="opt-btn" onclick="chkS2(2,true,this)">自分の秘密鍵</button></div>
            <div class="chk-fb" id="chk-s2-fb-2"></div></div>
        <div class="chk-card ${s2Ok[3] ? 'ok' : ''}" id="chk-s2-3"><strong>封印3（改ざん検知）：</strong>通信途中で1文字でも書き換えられたか見抜く値は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS2(3,true,this)">ハッシュ値</button><button type="button" class="opt-btn" onclick="chkS2(3,false,this)">ポート番号</button></div>
            <div class="chk-fb" id="chk-s2-fb-3"></div></div>`;
}
function chkS2(id, ok, btn) {
    const card = document.getElementById(`chk-s2-${id}`);
    card?.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(ok ? 'correct' : 'wrong');
    const fb = document.getElementById(`chk-s2-fb-${id}`);
    const msgs = {
        1: ok ? '⭕ 正解！暗号化は「相手の公開鍵」、復号は「相手の秘密鍵」だよ！' : '❌ 惜しい！相手の秘密鍵は相手本人しか持っていないため使えないよ。',
        2: ok ? '⭕ 正解！署名作成は「自分の秘密鍵」、検証は「自分の公開鍵」だよ！' : '❌ 惜しい！受信者の鍵では送信者本人の証明にならないよ。',
        3: ok ? '⭕ 正解！1文字でも変わるとハッシュ値が別物に激変するので即検知できるよ！' : '❌ 惜しい！ポート番号は通信アプリの種類を識別する番号だよ。'
    };
    if (fb) { fb.textContent = msgs[id]; fb.className = `chk-fb show ${ok ? 'ok' : 'ng'}`; }
    if (ok) {
        sound.playSuccess(); s2Ok[id] = true; card?.classList.add('ok');
        const cnt = Object.values(s2Ok).filter(Boolean).length;
        const b = document.getElementById('badge-s2');
        if (b) { b.textContent = `封印 ${cnt}/3`; if (cnt === 3) { b.classList.add('ok'); clearedStages[2] = true; if (window.LegoDeepLearn) LegoDeepLearn.markTodo(2, 1); } }
        updateHud();
    } else sound.playAlert();
}

let hybStep = 0;
const HYB_INFO = [
    { box: 'hyb-box-3', title: '手順1：認証局(CA)の証明書で本物確認！', desc: 'まず接続先の公開鍵が本当に正規サイトのものか、第三者機関(CA)のデジタル証明書で検証するガル！' },
    { box: 'hyb-box-2', title: '手順2：公開鍵暗号で「共通鍵」だけ安全に渡す！', desc: '検証済みの公開鍵で、使い捨ての「共通鍵」を暗号化して安全に共有するぞ！' },
    { box: 'hyb-box-1', title: '手順3：共通鍵で長い本文を爆速暗号化！', desc: '重いHTMLや画像は高速な共通鍵暗号でやりとり。これで安全＆爆速の両立だガル！' }
];
function setHybStep(idx) {
    hybStep = idx;
    sound.playClick();
    renderHybridSteps();
}
function renderHybridSteps() {
    ['hyb-box-1', 'hyb-box-2', 'hyb-box-3'].forEach(id => {
        const r = document.getElementById(id);
        if (r) r.setAttribute('stroke-width', id === HYB_INFO[hybStep].box ? '5' : '2');
    });
    const el = document.getElementById('s3-hybrid-steps'); if (!el) return;
    const cur = HYB_INFO[hybStep];
    el.innerHTML = `<div class="lab-mini-title">🎬 HTTPS 通信の3ステップ紙芝居</div>
        <div class="lab-pills">${[0, 1, 2].map(i => `<button type="button" class="lab-pill ${hybStep === i ? 'on' : ''}" onclick="setHybStep(${i})">STEP ${i + 1}</button>`).join('')}</div>
        <div class="lab-note"><strong>${cur.title}</strong><br>${cur.desc}</div>`;
}

function setKeyGraphN(v) { keyGraphN = Number(v); if (window.LegoDeepLearn) LegoDeepLearn.markTodo(3, 0); renderKeyGraph(); }
function renderKeyGraph() {
    const el = document.getElementById('s3-key-graph'); if (!el) return;
    const sym = (keyGraphN * (keyGraphN - 1)) / 2;
    const pub = keyGraphN * 2;
    const maxV = Math.max(10, sym, pub);
    const symPct = Math.max(3, Math.round((sym / maxV) * 100));
    const pubPct = Math.max(3, Math.round((pub / maxV) * 100));
    el.innerHTML = `<div class="lab-mini-title">📈 人数スライダー体感：共通鍵 vs 公開鍵の鍵本数</div>
        <div class="lab-note">通信する人数 n = <strong>${keyGraphN} 人</strong></div>
        <input type="range" min="2" max="100" value="${keyGraphN}" oninput="setKeyGraphN(this.value)" style="width:92%;">
        <div class="kg-row"><span>共通鍵 n(n-1)÷2</span><div class="kg-track"><div class="kg-fill sym" style="width:${symPct}%;"></div></div><strong>${sym.toLocaleString('ja-JP')}本</strong></div>
        <div class="kg-row"><span>公開鍵 2n</span><div class="kg-track"><div class="kg-fill pub" style="width:${pubPct}%;"></div></div><strong>${pub.toLocaleString('ja-JP')}本</strong></div>`;
}

function renderS3() {
    renderKeyGraph();
    renderHybridSteps();
    const w = document.getElementById('s3-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s3Ok[1] ? 'ok' : ''}" id="chk-s3-1"><strong>問1：</strong>ハイブリッド暗号で、長い本文の高速暗号化に使う鍵は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(1,true,this)">共通鍵</button><button type="button" class="opt-btn" onclick="chkS3(1,false,this)">公開鍵</button></div>
            <div class="chk-fb" id="chk-s3-fb-1"></div></div>
        <div class="chk-card ${s3Ok[2] ? 'ok' : ''}" id="chk-s3-2"><strong>問2：</strong>偽サイトになりすまされないよう公開鍵の持ち主を証明する機関は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(2,true,this)">認証局(CA)</button><button type="button" class="opt-btn" onclick="chkS3(2,false,this)">DNSサーバ</button></div>
            <div class="chk-fb" id="chk-s3-fb-2"></div></div>`;
}
function chkS3(id, ok, btn) {
    const card = document.getElementById(`chk-s3-${id}`);
    card?.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(ok ? 'correct' : 'wrong');
    const fb = document.getElementById(`chk-s3-fb-${id}`);
    const msgs = {
        1: ok ? '⭕ 正解！公開鍵は計算が重いため、本文は高速な共通鍵で暗号化するよ！' : '❌ 惜しい！公開鍵は「共通鍵を安全に受け渡す」ときに使うよ。',
        2: ok ? '⭕ 正解！認証局(CA)がデジタル証明書を発行して公開鍵の持ち主を保証するよ！' : '❌ 惜しい！DNSはドメイン名をIPアドレスへ変換する仕組みだよ。'
    };
    if (fb) { fb.textContent = msgs[id]; fb.className = `chk-fb show ${ok ? 'ok' : 'ng'}`; }
    if (ok) { sound.playSuccess(); s3Ok[id] = true; card?.classList.add('ok'); if (s3Ok[1] && s3Ok[2]) { clearedStages[3] = true; if (window.LegoDeepLearn) LegoDeepLearn.markTodo(3, 1); const b = document.getElementById('badge-s3'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：公開鍵暗号・署名・CA', soundEngine: sound,
    tabs: [
        { label: '1. 鍵の向き対照表', html: '<div class="lego-concept-card" style="margin-top:0;margin-bottom:8px;"><img src="./card_public_key.jpg" alt="🔐 1コマ攻略：公開鍵暗号は「南京錠を配り、秘密鍵で開ける」！" loading="lazy"><div class="lego-concept-meta"><h5>🔐 1コマ攻略：公開鍵暗号は「南京錠を配り、秘密鍵で開ける」！</h5><p>暗号化＝受信者の公開鍵、復号＝受信者の秘密鍵。デジタル署名は逆の向きになるよ！</p></div></div><table class="tora-tbl"><thead><tr><th>目的</th><th>作成／暗号化</th><th>検証／復号</th></tr></thead><tbody><tr><td><strong>暗号化通信</strong></td><td><strong>相手</strong>の公開鍵</td><td><strong>相手</strong>の秘密鍵</td></tr><tr><td><strong>デジタル署名</strong></td><td><strong>自分</strong>の秘密鍵</td><td><strong>自分</strong>の公開鍵</td></tr></tbody></table><p>※ 鍵の向きが<strong>ちょうど真逆</strong>なのが共通テスト超頻出！</p>' },
        { label: '2. ハッシュ関数', html: '<p>・任意のデータ → <strong>固定長</strong>の要約値を出力</p><p>・一方向性のため<strong>元の文へ復元不可</strong></p><p>・1文字変更で出力が激変 → <strong>改ざん検知</strong>に利用！</p>' },
        { label: '3. ハイブリッド', html: '<p>① <strong>CA証明書</strong>でサイトの公開鍵を本人確認</p><p>② <strong>公開鍵暗号</strong>で共通鍵を安全共有</p><p>③ <strong>共通鍵暗号</strong>で本文を爆速暗号化</p>' },
    ]
});

/* S4: 共通テスト実戦演習（6問・中立SVG・バイアス0/6） */
const quizDataRaw = [
    {
        title: 'Q1. 公開鍵暗号の送信側の鍵',
        conceptCard: {"img": "./card_public_key.jpg", "title": "🔐 1コマ攻略：公開鍵暗号は「南京錠を配り、秘密鍵で開ける」！", "caption": "暗号化＝受信者の公開鍵、復号＝受信者の秘密鍵。デジタル署名は逆の向きになるよ！"},
        text: '図のように Aさんが Bさんへ秘密のメッセージを送るとき、暗号化に使う鍵はどれか。',
        svg: '<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図1：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 400 58" width="100%" style="max-width:400px;"><rect x="16" y="14" width="76" height="30" rx="6" fill="#1E3A8A" stroke="#38BDF8"/><text x="54" y="33" fill="#FFF" font-size="11" text-anchor="middle">Aさん(送信)</text><line x1="92" y1="29" x2="300" y2="29" stroke="#FACC15" stroke-width="2"/><text x="196" y="21" fill="#FEF08A" font-size="10" text-anchor="middle">暗号化 [ ? ] でロック</text><rect x="302" y="14" width="76" height="30" rx="6" fill="#065F46" stroke="#34D399"/><text x="340" y="33" fill="#FFF" font-size="11" text-anchor="middle">Bさん(受信)</text></svg></div></div>',
        opts: ['Aさんの公開鍵', 'Aさんの秘密鍵', 'Bさんの公開鍵', 'Bさんの秘密鍵'],
        ans: 2, exp: '復号できるのはBさんの秘密鍵だけなので、送信するAさんは「Bさんの公開鍵」で暗号化します。',
        elimReasons: { 'Aさんの公開鍵': 'Aさんの秘密鍵で復号する向きになりBさんが開けません。', 'Aさんの秘密鍵': 'それは暗号化ではなくAさんのデジタル署名です。', 'Bさんの秘密鍵': '秘密鍵はBさん本人しか持っていないため使えません。' }
    },
    {
        title: 'Q2. デジタル署名の検証に使う鍵',
        text: '図のように Aさんが署名した文書を Bさんが受け取ったとき、正当性の検証に使う鍵はどれか。',
        svg: '<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図2：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 400 58" width="100%" style="max-width:400px;"><rect x="16" y="14" width="84" height="30" rx="6" fill="#581C87" stroke="#E879F9"/><text x="58" y="33" fill="#FFF" font-size="10.5" text-anchor="middle">A(秘密鍵署名)</text><line x1="100" y1="29" x2="298" y2="29" stroke="#FACC15" stroke-width="2"/><text x="199" y="21" fill="#FEF08A" font-size="10" text-anchor="middle">検証 [ ? ] で確認</text><rect x="300" y="14" width="82" height="30" rx="6" fill="#065F46" stroke="#34D399"/><text x="341" y="33" fill="#FFF" font-size="10.5" text-anchor="middle">Bさん(検証)</text></svg></div></div>',
        opts: ['Aさんの公開鍵', 'Aさんの秘密鍵', 'Bさんの公開鍵', 'Bさんの秘密鍵'],
        ans: 0, exp: 'Aさんの秘密鍵で作られた署名は、ペアになる「Aさんの公開鍵」で誰でも検証できます。',
        elimReasons: { 'Aさんの秘密鍵': '秘密鍵は他人に渡さないため検証側では使えません。', 'Bさんの公開鍵': '受信者の鍵では送信者の署名は検証できません。', 'Bさんの秘密鍵': 'Aさんの署名とはペアが一致しません。' }
    },
    {
        title: 'Q3. ハッシュ関数の性質',
        text: '図のハッシュ関数について、一般的な暗号方式との違いとして正しい性質はどれか。',
        svg: '<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図3：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 400 72" width="100%" style="max-width:400px;"><rect x="14" y="18" width="96" height="36" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/><text x="62" y="40" fill="#E0F2FE" font-size="10" text-anchor="middle">任意データ</text><line x1="110" y1="36" x2="142" y2="36" stroke="#FACC15" stroke-width="2.5"/><rect x="142" y="14" width="112" height="44" rx="8" fill="#312E81" stroke="#A78BFA" stroke-width="2"/><text x="198" y="34" fill="#EDE9FE" font-size="10.5" font-weight="bold" text-anchor="middle">ハッシュ関数</text><text x="198" y="49" fill="#C4B5FD" font-size="9" text-anchor="middle">逆算？ 出力長？</text><line x1="254" y1="36" x2="286" y2="36" stroke="#FACC15" stroke-width="2.5"/><rect x="286" y="18" width="100" height="36" rx="7" fill="#064E3B" stroke="#34D399" stroke-width="2"/><text x="336" y="40" fill="#A7F3D0" font-size="10" text-anchor="middle">固定長ハッシュ値</text></svg></div></div>',
        opts: ['元の文へ復号可', '元の文へ復元不可', '出力長が常に増加', '同じ入力で別出力'],
        ans: 1, exp: 'ハッシュ関数は一方向性のためハッシュ値から元の文へ復元できず、固定長で出力され、少しの変更でも全く別の値になります。',
        elimReasons: { '元の文へ復号可': 'ハッシュは暗号ではなく一方向要約のため復号できません。', '出力長が常に増加': '入力が長くても出力は固定長です。', '同じ入力で別出力': '同じ入力からは必ず同じハッシュ値が出ます。' }
    },
    {
        title: 'Q4. ハイブリッド暗号の目的',
        text: '図のように HTTPS通信で共通鍵と公開鍵を併用するハイブリッド暗号の主な利点はどれか。',
        svg: '<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図4：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 400 72" width="100%" style="max-width:400px;"><rect x="16" y="14" width="166" height="44" rx="8" fill="#065F46" stroke="#34D399" stroke-width="2"/><text x="99" y="32" fill="#ECFDF5" font-size="10" font-weight="bold" text-anchor="middle">本文 → 共通鍵暗号</text><text x="99" y="48" fill="#A7F3D0" font-size="9.5" text-anchor="middle">長文も高速に処理！</text><text x="200" y="42" fill="#FACC15" font-size="16" font-weight="bold" text-anchor="middle">＋</text><rect x="218" y="14" width="166" height="44" rx="8" fill="#1E3A8A" stroke="#38BDF8" stroke-width="2"/><text x="301" y="32" fill="#E0F2FE" font-size="10" font-weight="bold" text-anchor="middle">鍵共有 → 公開鍵暗号</text><text x="301" y="48" fill="#BAE6FD" font-size="9.5" text-anchor="middle">鍵配送も安全！</text></svg></div></div>',
        opts: ['安全と高速の両立', 'パスワードの廃止', 'IPアドレスの節約', 'DNS通信の省略'],
        ans: 0, exp: '鍵配送の安全性（公開鍵）と大容量データの処理速度（共通鍵）を両立させるのが目的です。',
        elimReasons: { 'パスワードの廃止': '認証のパスワードを無くす仕組みではありません。', 'IPアドレスの節約': 'それはNATなどの役割です。', 'DNS通信の省略': '名前解決は別途必要です。' }
    },
    {
        title: 'Q5. 認証局(CA)の役割',
        text: '図のようにWebサイト接続時にブラウザが公開鍵の正当性を確かめる仕組みで、CAが行うことはどれか。',
        svg: '<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図5：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 400 72" width="100%" style="max-width:400px;"><rect x="14" y="16" width="104" height="40" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/><text x="66" y="40" fill="#E0F2FE" font-size="9.5" text-anchor="middle">サーバの公開鍵</text><line x1="118" y1="36" x2="146" y2="36" stroke="#FACC15" stroke-width="2"/><rect x="146" y="14" width="108" height="44" rx="8" fill="#581C87" stroke="#E879F9" stroke-width="2"/><text x="200" y="34" fill="#F5D0FE" font-size="10.5" font-weight="bold" text-anchor="middle">認証局 (CA)</text><text x="200" y="49" fill="#FAE8FF" font-size="9" text-anchor="middle">第三者機関</text><line x1="254" y1="36" x2="282" y2="36" stroke="#FACC15" stroke-width="2"/><rect x="282" y="16" width="104" height="40" rx="7" fill="#064E3B" stroke="#34D399" stroke-width="2"/><text x="334" y="40" fill="#A7F3D0" font-size="9.5" text-anchor="middle">デジタル証明書</text></svg></div></div>',
        opts: ['回線速度の高速化', '公開鍵の本人保証', 'ウイルスの自動駆除', '検索順位の決定'],
        ans: 1, exp: '信頼された第三者機関である認証局(CA)が、公開鍵が正当な運営者のものかをデジタル証明書で保証します。',
        elimReasons: { '回線速度の高速化': '通信帯域の制御はCAの役割ではありません。', 'ウイルスの自動駆除': 'セキュリティソフトの役割です。', '検索順位の決定': '検索エンジンの役割です。' }
    },
    {
        title: 'Q6. 共通鍵暗号の鍵の総数',
        text: '図のように4人が互いに1対1で秘密通信をするとき、共通鍵暗号で必要になる鍵の組数はいくつか。',
        svg: '<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図6：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 380 96" width="100%" style="max-width:380px;"><line x1="130" y1="26" x2="250" y2="26" stroke="#FACC15" stroke-width="2"/><line x1="130" y1="74" x2="250" y2="74" stroke="#FACC15" stroke-width="2"/><line x1="130" y1="26" x2="130" y2="74" stroke="#FACC15" stroke-width="2"/><line x1="250" y1="26" x2="250" y2="74" stroke="#FACC15" stroke-width="2"/><line x1="130" y1="26" x2="250" y2="74" stroke="#38BDF8" stroke-width="2" stroke-dasharray="4 3"/><line x1="250" y1="26" x2="130" y2="74" stroke="#38BDF8" stroke-width="2" stroke-dasharray="4 3"/><circle cx="130" cy="26" r="14" fill="#1E3A8A" stroke="#FFF" stroke-width="1.5"/><text x="130" y="31" fill="#FFF" font-size="11" text-anchor="middle">A</text><circle cx="250" cy="26" r="14" fill="#1E3A8A" stroke="#FFF" stroke-width="1.5"/><text x="250" y="31" fill="#FFF" font-size="11" text-anchor="middle">B</text><circle cx="130" cy="74" r="14" fill="#1E3A8A" stroke="#FFF" stroke-width="1.5"/><text x="130" y="79" fill="#FFF" font-size="11" text-anchor="middle">C</text><circle cx="250" cy="74" r="14" fill="#1E3A8A" stroke="#FFF" stroke-width="1.5"/><text x="250" y="79" fill="#FFF" font-size="11" text-anchor="middle">D</text><text x="325" y="54" fill="#FEF08A" font-size="10" text-anchor="middle">線の本数 = ?</text></svg></div></div>',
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
    if (expEl) {
        const rows = q.opts.map((o) => {
            const isOk = o === q.opts[q.ans];
            const reason = isOk ? q.exp : ((q.elimReasons && q.elimReasons[o]) || '条件と合わないため除外できます。');
            return `<div class="anat-row ${isOk ? 'ok' : 'ng'}"><strong>${isOk ? '⭕ 正解' : '❌ ×'}「${o}」</strong><span>${reason}</span></div>`;
        }).join('');
        expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解ガル！</strong>' : '❌ <strong>不正解ガル！</strong>'} ${q.exp}<div class="anat-wrap"><button type="button" class="btn-anat-all" onclick="toggleAnat(${qi})">📋 全4選択肢の○×解剖を見る</button><div class="anat-all-box" id="qanat-${qi}">${rows}</div></div>`;
        expEl.classList.add('show');
    }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) { b4.classList.add('ok'); clearedStages[4] = true; updateHud(); } }
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${correct}/6`);
    if (window.LegoDeepLearn) LegoDeepLearn.onAnswer(qi, oi === q.ans);
    updateHud();
}
function toggleAnat(qi) {
    document.getElementById(`qanat-${qi}`)?.classList.toggle('show');
    sound.playClick();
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

prepareQuiz(); renderQuiz(); renderShrines(); renderShrineLab(); renderS2(); renderS3(); drawWorld(); updateHud();
if (window.LegoDeepLearn) {
    LegoDeepLearn.init({
        charName: '一匹狼',
        sound,
        stageTodos: {
            1: ['祠を1つ訪れる', '4つの祠を制覇'],
            2: ['CA証明書ブロック体験', '3つの封印を解除'],
            3: ['鍵本数スライダー操作', '確認2問を正解']
        },
        hintsByTitle: {
            'Q1. 公開鍵暗号の送信側の鍵': '「受信者B本人だけが開けられる錠前」で閉めるイメージ！',
            'Q2. デジタル署名の検証に使う鍵': 'Aの秘密鍵で作った署名は、ペアになるAのもう1本の鍵で確認！',
            'Q3. ハッシュ関数の性質': '要約値から元の長い文章を復元できるかどうかが最大ポイント！',
            'Q4. ハイブリッド暗号の目的': '共通鍵（速い）＋公開鍵（安全に鍵渡し）のイイトコ取りだよ！',
            'Q5. 認証局(CA)の役割': '偽サイトにだまされないための「本人証明書」を発行する機関！',
            'Q6. 共通鍵暗号の鍵の総数': '4角形の辺＋対角線の本数（n×(n-1)÷2）を数えよう！'
        },
        analogyByTitle: {
            'Q1. 公開鍵暗号の送信側の鍵': { story: 'Bさんの「誰でも閉められる南京錠（公開鍵）」を借りてカチッと閉めれば、合鍵（秘密鍵）を持つBさんだけ開けられるガル！', trap: '自分の鍵（Aの鍵）で閉めてしまうとBさんが開けられないよ！' },
            'Q2. デジタル署名の検証に使う鍵': { story: 'Aさんだけの特注ハンコ（秘密鍵）を、誰でも見比べられる見本（公開鍵）で確認する感じガル！', trap: '暗号化と鍵の向きが真逆だから必ず「誰の鍵か」確認！' },
            'Q3. ハッシュ関数の性質': { story: 'ミキサーで作ったミックスジュースだよ。元のリンゴの形に戻す（復号）のは絶対に不可能ガル！', trap: '「1文字変わると全然違う値になる」性質も超重要！' },
            'Q4. ハイブリッド暗号の目的': { story: '重い荷物はトラック（共通鍵）、トラックの鍵だけ金庫便（公開鍵）で運ぶ最強コンビガル！', trap: '全部公開鍵で暗号化すると遅すぎて実用的じゃないんだ。' },
            'Q5. 認証局(CA)の役割': { story: '公開鍵が本物か保証してくれる「公的な市役所・パスポートセンター」ガル！', trap: 'ウイルス駆除や通信速度UPとは役割が違うよ。' },
            'Q6. 共通鍵暗号の鍵の総数': { story: '全員が1対1で握手する回数と同じ！4人なら 4×3÷2 = 6回ガル！', trap: '÷2を忘れて 12本 と答えるのが超定番ミス！' }
        },
        weapons: [
            { title: '暗号化 vs 署名', formula: '暗号=相手公開 / 署名=自分秘密', tip: '向きが真逆！「誰がロックして誰が開くか」を図で確認！' },
            { title: 'ハッシュ＆CA', formula: '一方向・固定長 ／ 第三者保証', tip: 'ハッシュは復元不可、CAは公開鍵の持ち主を証明。' },
            { title: '鍵の総数公式', formula: '共通鍵 n(n-1)÷2 ／ 公開鍵 2n', tip: '100人だと共通鍵4,950本 vs 公開鍵200本！' }
        ],
        okawariGen() {
            const pick = Math.floor(Math.random() * 2);
            if (pick === 0) {
                const n = [5, 6, 8, 10, 12, 20][Math.floor(Math.random() * 6)];
                const ans = (n * (n - 1)) / 2;
                const opts = Array.from(new Set([`${ans}本`, `${n * (n - 1)}本`, `${n * 2}本`, `${ans + n}本`, `${ans + 2}本`, `${Math.max(1, ans - 2)}本`, `${n}本`])).slice(0, 4).sort(() => Math.random() - 0.5);
                return { qHtml: `<strong>${n}人</strong> が互いに1対1で秘密通信をするとき、共通鍵暗号で必要な鍵の本数は？`, opts, ansIdx: opts.indexOf(`${ans}本`), exp: `${n} × (${n} − 1) ÷ 2 = <strong>${ans}本</strong>！（公開鍵なら ${n * 2}本）` };
            }
            const names = [['Aさん', 'Bさん'], ['たこ焼き', '柴犬'], ['図書館', '生徒']];
            const [s, r] = names[Math.floor(Math.random() * names.length)];
            const isEnc = Math.random() < 0.5;
            const ans = isEnc ? `${r}の公開鍵` : `${s}の秘密鍵`;
            const opts = [`${s}の公開鍵`, `${s}の秘密鍵`, `${r}の公開鍵`, `${r}の秘密鍵`].sort(() => Math.random() - 0.5);
            return {
                qHtml: isEnc
                    ? `<strong>${s}</strong> が <strong>${r}</strong> へ秘密の内容を「<strong>暗号化</strong>」して送る際に使う鍵は？`
                    : `<strong>${s}</strong> が <strong>${r}</strong> へ送る文書に「<strong>デジタル署名</strong>」を作成する際に使う鍵は？`,
                opts, ansIdx: opts.indexOf(ans),
                exp: isEnc ? `暗号化は受信者 <strong>${r}の公開鍵</strong>！` : `署名作成は送信者 <strong>${s}の秘密鍵</strong>！`
            };
        }
    });
}
